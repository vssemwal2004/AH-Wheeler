// The archive slideshow in the hero: three photographs per slide, side by side and filling
// the screen, like the pages of a presentation. Once the stall is open (hero.js calls setActive) the next slide comes up
// every 10 seconds; a thin bar shows the time left. Arrows, dots and a pause button change or
// hold it by hand. The timer stops while the slideshow is off screen or the tab is hidden.

import gsap from 'gsap';
import { esc, asset } from '../lib/content.js';

const PER = 3;
const HOLD = 10; // seconds per slide

const card = (p) => `
  <figure class="reel__card">
    <span class="reel__photo"><img src="${esc(asset(p.src))}" alt="${esc(p.alt || p.caption || '')}" loading="lazy" decoding="async"></span>
    ${p.caption ? `<figcaption class="reel__caption">${esc(p.caption)}</figcaption>` : ''}
  </figure>`;

export function makeSlideshow(reel, photos, { auto = true } = {}) {
  const deck = reel.querySelector('[data-reel-deck]');
  const dotsEl = reel.querySelector('[data-reel-dots]');
  const playBtn = reel.querySelector('[data-reel-play]');
  const bar = reel.querySelector('[data-reel-timer]');

  // slides of three; the last one is topped up from the start of the list
  const n = Math.max(1, Math.ceil(photos.length / PER));
  deck.innerHTML = Array.from({ length: n }, (_, s) => {
    const set = Array.from({ length: Math.min(PER, photos.length) }, (_, i) => photos[(s * PER + i) % photos.length]);
    return `<div class="reel__slide" role="group" aria-roledescription="slide" aria-label="${s + 1} of ${n}"${s ? ' aria-hidden="true"' : ''}>${set.map(card).join('')}</div>`;
  }).join('');
  const slides = [...deck.children];
  // a photograph that cannot load leaves no empty mount behind
  deck.querySelectorAll('img').forEach((img) => img.addEventListener('error', () => { img.closest('.reel__card').hidden = true; }, { once: true }));
  // the first slide's photographs load with the page, so they are ready when the stall opens
  slides[0].querySelectorAll('img').forEach((img) => { img.loading = 'eager'; });

  dotsEl.innerHTML = slides.map((_, i) => `<button type="button" aria-label="Show photographs ${i * PER + 1}–${Math.min(photos.length, i * PER + PER)}"${i ? '' : ' aria-current="true"'}></button>`).join('');
  const dots = [...dotsEl.children];
  if (n < 2) reel.querySelector('.reel__controls').hidden = true;

  let cur = 0, active = false, paused = !auto, timer = null;
  const cards = (s) => s.querySelectorAll('.reel__card');

  function go(next, dir = 1) {
    next = (next + n) % n;
    if (next === cur) return;
    const out = slides[cur], inn = slides[next];
    gsap.killTweensOf([...cards(out), ...cards(inn)]);
    gsap.to(cards(out), {
      opacity: 0, xPercent: -8 * dir, duration: 0.5, stagger: 0.06, ease: 'power2.in',
      onComplete: () => { out.setAttribute('aria-hidden', 'true'); gsap.set(cards(out), { clearProps: 'opacity,transform' }); },
    });
    inn.removeAttribute('aria-hidden');
    gsap.fromTo(cards(inn), { opacity: 0, xPercent: 10 * dir }, {
      opacity: 1, xPercent: 0, duration: 0.85, stagger: 0.1, ease: 'power3.out', delay: 0.25,
    });
    dots[cur].removeAttribute('aria-current');
    dots[next].setAttribute('aria-current', 'true');
    cur = next;
    restart();
  }

  // the 10-second timer is the bar itself: when it fills, the next slide comes up
  // while a slide is up its photographs slowly close in (it resets with every slide)
  let drift = null;
  function restart() {
    timer?.kill();
    gsap.set(bar, { scaleX: 0 });
    drift?.kill();
    const imgs = slides[cur].querySelectorAll('img');
    gsap.set(deck.querySelectorAll('img'), { scale: 1 });
    if (!active || paused || document.hidden || n < 2) return;
    drift = gsap.to(imgs, { scale: 1.07, duration: HOLD + 1, ease: 'none' });
    timer = gsap.to(bar, { scaleX: 1, duration: HOLD, ease: 'none', onComplete: () => go(cur + 1) });
  }

  reel.querySelector('[data-reel-prev]').addEventListener('click', () => go(cur - 1, -1));
  reel.querySelector('[data-reel-next]').addEventListener('click', () => go(cur + 1, 1));
  dots.forEach((d, i) => d.addEventListener('click', () => go(i, i > cur ? 1 : -1)));
  playBtn.addEventListener('click', () => {
    paused = !paused;
    playBtn.setAttribute('aria-pressed', String(paused));
    playBtn.setAttribute('aria-label', paused ? 'Play the slideshow' : 'Pause the slideshow');
    deck.setAttribute('aria-live', paused ? 'polite' : 'off');
    restart();
  });
  document.addEventListener('visibilitychange', restart);

  return {
    // hero.js: true while the slideshow is up on screen
    setActive(on) {
      if (on === active) return;
      active = on;
      if (on && !restart.seen) { // first time up: the three photographs rise in, one after another
        restart.seen = true;
        gsap.fromTo(cards(slides[cur]), { opacity: 0, yPercent: 6 }, {
          opacity: 1, yPercent: 0, duration: 0.9, stagger: 0.12, ease: 'power3.out',
        });
      }
      restart();
    },
  };
}
