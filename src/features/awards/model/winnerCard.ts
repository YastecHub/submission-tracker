import lightFont from '../assets/outfit-300.woff2?url';
import boldFont from '../assets/outfit-700.woff2?url';
import { messageFor } from './awardMessages';
import { joinNames } from './awards';
import { cutoutFor, headshotFor } from './builtInHeadshots';
import type { Finalist } from './types';

/** The size of a WhatsApp status or Instagram story. */
const WIDTH = 1080;
const HEIGHT = 1920;
const CENTRE = WIDTH / 2;
const IVORY = '#fdfbf5';
const RING = { y: 908, radius: 335 };
const light = (size: number) => `300 ${size}px "Nexium Award", Inter, system-ui, sans-serif`;
const bold = (size: number) => `700 ${size}px "Nexium Award", Inter, system-ui, sans-serif`;

type Context = CanvasRenderingContext2D;
type Picture = HTMLImageElement | HTMLCanvasElement;
/** A winner with their pictures. Two or more when an award is tied. */
interface Star { winner: Finalist; cutout: Picture | null; photo: Picture | null }
/** The winner picks: their category's colour with a black and white photo, or black and gold with a full-colour one. */
export type CardStyle = 'colour' | 'gold';
interface Theme { night: string; deep: string; bright: string; accent: string }
/** Each section of the awards has its own colour. */
const THEMES: Record<string, Theme> = {
  'Fashion, Looks & Style': { night: '#1a0210', deep: '#6d0a43', bright: '#e0217f', accent: '#ffd43b' },
  'Social & Personality': { night: '#1c0a02', deep: '#7a2a05', bright: '#f2660f', accent: '#ffe066' },
  'Class Personalities': { night: '#0e0420', deep: '#43128f', bright: '#8b3dff', accent: '#ffd43b' },
  'Most Likely To...': { night: '#010d1c', deep: '#04407a', bright: '#0c8ce9', accent: '#ffd43b' },
  'Pharmacy & Academics': { night: '#01120c', deep: '#04573c', bright: '#0fae78', accent: '#ffd43b' },
  'Special Recognition': { night: '#1a0305', deep: '#7a0d18', bright: '#e02a3c', accent: '#ffd43b' },
};
const ANY_SECTION = THEMES['Class Personalities'];

let fonts: Promise<unknown> | undefined;
/** Loaded only when a card is made. Without them the card uses the app's own font. */
function loadFonts(): Promise<unknown> {
  fonts ??= Promise.all([[lightFont, '300'], [boldFont, '700']].map(async ([url, weight]) => {
    document.fonts.add(await new FontFace('Nexium Award', `url(${url})`, { weight }).load());
  })).catch(() => { fonts = undefined; });
  return fonts;
}

async function loadImage(url: string | null): Promise<HTMLImageElement | null> {
  if (!url) return null;
  const image = new Image();
  image.crossOrigin = 'anonymous';
  image.src = url;
  try { await image.decode(); return image; } catch { return null; }
}

/** A crisp black and white copy. */
function blackAndWhite(image: HTMLImageElement | null): Picture | null {
  if (!image) return null;
  const copy = document.createElement('canvas');
  copy.width = image.naturalWidth;
  copy.height = image.naturalHeight;
  const context = copy.getContext('2d')!;
  context.drawImage(image, 0, 0);
  const pixels = context.getImageData(0, 0, copy.width, copy.height);
  const { data } = pixels;
  for (let index = 0; index < data.length; index += 4) {
    const shade = (data[index] * 0.299 + data[index + 1] * 0.587 + data[index + 2] * 0.114) / 255;
    const crisp = (shade + 0.09 * Math.sin((shade - 0.5) * 2 * Math.PI)) * 255;
    data[index] = data[index + 1] = data[index + 2] = crisp;
  }
  context.putImageData(pixels, 0, 0);
  return copy;
}

/** Fills a box with a photo, keeping its middle. */
function cover(context: Context, photo: Picture, x: number, y: number, width: number, height: number) {
  const scale = Math.max(width / photo.width, height / photo.height);
  context.drawImage(photo, x - (photo.width * scale - width) / 2, y - (photo.height * scale - height) * 0.35, photo.width * scale, photo.height * scale);
}

function lines(context: Context, text: string, width: number): string[] {
  const out: string[] = [];
  for (const word of text.split(' ')) {
    const next = out.length ? `${out[out.length - 1]} ${word}` : word;
    if (out.length && context.measureText(next).width <= width) out[out.length - 1] = next;
    else out.push(word);
  }
  return out;
}

