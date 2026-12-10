// Chapter 0 · The Glass Almirah
// Pinned for ~2 screens. Scroll: the glass doors swing open (a random one first),
// a random drawer slides out, then three random books are pulled off the
// shelves one after another and fanned out in front of the almirah.
// The almirah stands still; only scrolling opens it. Hover a periodical to swing it; once open, click a spine
// to take that book out and read its catalogue card.

import gsap from 'gsap';
import { SplitText } from 'gsap/SplitText';
import { buildAlmirah, makeBook, bookData, fillRacks } from '../components/almirah.js';

const BASE = { rotationY: -5, rotationX: -2 }; // fixed view: nearly head-on, just enough to show its depth
const NATURAL = { w: 660, h: 672 };           // almirah footprint, unscaled

// Periodicals on the string swing like a jhoola when touched: a damped pendulum about
// the peg (rotationX) with a little twist (rotationY/Z) from the side the pointer came in.
// Neighbours on the same string feel it too, more gently.
function swingSheet(sheet, amp, dir, delay = 0) {
  gsap.killTweensOf(sheet);
  const k = (a) => ({ rotationX: a[0] * amp, rotationY: a[1] * amp * dir, rotationZ: a[2] * amp * dir });
  gsap.timeline({ delay })
    .to(sheet, { ...k([-44, 16, 4]), duration: 0.38, ease: 'power2.out' })
    .to(sheet, { ...k([30, -10, -3]), duration: 0.62, ease: 'sine.inOut' })
    .to(sheet, { ...k([-17, 6, 2]), duration: 0.56, ease: 'sine.inOut' })
    .to(sheet, { ...k([8, -3, -1]), duration: 0.5, ease: 'sine.inOut' })
    .to(sheet, { rotationX: 0, rotationY: 0, rotationZ: 0, duration: 0.9, ease: 'sine.out' });
}

function initSwing(hero) {
  hero.querySelectorAll('.rack__line').forEach((line) => {
    const mags = [...line.querySelectorAll('.mag')];
    mags.forEach((mag, i) => {
      const push = (e) => {
        const r = mag.getBoundingClientRect();
        const dir = e.clientX < r.left + r.width / 2 ? 1 : -1;
        swingSheet(mag.querySelector('.mag__sheet'), 1, dir);
        mags.forEach((m, j) => {
          if (j !== i) swingSheet(m.querySelector('.mag__sheet'), 0.28 / Math.abs(j - i), dir, 0.12 * Math.abs(j - i));
        });
      };
      mag.addEventListener('pointerenter', push);
      mag.addEventListener('click', push);
    });
  });
}

// Station clock on the fascia shows the visitor's local time
function startClock(hero) {
  const h = hero.querySelector('.stall__hand--h');
  const m = hero.querySelector('.stall__hand--m');
  if (!h || !m) return;
  const tick = () => {
    const d = new Date();
    m.style.transform = `rotate(${d.getMinutes() * 6}deg)`;
    h.style.transform = `rotate(${(d.getHours() % 12) * 30 + d.getMinutes() * 0.5}deg)`;
  };
  tick();
  setInterval(tick, 20000);
}

const shuffle = (a) => a.map((v) => [Math.random(), v]).sort((p, q) => p[0] - q[0]).map((p) => p[1]);

