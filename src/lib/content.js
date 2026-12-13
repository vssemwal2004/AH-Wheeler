// Loads the site's content from the server once per page. If the server can't be
// reached (e.g. the static GitHub Pages build), the built-in defaults are used, so
// every page always renders.

import { defaultContent, DEFAULT_CHAPTERS, DEFAULT_MILESTONES, DEFAULT_CHRONICLES } from '../../shared/schema.js';

export const API = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
const BASE = import.meta.env.BASE_URL;
// Static-only build (GitHub Pages): there is no server, so never call /api.
export const STATIC = import.meta.env.VITE_STATIC === '1' && !API;

export const page = (name) => `${BASE}${name === 'index' ? '' : `${name}.html`}`;

// Uploaded files live on the API server; built-in images ship with the site.
export const asset = (src) => {
  if (!src) return '';
  if (/^https?:\/\//.test(src)) return src;
  if (src.startsWith('/uploads/')) return API + src;
  return BASE + src.replace(/^\//, '');
};

export const esc = (s = '') => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// "a | b" fields (figures, generations)
export const pair = (v = '') => { const [a = '', ...b] = String(v).split('|'); return [a.trim(), b.join('|').trim()]; };

// Plain text with blank lines → paragraphs
export const paras = (v = '', cls = '') => String(v).split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean)
  .map((p, i) => `<p${cls && i === 0 ? ` class="${cls}"` : ''}>${esc(p).replace(/\n/g, '<br>')}</p>`).join('');

function withDefaults(data) {
  const defaults = defaultContent();
  const content = {};
  for (const [id, d] of Object.entries(defaults)) {
    const s = data.content?.[id] || {};
    content[id] = { fields: { ...d.fields, ...s.fields }, images: { ...d.images, ...s.images } };
  }
  return { ...data, chapters: data.chapters ?? DEFAULT_CHAPTERS, content };
}

let cache;
export function loadContent() {
  cache ||= (async () => {
    try {
      if (STATIC) throw new Error('static build');
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 3500);
      const res = await fetch(`${API}/api/content`, { signal: ctrl.signal });
      clearTimeout(timer);
      if (!res.ok || !res.headers.get('content-type')?.includes('json')) throw new Error(res.status);
      return withDefaults(await res.json());
    } catch {
      return withDefaults({ chapters: DEFAULT_CHAPTERS, milestones: DEFAULT_MILESTONES, chronicles: DEFAULT_CHRONICLES, news: [], offline: true });
    }
  })();
  return cache;
}

// Read a value: f(data, 'home.history.title')
export const f = (data, path) => {
  const i = path.lastIndexOf('.');
  return data.content[path.slice(0, i)]?.fields[path.slice(i + 1)] ?? '';
};
export const im = (data, section, key) => data.content[section]?.images[key];

// A framed image, same markup as the archive placeholders
export function imageBox(image, { ratio = '4/3', eager = false, cls = '' } = {}) {
  if (!image?.src) return `<div class="ph-box ${cls}" style="--ratio: ${ratio}" role="img" aria-label="Image to be added"><span class="ph-box__mark" aria-hidden="true"></span></div>`;
  const contain = image.fit === 'contain' ? ' ph-box--contain' : '';
  return `<div class="ph-box has-img${contain} ${cls}" style="--ratio: ${ratio}"><img src="${esc(asset(image.src))}" alt="${esc(image.alt || image.caption || '')}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async"></div>`;
}

// YouTube / Vimeo page links → embeddable player URLs
export function embedUrl(link = '') {
  try {
    const u = new URL(link);
    const host = u.hostname.replace(/^www\./, '');
    if (host === 'youtu.be') return `https://www.youtube-nocookie.com/embed/${u.pathname.slice(1)}`;
    if (host.endsWith('youtube.com')) {
      const id = u.searchParams.get('v') || u.pathname.match(/\/(embed|shorts|live)\/([\w-]+)/)?.[2];
      return id ? `https://www.youtube-nocookie.com/embed/${id}` : '';
    }
    if (host === 'vimeo.com') return `https://player.vimeo.com/video/${u.pathname.split('/').filter(Boolean)[0]}`;
    if (host === 'player.vimeo.com') return u.href;
  } catch { /* not a URL */ }
  return '';
}

export function videoMarkup(video, title = '') {
  if (!video) return '';
  if (video.src) return `<video class="media-video" src="${esc(asset(video.src))}" controls preload="metadata" playsinline></video>`;
  const src = embedUrl(video.embed);
  if (src) return `<div class="media-embed"><iframe src="${esc(src)}" title="${esc(title || 'Video')}" loading="lazy" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen></iframe></div>`;
  return `<a class="link-arrow" href="${esc(video.embed)}" target="_blank" rel="noopener">Watch the video <span aria-hidden="true">↗</span></a>`;
}

export const formatDate = (d = '') => {
  if (!d) return '';
  const [y, m, day] = d.split('-').map(Number);
  if (!m) return String(y);
  return new Date(Date.UTC(y, m - 1, day || 1)).toLocaleDateString('en-IN', { year: 'numeric', month: 'long', ...(day ? { day: 'numeric' } : {}), timeZone: 'UTC' });
};

// Fill [data-c="section.field"] elements. An empty value hides the element, so the
// admin can remove a line (e.g. the hero sub-text) by clearing its field.
export function hydrate(data, root = document) {
  root.querySelectorAll('[data-c]').forEach((el) => {
    const v = String(f(data, el.dataset.c) || '').trim();
    el.hidden = !v;
    if (!v) return;
    if ('cNbsp' in el.dataset) el.innerHTML = esc(v).replace(/ (\S+)$/, '&nbsp;$1'); // no lone last word
    else el.textContent = v;
  });
}