/** The same number of lines, but of similar length, so no word is left alone at the end. */
function balanced(context: Context, text: string, width: number): string[] {
  let best = lines(context, text, width);
  for (let narrower = width - 20; narrower > width / 3; narrower -= 20) {
    const next = lines(context, text, narrower);
    if (next.length > best.length || next.some((line) => context.measureText(line).width > narrower)) break;
    best = next;
  }
  return best;
}

/** The largest size at which the text fits the box. */
function fit(context: Context, text: string, font: (size: number) => string, from: number, to: number, width: number, height: number, spacing: number) {
  for (let size = from; ; size -= 4) {
    context.font = font(size);
    const wrapped = balanced(context, text, width);
    if (size <= to || (wrapped.length * size * spacing <= height && wrapped.every((line) => context.measureText(line).width <= width))) return { size, wrapped };
  }
}

/** "Most Likely to Become a Politician" is said as a small "Most likely to" and a big "Become a Politician". */
export function splitTitle(title: string): { lead: string; main: string; tail: string } {
  const [, lead = '', rest = title] = /^(Most Likely to(?: Be(?:come)?(?: an?| the)?)?|Most)\s+(.+)$/i.exec(title) ?? [];
  const [, main = rest, tail = ''] = /^(.+?)\s+(?:\((Male|Female)\)|(Male|Female|Person in Class))$/i.exec(rest)?.filter((part) => part !== undefined) ?? [];
  return { lead, main, tail };
}

function circle(context: Context, x: number, y: number, radius: number) {
  context.beginPath();
  context.arc(x, y, radius, 0, Math.PI * 2);
}

function background(context: Context, theme: Theme) {
  context.fillStyle = theme.night;
  context.fillRect(0, 0, WIDTH, HEIGHT);
  const glow = context.createRadialGradient(CENTRE, 860, 80, CENTRE, 860, 1050);
  glow.addColorStop(0, theme.deep);
  glow.addColorStop(0.55, `${theme.deep}99`);
  glow.addColorStop(1, `${theme.deep}00`);
  context.fillStyle = glow;
  context.fillRect(0, 0, WIDTH, HEIGHT);
}

/** Awards-night lighting: beams, flowing lines and gold dust, meeting at the ring. */
function lights(context: Context, theme: Theme, tied: boolean) {
  context.save();
  context.globalCompositeOperation = 'lighter';
  // Soft beams across the stage.
  for (const [x, y, turn, width, colour, strength] of [
    [120, 260, -38, 210, theme.bright, 0.5], [330, 60, -38, 60, theme.accent, 0.3], [960, 420, -38, 150, theme.bright, 0.42],
    [1040, 1250, -38, 240, theme.bright, 0.4], [820, 1500, -38, 44, theme.accent, 0.28], [60, 1330, -38, 120, theme.accent, 0.16],
  ] as Array<[number, number, number, number, string, number]>) {
    context.save();
    context.translate(x, y);
    context.rotate((turn * Math.PI) / 180);
    context.scale(1, width / 620);
    const beam = context.createRadialGradient(0, 0, 0, 0, 0, 620);
    beam.addColorStop(0, colour);
    beam.addColorStop(1, `${colour}00`);
    context.globalAlpha = strength;
    context.fillStyle = beam;
    context.fillRect(-620, -620, 1240, 1240);
    context.restore();
  }
  // The ring lights up what is around it.
  const halo = context.createRadialGradient(CENTRE, RING.y, tied ? 0 : RING.radius, CENTRE, RING.y, RING.radius + 230);
  halo.addColorStop(0, tied ? `${theme.bright}99` : `${theme.accent}a6`);
  halo.addColorStop(0.3, `${theme.bright}80`);
  halo.addColorStop(1, `${theme.bright}00`);
  context.fillStyle = halo;
  context.fillRect(0, 0, WIDTH, HEIGHT);
  // Flowing lines on both sides.
  context.lineWidth = 1.6;
  for (const side of [1, -1]) {
    context.save();
    context.translate(CENTRE, 0);
    context.scale(side, 1);
    for (let index = 0; index < 22; index++) {
      const spread = index / 21;
      const line = context.createLinearGradient(0, 560, 0, 1800);
      line.addColorStop(0, `${theme.accent}00`);
      line.addColorStop(0.35, `${theme.accent}c0`);
      line.addColorStop(1, `${theme.bright}30`);
      context.strokeStyle = line;
      context.globalAlpha = 0.25 + 0.6 * spread;
      context.beginPath();
      context.moveTo(560, 560 + spread * 150);
      context.bezierCurveTo(400 + spread * 60, 820 + spread * 120, 470 - spread * 110, 1180, 330 + spread * 160, 1420);
      context.bezierCurveTo(250 + spread * 260, 1580, 420 + spread * 60, 1740, 560, 1700 + spread * 130);
      context.stroke();
    }
    context.restore();
  }
  // Gold dust, in the same places on every card.
  let seed = 31;
  const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let index = 0; index < 190; index++) {
    const angle = random() * Math.PI * 2;
    const distance = RING.radius + 40 + random() ** 1.6 * 720;
    const size = 0.8 + random() ** 4 * 5;
    context.globalAlpha = 0.25 + random() * 0.7;
    context.fillStyle = random() > 0.3 ? theme.accent : '#ffffff';
    context.shadowColor = theme.accent;
    context.shadowBlur = size > 2.5 ? 16 : 0;
    const [x, y] = [CENTRE + Math.cos(angle) * distance, RING.y + Math.sin(angle) * distance * 1.25];
    // Kept off the words.
    if (x > 60 && x < WIDTH - 60 && (y > 1330 || y < 470)) continue;
    circle(context, x, y, size);
    context.fill();
  }
  context.restore();
}

