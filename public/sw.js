// NEXIUM service worker: offline app shell and offline student data.
//
// Registered as /sw.js?v=<buildId>&api=<api origin>. A new build id per deploy
// makes browsers install the new worker, and the API origin lets this worker
// cache student reads from the API (which lives on a different origin).
const params = new URL(self.location.href).searchParams;
const BUILD_ID = params.get('v') || 'dev';
const API_ORIGIN = params.get('api') || '';

const SHELL_CACHE = `nexium-shell-${BUILD_ID}`;
const API_CACHE = 'nexium-api-v1';
const SHELL_URL = '/';
const PUBLIC_FILES = ['/', '/icon.svg', '/icon-192.png', '/icon-512.png', '/manifest.webmanifest'];

// Student reads that stay available offline (network first, cached copy when offline).
const CACHEABLE_API = [
  /^\/api\/student-auth\/me$/,
  /^\/api\/payment-receipts\/my-tickets$/,
  /^\/api\/payment-receipts\/status\/[^/]+$/,
  /^\/api\/transparency\/ledger$/,
  /^\/api\/gpa$/,
  /^\/api\/gpa\/catalog$/,
];

// ---------------------------------------------------------------------------
// Install: cache the app shell and every built asset (including lazy pages).
// ---------------------------------------------------------------------------
self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(SHELL_CACHE);
    let assets = [];
    try {
      const response = await fetch('/sw-precache.json', { cache: 'no-store' });
      if (response.ok) assets = (await response.json()).assets || [];
    } catch {
      // Precache list unavailable; the shell is still cached and assets are cached on use.
    }
    await cache.addAll(PUBLIC_FILES);
    await Promise.all(assets.map((asset) => cache.add(asset).catch(() => undefined)));
  })());
  self.skipWaiting();
});

// Activate: drop caches from older builds and tell open windows an update is ready.
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter((key) => key !== SHELL_CACHE && key !== API_CACHE)
      .map((key) => caches.delete(key)));
    await self.clients.claim();
    const windows = await self.clients.matchAll({ type: 'window' });
    windows.forEach((client) => client.postMessage({ type: 'sw:updated', version: BUILD_ID }));
  })());
});

// ---------------------------------------------------------------------------
// Fetch
// ---------------------------------------------------------------------------
self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);

  if (API_ORIGIN && url.origin === API_ORIGIN) {
    if (CACHEABLE_API.some((pattern) => pattern.test(url.pathname))) {
      event.respondWith(networkFirstApi(request));
    }
    return;
  }

  if (url.origin !== self.location.origin) return;

  // Page loads: newest version when online, the cached app shell when offline.
  if (request.mode === 'navigate') {
    event.respondWith(networkFirstNavigation(request));
    return;
  }

  if (url.pathname === '/sw-precache.json') return;

  // Built assets are content-hashed, so cache-first is safe.
  event.respondWith(cacheFirst(request));
});

async function networkFirstNavigation(request) {
  const cache = await caches.open(SHELL_CACHE);
  try {
    const response = await fetch(request);
    if (response.ok && new URL(request.url).pathname === SHELL_URL) {
      await cache.put(SHELL_URL, response.clone());
    }
    return response;
  } catch {
    const cached = (await cache.match(SHELL_URL)) || (await cache.match(request));
    if (cached) return cached;
    return new Response('Offline - please check your internet connection.', {
      status: 503,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(SHELL_CACHE);
  const cached = await cache.match(request);
  if (cached) return cached;
  try {
    const response = await fetch(request);
    if (response.ok) cache.put(request, response.clone());
    return response;
  } catch {
    return new Response('Offline', { status: 503 });
  }
}

async function networkFirstApi(request) {
  const cache = await caches.open(API_CACHE);
  try {
    const response = await fetch(request);
    if (response.ok) await cache.put(request, response.clone());
    return response;
  } catch (error) {
    // A request the page itself cancelled is not "offline".
    if (error && error.name === 'AbortError') throw error;
    const cached = await cache.match(request, { ignoreVary: true });
    if (cached) return cached;
    return new Response(JSON.stringify({ error: 'You are offline and this has not been saved for offline use yet.' }), {
      status: 503,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}

self.addEventListener('message', (event) => {
  if (event.data?.type === 'clear-student-cache') event.waitUntil(caches.delete(API_CACHE));
});

// ---------------------------------------------------------------------------
// Push notifications
// ---------------------------------------------------------------------------
self.addEventListener('push', (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = {};
  }
  event.waitUntil(
    self.registration.showNotification(data.title || 'NEXIUM', {
      body: data.body || 'You have a new update.',
      icon: '/icon-192.png',
      badge: '/icon-192.png',
      tag: data.tag || 'nexium',
      data: { url: data.url || '/student' },
      requireInteraction: data.priority === 'urgent',
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async (clientList) => {
      const requested = event.notification.data?.url || '/student';
      const target = new URL(requested, self.location.origin);
      const url = target.origin === self.location.origin ? target.href : `${self.location.origin}/student`;
      for (const client of clientList) {
        if ('navigate' in client && client.url !== url) await client.navigate(url);
        if ('focus' in client) return client.focus();
      }
      if (self.clients.openWindow) return self.clients.openWindow(url);
    })
  );
});
