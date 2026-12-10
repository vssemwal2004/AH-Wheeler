// A small JSON document store: the whole site's content lives in storage/db.json.
// Writes go through one queue and are atomic (write temp file, then rename),
// so two admin saves can never interleave or leave a half-written file.

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
export const STORAGE = path.resolve(process.env.STORAGE_DIR || path.join(here, 'storage'));
export const UPLOADS = path.join(STORAGE, 'uploads');   // public: served at /uploads
export const PRIVATE = path.join(STORAGE, 'private');   // submissions awaiting review: admin only
const DB_FILE = path.join(STORAGE, 'db.json');

let db = null;
let queue = Promise.resolve();

export async function openStore(seed) {
  await fs.mkdir(UPLOADS, { recursive: true });
  await fs.mkdir(PRIVATE, { recursive: true });
  try {
    db = JSON.parse(await fs.readFile(DB_FILE, 'utf8'));
  } catch (err) {
    if (err.code !== 'ENOENT') throw err; // a corrupt db must not be silently replaced
    console.log('[store] no database yet, seeding from the site defaults…');
    db = await seed();
    await persist();
  }
  return db;
}

export const read = () => db;

async function persist() {
  const tmp = `${DB_FILE}.${process.pid}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(db, null, 1));
  await fs.rename(tmp, DB_FILE);
}

// Run fn(db) on its own turn, then save. A failing fn saves nothing and rejects.
export function update(fn) {
  const run = queue.then(async () => {
    const snapshot = structuredClone(db);
    try {
      const result = await fn(db);
      await persist();
      return result;
    } catch (err) {
      db = snapshot;
      throw err;
    }
  });
  queue = run.catch(() => {});
  return run;
}
