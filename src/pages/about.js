// About Us: the group today, then two pathways (Issues & challenges, CSR & philanthropy),
// each opening a detail view (about.html?view=issues | csr), as in the site map.

import { pageHero, gallery, main, param, initLightbox, initPageHero, done } from './common.js';
import { bootPage } from '../lib/boot.js';
import { f, im, esc, imageBox, page } from '../lib/content.js';

const VIEWS = { issues: 'about.issues', csr: 'about.csr' };

bootPage('about', (data, ctx) => {
  const view = VIEWS[param('view')];
  const v = (k) => f(data, k);

  if (view) {
    const imgs = [].concat(im(data, view, 'cover') || [], im(data, view, 'gallery') || []);
    main().innerHTML = `
      ${pageHero({ en: 'ABOUT US', hi: 'हमारे बारे में', title: v(`${view}.title`), lede: v(`${view}.summary`), image: imgs[0], crumbs: [['About Us', page('about')], [v(`${view}.title`)]] })}
      <section class="page-section theme-paper">
        <div class="container narrow">
          <article class="prose" data-tilt-in>${v(`${view}.body`)}</article>
          ${gallery(imgs.slice(1))}
          <a class="link-arrow" href="${page('about')}"><span aria-hidden="true">←</span> Back to About Us</a>
        </div>
      </section>`;
  } else {
    const card = (key, no) => {
      const s = VIEWS[key];
      const cover = im(data, s, 'cover') || (im(data, s, 'gallery') || [])[0];
      return `
      <a class="path-card" href="${page('about')}?view=${key}" data-tilt-in>
        <span class="path-card__media">${imageBox(cover, { ratio: '16/10' })}</span>
        <span class="path-card__body">
          <span class="path-card__no">${no}</span>
          <span class="path-card__title">${esc(v(`${s}.title`))}</span>
          <span class="path-card__text">${esc(v(`${s}.summary`))}</span>
          <span class="path-card__cta">Explore <span aria-hidden="true">→</span></span>
        </span>
      </a>`;
    };
    main().innerHTML = `
      ${pageHero({ en: 'ABOUT US', hi: 'हमारे बारे में', title: v('about.intro.title'), ledeHtml: v('about.intro.text'), image: im(data, 'about.intro', 'cover'), crumbs: [['About Us']] })}

      <section class="page-section theme-paper">
        <div class="container split">
          <div class="split__text">
            <p class="eyebrow">Heritage · Present day</p>
            <h2 class="h2">${esc(v('about.today.title'))}</h2>
            <div class="prose">${v('about.today.body')}</div>
          </div>
          <div class="split__media">${gallery(im(data, 'about.today', 'gallery'))}</div>
        </div>
      </section>

      <section class="page-section theme-ledger">
        <div class="container">
          <div class="section-head">
            <p class="eyebrow">Explore the organisation</p>
            <h2 class="h2">Two paths into A.H. Wheeler today</h2>
          </div>
          <div class="paths">${card('issues', '01')}${card('csr', '02')}</div>
        </div>
      </section>

      <section class="page-section theme-green band">
        <div class="container band__inner">
          <p class="band__text" data-cube>A glimpse into A.H. Wheeler’s legacy at India’s railway stations.</p>
          <div class="band__actions">
            <a class="btn btn--brass" href="${page('history')}">History &amp; Legacy</a>
            <a class="btn btn--ghost" href="${page('timeline')}">The timeline</a>
          </div>
        </div>
      </section>`;
  }
  initLightbox();
  initPageHero(ctx);
  done();
});
