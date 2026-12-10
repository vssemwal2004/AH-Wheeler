// News card markup, shared by the News page and the story page.

import { esc, imageBox, formatDate, page } from '../lib/content.js';
import { NEWS_TYPES } from '../../shared/schema.js';

export function newsCard(n, { big = false } = {}) {
  const t = NEWS_TYPES[n.type] || NEWS_TYPES.coverage;
  const own = Boolean(n.body || n.gallery?.length || n.video);
  const meta = [n.publication, formatDate(n.date)].filter(Boolean).map(esc).join(' <span aria-hidden="true">•</span> ');
  return `
  <article class="news-card${big ? ' news-card--big' : ''}" data-type="${esc(n.type)}" data-search="${esc(`${n.title} ${n.publication} ${n.summary}`.toLowerCase())}" data-tilt-in>
    ${n.cover?.src ? `<a class="news-card__media" href="${own ? `${page('story')}?s=${encodeURIComponent(n.slug)}` : esc(n.link?.url || '#')}"${own ? '' : ' target="_blank" rel="noopener"'} tabindex="-1" aria-hidden="true">${imageBox(n.cover, { ratio: big ? '16/10' : '3/2' })}</a>` : ''}
    <div class="news-card__body">
      <p class="news-card__type">${esc(t.label)}${n.video ? ' · Video' : ''}</p>
      <h3 class="news-card__title">${own ? `<a href="${page('story')}?s=${encodeURIComponent(n.slug)}">${esc(n.title)}</a>` : esc(n.title)}</h3>
      ${meta ? `<p class="news-card__meta">${meta}</p>` : ''}
      ${n.summary ? `<p class="news-card__summary">${esc(n.summary)}</p>` : ''}
      <div class="news-card__links">
        ${n.link?.url ? `<a class="news-card__cta" href="${esc(n.link.url)}" target="_blank" rel="noopener">${esc(n.link.label || t.cta)} <span aria-hidden="true">↗</span></a>` : ''}
        ${own ? `<a class="news-card__cta news-card__cta--quiet" href="${page('story')}?s=${encodeURIComponent(n.slug)}">Read here <span aria-hidden="true">→</span></a>` : ''}
      </div>
    </div>
  </article>`;
}
