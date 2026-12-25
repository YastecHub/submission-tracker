/**
 * Gets a receipt ready to upload on the student's phone:
 * - big camera photos are shrunk (most uploads become a few hundred KB),
 * - PDFs from bank apps become a picture of their first page,
 * - iPhone HEIC photos become JPEG when the browser can open them.
 */
export const RECEIPT_UPLOAD_MAX_BYTES = 10 * 1024 * 1024;
export const RECEIPT_MAX_SIDE = 2000;
const KEEP_AS_IS_BYTES = 1.5 * 1024 * 1024;
const KEEP_AS_IS_SIDE = 2400;
const JPEG_QUALITY = 0.85;

export type ReceiptKind = 'pdf' | 'heic' | 'image' | 'unsupported';

export class ReceiptFileError extends Error {}

const extension = (name: string) => name.toLowerCase().split('.').pop() ?? '';

/** What the student picked, from its type or (when the phone sends no type) its name. */
export function receiptKind(file: { name: string; type: string }): ReceiptKind {
  const type = (file.type || '').toLowerCase();
  const ext = extension(file.name || '');
  if (type === 'application/pdf' || ext === 'pdf') return 'pdf';
  if (type === 'image/heic' || type === 'image/heif' || ext === 'heic' || ext === 'heif') return 'heic';
  if (type.startsWith('image/') || ['jpg', 'jpeg', 'png', 'webp', 'gif'].includes(ext)) return 'image';
  return 'unsupported';
}

/** Size that fits inside maxSide × maxSide, keeping the shape. Never enlarges. */
export function fitWithin(width: number, height: number, maxSide = RECEIPT_MAX_SIDE) {
  const scale = Math.min(1, maxSide / Math.max(width, height));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

/** A small, ordinary photo or screenshot is sent untouched so nothing is lost. */
export function canSendAsIs(file: { size: number; type: string }, width: number, height: number) {
  return ['image/jpeg', 'image/png', 'image/webp'].includes(file.type)
    && file.size <= KEEP_AS_IS_BYTES
    && Math.max(width, height) <= KEEP_AS_IS_SIDE;
}

const jpegName = (name: string) => `${(name || 'receipt').replace(/\.[^.]+$/, '') || 'receipt'}.jpg`;

export function canvasToJpeg(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Could not encode the picture'))), 'image/jpeg', JPEG_QUALITY);
  });
}

export function whiteCanvas(width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas is not available');
  context.fillStyle = '#ffffff'; // transparent screenshots must not turn black as JPEG
  context.fillRect(0, 0, width, height);
  return { canvas, context };
}

type Decoded = { source: CanvasImageSource; width: number; height: number; close: () => void };

export async function decodeImage(file: Blob): Promise<Decoded> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file);
      return { source: bitmap, width: bitmap.width, height: bitmap.height, close: () => bitmap.close() };
    } catch { /* fall back to <img>, which some browsers decode more formats with (Safari: HEIC) */ }
  }
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.decoding = 'async';
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error('Could not open the picture'));
      image.src = url;
    });
    return { source: image, width: image.naturalWidth, height: image.naturalHeight, close: () => URL.revokeObjectURL(url) };
  } catch (error) {
    URL.revokeObjectURL(url);
    throw error;
  }
}

async function shrinkImage(file: File, kind: 'image' | 'heic'): Promise<File> {
  let decoded: Decoded;
  try {
    decoded = await decodeImage(file);
  } catch {
    // Chrome can't open HEIC; the server converts it, so send it if it isn't too big.
    if (kind === 'heic' && file.size <= RECEIPT_UPLOAD_MAX_BYTES) return file;
    throw new ReceiptFileError("We couldn't open that picture. Take a screenshot of the receipt and upload the screenshot.");
  }
  try {
    if (kind === 'image' && canSendAsIs(file, decoded.width, decoded.height)) return file;
    const size = fitWithin(decoded.width, decoded.height);
    const { canvas, context } = whiteCanvas(size.width, size.height);
    context.drawImage(decoded.source, 0, 0, size.width, size.height);
    const blob = await canvasToJpeg(canvas);
    if (kind === 'image' && blob.size >= file.size && file.size <= RECEIPT_UPLOAD_MAX_BYTES && file.type !== 'image/gif') return file;
    return new File([blob], jpegName(file.name), { type: 'image/jpeg', lastModified: Date.now() });
  } finally {
    decoded.close();
  }
}

async function pdfFirstPage(file: File): Promise<File> {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const { default: workerUrl } = await import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?url');
  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
  let document;
  try {
    document = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
  } catch (error) {
    if ((error as { name?: string })?.name === 'PasswordException') {
      throw new ReceiptFileError('That PDF is locked with a password. Take a screenshot of the receipt and upload the screenshot.');
    }
    throw new ReceiptFileError("We couldn't open that PDF. Take a screenshot of the receipt and upload the screenshot.");
  }
  try {
    const page = await document.getPage(1);
    const base = page.getViewport({ scale: 1 });
    const scale = Math.min(3, RECEIPT_MAX_SIDE / Math.max(base.width, base.height));
    const viewport = page.getViewport({ scale });
    const { canvas, context } = whiteCanvas(Math.ceil(viewport.width), Math.ceil(viewport.height));
    await page.render({ canvasContext: context, viewport }).promise;
    const blob = await canvasToJpeg(canvas);
    return new File([blob], jpegName(file.name), { type: 'image/jpeg', lastModified: Date.now() });
  } finally {
    void document.destroy();
  }
}

export async function prepareReceiptFile(file: File): Promise<File> {
  const kind = receiptKind(file);
  if (kind === 'unsupported') {
    throw new ReceiptFileError('Please choose a photo, screenshot or PDF of your receipt.');
  }
  try {
    return kind === 'pdf' ? await pdfFirstPage(file) : await shrinkImage(file, kind);
  } catch (error) {
    if (error instanceof ReceiptFileError) throw error;
    throw new ReceiptFileError("We couldn't prepare that file. Take a screenshot of the receipt and upload the screenshot.");
  }
}
