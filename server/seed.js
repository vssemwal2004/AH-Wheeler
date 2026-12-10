// First run: build the database from the site's built-in content, and import every
// image the site already uses into the media library (compressed to WebP), so the
// admin sees all of them and can replace any one.

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defaultContent, DEFAULT_MILESTONES, DEFAULT_CHRONICLES, SECTIONS, limitsFor } from '../shared/schema.js';
import { storeUpload } from './media.js';

const PUBLIC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../public');

export async function seed() {
  const db = {
    version: 1,
    settings: { videoMaxMB: Number(process.env.VIDEO_MAX_MB) || 50 },
    limits: {},          // per-section overrides set in Settings
    content: defaultContent(),
    milestones: structuredClone(DEFAULT_MILESTONES),
    chronicles: structuredClone(DEFAULT_CHRONICLES),
    news: [],            // no coverage invented; the admin adds real stories
    submissions: [],
    media: [],
  };

  const imported = new Map(); // src → media record, so a shared photo is stored once
  async function importImage(image, section) {
    if (!image?.src?.startsWith('images/')) return image;
    if (!imported.has(image.src)) {
      const buffer = await fs.readFile(path.join(PUBLIC, image.src));
      const limits = limitsFor(SECTIONS[section], { targetKB: 320, maxWidth: 1800 });
      const record = await storeUpload(
        { buffer, size: buffer.length, originalname: path.basename(image.src), mimetype: 'image/jpeg' },
        { limits, videoMaxMB: db.settings.videoMaxMB },
      );
      record.alt = image.alt || image.caption || '';
      record.folder = 'archive';
      db.media.push(record);
      imported.set(image.src, record);
    }
    const m = imported.get(image.src);
    return { ...image, src: m.url, mediaId: m.id };
  }

  for (const [id, c] of Object.entries(db.content)) {
    for (const [key, v] of Object.entries(c.images)) {
      c.images[key] = Array.isArray(v) ? await Promise.all(v.map((i) => importImage(i, id))) : await importImage(v, id);
    }
  }
  for (const m of db.milestones) m.image = await importImage(m.image, 'home.history');
  for (const ch of db.chronicles) ch.media = await Promise.all(ch.media.map((i) => importImage(i, 'home.history')));

  const kb = db.media.reduce((s, m) => s + m.bytes, 0) / 1024;
  console.log(`[seed] imported ${db.media.length} images (${kb.toFixed(0)} KB total)`);
  return db;
}
