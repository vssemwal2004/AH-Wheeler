// News: a searchable media room. Every item links to its original source with the
// admin's own link text (e.g. "Click to read"); items with their own text also open
// a story page (story.html?s=<slug>) with photos, video and the full HTML body.

import { pageHero, main, empty, initPageHero, done } from './common.js';
import { bootPage } from '../lib/boot.js';
import { f, esc } from '../lib/content.js';
import { newsCard } from './news-card.js';
import { NEWS_TYPES } from '../../shared/schema.js';

bootPage('news', (data, ctx) => {
  const items = data.news;
  const featured = items.find((n) => n.featured) || null;
  const rest = items.filter((n) => n !== featured);

  main().innerHTML = `
    ${pageHero({ en: 'IN THE NEWS', hi: 'समाचार', title: f(data, 'news.intro.title'), lede: f(data, 'news.intro.lede'), crumbs: [['News']] })}
    <section class="page-section theme-paper">
      <div class="container">
        ${items.length ? `
        <div class="toolbar">
          <div class="chips" data-filter role="group" aria-label="Filter by type">
            <button type="button" class="chip is-active" data-type="">All</button>
            ${Object.entries(NEWS_TYPES).map(([k, t]) => `<button type="button" class="chip" data-type="${k}">${esc(t.label)}</button>`).join('')}
          </div>
          <label class="search"><span class="sr-only">Search news</span><input type="search" placeholder="Search headlines, publications…" data-search-box></label>
        </div>
        ${featured ? `<div class="news-featured">${newsCard(featured, { big: true })}</div>` : ''}
        <div class="news-grid" data-news-grid>${rest.map((n) => newsCard(n)).join('')}</div>
        <p class="news-none" data-none hidden>No stories match your search.</p>`
        : empty('The press room opens soon', 'Coverage, interviews and announcements will be listed here, each linked to its original source.')}
      </div>
    </section>`;

  initPageHero(ctx);

  const filter = main().querySelector('[data-filter]');
  if (filter) {
    const box = main().querySelector('[data-search-box]');
    const cards = [...main().querySelectorAll('.news-card')];
    const none = main().querySelector('[data-none]');
    let type = '';
    const apply = () => {
      const q = box.value.trim().toLowerCase();
      let shown = 0;
      cards.forEach((c) => {
        const ok = (!type || c.dataset.type === type) && (!q || c.dataset.search.includes(q));
        c.hidden = !ok;
        shown += ok;
      });
      none.hidden = shown > 0;
    };
    filter.addEventListener('click', (e) => {
      const chip = e.target.closest('[data-type]');
      if (!chip) return;
      type = chip.dataset.type;
      filter.querySelectorAll('.chip').forEach((c) => c.classList.toggle('is-active', c === chip));
      apply();
    });
    box.addEventListener('input', apply);
  }
  done();
});