/** Fine film grain, so the dark areas look printed and not flat. */
function grain(context: Context) {
  const tile = document.createElement('canvas');
  tile.width = tile.height = 220;
  const target = tile.getContext('2d')!;
  const pixels = target.createImageData(220, 220);
  for (let index = 0; index < pixels.data.length; index += 4) {
    const shade = Math.random() * 255;
    pixels.data.set([shade, shade, shade, 20], index);
  }
  target.putImageData(pixels, 0, 0);
  context.save();
  context.globalCompositeOperation = 'overlay';
  context.fillStyle = context.createPattern(tile, 'repeat')!;
  context.fillRect(0, 0, WIDTH, HEIGHT);
  context.restore();
}

/** A woven strip made of the N in Nexium. */
function pattern(context: Context, theme: Theme, y: number) {
  const size = 90;
  const colours = [theme.bright, theme.accent, '#fdfbf5'];
  context.fillStyle = theme.deep;
  context.fillRect(0, y, WIDTH, size);
  for (let index = 0; index < WIDTH / size; index++) {
    const x = index * size;
    context.fillStyle = colours[index % 3];
    const flip = index % 2 === 1;
    const corner = (across: number, down: number): [number, number] => [x + (flip ? size - across : across), y + down];
    for (const shape of [[[0, 0], [0, 90], [22, 90], [22, 44]], [[0, 0], [28, 0], [90, 90], [62, 90]], [[90, 90], [90, 0], [68, 0], [68, 46]]]) {
      context.beginPath();
      shape.forEach(([across, down], point) => { const at = corner(across, down); if (point) context.lineTo(...at); else context.moveTo(...at); });
      context.fill();
    }
  }
}

function goldRing(context: Context, from: number, to: number) {
  const { y, radius } = RING;
  const layers: Array<[number, number, string[]]> = [
    [radius + 22, 46, ['#7a4a0c', '#f7d774', '#a8690f', '#fff1b8', '#8f560c', '#f2c14e', '#7a4a0c']],
    [radius + 24, 18, ['#fff6cf', '#d99a22', '#fff1b8', '#b87412', '#ffe9a3', '#c98a1b', '#fff6cf']],
    [radius + 2, 6, ['#5c3606', '#c98a1b', '#5c3606', '#ffe08a', '#5c3606', '#c98a1b', '#5c3606']],
  ];
  for (const [at, width, stops] of layers) {
    const shine = context.createConicGradient ? context.createConicGradient(-0.9, CENTRE, y) : context.createLinearGradient(CENTRE - at, y - at, CENTRE + at, y + at);
    stops.forEach((stop, index) => shine.addColorStop(index / (stops.length - 1), stop));
    context.strokeStyle = shine;
    context.lineWidth = width;
    context.beginPath();
    context.arc(CENTRE, y, at, from, to);
    context.stroke();
  }
}

