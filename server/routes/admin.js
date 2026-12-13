// Admin API (master admin only). Every route here sits behind requireAdmin.

import express from 'express';
import multer from 'multer';
import { read, update, UPLOADS, PRIVATE } from '../store.js';
import { storeUpload, removeFile, publishPrivate, newId, UploadError } from '../media.js';
import { SECTIONS, COLLECTIONS, NEWS_TYPES, CHRONICLE_KINDS, CHAPTER_THEMES, limitsFor, HARD_MAX_MB } from '../../shared/schema.js';
import { Invalid, field, image, video, str, url, bool, date, slugify, cleanHtml } from '../validate.js';

const router = express.Router();
const MB = 1024 * 1024;

export const effectiveLimits = (db, key) => limitsFor(SECTIONS[key] || COLLECTIONS[key], db.limits[key]);

// Body size is checked again per file against the section's own limit.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: Math.max(HARD_MAX_MB, Number(process.env.VIDEO_MAX_MB) || 50, 200) * MB, files: 1 },
});

const findOr404 = (list, id, what) => {
  const i = list.findIndex((x) => x.id === id);
  if (i < 0) { const e = new Error(`${what} not found.`); e.status = 404; throw e; }
  return i;
};

const images = (list, db, max, label) => {
  const arr = Array.isArray(list) ? list : [];
  if (arr.length > max) throw new Invalid(`${label}: at most ${max} images (change this under Settings).`);
  return arr.map((v, i) => image(v, db, `${label} ${i + 1}`));
};

// ── Whole state for the dashboard ──
router.get('/state', (req, res) => {
  const db = read();
  const limits = Object.fromEntries([...Object.keys(SECTIONS), ...Object.keys(COLLECTIONS)].map((k) => [k, effectiveLimits(db, k)]));
  res.json({ ...db, effectiveLimits: limits, usage: usage(db) });
});

// ── Page sections ──
router.put('/content/:section', async (req, res) => {
  const def = SECTIONS[req.params.section];
  if (!def) throw new Invalid('Unknown section.');
  const saved = await update((db) => {
    const c = db.content[def.id];
    for (const f of def.fields || []) {
      if (req.body.fields && f.key in req.body.fields) c.fields[f.key] = field(f, req.body.fields[f.key]);
    }
    const lim = effectiveLimits(db, def.id);
    for (const slot of def.images || []) {
      if (!req.body.images || !(slot.key in req.body.images)) continue;
      const v = req.body.images[slot.key];
      c.images[slot.key] = slot.gallery ? images(v, db, lim.maxCount, slot.label) : image(v, db, slot.label);
    }
    return c;
  });
  res.json(saved);
});

// ── Upload rules per section / collection ──
router.put('/limits/:key', async (req, res) => {
  const key = req.params.key;
  if (!SECTIONS[key] && !COLLECTIONS[key]) throw new Invalid('Unknown section.');
  const n = (v, min, max, label) => {
    const x = Number(v);
    if (!Number.isFinite(x) || x < min || x > max) throw new Invalid(`${label} must be between ${min} and ${max}.`);
    return x;
  };
  const out = await update((db) => {
    db.limits[key] = {
      maxCount: Math.round(n(req.body.maxCount, 1, 50, 'Images allowed')),
      maxWidth: Math.round(n(req.body.maxWidth, 320, 4000, 'Max width')),
      targetKB: Math.round(n(req.body.targetKB, 30, 2000, 'Target size')),
      maxMB: n(req.body.maxMB, 0.1, HARD_MAX_MB, 'Max upload size'),
    };
    return effectiveLimits(db, key);
  });
  res.json(out);
});

router.put('/settings', async (req, res) => {
  const v = Number(req.body.videoMaxMB);
  if (!Number.isFinite(v) || v < 1 || v > 200) throw new Invalid('Video limit must be between 1 and 200 MB.');
  res.json(await update((db) => { db.settings.videoMaxMB = v; return db.settings; }));
});

