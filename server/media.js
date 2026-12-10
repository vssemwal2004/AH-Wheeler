// Uploads: every image is re-encoded to WebP, resized to the section's max width
// and compressed until it fits the section's target size (in KB). The original is
// not kept. Videos are stored as uploaded (no server-side transcoding).

import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import sharp from 'sharp';
import { UPLOADS, PRIVATE } from './store.js';
import { HARD_MAX_MB } from '../shared/schema.js';

const IMAGE_FORMATS = new Set(['jpeg', 'png', 'webp', 'avif', 'gif', 'tiff', 'heif']);
const VIDEO_TYPES = { 'video/mp4': '.mp4', 'video/webm': '.webm', 'video/quicktime': '.mov' };
const MB = 1024 * 1024;

export class UploadError extends Error {
  constructor(message, status = 400) { super(message); this.status = status; }
}

const newName = (ext) => `${Date.now().toString(36)}-${crypto.randomBytes(5).toString('hex')}${ext}`;
export const newId = (prefix) => `${prefix}_${crypto.randomBytes(6).toString('base64url')}`;

export const isVideo = (file) => Boolean(VIDEO_TYPES[file.mimetype]);

export async function compressImage(buffer, { maxWidth, targetKB }) {
  let meta;
  try {
    meta = await sharp(buffer, { limitInputPixels: 100e6 }).metadata();
  } catch {
    throw new UploadError('That file is not a readable image.');
  }
  if (!IMAGE_FORMATS.has(meta.format)) throw new UploadError(`Unsupported image format: ${meta.format}. Use JPG, PNG or WebP.`);

  const target = targetKB * 1024;
  let width = Math.min(maxWidth, meta.autoOrient?.width || meta.width);
  let quality = 82;
  let out;
  for (let i = 0; i < 12; i += 1) {
    out = await sharp(buffer, { limitInputPixels: 100e6 })
      .rotate()
      .resize({ width, withoutEnlargement: true })
      .webp({ quality, effort: 5, smartSubsample: true })
      .toBuffer({ resolveWithObject: true });
    if (out.data.length <= target) break;
    if (quality > 54) quality -= 7;           // first trade quality…
    else if (width > 640) width = Math.round(width * 0.85); // …then pixels
    else break;
  }
  return { data: out.data, width: out.info.width, height: out.info.height, quality };
}

// Validate size + type, compress, write to disk; returns a media record.
export async function storeUpload(file, { limits, videoMaxMB, isPrivate = false }) {
  const dir = isPrivate ? PRIVATE : UPLOADS;
  const base = { id: newId('m'), name: file.originalname.slice(0, 120), originalBytes: file.size, createdAt: new Date().toISOString() };

  if (isVideo(file)) {
    if (file.size > videoMaxMB * MB) throw new UploadError(`Video is ${(file.size / MB).toFixed(1)} MB; the limit is ${videoMaxMB} MB.`, 413);
    const fileName = newName(VIDEO_TYPES[file.mimetype]);
    await fs.writeFile(path.join(dir, fileName), file.buffer);
    return { ...base, kind: 'video', file: fileName, url: isPrivate ? null : `/uploads/${fileName}`, mime: file.mimetype, bytes: file.size };
  }

  const maxMB = Math.min(HARD_MAX_MB, limits.maxMB);
  if (file.size > maxMB * MB) throw new UploadError(`Image is ${(file.size / MB).toFixed(1)} MB; the limit here is ${maxMB} MB per image.`, 413);
  const out = await compressImage(file.buffer, limits);
  const fileName = newName('.webp');
  await fs.writeFile(path.join(dir, fileName), out.data);
  return {
    ...base, kind: 'image', file: fileName, url: isPrivate ? null : `/uploads/${fileName}`, mime: 'image/webp',
    bytes: out.data.length, width: out.width, height: out.height, quality: out.quality,
  };
}

// Move a reviewed submission file into the public uploads folder.
export async function publishPrivate(record) {
  await fs.rename(path.join(PRIVATE, record.file), path.join(UPLOADS, record.file));
  return { ...record, url: `/uploads/${record.file}`, private: false };
}

export async function removeFile(record) {
  const dir = record.url ? UPLOADS : PRIVATE;
  await fs.rm(path.join(dir, path.basename(record.file)), { force: true });
}
