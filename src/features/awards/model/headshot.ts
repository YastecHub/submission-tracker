import { canvasToJpeg, decodeImage, fitWithin, whiteCanvas } from '../../payments/model/receiptFile';

const MAX_SIDE = 1200;

/** Shrinks a camera photo so it uploads quickly. The server crops it around the face. */
export async function prepareHeadshot(file: File): Promise<File> {
  const decoded = await decodeImage(file);
  try {
    const { width, height } = fitWithin(decoded.width, decoded.height, MAX_SIDE);
    const { canvas, context } = whiteCanvas(width, height);
    context.drawImage(decoded.source, 0, 0, width, height);
    return new File([await canvasToJpeg(canvas)], 'headshot.jpg', { type: 'image/jpeg' });
  } finally {
    decoded.close();
  }
}
