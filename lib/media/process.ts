import 'server-only';
import { createHash, randomUUID } from 'node:crypto';
import { fileTypeFromBuffer } from 'file-type';
import sharp from 'sharp';

export const MAX_BYTES = 10 * 1024 * 1024;
export const MAX_PIXELS = 40_000_000;
const ALLOWED = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/avif']);

export class UploadRejected extends Error {}

/**
 * Validates an upload by its actual bytes (never the filename or the browser-declared type),
 * then re-encodes it to WebP. Re-encoding drops EXIF/GPS metadata and any embedded payloads.
 */
export async function processImage(file: File) {
  if (!(file instanceof File) || file.size === 0) throw new UploadRejected('Choose an image to upload.');
  if (file.size > MAX_BYTES) throw new UploadRejected('The image is larger than 10 MB.');
  const buf = Buffer.from(await file.arrayBuffer());
  const type = await fileTypeFromBuffer(buf);
  if (!type || !ALLOWED.has(type.mime)) throw new UploadRejected('Only JPEG, PNG, WebP or AVIF photographs can be uploaded.');
  let img;
  try {
    img = sharp(buf, { limitInputPixels: MAX_PIXELS, failOn: 'error' });
    const meta = await img.metadata();
    if (!meta.width || !meta.height) throw new UploadRejected('The image could not be read.');
  } catch (e) {
    if (e instanceof UploadRejected) throw e;
    throw new UploadRejected('The image could not be read, or is larger than 40 megapixels.');
  }
  const { data, info } = await img.rotate().resize({ width: 2000, height: 2000, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 82 }).toBuffer({ resolveWithObject: true });
  const id = randomUUID();
  return {
    id,
    key: `${id}/${info.width}.webp`,
    body: data,
    width: info.width,
    height: info.height,
    bytes: data.length,
    sha256: createHash('sha256').update(buf).digest('hex'),
  };
}