/** Words running all the way round the ring. */
function roundText(context: Context, text: string, radius: number, size: number) {
  context.font = light(size);
  const widths = [...text].map((letter) => context.measureText(letter).width);
  const gap = (Math.PI * 2 * radius - widths.reduce((sum, width) => sum + width, 0)) / widths.length;
  let angle = Math.PI;
  [...text].forEach((letter, index) => {
    const step = (widths[index] + gap) / radius;
    context.save();
    context.translate(CENTRE, RING.y);
    context.rotate(angle + step / 2);
    context.fillText(letter, 0, -radius);
    context.restore();
    angle += step;
  });
}

function initials(name: string): string {
  const words = name.split(' ');
  return `${words[0][0]}${words.length > 1 ? words[words.length - 1][0] : ''}`.toUpperCase();
}

function person(context: Context, theme: Theme, { winner, cutout, photo }: Star) {
  const { y, radius } = RING;
  const disc = context.createLinearGradient(CENTRE, y - radius, CENTRE, y + radius);
  disc.addColorStop(0, theme.bright);
  disc.addColorStop(1, theme.deep);
  circle(context, CENTRE, y, radius);
  context.fillStyle = disc;
  context.fill();
  context.save();
  circle(context, CENTRE, y, radius);
  context.clip();
  context.fillStyle = 'rgba(255, 255, 255, 0.1)';
  circle(context, CENTRE, y + 20, radius * 0.72);
  context.fill();
  if (!cutout && photo) cover(context, photo, CENTRE - radius, y - radius, radius * 2, radius * 2);
  context.restore();
  goldRing(context, 0, Math.PI * 2);
  if (cutout) {
    context.save();
    context.beginPath();
    context.arc(CENTRE, y, radius, 0, Math.PI * 2);
    // Only the head and hair come out over the top of the ring.
    context.ellipse(CENTRE, y - 170, radius * 0.86, 400, 0, 0, Math.PI * 2);
    context.clip();
    context.beginPath();
    context.rect(0, 0, WIDTH, y);
    context.arc(CENTRE, y, radius, 0, Math.PI);
    context.clip();
    context.shadowColor = 'rgba(0, 0, 0, 0.45)';
    context.shadowBlur = 40;
    context.drawImage(cutout, CENTRE - cutout.width / 2, y - 505);
    context.restore();
  } else if (!photo) {
    context.fillStyle = IVORY;
    context.font = bold(300);
    context.fillText(initials(winner.name), CENTRE, y + 105);
  }
  context.save();
  circle(context, CENTRE, y, radius);
  context.clip();
  const shade = context.createLinearGradient(0, y + radius * 0.25, 0, y + radius);
  shade.addColorStop(0, `${theme.night}00`);
  shade.addColorStop(1, `${theme.night}e6`);
  context.fillStyle = shade;
  context.fillRect(0, y, WIDTH, radius);
  context.restore();
  if (cutout) goldRing(context, 0.03, Math.PI - 0.03);
}

function masthead(context: Context) {
  context.fillStyle = IVORY;
  context.font = bold(34);
  context.textAlign = 'left';
  context.fillText('Class Nexium End of Year Award', 70, 96);
  context.textAlign = 'right';
  context.fillText('2026', WIDTH - 70, 96);
  context.textAlign = 'center';
}

/** The award, as big as it can be above the winner's head. */
function awardTitle(context: Context, title: string, bottom: number, fill: string | CanvasGradient) {
  const { lead, main, tail } = splitTitle(title);
  const top = 126;
  const room = bottom - top - [lead, tail].filter(Boolean).length * 60;
  const { size, wrapped } = fit(context, main, bold, 190, 50, 940, room, 0.94);
  let y = top + (room - wrapped.length * size * 0.94) / 2;
  context.fillStyle = IVORY;
  context.font = light(50);
  if (lead) { y += 46; context.fillText(lead, CENTRE, y); y += 14; }
  context.fillStyle = fill;
  context.font = bold(size);
  for (const line of wrapped) { context.fillText(line, CENTRE, y + size * 0.8); y += size * 0.94; }
  context.fillStyle = IVORY;
  context.font = light(50);
  if (tail) context.fillText(tail, CENTRE, y + 46);
}

/** One winner's name on up to two lines; when tied, a line each. */
function nameLines(context: Context, stars: Star[]): { size: number; wrapped: string[] } {
  if (stars.length === 1) return fit(context, stars[0].winner.name, bold, 120, 58, 950, 200, 1);
  const wrapped = stars.map(({ winner }, index) => (index === stars.length - 1 ? `& ${winner.name}` : winner.name));
  context.font = bold(100);
  const widest = Math.max(...wrapped.map((line) => context.measureText(line).width));
  return { size: Math.min(92, (100 * 950) / widest, 200 / stars.length), wrapped };
}

