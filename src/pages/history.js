// History & Legacy page: chapters (origin & evolution · people & family legacy ·
// publishing & cultural role), then any chapters added under the admin's History chapters,
// each with text and photographs, a sticky chapter index, the four generations and a route
// on to the timeline.

import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { pageHero, gallery, main, initLightbox, initPageHero, done } from './common.js';
import { bootPage } from '../lib/boot.js';
import { f, im, esc, pair, page } from '../lib/content.js';

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
const no = (i) => ROMAN[i] || String(i + 1);
const slug = (c, i) => `chapter-${i + 1}-${c.label.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`;

bootPage('history', (data, ctx) => {
  const v = (k) => f(data, k);
  const gens = [1, 2, 3, 4].map((i) => pair(v(`home.history.gen${i}`))).filter(([n]) => n);
  // the three built-in chapters (Pages › History & Legacy), as before, then the added ones
  const chapters = [
    ...['origins', 'people', 'culture'].map((k) => ({ id: k, title: v(`history.${k}.title`), body: v(`history.${k}.body`), images: im(data, `history.${k}`, 'gallery') })),
    ...(data.chapters || []).map((c, i) => ({ ...c, id: slug(c, i + 3) })),
  ];
  const g = chapters.length;

  main().innerHTML = `
    ${pageHero({ en: 'HISTORY & LEGACY', hi: 'इतिहास और विरासत', title: v('history.intro.title'), lede: v('history.intro.lede'), image: im(data, 'history.intro', 'cover'), crumbs: [['History & Legacy']] })}

    <section class="page-section theme-paper">
      <div class="container chapters">
        <nav class="chapters__index" aria-label="Chapters">
          <p class="eyebrow">Chapters</p>
          ${chapters.map((c, i) => `<a href="#${c.id}" data-chapter-link><span>${no(i)}</span>${esc(c.title)}</a>`).join('')}
          ${gens.length ? `<a href="#generations" data-chapter-link><span>${no(g)}</span>Four generations</a>` : ''}
        </nav>
        <div class="chapters__body">
          ${chapters.map((c, i) => `
          <article class="chapter-block" id="${c.id}">
            <p class="history__kicker">Chapter ${no(i)}</p>
            <h2 class="h2 chapter-block__title">${esc(c.title)}</h2>
            ${c.quote ? `<blockquote class="chapter-block__quote">“${esc(c.quote)}”</blockquote>` : ''}
            <div class="prose${i === 0 ? ' prose--lead' : ''}">${c.body || ''}</div>
            ${gallery(c.images)}
          </article>`).join('')}

          ${gens.length ? `<article class="chapter-block" id="generations">
            <p class="history__kicker">Chapter ${no(g)}</p>
            <h2 class="h2 chapter-block__title">Four generations, one name</h2>
            <ol class="gens gens--page" role="list">
              ${gens.map(([names, note], i) => `<li class="gen" data-tilt-in><span class="gen__no">${['I', 'II', 'III', 'IV'][i]}</span><span class="gen__names">${esc(names)}</span><span class="gen__note">${esc(note)}</span></li>`).join('')}
            </ol>
          </article>` : ''}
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
