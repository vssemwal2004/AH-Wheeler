// History & Legacy page: chapters (origin & evolution · people & family legacy ·
// publishing & cultural role), each with text and photographs from the admin,
// a sticky chapter index, the four generations and a route on to the timeline.

import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { pageHero, gallery, main, initLightbox, initPageHero, done } from './common.js';
import { bootPage } from '../lib/boot.js';
import { f, im, esc, pair, page } from '../lib/content.js';

const CHAPTERS = [['history.origins', 'I'], ['history.people', 'II'], ['history.culture', 'III']];

bootPage('history', (data, ctx) => {
  const v = (k) => f(data, k);
  const gens = [1, 2, 3, 4].map((i) => pair(v(`home.history.gen${i}`))).filter(([n]) => n);

  main().innerHTML = `
    ${pageHero({ en: 'HISTORY & LEGACY', hi: 'इतिहास और विरासत', title: v('history.intro.title'), lede: v('history.intro.lede'), image: im(data, 'history.intro', 'cover'), crumbs: [['History & Legacy']] })}

    <section class="page-section theme-paper">
      <div class="container chapters">
        <nav class="chapters__index" aria-label="Chapters">
          <p class="eyebrow">Chapters</p>
          ${CHAPTERS.map(([id, no]) => `<a href="#${id.split('.')[1]}" data-chapter-link><span>${no}</span>${esc(v(`${id}.title`))}</a>`).join('')}
          <a href="#generations" data-chapter-link><span>IV</span>Four generations</a>
        </nav>
        <div class="chapters__body">
          ${CHAPTERS.map(([id, no]) => `
          <article class="chapter-block" id="${id.split('.')[1]}">
            <p class="history__kicker">Chapter ${no}</p>
            <h2 class="h2 chapter-block__title">${esc(v(`${id}.title`))}</h2>
            <div class="prose${no === 'I' ? ' prose--lead' : ''}">${v(`${id}.body`)}</div>
            ${gallery(im(data, id, 'gallery'))}
          </article>`).join('')}

          <article class="chapter-block" id="generations">
            <p class="history__kicker">Chapter IV</p>
            <h2 class="h2 chapter-block__title">Four generations, one name</h2>
            <ol class="gens gens--page" role="list">
              ${gens.map(([names, note], i) => `<li class="gen" data-tilt-in><span class="gen__no">${['I', 'II', 'III', 'IV'][i]}</span><span class="gen__names">${esc(names)}</span><span class="gen__note">${esc(note)}</span></li>`).join('')}
            </ol>
          </article>
        </div>
      </div>
    </section>

    <section class="page-section theme-green band">
      <div class="container band__inner">
        <p class="band__text" data-cube>Follow the journey from 1877 to 2027.</p>
        <div class="band__actions">
          <a class="btn btn--brass" href="${page('timeline')}">Timeline &amp; milestones</a>
          <a class="btn btn--ghost" href="${page('chronicles')}">The archive</a>
        </div>
      </div>
    </section>`;

  initLightbox();
  initPageHero(ctx);

  // highlight the chapter being read
  const links = [...document.querySelectorAll('[data-chapter-link]')];
  document.querySelectorAll('.chapter-block').forEach((block, i) => {
    ScrollTrigger.create({
      trigger: block, start: 'top 45%', end: 'bottom 45%',
      onToggle: (self) => self.isActive && links.forEach((a, j) => a.classList.toggle('is-active', j === i)),
    });
  });
  done();
});