// ── Media library ──
router.post('/upload', upload.single('file'), async (req, res) => {
  if (!req.file) throw new Invalid('No file received.');
  const key = String(req.query.for || 'chronicles');
  if (!SECTIONS[key] && !COLLECTIONS[key]) throw new Invalid('Unknown section.');
  const db = read();
  const record = await storeUpload(req.file, { limits: effectiveLimits(db, key), videoMaxMB: db.settings.videoMaxMB });
  record.folder = key;
  record.alt = str(req.body.alt, 300);
  await update((d) => { d.media.unshift(record); });
  res.status(201).json(record);
});

router.patch('/media/:id', async (req, res) => {
  res.json(await update((db) => {
    const m = db.media[findOr404(db.media, req.params.id, 'File')];
    if ('alt' in req.body) m.alt = str(req.body.alt, 300, 'Alt text');
    return m;
  }));
});

router.delete('/media/:id', async (req, res) => {
  const db = read();
  const m = db.media[findOr404(db.media, req.params.id, 'File')];
  const used = usage(db)[m.id] || [];
  if (used.length) return res.status(409).json({ error: `Still used in: ${used.join(', ')}. Replace it there first.` });
  await update((d) => { d.media = d.media.filter((x) => x.id !== m.id); });
  await removeFile(m);
  res.json({ ok: true });
});

// ── News ──
function newsItem(body, db, prev = {}) {
  const lim = effectiveLimits(db, 'news');
  const type = NEWS_TYPES[body.type] ? body.type : 'coverage';
  const title = str(body.title, 200, 'Headline');
  if (!title) throw new Invalid('A headline is required.');
  const link = { url: url(body.link?.url, 'Story link'), label: str(body.link?.label, 60, 'Link text') || NEWS_TYPES[type].cta };
  return {
    ...prev,
    type, title,
    publication: str(body.publication, 120, 'Publication'),
    date: date(body.date),
    summary: str(body.summary, 600, 'Summary'),
    body: cleanHtml(str(body.body, 80000, 'Story text')),
    cover: image(body.cover, db, 'Cover image'),
    gallery: images(body.gallery, db, lim.maxCount, 'Gallery'),
    video: video(body.video, db),
    link,
    published: bool(body.published),
    featured: bool(body.featured),
    updatedAt: new Date().toISOString(),
  };
}
const uniqueSlug = (db, title, id) => {
  const base = slugify(title);
  let slug = base;
  for (let i = 2; db.news.some((n) => n.slug === slug && n.id !== id); i += 1) slug = `${base}-${i}`;
  return slug;
};

router.post('/news', async (req, res) => {
  res.status(201).json(await update((db) => {
    const item = { id: newId('n'), createdAt: new Date().toISOString(), ...newsItem(req.body, db) };
    item.slug = uniqueSlug(db, item.title, item.id);
    db.news.unshift(item);
    return item;
  }));
});
router.put('/news/:id', async (req, res) => {
  res.json(await update((db) => {
    const i = findOr404(db.news, req.params.id, 'Story');
    db.news[i] = newsItem(req.body, db, db.news[i]);
    db.news[i].slug = uniqueSlug(db, db.news[i].title, db.news[i].id);
    return db.news[i];
  }));
});
router.delete('/news/:id', async (req, res) => {
  await update((db) => { db.news.splice(findOr404(db.news, req.params.id, 'Story'), 1); });
  res.json({ ok: true });
});

// ── History chapters (home cube faces + History page sections) ──
function chapter(body, db, prev = {}) {
  const label = str(body.label, 60, 'Short label');
  const title = str(body.title, 200, 'Heading');
  if (!label || !title) throw new Invalid('A short label and a heading are required.');
  return {
    ...prev, label, title,
    quote: str(body.quote, 400, 'Quotation'),
    summary: str(body.summary, 2000, 'Home page text'),
    body: cleanHtml(str(body.body, 40000, 'History page text')),
    theme: CHAPTER_THEMES[body.theme] ? body.theme : 'paper',
    images: images(body.images, db, effectiveLimits(db, 'chapters').maxCount, 'Photographs'),
    published: bool(body.published),
  };
}
router.post('/chapters', async (req, res) => {
  res.status(201).json(await update((db) => {
    const c = { id: newId('hc'), ...chapter(req.body, db) };
    db.chapters.push(c);
    return c;
  }));
});
router.put('/chapters/:id', async (req, res) => {
  res.json(await update((db) => {
    const i = findOr404(db.chapters, req.params.id, 'Chapter');
    db.chapters[i] = chapter(req.body, db, db.chapters[i]);
    return db.chapters[i];
  }));
});
router.delete('/chapters/:id', async (req, res) => {
  await update((db) => { db.chapters.splice(findOr404(db.chapters, req.params.id, 'Chapter'), 1); });
  res.json({ ok: true });
});

