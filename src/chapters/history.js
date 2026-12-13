// 02 · History & Legacy (home page)
// Desktop: the chapters (admin › History chapters) sit on the faces of a 3D cube. The section pins and the
// cube rolls one face per scroll step (dwell → roll → dwell), with the chapter rail
// on the left tracking progress. Mobile / reduced motion: chapters stack, no 3D.
// Chapters I–III, the heading, figures and the four generations come from the section
// home.history; chapters added under the admin's History chapters follow chapter III.

import gsap from 'gsap';
import { f, im, esc, pair, paras, imageBox, page } from '../lib/content.js';

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];

function mount(image, { ratio, cls = '' }) {
  return `<figure class="mount ${cls}">${imageBox(image, { ratio })}${image?.caption ? `<figcaption class="mount__caption">${esc(image.caption)}</figcaption>` : ''}</figure>`;
}

// One chapter = one face. Layout follows the content: a quote or the maroon theme gets the
// dark "nation" sheet, two or more photographs make a collage, sides alternate.
function face(c, i) {
  const [a, b] = c.images || [];
  const dark = c.theme === 'maroon';
  const media = dark && a
    ? `<figure class="history__map">${imageBox(a, { ratio: '5/4' })}${a.caption ? `<figcaption class="mount__caption">${esc(a.caption)}</figcaption>` : ''}</figure>`
    : b ? `<div class="history__collage">${mount(a, { ratio: '3/2', cls: 'mount--wide' })}${mount(b, { ratio: '5/7', cls: 'mount--tall mount--tilt-r' })}</div>`
      : a ? mount(a, { ratio: '4/3', cls: i % 2 ? 'mount--tilt-r' : 'mount--tilt-l' }) : '';
  const text = `
    <div class="history__text">
      <p class="history__kicker">${ROMAN[i] || i + 1} · ${esc(c.label)}</p>
      ${c.quote ? `<blockquote class="history__quote">“${esc(c.quote)}”</blockquote>` : ''}
      ${c.title && !(c.quote && dark) ? `<h3 class="h3">${esc(c.title)}</h3>` : ''}
      ${paras(c.summary, i === 0 ? 'dropcap' : '')}
    </div>`;
  const flip = i % 2 === 1; // text first on odd faces
  return `
    <article class="hface${dark ? ' hface--nation' : ''}${media ? (flip ? ' hface--text-first' : ' hface--media-first') : ' hface--solo'}">
      ${flip ? text + media : media + text}
      <span class="hface__shade" aria-hidden="true"></span>
    </article>`;
}

