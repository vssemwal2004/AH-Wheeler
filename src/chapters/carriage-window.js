// 03 · Milestones preview: the carriage window
// Desktop: the section pins and the train stops at each milestone in turn.
// Each stop is one full window; between stops the scene slides past (poles,
// platform) and at each stop it *dwells*, so every milestone gets its own moment.
// About one screen of scrolling per milestone. Station dots below are clickable.
// Mobile / reduced motion: a vertical line with stacked stops, no pin.

import gsap from 'gsap';
import { imageBox, esc, page } from '../lib/content.js';
import { createFlap } from '../components/split-flap.js';

const MOVE = 1;     // timeline units to travel between two stops
const DWELL = 1.1;  // timeline units the train waits at each stop
const SCREENS_PER_STOP = 1.05; // scroll distance per stop, in viewport heights

export function initCarriageWindow(data, { reduce, lenis }) {
  const milestones = data.milestones;
  const section = document.querySelector('#milestones');
  const pinEl = section.querySelector('[data-timeline-pin]');
  const glass = section.querySelector('.window__glass');
  const track = section.querySelector('[data-track]');
  const far = section.querySelector('[data-layer="far"]');
  const near = section.querySelector('[data-layer="near"]');
  const line = section.querySelector('[data-route-line]');
  const dotsWrap = section.querySelector('[data-route-dots]');
  const countEl = section.querySelector('[data-route-count]');
  const n = milestones.length;
  if (!n) { section.hidden = true; return; }
  const pad = (i) => String(i).padStart(2, '0');

  track.innerHTML = milestones.map((m, i) => {
    const img = m.image;
    return `
    <li class="stop">
      <div class="stop__card">
        <figure class="stop__figure">
          ${imageBox(img, { ratio: '4/3' })}
          ${img?.caption ? `<figcaption class="stop__caption">${esc(img.caption)}</figcaption>` : ''}
        </figure>
        <div class="stop__text">
          <p class="stop__index">Milestone ${pad(i + 1)} <span>of ${pad(n)}</span></p>
          <p class="stop__year"><span>${esc(m.year)}</span></p>
          <h3 class="stop__title">${esc(m.title)}</h3>
          ${m.summary ? `<p class="stop__body">${esc(m.summary)}</p>` : ''}
          <a class="stop__more" href="${page('timeline')}#${esc(m.id)}">Read on the full timeline <span aria-hidden="true">→</span></a>
        </div>
      </div>
    </li>`;
  }).join('');

  dotsWrap.innerHTML = milestones.map((m, i) =>
    `<button class="route__dot" type="button" style="left: ${n > 1 ? (i / (n - 1)) * 100 : 50}%" aria-label="Go to ${esc(m.year)}: ${esc(m.title)}"><span>${esc(m.year)}</span></button>`).join('');
  const dots = [...dotsWrap.children];
  const flap = createFlap(section.querySelector('[data-route-flap]'), { length: 4, reduce });

  let active = -1;
  function setActive(i) {
    if (i === active) return;
    active = i;
    flap.set(String(milestones[i].year).slice(0, 4));
    countEl.textContent = `${pad(i + 1)} / ${pad(n)}`;
    dots.forEach((d, j) => {
      d.classList.toggle('is-active', j === i);
      d.classList.toggle('is-passed', j < i);
    });
    [...track.children].forEach((s, j) => s.classList.toggle('is-current', j === i));
  }
  setActive(0);

  if (reduce) return;

  const mm = gsap.matchMedia();

  mm.add('(min-width: 900px)', () => {
    section.classList.add('timeline--horizontal');
    const stepW = () => glass.clientWidth;
    const sizeStops = () => track.style.setProperty('--stop-w', `${stepW()}px`);
    sizeStops();

    // stop i is fully in view at timeline time t(i)
    const t = (i) => DWELL * 0.5 + i * (MOVE + DWELL);
    const total = t(n - 1) + DWELL * 0.5;

    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: pinEl, start: 'top top', end: () => `+=${innerHeight * SCREENS_PER_STOP * n}`,
        pin: true, scrub: 1.2, invalidateOnRefresh: true,
        onRefreshInit: sizeStops,
        onUpdate: (self) => {
          const time = self.progress * total;
          gsap.set(line, { scaleX: self.progress });
          // the nearest stop is "current" once the train is more than halfway there
          setActive(Math.min(n - 1, Math.max(0, Math.round((time - DWELL * 0.5) / (MOVE + DWELL)))));
        },
      },
    });

    tl.to({}, { duration: total }, 0); // fixes the timeline length
    for (let i = 1; i < n; i += 1) {
      const start = t(i - 1) + DWELL * 0.5;
      tl.to(track, { x: () => -i * stepW(), duration: MOVE, ease: 'power2.inOut' }, start)
        .to(far, { backgroundPosition: () => `0px 0px, ${-i * stepW() * 0.3}px 0px`, duration: MOVE, ease: 'power2.inOut' }, start)
        .to(near, { backgroundPosition: () => `0px 0px, ${-i * stepW() * 1.4}px 0px`, duration: MOVE, ease: 'power2.inOut' }, start);
    }

    // clicking a station dot scrolls to that stop
    const go = (i) => {
      const st = tl.scrollTrigger;
      const y = st.start + (st.end - st.start) * (t(i) / total);
      lenis ? lenis.scrollTo(y, { duration: 1.6 }) : window.scrollTo({ top: y, behavior: 'smooth' });
    };
    dots.forEach((d, i) => d.addEventListener('click', () => go(i)));

    return () => { section.classList.remove('timeline--horizontal'); gsap.set(track, { x: 0 }); };
  });

  // Phones: the same carriage window, swiped instead of scrolled. The track is a
  // snap-scrolling row; the scenery layers, the route line and the split-flap year follow it.
  mm.add('(max-width: 899px)', () => {
    section.classList.add('timeline--swipe');
    let frame = 0;
    const sync = () => {
      frame = 0;
      const w = track.clientWidth || 1;
      const x = track.scrollLeft;
      const p = n > 1 ? Math.min(1, x / (w * (n - 1))) : 1;
      far.style.backgroundPosition = `0px 0px, ${-x * 0.3}px 0px`;
      near.style.backgroundPosition = `0px 0px, ${-x * 1.4}px 0px`;
      gsap.set(line, { scaleX: p });
      setActive(Math.min(n - 1, Math.max(0, Math.round(x / w))));
    };
    const onScroll = () => { frame ||= requestAnimationFrame(sync); };
    track.addEventListener('scroll', onScroll, { passive: true });
    sync();

    const goTo = (i) => track.scrollTo({ left: i * track.clientWidth, behavior: 'smooth' });
    const onDot = (e) => { const d = e.target.closest('.route__dot'); if (d) goTo(dots.indexOf(d)); };
    dotsWrap.addEventListener('click', onDot);

    gsap.from(glass, {
      y: 40, opacity: 0, rotationX: -10, transformPerspective: 900, transformOrigin: '50% 0%', duration: 1.1, ease: 'expo.out',
      scrollTrigger: { trigger: glass, start: 'top 88%', once: true },
    });

    return () => {
      section.classList.remove('timeline--swipe');
      track.removeEventListener('scroll', onScroll);
      dotsWrap.removeEventListener('click', onDot);
      far.style.backgroundPosition = near.style.backgroundPosition = '';
    };
  });
}
