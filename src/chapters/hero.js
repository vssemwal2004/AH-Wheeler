// Chapter 0 · The Wheeler Stall
// A platform bookstall after the real A.H. Wheeler kiosks. The site header is its signboard;
// below it a looping backlit band of India's landmarks, glass almirahs with magazines and cloth-bound
// books, and the counter with the headline.
// On load its lights come on. The section then pins for about three screens and scrolling:
//   1 · swings the glass doors of the front almirahs open, the lights inside come up and a
//       few books lean out of their shelves
//   2 · moves the view into the almirahs
//   3 · dims the stall and brings up the archive slideshow: three photographs at a time,
//       the next three every 10 seconds (components/slideshow.js). The section stays pinned
//       a little longer so it can be seen, then the next section scrolls in.
// Landmarks: admin › Home › Hero › Famous places. Photographs: admin › Home › Hero › Photo reel.
// Only transforms and opacities change while scrolling, each on its own layer.

import gsap from 'gsap';
import { SplitText } from 'gsap/SplitText';
import { stockWindows, fillPlaces, runBand } from '../components/kiosk.js';
import { makeSlideshow } from '../components/slideshow.js';
import { setCondensePoint } from '../components/masthead.js';
import { im, esc, asset } from '../lib/content.js';
import { defaultContent } from '../../shared/schema.js';

// past this the stall's texture only gets softer
const MAX_ZOOM = 1.9;

// Credits that the photographs' licences ask for: the landmarks, after the fixed entry for
// the platform behind the stall.
function fillCredits(details, places) {
  const list = details.querySelector('[data-credits-list]');
  list.insertAdjacentHTML('afterbegin', places.filter((p) => p?.credit).map((p) => `
    <li><b>${esc(p.caption || p.alt || 'Photograph')}</b>: ${p.creditUrl
      ? `<a href="${esc(p.creditUrl)}" target="_blank" rel="noopener">${esc(p.credit)}</a>`
      : esc(p.credit)}</li>`).join(''));
  // close when clicking anywhere else
  document.addEventListener('click', (e) => { if (details.open && !details.contains(e.target)) details.open = false; });
}

// Position of an element's box inside `root`, from layout offsets (they ignore transforms,
// so this is right at any point of the scroll).
function boxIn(el, root) {
  let x = 0, y = 0;
  for (let n = el; n && n !== root; n = n.offsetParent) { x += n.offsetLeft; y += n.offsetTop; }
  return { x, y, w: el.offsetWidth, h: el.offsetHeight };
}

