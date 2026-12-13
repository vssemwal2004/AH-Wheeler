// Public API: what the website reads, plus the Share Your Story form.

import express from 'express';
import multer from 'multer';
import { read, update } from '../store.js';
import { storeUpload, removeFile, newId, UploadError } from '../media.js';
import { Invalid, str, bool } from '../validate.js';
import { effectiveLimits } from './admin.js';

const router = express.Router();

const publicNews = (n) => ({ ...n });
const byDateDesc = (a, b) => (b.date || '').localeCompare(a.date || '') || b.createdAt.localeCompare(a.createdAt);

// Everything a public page needs, in one request (published items only)
router.get('/content', (req, res) => {
  const db = read();
  res.set('Cache-Control', 'no-cache');
  res.json({
    content: db.content,
    chapters: db.chapters.filter((c) => c.published),
    milestones: db.milestones.filter((m) => m.published),
    chronicles: db.chronicles.filter((c) => c.published),
    news: db.news.filter((n) => n.published).sort(byDateDesc).map(publicNews),
  });
});

router.get('/news/:slug', (req, res) => {
  const n = read().news.find((x) => x.slug === req.params.slug && x.published);
  if (!n) return res.status(404).json({ error: 'Story not found.' });
  res.json(publicNews(n));
});

// ── Share Your Story ──
const MB = 1024 * 1024;
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 200 * MB, files: 4, fields: 20 } });
const recent = new Map(); // ip → [timestamps]

router.post('/submissions', upload.array('files', 4), async (req, res) => {
  const now = Date.now();
  const times = (recent.get(req.ip) || []).filter((t) => now - t < 60 * 60 * 1000);
  if (times.length >= 5) return res.status(429).json({ error: 'You have sent several stories in the last hour. Please try again later.' });
  if (req.body.website) return res.status(201).json({ ok: true }); // honeypot: bots fill the hidden field

  const b = req.body;
  const format = ['story', 'photo', 'video'].includes(b.format) ? b.format : 'story';
  const sub = {
    id: newId('s'),
    format,
    title: str(b.title, 200, 'Title'),
    date: str(b.date, 40, 'Date'),
    people: str(b.people, 300, 'People'),
    location: str(b.location, 200, 'Location'),
    description: str(b.description, 8000, 'Your story'),
    name: str(b.name, 120, 'Name'),
    email: str(b.email, 200, 'Email'),
    relation: str(b.relation, 120, 'Relationship'),
    anonymous: bool(b.anonymous),
    consent: bool(b.consent),
    status: 'new', note: '', files: [],
    createdAt: new Date().toISOString(),
  };
  if (!sub.title || !sub.description) throw new Invalid('Please add a title and your story.');
  if (!sub.consent) throw new Invalid('Please confirm permission to publish.');
  if (!sub.anonymous && !sub.name) throw new Invalid('Please add your name, or choose to stay anonymous.');
  if (sub.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(sub.email)) throw new Invalid('Please check your email address.');

  const db = read();
  const limits = effectiveLimits(db, 'submissions');
  const files = (req.files || []).slice(0, limits.maxCount);
  try {
    for (const f of files) sub.files.push({ ...(await storeUpload(f, { limits, videoMaxMB: db.settings.videoMaxMB, isPrivate: true })), private: true });
  } catch (err) {
    await Promise.all(sub.files.map(removeFile));
    throw err;
  }
  await update((d) => { d.submissions.unshift(sub); });
  recent.set(req.ip, [...times, now]);
  res.status(201).json({ ok: true });
});

router.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    const msg = err.code === 'LIMIT_FILE_SIZE' ? 'One of the files is too large.' : err.code === 'LIMIT_FILE_COUNT' ? 'Please attach at most 4 files.' : err.message;
    return res.status(err.code === 'LIMIT_FILE_SIZE' ? 413 : 400).json({ error: msg });
  }
  if (err instanceof Invalid || err instanceof UploadError) return res.status(err.status).json({ error: err.message });
  next(err);
});

export default router;