function render(data) {
  const v = (k) => f(data, `home.history.${k}`);
  const img = (k) => im(data, 'home.history', k);
  // The three built-in chapters (Pages › Home › History & Legacy), exactly as before,
  // then any chapters added under History chapters.
  const builtIn = [
    { label: 'Origins', title: v('originTitle'), summary: v('originText'), images: [img('stall')].filter(Boolean) },
    { label: 'The Banerjee Family', title: v('familyTitle'), summary: v('familyText'), images: [img('family'), img('shastri')].filter(Boolean) },
    { label: 'In Service of the Nation', theme: 'maroon', quote: v('nationQuote'), summary: v('nationText'), images: [img('network')].filter(Boolean) },
  ];
  const chapters = [...builtIn, ...(data.chapters || [])];
  const facts = [1, 2, 3, 4].map((i) => pair(v(`fact${i}`))).filter(([n]) => n);
  const gens = [1, 2, 3, 4].map((i) => pair(v(`gen${i}`))).filter(([n]) => n);
  const labels = [...chapters.map((c) => c.label), ...(gens.length ? ['Four generations'] : [])];
  const g = chapters.length;

  return `
  <div class="container">
    <header class="history__head">
      <div class="board" data-board>
        <span class="board__en">HISTORY &amp; LEGACY</span>
        <span class="board__hi" lang="hi">इतिहास और विरासत</span>
        <span class="board__meta">CH. 02</span>
      </div>
      <div class="history__intro">
        <p class="eyebrow">Our Story</p>
        <h2 class="h2">${esc(v('title'))}</h2>
      </div>
      <div class="lede history__lede reveal-up">${paras(v('lede'))}</div>
    </header>
  </div>

  <div class="hcube" data-hcube>
    <div class="container hcube__frame">
      <nav class="hcube__rail" aria-label="History chapters">
        <span class="hcube__rail-line" aria-hidden="true"><i data-hcube-progress></i></span>
        ${labels.map((l, i) => `<button type="button" class="hcube__stop" data-hcube-stop="${i}"><span class="hcube__no">${ROMAN[i] || i + 1}</span><span class="hcube__label">${esc(l)}</span></button>`).join('')}
      </nav>

      <div class="hcube__stage" data-hcube-stage>
        <div class="hcube__box" data-hcube-box>
          ${chapters.map(face).join('')}
          ${gens.length ? `
          <article class="hface hface--gens">
            <div class="hface__gens-head">
              <p class="history__kicker">${ROMAN[g] || g + 1} · Four generations</p>
              <h3 class="h3">One name, four generations</h3>
            </div>
            <ol class="gens" role="list">
              ${gens.map(([names, note], i) => `<li class="gen"><span class="gen__no">${ROMAN[i]}</span><span class="gen__names">${esc(names)}</span><span class="gen__note">${esc(note)}</span></li>`).join('')}
            </ol>
            <a class="link-arrow" href="${page('history')}">Read the full history <span aria-hidden="true">→</span></a>
            <span class="hface__shade" aria-hidden="true"></span>
          </article>` : ''}
        </div>
      </div>
    </div>
  </div>

  <div class="container">
    <ul class="history__facts" role="list">
      ${facts.map(([n, label]) => `<li><span class="history__num" data-count="${esc(n)}">${esc(n)}</span><span class="history__fact">${esc(label)}</span></li>`).join('')}
    </ul>
  </div>`;
}

// Figures count up when they scroll into view ("~315" keeps its prefix)
function countUp(el) {
  const m = el.dataset.count.match(/^(\D*)(\d+)(\D*)$/);
  if (!m) return;
  const [, pre, num, post] = m;
  const target = Number(num);
  const from = target > 1000 ? target - 120 : 0; // years count up from just before
  const o = { v: from };
  gsap.to(o, {
    v: target, duration: 1.8, ease: 'power3.out',
    scrollTrigger: { trigger: el, start: 'top 90%', once: true },
    onUpdate: () => { el.textContent = `${pre}${Math.round(o.v)}${post}`; },
  });
}