function nameAndMessage(context: Context, title: string, stars: Star[], nameFill: string, signFill: string | CanvasGradient) {
  const name = nameLines(context, stars);
  context.save();
  context.shadowColor = 'rgba(0, 0, 0, 0.5)';
  context.shadowBlur = 24;
  context.fillStyle = nameFill;
  context.font = bold(name.size);
  let y = 1458 - (name.wrapped.length * name.size) / 2 + name.size * 0.82;
  for (const line of name.wrapped) { context.fillText(line, CENTRE, y); y += name.size; }
  context.restore();
  const message = fit(context, messageFor(title), light, 40, 34, 880, 165, 1.35);
  context.fillStyle = IVORY;
  context.font = light(message.size);
  y = 1618;
  for (const line of message.wrapped) { context.fillText(line, CENTRE, y); y += message.size * 1.35; }
  context.fillStyle = signFill;
  context.font = bold(34);
  context.fillText('With love, Class Nexium', CENTRE, 1788);
}

/** Option A: the winner breaks out of a gold ring, in the colour of their award's section. */
function colourCard(context: Context, section: string, title: string, stars: Star[]) {
  const theme = THEMES[section] ?? ANY_SECTION;
  background(context, theme);
  lights(context, theme, stars.length > 1);
  if (stars.length === 1) {
    context.fillStyle = 'rgba(255, 255, 255, 0.72)';
    roundText(context, 'CLASS NEXIUM  ✦  CHOSEN BY YOUR CLASSMATES  ✦  '.repeat(2), RING.radius + 74, 30);
    person(context, theme, stars[0]);
  } else {
    // A smaller ring each, side by side. Two are linked.
    const width = stars.length === 2 ? 480 : 1030 / stars.length;
    const scale = stars.length === 2 ? 0.7 : (width / 2 - 14) / (RING.radius + 45);
    stars.forEach((star, index) => {
      context.save();
      context.translate(CENTRE + (index - (stars.length - 1) / 2) * width, RING.y + 10);
      context.scale(scale, scale);
      context.translate(-CENTRE, -RING.y);
      person(context, theme, star);
      context.restore();
    });
  }
  awardTitle(context, title, 418, IVORY);
  nameAndMessage(context, title, stars, theme.accent, IVORY);
  grain(context);
  pattern(context, theme, HEIGHT - 90);
}

function goldText(context: Context, left: number, right: number): CanvasGradient {
  const shine = context.createLinearGradient(left, 0, right, 0);
  ['#c9851a', '#ffe28a', '#f4b63a', '#fff0b3', '#d9962a'].forEach((colour, index) => shine.addColorStop(index / 4, colour));
  return shine;
}

function flare(context: Context, x: number, y: number, radius: number, colour: string, strength: number, squash = 1) {
  context.save();
  context.globalCompositeOperation = 'lighter';
  context.globalAlpha = strength;
  context.translate(x, y);
  context.scale(1, squash);
  const shine = context.createRadialGradient(0, 0, 0, 0, 0, radius);
  shine.addColorStop(0, colour);
  shine.addColorStop(1, `${colour}00`);
  context.fillStyle = shine;
  context.fillRect(-radius, -radius, radius * 2, radius * 2);
  context.restore();
}

