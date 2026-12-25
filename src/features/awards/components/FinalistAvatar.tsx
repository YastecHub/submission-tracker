import { useState } from 'react';
import { avatarLook } from '../model/awards';
import { headshotFor } from '../model/builtInHeadshots';

const BACKDROPS = [['#7c3aed', '#3b0f7a'], ['#f59e0b', '#9a3412'], ['#10b981', '#065f46'], ['#0ea5e9', '#1e3a8a'], ['#ec4899', '#831843'], ['#f43f5e', '#7f1d1d'], ['#14b8a6', '#134e4a'], ['#6366f1', '#312e81']];
const SKIN = ['#8d5524', '#6f4320', '#a9713f', '#5a3418'];
const HAIR = '#1c1210';

/** The person's headshot. Without one: a cartoon, always the same for the same person, that doesn't read as male or female. */
export default function FinalistAvatar({ name, photoUrl, className = '' }: { name: string; photoUrl?: string | null; className?: string }) {
  const [brokenUrl, setBrokenUrl] = useState<string | null>(null);
  const url = headshotFor({ name, photoUrl });
  if (url && url !== brokenUrl) return <img src={url} alt="" decoding="async" className={`object-cover bg-white/10 ${className}`} onError={() => setBrokenUrl(url)} />;
  const look = avatarLook(name);
  const [light, dark] = BACKDROPS[look.backdrop % BACKDROPS.length];
  const skin = SKIN[look.skin % SKIN.length];
  const id = `avatar-${look.backdrop % BACKDROPS.length}`;
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" className={className}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={light} /><stop offset="1" stopColor={dark} /></linearGradient>
      </defs>
      <rect width="100" height="100" fill={`url(#${id})`} />
      <circle cx="50" cy="46" r="34" fill="#fff" opacity=".1" />
      {look.style === 1 && <circle cx="50" cy="38" r="25" fill={HAIR} />}
      <path d="M14 102c0-20 15-29 36-29s36 9 36 29z" fill="#fafafa" />
      <path d="M41 60h18v13a9 7 0 0 1-18 0z" fill={skin} />
      <path d="M41 66q9 7 18 0v3q-9 6-18 0z" fill="#000" opacity=".18" />
      <circle cx="31" cy="47" r="4.5" fill={skin} /><circle cx="69" cy="47" r="4.5" fill={skin} />
      <path d="M31 42a19 19 0 0 1 38 0v7a19 20 0 0 1-38 0z" fill={skin} />
      {look.style !== 1 && <path d="M30 43a20 21 0 0 1 40 0q-5-9-20-9t-20 9z" fill={HAIR} />}
      {look.style === 1 && <path d="M31 40q19-11 38 0a19 19 0 0 0-38 0z" fill={HAIR} />}
      <circle cx="42.5" cy="47" r="2.3" fill={HAIR} /><circle cx="57.5" cy="47" r="2.3" fill={HAIR} />
      <path d="M43 56q7 6.5 14 0" fill="none" stroke={HAIR} strokeWidth="2.2" strokeLinecap="round" />
      {look.style === 0 && <g fill="none" stroke="#fde68a" strokeWidth="2.2"><circle cx="42" cy="47" r="6.5" /><circle cx="58" cy="47" r="6.5" /><path d="M48.5 46q1.5-1 3 0" /></g>}
      {look.style === 2 && <g><path d="M29 47a21 23 0 0 1 42 0" fill="none" stroke="#fafafa" strokeWidth="4" /><rect x="25" y="42" width="8" height="14" rx="4" fill="#fafafa" /><rect x="67" y="42" width="8" height="14" rx="4" fill="#fafafa" /></g>}
      {look.style === 3 && <g><path d="M29 40a21 21 0 0 1 42 0z" fill="#fafafa" /><rect x="27" y="35.5" width="46" height="7.5" rx="3.7" fill="#e4e4e7" /><circle cx="50" cy="18.5" r="4" fill="#e4e4e7" /></g>}
      {look.style === 4 && <g><path d="M33 30v8q17-7 34 0v-8z" fill="#18181b" /><path d="M50 15 82 27 50 39 18 27z" fill="#27272a" /><path d="M50 27 76 30v11" fill="none" stroke="#fbbf24" strokeWidth="2" /><circle cx="76" cy="43" r="2.8" fill="#fbbf24" /></g>}
    </svg>
  );
}
