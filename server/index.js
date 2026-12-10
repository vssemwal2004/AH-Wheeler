// A.H. Wheeler content server.
//   /api/*      public content + admin API
//   /uploads/*  compressed images and videos uploaded by the admin
//   BASE (/AH-Wheeler/) the built website (after `npm run build`)
// Run with `npm run server` (or `npm run dev`, which also starts Vite).

import 'dotenv/config';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { openStore, UPLOADS } from './store.js';
import { seed } from './seed.js';
import { login, logout, me, requireAdmin } from './auth.js';
import publicRoutes from './routes/public.js';
import adminRoutes from './routes/admin.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = Number(process.env.PORT) || 5174;
const BASE = process.env.BASE || '/AH-Wheeler/';

await openStore(seed);

const app = express();
app.disable('x-powered-by');
if (process.env.TRUST_PROXY) app.set('trust proxy', 1); // behind a host's proxy, so req.ip is the visitor's

app.use((req, res, next) => {
  res.set({ 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin', 'X-Frame-Options': 'SAMEORIGIN' });
  next();
});
app.use(express.json({ limit: '1mb' }));

app.use('/uploads', express.static(UPLOADS, { maxAge: '30d', immutable: true, fallthrough: false }));

app.post('/api/auth/login', login);
app.post('/api/auth/logout', logout);
app.get('/api/auth/me', me);
app.use('/api/admin', requireAdmin, adminRoutes);
app.use('/api', publicRoutes);
app.use('/api', (req, res) => res.status(404).json({ error: 'Not found.' }));

// The built site, when present
const dist = path.join(root, 'dist');
if (fs.existsSync(dist)) {
  app.use(BASE, express.static(dist, { extensions: ['html'] }));
  app.get('/', (req, res) => res.redirect(BASE));
}

app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({ error: err.status ? err.message : 'Something went wrong on the server.' });
});

app.listen(PORT, () => {
  console.log(`[server] http://localhost:${PORT}  (API, uploads${fs.existsSync(dist) ? `, site at ${BASE}` : ''})`);
  if (!process.env.ADMIN_PASSWORD) console.warn('[server] ADMIN_PASSWORD is not set: admin login is disabled. See .env.example');
});
