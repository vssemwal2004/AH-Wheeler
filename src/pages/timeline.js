// Timeline & Milestones: the full chronology. Each milestone is an expandable card
// (detail text + photographs from the admin). Era filters, oldest/newest order, and
// deep links from the home page (#<milestone id>) open the matching card.

import gsap from 'gsap';
import { pageHero, gallery, main, empty, initLightbox, initPageHero, done } from './common.js';
import { bootPage } from '../lib/boot.js';
import { f, esc, imageBox } from '../lib/content.js';

const era = (year) => {
  const y = parseInt(year, 10);
  if (y < 1900) return '1877–1899';
  if (y < 1950) return '1900–1949';
  if (y < 2000) return '1950–1999';
  return '2000–2027';
};

bootPage('timeline', (data, ctx) => {
  const list = data.milestones;
  const eras = [...new Set(list.map((m) => era(m.year)))];

  main().innerHTML = `
    ${pageHero({ en: 'TIMELINE', hi: 'समयरेखा', title: f(data, 'timeline.intro.title'), lede: f(data, 'timeline.intro.lede'), crumbs: [['Timeline']] })}
    <section class="page-section theme-paper">
      <div class="container">
        <div class="toolbar" role="toolbar" aria-label="Filter the timeline">
          <div class="chips" data-eras>
            <button type="button" class="chip is-active" data-era="">All years</button>
            ${eras.map((e) => `<button type="button" class="chip" data-era="${e}">${e}</button>`).join('')}
          </div>
          <button type="button" class="chip chip--ghost" data-order aria-pressed="false">Newest first ↓</button>
        </div>
        ${list.length ? `<ol class="chrono" data-chrono role="list">
          ${list.map((m, i) => {
            const hasMore = m.body || m.gallery?.length;
            return `
            <li class="chrono__item" id="${esc(m.id)}" data-era-of="${era(m.year)}" style="--i:${i}">
              <div class="chrono__year" aria-hidden="true">${esc(m.year)}</div>
              <article class="chrono__card" data-tilt-in>
                <div class="chrono__media">${imageBox(m.image, { ratio: '4/3' })}</div>
                <div class="chrono__text">
                  <p class="chrono__kicker">${esc(m.year)} · Milestone ${String(i + 1).padStart(2, '0')}</p>
                  <h2 class="chrono__title">${esc(m.title)}</h2>
                  ${m.summary ? `<p class="chrono__summary">${esc(m.summary)}</p>` : ''}
                  ${hasMore ? `<button type="button" class="chrono__toggle" aria-expanded="false" aria-controls="${esc(m.id)}-more" data-toggle>Read the full story <span aria-hidden="true">+</span></button>` : ''}
                </div>
                ${hasMore ? `<div class="chrono__more" id="${esc(m.id)}-more" hidden>
                  ${m.body ? `<div class="prose">${m.body}</div>` : ''}
                  ${gallery(m.gallery)}
                </div>` : ''}
              </article>
            </li>`;
          }).join('')}
        </ol>` : empty('The timeline is being prepared', 'Milestones will appear here as they are added.')}
      </div>
    </section>`;

  initLightbox();
  initPageHero(ctx);

  const chrono = main().querySelector('[data-chrono]');
  if (!chrono) return done();

  // expand / collapse
  const open = (item, state = true) => {
    const btn = item.querySelector('[data-toggle]');
    const more = item.querySelector('.chrono__more');
    if (!btn) return;
    btn.setAttribute('aria-expanded', String(state));
    btn.lastElementChild.textContent = state ? '−' : '+';
    more.hidden = !state;
    if (state && !ctx.reduce) gsap.from(more, { height: 0, opacity: 0, duration: 0.6, ease: 'expo.out', clearProps: 'all' });
  };
  chrono.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-toggle]');
    if (btn) open(btn.closest('.chrono__item'), btn.getAttribute('aria-expanded') !== 'true');
  });

  // era filter + order
  main().querySelector('[data-eras]').addEventListener('click', (e) => {
    const chip = e.target.closest('[data-era]');
    if (!chip) return;
    main().querySelectorAll('[data-era]').forEach((c) => c.classList.toggle('is-active', c === chip));
    chrono.querySelectorAll('.chrono__item').forEach((li) => { li.hidden = Boolean(chip.dataset.era) && li.dataset.eraOf !== chip.dataset.era; });
  });
  const orderBtn = main().querySelector('[data-order]');
  orderBtn.addEventListener('click', () => {
    const newest = orderBtn.getAttribute('aria-pressed') !== 'true';
    orderBtn.setAttribute('aria-pressed', String(newest));
    orderBtn.textContent = newest ? 'Oldest first ↑' : 'Newest first ↓';
    [...chrono.children].reverse().forEach((li) => chrono.append(li));
  });

  // deep link from the home page
  const target = location.hash && chrono.querySelector(location.hash);
  if (target) {
    open(target);
    setTimeout(() => ctx.scrollTo(location.hash), 300);
  }
  done();
});