// ── Milestones ──
function milestone(body, db, prev = {}) {
  const year = str(body.year, 12, 'Year');
  const title = str(body.title, 200, 'Title');
  if (!year || !title) throw new Invalid('Year and title are required.');
  return {
    ...prev, year, title,
    summary: str(body.summary, 600, 'Short description'),
    body: cleanHtml(str(body.body, 40000, 'Detailed text')),
    image: image(body.image, db, 'Main image'),
    gallery: images(body.gallery, db, effectiveLimits(db, 'milestones').maxCount, 'More images'),
    published: bool(body.published),
  };
}
router.post('/milestones', async (req, res) => {
  res.status(201).json(await update((db) => {
    const m = { id: newId('ms'), ...milestone(req.body, db) };
    db.milestones.push(m);
    return m;
  }));
});
router.put('/milestones/:id', async (req, res) => {
  res.json(await update((db) => {
    const i = findOr404(db.milestones, req.params.id, 'Milestone');
    db.milestones[i] = milestone(req.body, db, db.milestones[i]);
    return db.milestones[i];
  }));
});
router.delete('/milestones/:id', async (req, res) => {
  await update((db) => { db.milestones.splice(findOr404(db.milestones, req.params.id, 'Milestone'), 1); });
  res.json({ ok: true });
});

// ── Chronicles ──
function chronicle(body, db, prev = {}) {
  const kind = CHRONICLE_KINDS[body.kind] ? body.kind : 'photo';
  const title = str(body.title, 200, 'Title');
  if (!title) throw new Invalid('A title is required.');
  return {
    ...prev, kind, title,
    date: str(body.date, 40, 'Date'),
    text: cleanHtml(str(body.text, 40000, 'Text')),
    author: str(body.author, 120, 'Contributor'),
    relation: str(body.relation, 120, 'Relationship'),
    media: images(body.media, db, effectiveLimits(db, 'chronicles').maxCount, 'Images'),
    video: video(body.video, db),
    published: bool(body.published),
    featured: bool(body.featured),
  };
}
router.post('/chronicles', async (req, res) => {
  res.status(201).json(await update((db) => {
    const c = { id: newId('ch'), ...chronicle(req.body, db) };
    db.chronicles.unshift(c);
    return c;
  }));
});
router.put('/chronicles/:id', async (req, res) => {
  res.json(await update((db) => {
    const i = findOr404(db.chronicles, req.params.id, 'Entry');
    db.chronicles[i] = chronicle(req.body, db, db.chronicles[i]);
    return db.chronicles[i];
  }));
});
router.delete('/chronicles/:id', async (req, res) => {
  await update((db) => { db.chronicles.splice(findOr404(db.chronicles, req.params.id, 'Entry'), 1); });
  res.json({ ok: true });
});

// Re-order any list: { ids: [...] } in the new order
router.post('/:list/order', async (req, res) => {
  if (!['chapters', 'milestones', 'chronicles', 'news'].includes(req.params.list)) throw new Invalid('Unknown list.');
  await update((db) => {
    const list = db[req.params.list];
    const ids = Array.isArray(req.body.ids) ? req.body.ids : [];
    if (ids.length !== list.length || !list.every((x) => ids.includes(x.id))) throw new Invalid('The order does not match the list.');
    db[req.params.list] = ids.map((id) => list.find((x) => x.id === id));
  });
  res.json({ ok: true });
});

// ── Visitor submissions ──
router.get('/files/:file', (req, res) => {
  const db = read();
  const s = db.submissions.flatMap((x) => x.files).find((f) => f.file === req.params.file);
  if (!s) return res.status(404).end();
  res.sendFile(req.params.file, { root: s.url ? UPLOADS : PRIVATE, dotfiles: 'deny' }, (err) => err && res.status(404).end());
});

