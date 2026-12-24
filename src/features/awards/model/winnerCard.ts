import { joinNames } from './awards';

function lines(context: CanvasRenderingContext2D, text: string, width: number): string[] {
  const out: string[] = [];
  for (const word of text.split(' ')) {
    const next = out.length ? `${out[out.length - 1]} ${word}` : word;
    if (out.length && context.measureText(next).width <= width) out[out.length - 1] = next;
    else out.push(word);
  }
  return out;
}

/** Draws a square picture of one winner. */
async function drawCard(title: string, winners: string[]): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1080;
  const context = canvas.getContext('2d')!;
  context.fillStyle = '#09090b';
  context.fillRect(0, 0, 1080, 1080);
  context.strokeStyle = '#f59e0b';
  context.lineWidth = 6;
  context.strokeRect(48, 48, 984, 984);
  context.textAlign = 'center';
  const font = (weight: number, size: number) => `${weight} ${size}px Inter, system-ui, sans-serif`;
  context.fillStyle = '#a1a1aa';
  context.font = font(600, 34);
  context.fillText('Class Nexium Awards 2026', 540, 150);
  context.font = font(400, 150);
  context.fillText('🏆', 540, 360);
  context.fillStyle = '#f59e0b';
  context.font = font(600, 48);
  let y = 470;
  for (const line of lines(context, title, 860)) { context.fillText(line, 540, y); y += 62; }
  context.fillStyle = '#fafafa';
  const names = joinNames(winners);
  let size = 92;
  let wrapped: string[] = [];
  do { context.font = font(700, size); wrapped = lines(context, names, 880); size -= 8; }
  while (size > 40 && (wrapped.length * size * 1.25 > 960 - y - 40 || wrapped.some((line) => context.measureText(line).width > 880)));
  y += 60;
  for (const line of wrapped) { context.fillText(line, 540, y); y += (size + 8) * 1.2; }
  return new Promise((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('No picture'))), 'image/png'));
}

/** Opens the phone's share sheet (WhatsApp and others) with the card, or downloads it. */
export async function shareWinner(title: string, winners: string[]): Promise<'shared' | 'saved' | 'cancelled'> {
  const file = new File([await drawCard(title, winners)], 'nexium-award.png', { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], text: `${title}: ${joinNames(winners)} 🏆` });
      return 'shared';
    } catch (error) {
      if ((error as Error).name === 'AbortError') return 'cancelled';
    }
  }
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1_000);
  return 'saved';
}
