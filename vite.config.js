import { defineConfig } from 'vite';
import { resolve } from 'node:path';

// One HTML entry per page in the site map, plus the admin dashboard.
const pages = ['index', 'about', 'history', 'timeline', 'chronicles', 'news', 'story', 'share', 'admin'];
// Dev/preview proxy target only; the built site calls the API with relative URLs
// (same domain) or with VITE_API_URL (separate domain). Nothing here ships to production.
const api = process.env.DEV_API_TARGET || `http://localhost:${process.env.PORT || 5174}`;

export default defineConfig({
  // '/AH-Wheeler/' for GitHub Pages (default); set VITE_BASE=/ to host at a domain root (Render)
  base: process.env.VITE_BASE || '/AH-Wheeler/',
  build: {
    rollupOptions: { input: Object.fromEntries(pages.map((p) => [p, resolve(__dirname, `${p}.html`)])) },
  },
  // In development the content server runs next to Vite (npm run dev)
  server: { proxy: { '/api': api, '/uploads': api } },
  preview: { proxy: { '/api': api, '/uploads': api } },
});
