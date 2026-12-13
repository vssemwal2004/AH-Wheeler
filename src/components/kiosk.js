// The Wheeler stall: stocks its glass windows and fills the backlit band of landmarks.
// Decorative only; the scroll scene lives in chapters/hero.js, the look in styles/chapters/hero.css.
//
// Each shelf is stocked to its measured width, with room left between things:
//   strip    printed magazines and Indian Railway Library wrappers, face-out on a rack
//   display  the same, on the top shelf of each almirah
//   books    runs of cloth-bound and paperback spines broken by bookends, a small flat stack
//            or a leaning volume
// A few spines in the front windows are marked data-pull: they lean out as the glass opens.

import books from '../data/books.json';
import { esc, asset } from '../lib/content.js';

// printed covers (src/assets/stall/covers): magazines made from the archive photographs and
// the Indian Railway Library wrappers set after the 1888 Wheeler editions
const COVER_FILES = import.meta.glob('../assets/stall/covers/*.webp', { eager: true, query: '?url', import: 'default' });
const MAGS = Object.keys(COVER_FILES).filter((k) => k.includes('/mag-')).sort().map((k) => COVER_FILES[k]);
const IRL = Object.keys(COVER_FILES).filter((k) => k.includes('/irl-')).sort().map((k) => COVER_FILES[k]);