router.put('/submissions/:id', async (req, res) => {
  const status = ['new', 'approved', 'rejected'].includes(req.body.status) ? req.body.status : 'new';
  res.json(await update((db) => {
    const s = db.submissions[findOr404(db.submissions, req.params.id, 'Submission')];
    s.status = status;
    s.note = str(req.body.note ?? s.note, 1000, 'Note');
    return s;
  }));
});

// Approve and place in Chronicles (as a draft the admin can polish before publishing)
router.post('/submissions/:id/publish', async (req, res) => {
  const db = read();
  const s = db.submissions[findOr404(db.submissions, req.params.id, 'Submission')];
  if (!s.consent) throw new Invalid('This contributor did not give permission to publish.');
  const files = await Promise.all(s.files.map((f) => (f.url ? f : publishPrivate(f))));
  const entry = await update((d) => {
    const sub = d.submissions.find((x) => x.id === s.id);
    sub.files = files;
    sub.status = 'approved';
    for (const f of files) if (!d.media.some((m) => m.id === f.id)) d.media.unshift({ ...f, folder: 'submissions' });
    const imgs = files.filter((f) => f.kind === 'image').map((f) => ({ src: f.url, mediaId: f.id, caption: sub.title, alt: sub.title }));
    const vid = files.find((f) => f.kind === 'video');
    const c = {
      id: newId('ch'),
      kind: sub.format === 'video' ? 'video' : sub.format === 'photo' ? 'photo' : 'testimony',
      title: sub.title, date: sub.date,
      text: cleanHtml(sub.description.split(/\n{2,}/).map((p) => `<p>${p.replace(/[<>&]/g, (ch) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' })[ch])}</p>`).join('')),
      author: sub.anonymous ? '' : sub.name, relation: sub.relation,
      media: imgs, video: vid ? { mediaId: vid.id, src: vid.url } : null,
      published: false, featured: false, fromSubmission: sub.id,
    };
    d.chronicles.unshift(c);
    return c;
  });
  res.json(entry);
});

router.delete('/submissions/:id', async (req, res) => {
  const db = read();
  const s = db.submissions[findOr404(db.submissions, req.params.id, 'Submission')];
  const published = new Set(db.media.map((m) => m.id));
  await update((d) => { d.submissions = d.submissions.filter((x) => x.id !== s.id); });
  await Promise.all(s.files.filter((f) => !published.has(f.id)).map(removeFile));
  res.json({ ok: true });
});

// Where each media file is used: { mediaId: ['Home / Landing › History', ...] }
export function usage(db) {
  const out = {};
  const add = (id, where) => { if (id) (out[id] ||= []).push(where); };
  for (const [sid, c] of Object.entries(db.content)) {
    for (const v of Object.values(c.images)) [].concat(v || []).forEach((i) => add(i?.mediaId, SECTIONS[sid]?.label || sid));
  }
  db.chapters.forEach((c) => c.images.forEach((i) => add(i?.mediaId, `History chapter: ${c.label}`)));
  db.milestones.forEach((m) => [m.image, ...m.gallery].forEach((i) => add(i?.mediaId, `Milestone ${m.year}`)));
  db.news.forEach((n) => { [n.cover, ...n.gallery].forEach((i) => add(i?.mediaId, `News: ${n.title.slice(0, 40)}`)); add(n.video?.mediaId, `News: ${n.title.slice(0, 40)}`); });
  db.chronicles.forEach((c) => { c.media.forEach((i) => add(i?.mediaId, `Chronicles: ${c.title.slice(0, 40)}`)); add(c.video?.mediaId, `Chronicles: ${c.title.slice(0, 40)}`); });
  return out;
}

// Errors → JSON with a readable message
router.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    return res.status(err.code === 'LIMIT_FILE_SIZE' ? 413 : 400).json({ error: err.code === 'LIMIT_FILE_SIZE' ? 'That file is too large.' : err.message });
  }
  if (err instanceof Invalid || err instanceof UploadError || err.status) return res.status(err.status || 400).json({ error: err.message });
  next(err);
});

export default router;
