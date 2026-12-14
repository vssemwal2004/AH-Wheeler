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
import { migrate } from './migrate.js';
import { login, logout, me, requireAdmin } from './auth.js';
import publicRoutes from './routes/public.js';
import adminRoutes from './routes/admin.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = Number(process.env.PORT) || 5174;
const BASE = process.env.BASE || '/AH-Wheeler/';

await openStore(seed);
await migrate();

const app = express();
app.disable('x-powered-by');
if (process.env.TRUST_PROXY) app.set('trust proxy', 1); // behind a host's proxy, so req.ip is the visitor's

app.use((req, res, next) => {
  res.set({ 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin', 'X-Frame-Options': 'SAMEORIGIN' });
  next();
});

// Only needed when the website is hosted on a different domain from this server,
// e.g. CORS_ORIGIN=https://you.github.io (comma-separate several). Same-domain
// hosting (npm run build && npm start) needs nothing here.
const allowed = (process.env.CORS_ORIGIN || '').split(',').map((o) => o.trim().replace(/\/$/, '')).filter(Boolean);
if (allowed.length) {
  app.use(['/api', '/uploads'], (req, res, next) => {
    const origin = req.headers.origin;
    if (origin && allowed.includes(origin)) {
      res.set({
        'Access-Control-Allow-Origin': origin,
        'Access-Control-Allow-Credentials': 'true',
        'Access-Control-Allow-Methods': 'GET,POST,PUT,PATCH,DELETE',
        'Access-Control-Allow-Headers': 'Content-Type, X-AHW',
        'Access-Control-Max-Age': '600',
        Vary: 'Origin',
      });
      res.set('Cross-Origin-Resource-Policy', 'cross-origin');
    }
    if (req.method === 'OPTIONS') return res.sendStatus(origin && allowed.includes(origin) ? 204 : 403);
    next();
  });
}

app.use(express.json({ limit: '1mb' }));

app.use('/uploads', express.static(UPLOADS, { maxAge: '30d', immutable: true, fallthrough: false }));

// Lightweight liveness check for Render (no DB or auth work)
app.get('/api/health', (req, res) => res.json({ status: 'ok', uptime: Math.round(process.uptime()) }));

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
  if (BASE !== '/') app.get('/', (req, res) => res.redirect(BASE));
}

app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({ error: err.status ? err.message : 'Something went wrong on the server.' });
});

app.listen(PORT, () => {
  console.log(`[server] listening on port ${PORT}  (API, uploads${fs.existsSync(dist) ? `, site at ${BASE}` : ''})`);
  if (allowed.length) console.log(`[server] accepting the website from: ${allowed.join(', ')}`);
  if (!process.env.ADMIN_PASSWORD) console.warn('[server] ADMIN_PASSWORD is not set: admin login is disabled. See .env.example');
});
