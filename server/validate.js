// Input checks for everything the admin (or a visitor, for submissions) sends.
// HTML is sanitised with an allow-list: headings, paragraphs, lists, links, images,
// quotes and YouTube/Vimeo embeds. Scripts, styles and event handlers are stripped.

import sanitizeHtml from 'sanitize-html';

export class Invalid extends Error {
  constructor(message) { super(message); this.status = 400; }
}

const HTML_RULES = {
  allowedTags: ['p', 'br', 'h2', 'h3', 'h4', 'strong', 'b', 'em', 'i', 'u', 's', 'a', 'ul', 'ol', 'li',
    'blockquote', 'hr', 'figure', 'figcaption', 'img', 'iframe', 'span', 'table', 'thead', 'tbody', 'tr', 'th', 'td'],
  allowedAttributes: {
    a: ['href', 'title', 'target', 'rel'],
    img: ['src', 'alt', 'width', 'height', 'loading'],
    iframe: ['src', 'width', 'height', 'title', 'allow', 'allowfullscreen', 'frameborder'],
    '*': ['class'],
  },
  allowedClasses: { '*': ['lead', 'note', 'align-center'] },
  allowedSchemes: ['http', 'https', 'mailto', 'tel'],
  allowedSchemesByTag: { img: ['http', 'https'] },
  allowProtocolRelative: false,
  allowedIframeHostnames: ['www.youtube.com', 'www.youtube-nocookie.com', 'player.vimeo.com'],
  transformTags: {
    a: (tagName, attribs) => ({
      tagName,
      attribs: attribs.target === '_blank' ? { ...attribs, rel: 'noopener noreferrer' } : attribs,
    }),
    img: (tagName, attribs) => ({ tagName, attribs: { ...attribs, loading: 'lazy' } }),
  },
};

export const cleanHtml = (html) => sanitizeHtml(String(html || ''), HTML_RULES).trim();

const MAX = { text: 500, textarea: 10000, html: 80000, url: 2000, email: 200 };

export function str(v, max = 500, label = 'Value') {
  const s = String(v ?? '').trim();
  if (s.length > max) throw new Invalid(`${label} is too long (max ${max} characters).`);
  return s;
}

export function url(v, label = 'Link') {
  const s = str(v, MAX.url, label);
  if (!s) return '';
  let u;
  try { u = new URL(s); } catch { throw new Invalid(`${label} must be a full web address starting with https://`); }
  if (!['http:', 'https:'].includes(u.protocol)) throw new Invalid(`${label} must start with http:// or https://`);
  return u.href;
}

export function field(def, value) {
  switch (def.type) {
    case 'html': return cleanHtml(str(value, MAX.html, def.label));
    case 'url': return url(value, def.label);
    case 'email': {
      const s = str(value, MAX.email, def.label);
      if (s && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) throw new Invalid(`${def.label} is not a valid email address.`);
      return s;
    }
    default: return str(value, MAX[def.type] || 500, def.label);
  }
}

// An image reference must point to a file in the media library or a built-in site image.
export function image(v, db, label = 'Image') {
  if (v == null) return null;
  if (typeof v !== 'object') throw new Invalid(`${label} is malformed.`);
  const out = { caption: str(v.caption, 300, `${label} caption`), alt: str(v.alt, 300, `${label} alt text`) };
  if (v.fit === 'contain') out.fit = 'contain';
  // attribution a photograph's licence requires (e.g. the hero's Wikimedia Commons landmarks)
  if (v.credit) out.credit = str(v.credit, 300, `${label} credit`);
  if (v.creditUrl) out.creditUrl = url(v.creditUrl, `${label} credit link`);
  if (v.mediaId) {
    const m = db.media.find((x) => x.id === v.mediaId && x.kind === 'image' && x.url);
    if (!m) throw new Invalid(`${label}: that image is no longer in the media library.`);
    return { ...out, src: m.url, mediaId: m.id };
  }
  if (typeof v.src === 'string' && /^images\/[\w.-]+$/.test(v.src)) return { ...out, src: v.src };
  throw new Invalid(`${label} must come from the media library.`);
}

export function video(v, db) {
  if (!v) return null;
  if (v.mediaId) {
    const m = db.media.find((x) => x.id === v.mediaId && x.kind === 'video' && x.url);
    if (!m) throw new Invalid('That video is no longer in the media library.');
    return { mediaId: m.id, src: m.url };
  }
  const embed = url(v.embed, 'Video link');
  return embed ? { embed } : null;
}

export const bool = (v) => v === true || v === 'true' || v === 'on';

export function date(v, label = 'Date') {
  const s = str(v, 10, label);
  if (s && !/^\d{4}(-\d{2}(-\d{2})?)?$/.test(s)) throw new Invalid(`${label} must look like 2026, 2026-03 or 2026-03-15.`);
  return s;
}

export const slugify = (s) => String(s).normalize('NFKD').replace(/[̀-ͯ]/g, '')
  .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 70) || 'story';