// Seeded random so the window display looks the same on every visit
function seeded(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// real titles only (the placeholder slots would print the same name over and over)
const TITLES = books.items.filter((b) => b.series !== 'Placeholder').map((b) => b.title);
// book cloth as it ages: maroon, bottle green, tan, slate, olive, oxblood, navy, plum, black, buff
const CLOTH = ['#6a1f22', '#203c30', '#7a4b2a', '#3e5a70', '#4a5a34', '#7c2a26', '#25314c', '#5c3550', '#1d1a17', '#9a7a46'];
// paperback spines: printed colour and ink
const PAPER = [['#efe6d2', '#7c2a26'], ['#d9442f', '#fff6e0'], ['#f0c33c', '#1d1a17'], ['#2d5f8a', '#fff6e0'], ['#f4efe4', '#25314c'], ['#2f7a55', '#fff6e0']];

// px per design unit: the same formula as --u on .kiosk (hero.css)
const unit = () => Math.min(1.25, Math.max(0.62, innerHeight * 0.00105));

// a magazine or a railway-library wrapper, face-out (CSS: .cover)
let mk = 0, ik = 0;
const cover = (r) => {
  const irl = r() < 0.28;
  const src = irl ? IRL[ik++ % IRL.length] : MAGS[mk++ % MAGS.length];
  return `<i class="cover${irl ? ' cover--irl' : ''}" style="--r:${((r() - 0.5) * 3).toFixed(1)}deg"><img src="${src}" alt="" decoding="async" loading="lazy"></i>`;
};

const spine = (r, k, { pull = false, lean = 0 } = {}) => {
  const w = Math.round(14 + r() * 10);
  const h = Math.round(60 + r() * 22);
  const paper = r() < 0.3;
  const [c, ink] = paper ? PAPER[Math.floor(r() * PAPER.length)] : [CLOTH[Math.floor(r() * CLOTH.length)], '#e8cf8f'];
  const title = h >= 70 && r() < 0.65 ? esc(TITLES[k % TITLES.length]) : '';
  const html = `<span class="spine${paper ? ' spine--paper' : ''}${lean ? ' spine--lean' : ''}"${pull ? ' data-pull' : ''} style="--c:${c};--ink:${ink};--w:${w};--h:${h};--shade:${(r() * 0.2).toFixed(2)}${lean ? `;--lean:${lean}deg` : ''}"><span class="spine__band"></span><span class="spine__title">${title}</span><span class="spine__band"></span></span>`;
  return { html, w: w + 1 + (lean ? 14 : 0) };
};
const stack = (r) => {
  const w = Math.round(48 + r() * 14);
  const html = `<span class="stack" style="--w:${w}">${[0, 1, 2, 3].map(() =>
    `<i style="--c:${CLOTH[Math.floor(r() * CLOTH.length)]};--o:${Math.round((r() - 0.5) * 6)}"></i>`).join('')}</span>`;
  return { html, w: w + 8 };
};
const bookend = { html: '<i class="bookend"></i>', w: 12 };

// covers face-out, as many as fit with a gap between them; spaced evenly by CSS
function covers(r, width, u) {
  const n = Math.max(2, Math.floor(width / ((40 + 22) * u)));
  return Array.from({ length: n }, () => cover(r)).join('');
}

// runs of 4–9 spines, each run ending in a bookend, a stack, a leaning book or simply air
function bookRow(r, width, u, pulls) {
  let used = 0, html = '', k = Math.floor(r() * TITLES.length);
  const room = width / u - 16;
  const add = (part) => { if (used + part.w > room) return false; html += part.html; used += part.w; return true; };
  outer: for (;;) {
    const run = 4 + Math.floor(r() * 6);
    for (let i = 0; i < run; i++) {
      const pull = pulls > 0 && i === Math.floor(run / 2) && r() < 0.7;
      if (!add(spine(r, k++, { pull }))) break outer;
      if (pull) pulls -= 1;
    }
    const pick = r();
    const extra = pick < 0.3 ? bookend : pick < 0.55 ? stack(r) : pick < 0.75 ? spine(r, k++, { lean: -11 }) : null;
    if (extra && !add(extra)) break;
    const air = Math.round(10 + r() * 22);
    if (used + air > room) break;
    html += `<i class="air" style="--w:${air}"></i>`;
    used += air;
  }
  return html;
}

export function stockWindows(root) {
  const r = seeded(1877);
  mk = 0; ik = 0;
  const u = unit();
  root.querySelectorAll('[data-stock]').forEach((el) => {
    const width = el.clientWidth;
    const front = !!el.closest('[data-zoom-to]');
    if (el.dataset.stock === 'strip') {
      el.innerHTML = `<div class="shelf shelf--display">${covers(r, width, u)}</div>`;
    } else {
      el.innerHTML = `<div class="shelf shelf--display">${covers(r, width, u)}</div>`
        + `<div class="shelf">${bookRow(r, width, u, front ? 1 : 0)}</div>`
        + `<div class="shelf">${bookRow(r, width, u, front ? 1 : 0)}</div>`;
    }
  });
  return [...root.querySelectorAll('[data-pull]')];
}

// The backlit band of landmarks: one long strip of photographs that runs round the stall,
// left wing → front → right wing, and loops for ever (hero.js moves it: runBand below).
// Each band carries the whole strip twice, so it can wrap without a seam. A photograph that
// fails to load falls back to the built-in photograph of the same position.
export function fillPlaces(root, places, fallback = []) {
  const list = places.filter((p) => p?.src);
  const src = list.length ? list : fallback;
  if (!src.length) return [];
  // a short list is repeated so one pass of the strip is longer than the widest band
  const run = Array.from({ length: Math.max(src.length, Math.ceil(8 / src.length) * src.length) }, (_, i) => [src[i % src.length], i % src.length]);
  const panel = ([p, i]) => `<figure class="place" data-i="${i}">
      <img src="${esc(asset(p.src))}" alt="" decoding="async">
      ${p.caption ? `<figcaption class="place__cap">${esc(p.caption)}</figcaption>` : ''}
    </figure>`;
  const strip = run.map(panel).join('');
  const bands = [...root.querySelectorAll('[data-places]')];
  bands.forEach((band) => { band.innerHTML = `<div class="kband__track">${strip}${strip}</div>`; });
  root.querySelectorAll('.place img').forEach((img) => img.addEventListener('error', () => {
    const fb = fallback[Number(img.parentElement.dataset.i) % (fallback.length || 1)];
    const url = fb && asset(fb.src);
    if (url && !img.src.endsWith(url)) img.src = url;
  }, { once: true }));
  return bands;
}

// Runs the strip with the page's scroll: no movement of its own. Every band shows the strip
// from its own place on the stall, so the photographs travel from one face to the next.
// Only transforms change, and nothing runs while the page is still or the stall is off screen.
export function runBand(bands, { stage, still = false } = {}) {
  if (!bands.length) return;
  const tracks = bands.map((b) => b.firstElementChild);
  const kiosk = bands[0].closest('[data-kiosk]');
  let pass = 1, starts = [];
  const measure = () => {
    pass = tracks[0].scrollWidth / 2 || 1;
    // where each band starts, measured along the stall (layout offsets ignore the 3D turn)
    starts = bands.map((b) => { let x = 0; for (let n = b; n && n !== kiosk; n = n.offsetParent) x += n.offsetLeft; return x; });
  };
  let pos = 0;
  const place = () => tracks.forEach((t, i) => {
    const x = (((pos + starts[i]) % pass) + pass) % pass;
    t.style.transform = `translate3d(${-x}px,0,0)`;
  });
  measure(); place();
  new ResizeObserver(() => { measure(); place(); }).observe(kiosk);
  if (still) return;

  // The strip moves only with the page: scrolling down runs it right to left, scrolling up
  // left to right, and it stops when the scrolling stops. It eases after the scroll so a
  // flick of the wheel glides rather than jumps.
  const RATE = 2; // px of strip per px of page scroll: the band is on screen for the first ~800 px
  let raf = 0, visible = true;
  pos = scrollY * RATE; place();
  const frame = () => {
    const target = scrollY * RATE;
    pos += (target - pos) * 0.14;
    if (Math.abs(target - pos) < 0.2) pos = target;
    place();
    raf = pos === target ? 0 : requestAnimationFrame(frame);
  };
  const wake = () => { if (!raf && visible) raf = requestAnimationFrame(frame); };
  addEventListener('scroll', wake, { passive: true });
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) wake(); }).observe(stage);
}
