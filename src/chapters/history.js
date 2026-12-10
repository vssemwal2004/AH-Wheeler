// 02 · History & Legacy (home page)
// Desktop: the four chapters sit on the faces of a 3D cube. The section pins and the
// cube rolls one face per scroll step (dwell → roll → dwell), with the chapter rail
// on the left tracking progress. Mobile / reduced motion: chapters stack, no 3D.
// All text and images come from the admin (section home.history).

import gsap from 'gsap';
import { f, im, esc, pair, paras, imageBox, page } from '../lib/content.js';

const CHAPTERS = ['Origins', 'The Banerjee Family', 'In Service of the Nation', 'Four Generations'];
const ROMAN = ['I', 'II', 'III', 'IV'];

function mount(image, { ratio, cls = '' }) {
  return `<figure class="mount ${cls}">${imageBox(image, { ratio })}${image?.caption ? `<figcaption class="mount__caption">${esc(image.caption)}</figcaption>` : ''}</figure>`;
}

function render(data) {
  const v = (k) => f(data, `home.history.${k}`);
  const img = (k) => im(data, 'home.history', k);
  const facts = [1, 2, 3, 4].map((i) => pair(v(`fact${i}`))).filter(([n]) => n);
  const gens = [1, 2, 3, 4].map((i) => pair(v(`gen${i}`))).filter(([n]) => n);
  const kicker = (i) => `<p class="history__kicker">${ROMAN[i]} · ${CHAPTERS[i]}</p>`;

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
        ${CHAPTERS.map((c, i) => `<button type="button" class="hcube__stop" data-hcube-stop="${i}"><span class="hcube__no">${ROMAN[i]}</span><span class="hcube__label">${c}</span></button>`).join('')}
      </nav>

      <div class="hcube__stage" data-hcube-stage>
        <div class="hcube__box" data-hcube-box>
          <article class="hface hface--origin">
            ${mount(img('stall'), { ratio: '4/3', cls: 'mount--tilt-l' })}
            <div class="history__text">
              ${kicker(0)}
              <h3 class="h3">${esc(v('originTitle'))}</h3>
              ${paras(v('originText'), 'dropcap')}
            </div>
            <span class="hface__shade" aria-hidden="true"></span>
          </article>

          <article class="hface hface--family">
            <div class="history__text">
              ${kicker(1)}
              <h3 class="h3">${esc(v('familyTitle'))}</h3>
              ${paras(v('familyText'))}
            </div>
            <div class="history__collage">
              ${mount(img('family'), { ratio: '3/2', cls: 'mount--wide' })}
              ${mount(img('shastri'), { ratio: '5/7', cls: 'mount--tall mount--tilt-r' })}
            </div>
            <span class="hface__shade" aria-hidden="true"></span>
          </article>

          <article class="hface hface--nation">
            <figure class="history__map">${imageBox(img('network'), { ratio: '5/4' })}${img('network')?.caption ? `<figcaption class="mount__caption">${esc(img('network').caption)}</figcaption>` : ''}</figure>
            <div class="history__text">
              ${kicker(2)}
              ${v('nationQuote') ? `<blockquote class="history__quote">“${esc(v('nationQuote'))}”</blockquote>` : ''}
              ${paras(v('nationText'))}
            </div>
            <span class="hface__shade" aria-hidden="true"></span>
          </article>

          <article class="hface hface--gens">
            <div class="hface__gens-head">
              ${kicker(3)}
              <h3 class="h3">One name, four generations</h3>
            </div>
            <ol class="gens" role="list">
              ${gens.map(([names, note], i) => `<li class="gen"><span class="gen__no">${ROMAN[i]}</span><span class="gen__names">${esc(names)}</span><span class="gen__note">${esc(note)}</span></li>`).join('')}
            </ol>
            <a class="link-arrow" href="${page('history')}">Read the full history <span aria-hidden="true">→</span></a>
            <span class="hface__shade" aria-hidden="true"></span>
          </article>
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

  mm.add('(max-width: 999px), (max-height: 599px)', () => {
    wrap.classList.add('hcube--flat');
    faces.forEach((face) => gsap.from(face, {
      y: 50, opacity: 0, rotationX: -12, transformPerspective: 900, transformOrigin: '50% 0%', duration: 1.1, ease: 'expo.out',
      scrollTrigger: { trigger: face, start: 'top 88%', once: true },
    }));
    return () => wrap.classList.remove('hcube--flat');
  });
}