/** Option B: black and gold, with the winner in full colour standing out of a gold frame. */
function goldCard(context: Context, title: string, stars: Star[]) {
  const back = context.createLinearGradient(0, 0, 0, HEIGHT);
  ([[0, '#120701'], [0.28, '#2b1303'], [0.5, '#0c0501'], [0.72, '#050302'], [1, '#050302']] as const).forEach(([at, colour]) => back.addColorStop(at, colour));
  context.fillStyle = back;
  context.fillRect(0, 0, WIDTH, HEIGHT);
  flare(context, CENTRE, 720, 820, '#8a430a', 0.35);
  flare(context, 0, 0, 420, '#f2a53a', 0.25);
  flare(context, WIDTH, 0, 420, '#f2a53a', 0.25);

  const { x, y, width, height, radius } = { x: 110, y: 560, width: 860, height: 760, radius: 72 };
  const frame = () => { context.beginPath(); context.roundRect(x, y, width, height, radius); };
  const wall = context.createRadialGradient(CENTRE, y + 300, 40, CENTRE, y + 300, 640);
  wall.addColorStop(0, '#e0a04a');
  wall.addColorStop(0.45, '#8f4d12');
  wall.addColorStop(1, '#2b1204');
  context.save();
  context.shadowColor = '#f2a53a99';
  context.shadowBlur = 70;
  context.fillStyle = wall;
  frame();
  context.fill();
  context.restore();
  context.strokeStyle = goldText(context, x, x + width);
  context.lineWidth = 4;
  context.beginPath();
  context.roundRect(x - 22, y - 22, width + 44, height + 44, radius + 20);
  context.stroke();
  // When tied, everyone shares the frame: photos with a background get a column each, cut-outs stand together.
  const column = width / stars.length;
  // Two people without backgrounds stand shoulder to shoulder.
  const pair = stars.length === 2 && stars.every((star) => star.cutout);
  const middle = (index: number) => (pair ? CENTRE + (index ? 190 : -190) : x + column * (index + 0.5));
  stars.forEach(({ winner, cutout, photo }, index) => {
    if (cutout) return;
    context.save();
    frame();
    context.clip();
    if (photo) {
      context.beginPath();
      context.rect(x + column * index, y, column, height);
      context.clip();
      cover(context, photo, x + column * index, y, column, height);
    } else {
      context.fillStyle = '#2a1303';
      const size = Math.min(330, column * 0.5);
      context.font = bold(size);
      context.fillText(initials(winner.name), middle(index), y + height / 2 + size * 0.35);
    }
    context.restore();
  });
  const scale = stars.length === 1 ? 1.16 : pair ? 1.04 : 1.8 / (stars.length + 0.1);
  stars.forEach(({ cutout }, index) => {
    if (!cutout) return;
    context.save();
    // Square at the top so the head can come out over the frame, rounded at the bottom.
    context.beginPath();
    context.roundRect(x, 300, width, y + height - 300, [0, 0, radius, radius]);
    context.clip();
    context.shadowColor = 'rgba(0, 0, 0, 0.5)';
    context.shadowBlur = 46;
    context.drawImage(cutout, middle(index) - (cutout.width * scale) / 2, y + height - 763 * scale, cutout.width * scale, cutout.height * scale);
    context.restore();
  });
  context.save();
  frame();
  context.clip();
  const shade = context.createLinearGradient(0, y + height * 0.62, 0, y + height);
  shade.addColorStop(0, '#05030200');
  shade.addColorStop(1, '#050302e0');
  context.fillStyle = shade;
  context.fillRect(x, y, width, height);
  context.restore();

  awardTitle(context, title, 440, goldText(context, 160, 920));
  nameAndMessage(context, title, stars, '#ffffff', goldText(context, 340, 740));
  flare(context, CENTRE, 1850, 620, '#f2a53a', 0.8, 0.11);
  flare(context, CENTRE, 1850, 420, '#fff0b3', 1, 0.012);
  grain(context);
}

/** Draws the story for one award, in the style the winner picked. */
export async function drawWinnerCard(style: CardStyle, section: string, title: string, winners: Finalist[]): Promise<File> {
  const shade = style === 'colour' ? blackAndWhite : (image: HTMLImageElement | null) => image;
  const [stars] = await Promise.all([
    Promise.all(winners.map(async (winner): Promise<Star> => {
      const [cutout, photo] = await Promise.all([loadImage(cutoutFor(winner)), loadImage(headshotFor(winner)?.replace('w_480,h_480', 'w_860,h_860') ?? null)]);
      return { winner, cutout: shade(cutout), photo: shade(photo) };
    })),
    loadFonts(),
  ]);
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const context = canvas.getContext('2d')!;
  context.textAlign = 'center';
  if (style === 'gold') goldCard(context, title, stars);
  else colourCard(context, section, title, stars);
  masthead(context);
  const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob((made) => (made ? resolve(made) : reject(new Error('No picture'))), 'image/jpeg', 0.93));
  return new File([blob], 'class-nexium-award.jpg', { type: 'image/jpeg' });
}

/** Text to post with the picture. */
export function winnerCaption(title: string, winners: Finalist[]): string {
  return `${title}: ${joinNames(winners.map((winner) => winner.name))} 🏆\n\n${messageFor(title)}\n\nWith love, Class Nexium 💜\nClass Nexium End of Year Award 2026`;
}