export function initHistory(data, { reduce, lenis }) {
  const section = document.querySelector('#history');
  section.innerHTML = render(data);

  const wrap = section.querySelector('[data-hcube]');
  const stage = section.querySelector('[data-hcube-stage]');
  const box = section.querySelector('[data-hcube-box]');
  const faces = [...box.children];
  const stops = [...section.querySelectorAll('[data-hcube-stop]')];
  const progressBar = section.querySelector('[data-hcube-progress]');
  const n = faces.length;
  if (!n) { wrap.hidden = true; return; }

  const setActive = (i) => stops.forEach((s, j) => {
    s.classList.toggle('is-active', j === i);
    s.classList.toggle('is-passed', j < i);
  });
  setActive(0);

  if (reduce) { wrap.classList.add('hcube--flat'); return; }
  section.querySelectorAll('[data-count]').forEach(countUp);

  const mm = gsap.matchMedia();
  mm.add('(min-width: 1000px) and (min-height: 600px)', () => {
    wrap.classList.add('hcube--3d');
    let depth = 0;
    const layout = () => {
      depth = stage.clientHeight / 2; // the cube rolls about its horizontal axis
      // rotate first, then push out along the face's own normal (GSAP would translate first)
      faces.forEach((face, i) => { face.style.transform = `rotateX(${-90 * i}deg) translateZ(${depth}px)`; });
    };
    const shade = (angle) => faces.forEach((face, i) => {
      const off = Math.min(1, Math.abs(angle - 90 * i) / 90);
      face.style.setProperty('--shade', (off * 0.75).toFixed(3));
      face.style.visibility = off >= 1 ? 'hidden' : 'visible'; // keep hidden faces from catching clicks
      face.inert = off > 0.5;
    });
    const state = { angle: 0 };
    const apply = () => {
      gsap.set(box, { z: -depth, rotationX: state.angle });
      shade(state.angle);
      setActive(Math.round(state.angle / 90)); // follows the scrubbed cube, not just scroll events
    };
    layout();
    apply();

    const DWELL = 0.7;
    const TURN = 1;
    const at = (i) => DWELL * 0.5 + i * (TURN + DWELL);
    const total = at(n - 1) + DWELL * 0.5;

    const tl = gsap.timeline({
      defaults: { ease: 'power2.inOut' },
      scrollTrigger: {
        trigger: wrap, start: 'top top', end: () => `+=${innerHeight * 0.95 * n}`,
        pin: true, scrub: 1, invalidateOnRefresh: true,
        onRefreshInit: () => { layout(); apply(); },
        onUpdate: (self) => {
          progressBar.style.transform = `scaleY(${self.progress})`;
        },
      },
    });
    tl.to({}, { duration: total }, 0);
    for (let i = 1; i < n; i += 1) {
      tl.to(state, { angle: 90 * i, duration: TURN, onUpdate: apply }, at(i - 1) + DWELL * 0.5);
      // the cube eases back a touch while it turns, like a real block lifted and set down
      tl.fromTo(stage, { scale: 1 }, { scale: 0.92, duration: TURN / 2, ease: 'sine.out', immediateRender: false }, at(i - 1) + DWELL * 0.5)
        .to(stage, { scale: 1, duration: TURN / 2, ease: 'sine.in' }, at(i - 1) + DWELL * 0.5 + TURN / 2);
    }

    stops.forEach((s, i) => s.addEventListener('click', () => {
      const st = tl.scrollTrigger;
      const y = st.start + (st.end - st.start) * (at(i) / total);
      lenis ? lenis.scrollTo(y, { duration: 1.4 }) : window.scrollTo({ top: y, behavior: 'smooth' });
    }));

    return () => {
      wrap.classList.remove('hcube--3d');
      gsap.set([box, stage, ...faces], { clearProps: 'transform' });
      faces.forEach((face) => { face.style.visibility = ''; face.inert = false; face.style.removeProperty('--shade'); });
    };
  });

  // Phones and tablets: the chapters become app tabs. One chapter shows at a time and
  // changing chapter (tap a tab, swipe, or prev/next) turns the cube about its vertical axis.
  mm.add('(max-width: 999px)', () => {
    wrap.classList.add('hcube--tabs');
    const tabs = section.querySelector('.hcube__rail');
    const pager = document.createElement('div');
    pager.className = 'hcube__pager';
    pager.innerHTML = `
      <button type="button" class="hcube__nav" data-dir="-1" aria-label="Previous chapter">←</button>
      <span class="hcube__count" aria-live="polite"></span>
      <button type="button" class="hcube__nav" data-dir="1" aria-label="Next chapter">→</button>`;
    stage.after(pager);
    const count = pager.querySelector('.hcube__count');
    const [prevBtn, nextBtn] = pager.querySelectorAll('button');
    let cur = 0;
    let busy = false;

    const show = (i) => {
      faces.forEach((f, j) => { f.classList.toggle('is-off', j !== i); f.inert = j !== i; });
      setActive(i);
      stops.forEach((s, j) => s.setAttribute('aria-selected', String(j === i)));
      stops[i].scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
      count.textContent = `Chapter ${ROMAN[i]} of ${ROMAN[n - 1]}`;
      prevBtn.disabled = i === 0;
      nextBtn.disabled = i === n - 1;
    };
    stops.forEach((s) => s.setAttribute('role', 'tab'));
    tabs.setAttribute('role', 'tablist');
    show(0);

    const go = (to) => {
      if (busy || to === cur || to < 0 || to >= n) return;
      const dir = to > cur ? 1 : -1;
      const from = faces[cur];
      const next = faces[to];
      cur = to;
      // bring the chapter's top into view under the sticky tabs
      const top = wrap.getBoundingClientRect().top;
      if (top < 0) lenis ? lenis.scrollTo(wrap, { offset: -64, duration: 0.6 }) : wrap.scrollIntoView({ behavior: 'smooth' });
      busy = true;
      next.classList.remove('is-off');
      from.classList.add('is-leaving');
      show(to);
      from.classList.remove('is-off'); // keep it visible while it turns away
      gsap.timeline({
        defaults: { duration: 0.75, ease: 'power3.inOut' },
        onComplete: () => {
          from.classList.remove('is-leaving');
          from.classList.add('is-off');
          gsap.set([from, next], { clearProps: 'transform,transformOrigin,opacity' });
          from.style.removeProperty('--shade'); next.style.removeProperty('--shade');
          busy = false;
        },
      })
        .fromTo(from, { rotationY: 0, transformOrigin: dir > 0 ? '0% 50%' : '100% 50%', '--shade': 0 },
          { rotationY: 90 * dir, '--shade': 0.7 }, 0)
        .fromTo(next, { rotationY: -90 * dir, transformOrigin: dir > 0 ? '100% 50%' : '0% 50%', '--shade': 0.7 },
          { rotationY: 0, '--shade': 0 }, 0)
        .fromTo(stage, { scale: 1 }, { scale: 0.94, duration: 0.375, ease: 'sine.out', yoyo: true, repeat: 1 }, 0);
    };

    const onStop = (e) => go(Number(e.currentTarget.dataset.hcubeStop));
    const onPager = (e) => { const b = e.target.closest('[data-dir]'); if (b) go(cur + Number(b.dataset.dir)); };
    stops.forEach((s) => s.addEventListener('click', onStop));
    pager.addEventListener('click', onPager);

    // swipe left / right on the chapter
    let sx = 0; let sy = 0;
    const onStart = (e) => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; };
    const onEnd = (e) => {
      const dx = e.changedTouches[0].clientX - sx;
      const dy = e.changedTouches[0].clientY - sy;
      if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.6) go(cur + (dx < 0 ? 1 : -1));
    };
    stage.addEventListener('touchstart', onStart, { passive: true });
    stage.addEventListener('touchend', onEnd, { passive: true });

    gsap.from(stage, {
      y: 50, opacity: 0, rotationX: -12, transformPerspective: 900, transformOrigin: '50% 0%', duration: 1.1, ease: 'expo.out',
      scrollTrigger: { trigger: stage, start: 'top 88%', once: true },
    });

    return () => {
      wrap.classList.remove('hcube--tabs');
      pager.remove();
      stops.forEach((s) => { s.removeEventListener('click', onStop); s.removeAttribute('role'); s.removeAttribute('aria-selected'); });
      tabs.removeAttribute('role');
      stage.removeEventListener('touchstart', onStart);
      stage.removeEventListener('touchend', onEnd);
      faces.forEach((f) => { f.classList.remove('is-off', 'is-leaving'); f.inert = false; });
    };
  });

  // Wide but short screens: the chapters simply stack
  mm.add('(min-width: 1000px) and (max-height: 599px)', () => {
    wrap.classList.add('hcube--flat');
    faces.forEach((face) => gsap.from(face, {
      y: 50, opacity: 0, rotationX: -12, transformPerspective: 900, transformOrigin: '50% 0%', duration: 1.1, ease: 'expo.out',
      scrollTrigger: { trigger: face, start: 'top 88%', once: true },
    }));
    return () => wrap.classList.remove('hcube--flat');
  });
}
