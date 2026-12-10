// Chronicles: the archive. Overview shows the four content types, each featuring one
// item with "View all" (as in the site map); chronicles.html?kind=photo|video|testimony|letter
// lists everything of that type.

import { pageHero, main, param, empty, initLightbox, initPageHero, done } from './common.js';
import { bootPage } from '../lib/boot.js';
import { f, esc, asset, imageBox, videoMarkup, page } from '../lib/content.js';
import { CHRONICLE_KINDS } from '../../shared/schema.js';

const KINDS = Object.keys(CHRONICLE_KINDS);
const HI = { photo: 'चित्र', video: 'वीडियो', testimony: 'स्मृतियाँ', letter: 'पत्र' };

function item(c, { big = false } = {}) {
  const first = c.media?.[0];
  const by = [c.author, c.relation].filter(Boolean).join(' · ');
  const media = c.kind === 'video' && c.video
    ? videoMarkup(c.video, c.title)
    : first ? `<button type="button" class="mosaic__open" data-lightbox="${esc(asset(first.src))}" data-caption="${esc(first.caption || c.title)}" aria-label="Enlarge: ${esc(c.title)}">${imageBox(first, { ratio: big ? '4/3' : '1/1' })}</button>` : '';
  return `
  <article class="arch arch--${c.kind}${big ? ' arch--big' : ''}" data-tilt-in>
    ${media ? `<div class="arch__media">${media}</div>` : ''}
    <div class="arch__body">
      <p class="arch__kind">${esc(CHRONICLE_KINDS[c.kind])}${c.date ? ` · ${esc(c.date)}` : ''}</p>
      <h3 class="arch__title">${esc(c.title)}</h3>
      ${c.text ? `<div class="arch__text prose">${c.text}</div>` : ''}
      ${by ? `<p class="arch__by">— ${esc(by)}</p>` : ''}
    </div>
  </article>`;
}

bootPage('chronicles', (data, ctx) => {
  const kind = KINDS.includes(param('kind')) ? param('kind') : '';
  const all = data.chronicles;
  const of = (k) => all.filter((c) => c.kind === k);
  const v = (k) => f(data, `chronicles.intro.${k}`);

  const tabs = `<nav class="chips chips--tabs" aria-label="Archive types">
    <a class="chip${kind ? '' : ' is-active'}" href="${page('chronicles')}">Overview</a>
    ${KINDS.map((k) => `<a class="chip${k === kind ? ' is-active' : ''}" href="${page('chronicles')}?kind=${k}"${k === kind ? ' aria-current="page"' : ''}>${esc(CHRONICLE_KINDS[k])} <span class="chip__n">${of(k).length}</span></a>`).join('')}
  </nav>`;

  if (kind) {
    const items = of(kind);
    main().innerHTML = `
      ${pageHero({ en: CHRONICLE_KINDS[kind].toUpperCase(), hi: HI[kind], title: CHRONICLE_KINDS[kind], lede: v(kind), crumbs: [['Chronicles', page('chronicles')], [CHRONICLE_KINDS[kind]]] })}
      <section class="page-section theme-paper">
        <div class="container">
          ${tabs}
          ${items.length ? `<div class="arch-grid arch-grid--${kind}">${items.map((c) => item(c)).join('')}</div>` : empty('Nothing here yet', 'Items will appear as the archive grows. Have something to add? Share your story.')}
        </div>
      </section>`;
  } else {
    main().innerHTML = `
      ${pageHero({ en: 'CHRONICLES', hi: 'इतिवृत्त', title: v('title'), lede: v('lede'), crumbs: [['Chronicles']] })}
      <section class="page-section theme-paper">
        <div class="container">
          ${tabs}
          <div class="kinds">
            ${KINDS.map((k, i) => {
              const items = of(k);
              const top = items.find((c) => c.featured) || items[0];
              return `
              <section class="kind" aria-labelledby="kind-${k}">
                <header class="kind__head">
                  <span class="kind__no">${String(i + 1).padStart(2, '0')}</span>
                  <div>
                    <h2 class="kind__title" id="kind-${k}" data-cube>${esc(CHRONICLE_KINDS[k])}</h2>
                    <p class="kind__text">${esc(v(k))}</p>
                  </div>
                  <a class="link-arrow" href="${page('chronicles')}?kind=${k}">View all ${items.length ? `(${items.length})` : ''} <span aria-hidden="true">→</span></a>
                </header>
                ${top ? item(top, { big: true }) : empty('Coming soon', 'This part of the archive is being gathered.')}
              </section>`;
            }).join('')}
          </div>
        </div>
      </section>`;
  }

  main().insertAdjacentHTML('beforeend', `
    <section class="page-section theme-maroon band">
      <div class="container band__inner">
        <p class="band__text" data-cube>Have a photograph, letter or memory of A.H. Wheeler?</p>
        <div class="band__actions"><a class="btn btn--brass" href="${page('share')}">Share your story</a></div>
      </div>
    </section>`);

  initLightbox();
  initPageHero(ctx);
  done();
});