export function initHero(data, { reduce }) {
  const hero = document.querySelector('#hero');
  const kiosk = hero.querySelector('[data-kiosk]');
  const fitEl = hero.querySelector('[data-kiosk-fit]');
  const windows = hero.querySelector('[data-zoom-to]');
  const platform = hero.querySelector('[data-platform]');
  const reel = hero.querySelector('[data-reel]');

  // Shelves are stocked to their width: restock when the stall's size really changes.
  let pulled = stockWindows(kiosk);
  let stocked = [kiosk.clientWidth, innerHeight];
  new ResizeObserver(() => requestAnimationFrame(() => {
    const now = [kiosk.clientWidth, innerHeight];
    if (Math.abs(now[0] - stocked[0]) > 24 || Math.abs(now[1] - stocked[1]) > 60) { stocked = now; pulled = stockWindows(kiosk); }
  })).observe(kiosk);

  const builtIn = defaultContent()['home.hero'].images.places;
  const places = (im(data, 'home.hero', 'places') || []).filter((p) => p?.src);
  const bands = fillPlaces(kiosk, places, builtIn);
  runBand(bands, { stage: hero.querySelector('[data-hero-stage]'), still: reduce });
  fillCredits(hero.querySelector('[data-hero-credits]'), places.length ? places : builtIn);

  const photos = (im(data, 'home.hero', 'reel') || []).filter((p) => p?.src);
  const show = photos.length ? makeSlideshow(reel, photos, { auto: !reduce }) : null;
  if (!show) reel.hidden = true;

  // ── Reduced motion: the doors simply stand open; the slides sit below the stall, changed by hand ──
  if (reduce) {
    reel.classList.add('reel--static');
    hero.after(reel);
    return;
  }

  // ── Intro on load: the stall fades up, the LED strips flicker on, the landmarks light up ──
  const words = SplitText.create(hero.querySelector('[data-hero-title]'), { type: 'words', mask: 'words' }).words;
  const lit = bands.map((b) => b.firstElementChild);
  const leds = kiosk.querySelectorAll('.kface__led');
  gsap.timeline({ defaults: { ease: 'expo.out' } })
    .from(fitEl, { opacity: 0, duration: 1.1, ease: 'power2.out' }, 0)
    .fromTo(leds, { opacity: 0.15 }, {
      keyframes: [{ opacity: 0.85, duration: 0.07 }, { opacity: 0.2, duration: 0.09 }, { opacity: 0.95, duration: 0.06 }, { opacity: 0.35, duration: 0.07 }, { opacity: 1, duration: 0.4 }],
      ease: 'none',
    }, 0.3)
    .fromTo(lit, { opacity: 0.12 }, { opacity: 1, duration: 0.8, stagger: 0.15, ease: 'power2.out' }, 0.5)
    .from(hero.querySelector('[data-hero-eyebrow]'), { opacity: 0, y: 14, duration: 1 }, 0.55)
    .from(words, { yPercent: 110, duration: 1.1, stagger: 0.06 }, 0.6)
    .from([hero.querySelector('[data-hero-sub]'), hero.querySelector('[data-hero-actions]'), hero.querySelector('[data-hero-cue]')],
      { opacity: 0, y: 14, duration: 1, stagger: 0.1 }, 0.95);

  // ── The scroll scene ──
  const leaves = [...hero.querySelectorAll('[data-leaf]')];
  const dims = [...windows.querySelectorAll('.bay__dim')];
  const lean = { p: 0 };
  // zoom so the front almirahs fill the screen, their centre at the screen's centre, never so
  // far that the edge of the stage shows (transform-origin is the stage's top-left corner)
  const zoom = () => {
    const b = boxIn(windows, fitEl);
    const W = fitEl.offsetWidth, H = fitEl.offsetHeight;
    const s = Math.min(MAX_ZOOM, Math.max(innerWidth / b.w, innerHeight / b.h) * 1.04);
    const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
    return {
      s,
      x: clamp(W / 2 - (b.x + b.w / 2) * s, W - W * s, 0),
      y: clamp(H / 2 - (b.y + b.h / 2) * s, H - H * s, 0),
    };
  };

  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: hero, start: 'top top', end: () => `+=${innerHeight * (show ? 2.2 : 1.1)}`,
      pin: true, scrub: 0.7, anticipatePin: 1, invalidateOnRefresh: true, fastScrollEnd: true,
      // the slideshow's timer runs only while it is up on screen (from 0.5 of the way: see 3)
      onUpdate: (self) => show?.setActive(self.isActive && self.progress > 0.5),
      onToggle: (self) => { if (!self.isActive) show?.setActive(false); },
    },
  });

  tl.to(hero.querySelector('[data-hero-cue]'), { opacity: 0, duration: 0.03 }, 0);

  // 1 · the glass doors swing open, outer pair first; light slides across each pane
  leaves.forEach((leaf, n) => {
    const left = leaf.classList.contains('leaf--l');
    const at = 0.015 + [0, 2, 3, 1][n % 4] * 0.022; // outer doors, then the two by the centre post
    tl.to(leaf.querySelector('.leaf__glare'), { xPercent: 260, duration: 0.08, ease: 'power1.in' }, at)
      .to(leaf, { rotationY: left ? -108 : 108, duration: 0.12, ease: 'power2.inOut' }, at + 0.01);
  });
  tl.to(dims, { opacity: 0, duration: 0.1 }, 0.03)
    // a few books lean out (through a proxy: the shelves may have been restocked since load)
    .to(lean, {
      p: 1, duration: 0.08, ease: 'back.out(2.2)',
      onUpdate: () => pulled.forEach((el) => { el.style.transform = `translateY(${-3 * lean.p}px) rotate(${-13 * lean.p}deg)`; }),
    }, 0.1)
    .to(platform, { scale: 1.08, duration: 0.36 }, 0.02);

  // 2 · into the almirahs: the view pushes in
  tl.fromTo(fitEl,
    { scale: 1, x: 0, y: 0 },
    { scale: () => zoom().s, x: () => zoom().x, y: () => zoom().y, duration: 0.22, ease: 'power2.inOut', immediateRender: false }, 0.06);

  if (!show) { tl.to({}, { duration: 0.06 }); return; }

  // the big signboard belongs to the stall as it first stands: the header condenses as the
  // slideshow comes up (0.25 on the timeline, see below)
  const SLIDES_AT = 0.25;

  // 3 · the stall dims and the slideshow comes up; the section then stays pinned a while
  //     (the hold below) so the slides can be seen before the next section scrolls in
  tl.to(hero.querySelector('[data-hero-shade]'), { opacity: 1, duration: 0.08 }, 0.22)
    .fromTo(reel, { autoAlpha: 0, scale: 0.96 }, { autoAlpha: 1, scale: 1, duration: 0.08, ease: 'power2.out', immediateRender: false }, SLIDES_AT)
    .to({}, { duration: 0.35 }, 0.33);
  setCondensePoint(() => {
    const st = tl.scrollTrigger;
    return st.start + (st.end - st.start) * (SLIDES_AT / tl.duration());
  });
}
