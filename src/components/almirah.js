// The glass almirah: fills the shelves with spines, builds the drawers and
// makes free-standing 3D books (six faces) that can be pulled off a shelf.
// All geometry lives in one CSS 3D context; see styles/chapters/hero.css.

import books from '../data/books.json';
import { imageFor } from './placeholder.js';

export const SPINE_Z = -30; // how far behind the glass the spines stand (px)

const esc = (s = '') => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const isPlaceholder = (b) => b.series === 'Placeholder';

// Seeded random so the shelf looks the same on every visit (the *picks* stay random)
function seeded(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const DRAWERS = [
  { label: 'Railway Library', hi: 'रेलवे लाइब्रेरी', items: ['#5E1A1D', '#1F3A2E', '#7A4B2A', '#3E5C76'] },
  { label: 'Newspapers', hi: 'समाचार पत्र', items: ['#D9CDB4', '#E6DAC3', '#CFC2A6', '#E9DFC9'] },
  { label: 'Timetables', hi: 'समय सारणी', items: ['#A8834A', '#8A5A2B', '#E3B23C', '#6B6258'] },
];

export function buildAlmirah(root) {
  const rand = seeded(1877);
  const rows = [...root.querySelectorAll('[data-shelf-row]')];
  const ROW_W = 556; // usable shelf width inside the frame
  let k = 0;

  rows.forEach((row, r) => {
    let used = 0;
    let html = '';
    for (;;) {
      const idx = (k * 5 + r * 7) % books.items.length;
      const b = books.items[idx];
      const w = Math.round(15 + rand() * 11);
      const gap = rand() < 0.1 ? Math.round(8 + rand() * 14) : 0;
      if (used + w + gap > ROW_W) break;
      k += 1;
      const h = Math.round(70 + ((b.height - 290) / 70) * 26 + rand() * 9);
      const shade = (rand() * 0.25).toFixed(2);
      const label = isPlaceholder(b) ? 'A.H.W.' : b.title;
      html += `<li style="margin-left:${gap}px"><button class="spine" type="button" data-book="${idx}"
        style="--c:${b.color};--w:${w}px;--h:${h}px;--shade:${shade}"
        aria-label="Take out: ${esc(b.title)}"><span class="spine__band"></span><span class="spine__title">${esc(label)}</span><span class="spine__band"></span></button></li>`;
      used += w + gap + 1;
    }
    row.innerHTML = html;
  });

  root.querySelector('[data-drawers]').innerHTML = DRAWERS.map((d, i) => `
    <div class="drawer" data-drawer="${i}">
      <div class="drawer__move"><div class="drawer__slide">
        <span class="drawer__front" aria-hidden="true">
          <span class="drawer__card"><span lang="hi">${d.hi}</span>${d.label}</span>
          <span class="drawer__pull"></span>
        </span>
        <span class="drawer__floor">${d.items.map((c, j) =>
          `<i style="--c:${c};--r:${(j % 2 ? 1 : -1) * (2 + j * 2)}deg"></i>`).join('')}</span>
        <span class="drawer__wall drawer__wall--l"></span>
        <span class="drawer__wall drawer__wall--r"></span>
      </div></div>
    </div>`).join('');

  return {
    spines: [...root.querySelectorAll('.spine')],
    rows: rows.map((row) => [...row.querySelectorAll('.spine')]),
    doors: [...root.querySelectorAll('[data-door]')],
    drawers: [...root.querySelectorAll('[data-drawer]')],
    layer: root.querySelector('[data-almirah-books]'),
  };
}

// Periodicals pegged on strings either side of the almirah (decorative, generic titles)
const MAGS = [
  { name: 'Weekly', c: '#E6DAC3', art: 'linear-gradient(#5E1A1D 0 30%, #A8834A 30%)' },
  { name: 'यात्रा', lang: 'hi', c: '#E3B23C', art: 'radial-gradient(circle at 50% 60%, #5E1A1D 30%, transparent 32%), #F2EADB' },
  { name: 'Pictorial', c: '#3E5C76', ink: '#F2EADB', art: 'linear-gradient(160deg, #E6DAC3 40%, #1A1714 40%)' },
  { name: 'कहानियाँ', lang: 'hi', c: '#5E1A1D', ink: '#F2EADB', art: 'linear-gradient(#E3B23C 0 50%, #1F3A2E 50%)' },
  { name: 'Digest', c: '#F2EADB', art: 'repeating-linear-gradient(#6B6258 0 2px, transparent 2px 6px)' },
  { name: 'Timetable', c: '#1F3A2E', ink: '#E3B23C', art: 'repeating-linear-gradient(90deg, #E3B23C 0 1px, transparent 1px 8px), #1F3A2E' },
  { name: 'বই', lang: 'bn', c: '#A8834A', art: 'linear-gradient(200deg, #F2EADB 45%, #5E1A1D 45%)' },
  { name: 'Annual', c: '#7A4B2A', ink: '#F2EADB', art: 'radial-gradient(circle, #E3B23C 35%, transparent 37%), #5E1A1D' },
  { name: 'समाचार', lang: 'hi', c: '#EFE6D2', art: 'repeating-linear-gradient(#1A1714 0 1px, transparent 1px 5px)' },
];

export function fillRacks(racks) {
  let n = 0;
  racks.forEach((rack) => {
    rack.innerHTML = [0, 1, 2].map(() => `<div class="rack__line">${[0, 1, 2].map(() => {
      const m = MAGS[n % MAGS.length];
      const r = ((n * 37) % 9) - 4;
      n += 1;
      // .mag idles in the breeze (CSS); .mag__sheet swings on hover (GSAP) — separate
      // elements so the two transforms never fight
      return `<span class="mag" style="--c:${m.c};--ink2:${m.ink ?? '#1A1714'};--art:${m.art};--r:${r}deg;--d:${-(n % 5)}s">
        <span class="mag__peg"></span>
        <span class="mag__sheet">
          <span class="mag__front">
            <span class="mag__name"${m.lang ? ` lang="${m.lang}"` : ''}>${m.name}</span>
            <span class="mag__art"></span>
            <span class="mag__foot">No. ${12 + n} · A.H.W.</span>
          </span>
          <span class="mag__back"></span>
        </span></span>`;
    }).join('')}</div>`).join('');
  });
}

export const bookData = (spine) => books.items[Number(spine.dataset.book)];

// Layout position of an element inside the almirah, ignoring transforms
export function offsetIn(el, root) {
  let x = 0;
  let y = 0;
  for (let n = el; n && n !== root; n = n.offsetParent) {
    // offsets are measured from the parent's padding edge, so add its border too
    x += n.offsetLeft + (n.offsetParent?.clientLeft ?? 0);
    y += n.offsetTop + (n.offsetParent?.clientTop ?? 0);
  }
  return { x, y };
}

// A six-faced book sized to match a spine. Returns the element and the pose
// that places its spine face exactly over the spine on the shelf.
export function makeBook(spine, root, layer) {
  const b = bookData(spine);
  const T = spine.offsetWidth;
  const H = spine.offsetHeight;
  const W = Math.round(H * 0.7);
  const cover = imageFor(b.slot);
  const el = document.createElement('div');
  el.className = 'b3';
  el.style.cssText = `--w:${W}px;--h:${H}px;--t:${T}px;--c:${b.color}`;
  el.innerHTML = `
    <span class="b3__front${cover ? ' has-img' : ''}">
      ${cover ? `<img src="${cover.src}" alt="" decoding="async">` : ''}
      <span class="b3__series">${esc(isPlaceholder(b) ? 'A.H. Wheeler & Co.' : b.series)}</span>
      <span class="b3__title">${esc(b.title)}</span>
      <span class="b3__meta">${esc(b.meta)}</span>
    </span>
    <span class="b3__back"></span>
    <span class="b3__spine"><span>${esc(isPlaceholder(b) ? 'A.H.W.' : b.title)}</span></span>
    <span class="b3__pages"></span>
    <span class="b3__top"></span>
    <span class="b3__bottom"></span>`;
  layer.append(el);

  const { x, y } = offsetIn(spine, root);
  const start = { x: x + T / 2 - W / 2, y, z: SPINE_Z - W / 2, rotationY: 90, rotationX: 0, rotationZ: 0, scale: 1 };
  return { el, data: b, W, H, start };
}