export function initHero({ reduce, lenis }) {
  const hero = document.querySelector('#hero');
  const root = hero.querySelector('[data-almirah]');
  const wrap = hero.querySelector('[data-almirah-wrap]');
  const tilt = hero.querySelector('[data-almirah-tilt]');
  const card = hero.querySelector('[data-hero-card]');
  const { rows, doors, drawers, layer } = buildAlmirah(root);
  fillRacks([...hero.querySelectorAll('[data-rack]')]);
  if (!reduce) initSwing(hero);
  startClock(hero);

  // ── Fit the almirah to the stall interior. It stands on the floor: scaled from its
  //    base, fixed in place, never tilting with the pointer. Only scrolling opens it. ──
  gsap.set(tilt, { ...BASE, transformOrigin: '50% 100%' });
  const fit = () => {
    const s = Math.min(wrap.clientWidth / NATURAL.w, wrap.clientHeight / NATURAL.h, 1.6);
    gsap.set(tilt, { scale: Math.max(0.36, s) });
  };
  fit();
  new ResizeObserver(fit).observe(wrap);

  // ── Catalogue card for a picked book ──
  let picked = null; // { book, spine }
  const showCard = (b) => {
    card.querySelector('[data-card-series]').textContent = b.series;
    card.querySelector('[data-card-title]').textContent = b.title;
    card.querySelector('[data-card-meta]').textContent = b.meta;
    card.hidden = false;
    if (!reduce) gsap.fromTo(card, { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, ease: 'expo.out' });
  };

  const putBack = () => {
    if (!picked) return;
    const { book, spine } = picked;
    picked = null;
    card.hidden = true;
    if (!book) { spine.focus({ preventScroll: true }); return; }
    gsap.to(book.el, {
      ...book.start, duration: reduce ? 0 : 0.9, ease: 'power3.inOut',
      onComplete: () => { book.el.remove(); spine.style.visibility = ''; spine.focus({ preventScroll: true }); },
    });
  };

  const takeOut = (spine) => {
    if (picked) putBack();
    if (reduce) { picked = { spine }; showCard(bookData(spine)); return; }
    const book = makeBook(spine, root, layer);
    picked = { book, spine };
    gsap.set(book.el, book.start);
    spine.style.visibility = 'hidden';
    gsap.timeline()
      .to(book.el, { z: 50, y: book.start.y - 10, duration: 0.45, ease: 'power2.out' })
      .to(book.el, {
        x: 310 - book.W / 2, y: 300 - book.H / 2, z: 330,
        rotationY: -14, rotationX: 6, rotationZ: -2, scale: 2.1, duration: 0.9, ease: 'power3.inOut',
      });
    showCard(book.data);
  };

  card.querySelector('[data-card-close]').addEventListener('click', putBack);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && picked) putBack(); });

  // ── Reduced motion: the almirah simply stands open ──
  if (reduce) {
    root.classList.add('is-open');
    root.addEventListener('click', (e) => { const s = e.target.closest('.spine'); if (s) takeOut(s); });
    return;
  }

  // ── Intro on load ──
  const words = SplitText.create(hero.querySelector('[data-hero-title]'), { type: 'words', mask: 'words' }).words;
  const lamps = [...hero.querySelectorAll('[data-lamps] i')];
  gsap.set(lamps, { '--lit': 0 });
  gsap.timeline({ defaults: { ease: 'expo.out' } })
    // the stall lights come on one by one, with a little flicker
    .to(lamps, {
      keyframes: [{ '--lit': 0.7, duration: 0.08 }, { '--lit': 0.15, duration: 0.08 }, { '--lit': 1, duration: 0.4 }],
      stagger: 0.18, ease: 'none',
    }, 0.1)
    .from(hero.querySelector('[data-almirah-fit]'), { opacity: 0, duration: 1.4, ease: 'power2.out' }, 0.2)
    .from(hero.querySelectorAll('.mag'), { opacity: 0, duration: 1.2, stagger: 0.03 }, 0.4)
    .from(hero.querySelector('[data-hero-eyebrow]'), { opacity: 0, y: 14, duration: 1 }, 0.5)
    .from(words, { yPercent: 110, duration: 1.1, stagger: 0.06 }, 0.55)
    .from([hero.querySelector('[data-hero-sub]'), hero.querySelector('[data-hero-actions]')],
      { opacity: 0, y: 18, duration: 1, stagger: 0.1 }, 0.9);

  // ── Random picks for this visit ──
  const doorOrder = shuffle([0, 1]);
  const drawer = drawers[Math.floor(Math.random() * drawers.length)].querySelector('.drawer__move');
  const seen = new Set();
  const picks = shuffle(rows).map((row) => {
    const pool = shuffle(row).filter((s) => !seen.has(s.dataset.book) && bookData(s).series !== 'Placeholder');
    const s = pool[0] ?? row[0];
    seen.add(s.dataset.book);
    return s;
  });
  const flights = picks.map((s) => makeBook(s, root, layer));
  flights.forEach((f) => gsap.set(f.el, { ...f.start, visibility: 'hidden' }));

  // Where the three books come to rest: fanned out in front of the doors
  const SLOTS = [
    { cx: 110, cy: 300, z: 260, rotationY: 30, rotationZ: -7, rotationX: 4 },
    { cx: 310, cy: 270, z: 330, rotationY: -6, rotationZ: 0, rotationX: 6 },
    { cx: 510, cy: 300, z: 260, rotationY: -34, rotationZ: 7, rotationX: 4 },
  ];

  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: hero, start: 'top top', end: () => `+=${innerHeight * 2.1}`,
      pin: true, scrub: 0.9, anticipatePin: 1,
      onUpdate: (self) => root.classList.toggle('is-open', self.progress > 0.2),
      onLeave: putBack, // scrolled past the almirah with a book still out
      onLeaveBack: putBack,
    },
  });

  tl.to(hero.querySelector('[data-hero-cue]'), { opacity: 0, duration: 0.05 }, 0);

  // 1 · glass doors swing open, a random one first; light slides across the glass
  doorOrder.forEach((i, n) => {
    const door = doors[i];
    tl.to(door.querySelector('.door__glare'), { xPercent: 260, duration: 0.14, ease: 'power1.in' }, 0.02 + n * 0.06)
      .to(door, { rotationY: i === 0 ? -112 : 112, duration: 0.2, ease: 'power2.inOut' }, 0.05 + n * 0.06);
  });
  tl.addLabel('open', 0.3);

  // 2 · a random drawer slides out
  tl.to(drawer, { z: 92, duration: 0.12, ease: 'power2.out' }, 0.24);

  // 3 · three books come out in sequence: pulled straight off the shelf, then turned to face you
  flights.forEach((f, i) => {
    const slot = SLOTS[i];
    const t = 0.36 + i * 0.17;
    const spine = picks[i];
    tl.set(f.el, { visibility: 'visible' }, t)
      .set(spine, { visibility: 'hidden' }, t)
      .to(f.el, { z: 40, y: f.start.y - 8, duration: 0.06, ease: 'power1.out' }, t)
      .to(f.el, {
        x: slot.cx - f.W / 2, y: slot.cy - f.H / 2, z: slot.z,
        rotationY: slot.rotationY, rotationZ: slot.rotationZ, rotationX: slot.rotationX,
        scale: 2, duration: 0.11, ease: 'power2.inOut',
      }, t + 0.06);
  });
  tl.to({}, { duration: 0.1 }); // hold the finished scene before the pin releases

  // ── Clicks ──
  const scrollToOpen = () => {
    const st = tl.scrollTrigger;
    const y = st.start + (st.end - st.start) * (tl.labels.open / tl.duration());
    lenis ? lenis.scrollTo(y, { duration: 1.4 }) : scrollTo({ top: y, behavior: 'smooth' });
  };
  root.addEventListener('click', (e) => {
    const spine = e.target.closest('.spine');
    if (!spine) return;
    if (root.classList.contains('is-open')) takeOut(spine);
    else { scrollToOpen(); setTimeout(() => takeOut(spine), 1300); }
  });
}
