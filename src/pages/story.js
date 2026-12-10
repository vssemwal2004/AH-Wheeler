// A single news story: headline, publication and date, cover, the admin's HTML body
// (sanitised on the server), video, photo gallery and the link to the original source.

import { main, param, empty, gallery, initLightbox, done } from './common.js';
import { bootPage } from '../lib/boot.js';
import { esc, imageBox, videoMarkup, formatDate, page } from '../lib/content.js';
import { NEWS_TYPES } from '../../shared/schema.js';
import { newsCard } from './news-card.js';

bootPage('news', (data) => {
  const slug = param('s');
  const n = data.news.find((x) => x.slug === slug);

  if (!n) {
    main().innerHTML = `<section class="page-section theme-paper story-missing"><div class="container narrow">
      ${empty('Story not found', 'It may have been moved or unpublished.')}
      <a class="link-arrow" href="${page('news')}"><span aria-hidden="true">←</span> All news</a></div></section>`;
    return done();
  }
  document.title = `${n.title} · A.H. Wheeler`;
  const t = NEWS_TYPES[n.type] || NEWS_TYPES.coverage;
  const more = data.news.filter((x) => x !== n).slice(0, 3);

  main().innerHTML = `
    <article class="story">
      <header class="story__head theme-dark">
        <div class="container narrow">
          <nav class="crumbs" aria-label="Breadcrumb"><a href="${page('index')}">Home</a><span aria-hidden="true">/</span><a href="${page('news')}">News</a></nav>
          <p class="story__type">${esc(t.label)}</p>
          <h1 class="story__title" data-cube>${esc(n.title)}</h1>
          <p class="story__meta">${[n.publication, formatDate(n.date)].filter(Boolean).map(esc).join(' <span aria-hidden="true">•</span> ')}</p>
          ${n.summary ? `<p class="story__summary">${esc(n.summary)}</p>` : ''}
        </div>
      </header>
      <div class="story__body theme-paper">
        <div class="container narrow">
          ${n.cover?.src ? `<figure class="story__cover mount">${imageBox(n.cover, { ratio: '16/9', eager: true })}${n.cover.caption ? `<figcaption class="mount__caption">${esc(n.cover.caption)}</figcaption>` : ''}</figure>` : ''}
          ${n.video ? `<div class="story__video">${videoMarkup(n.video, n.title)}</div>` : ''}
          ${n.body ? `<div class="prose prose--article">${n.body}</div>` : ''}
          ${gallery(n.gallery)}
          ${n.link?.url ? `<a class="btn btn--solid story__source" href="${esc(n.link.url)}" target="_blank" rel="noopener">${esc(n.link.label || t.cta)} <span aria-hidden="true">↗</span></a>` : ''}
          <a class="link-arrow story__back" href="${page('news')}"><span aria-hidden="true">←</span> All news</a>
        </div>
      </div>
    </article>
    ${more.length ? `<section class="page-section theme-ledger"><div class="container">
      <h2 class="h2 section-head">More from the press room</h2>
      <div class="news-grid">${more.map((x) => newsCard(x)).join('')}</div>
    </div></section>` : ''}`;
  initLightbox();
  done();
});
