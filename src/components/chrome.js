// Header and footer for every public page, filled from the admin's content
// (contact details, social links, footer text, logo).

import { page, esc, f, im, asset, paras } from '../lib/content.js';

export const NAV = [
  { id: 'about', label: 'About Us' },
  { id: 'history', label: 'History' },
  { id: 'chronicles', label: 'Chronicles' },
  { id: 'timeline', label: 'Timeline' },
  { id: 'news', label: 'News' },
];

const ICONS = {
  linkedin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9h4v12H3zM10 9h3.8v1.7h.05c.53-1 1.83-2.05 3.77-2.05C21.6 8.65 22 11.2 22 14.5V21h-4v-5.8c0-1.4-.03-3.2-1.95-3.2-1.95 0-2.25 1.5-2.25 3.1V21h-4z"/></svg>',
  instagram: '<svg class="social__line" viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.3" cy="6.7" r="0.6"/></svg>',
  facebook: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.5 22v-8.2h2.8l.4-3.2h-3.2V8.5c0-.93.26-1.56 1.6-1.56h1.7V4.1c-.3-.04-1.3-.13-2.5-.13-2.5 0-4.2 1.5-4.2 4.3v2.4H7.3v3.2h2.8V22z"/></svg>',
  youtube: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M23 7.2a3 3 0 0 0-2.1-2.1C19 4.6 12 4.6 12 4.6s-7 0-8.9.5A3 3 0 0 0 1 7.2 31 31 0 0 0 .5 12 31 31 0 0 0 1 16.8a3 3 0 0 0 2.1 2.1c1.9.5 8.9.5 8.9.5s7 0 8.9-.5a3 3 0 0 0 2.1-2.1 31 31 0 0 0 .5-4.8 31 31 0 0 0-.5-4.8zM9.7 15.1V8.9L15.5 12z"/></svg>',
};
const SOCIAL = [['linkedin', 'LinkedIn'], ['instagram', 'Instagram'], ['facebook', 'Facebook'], ['youtube', 'YouTube']];

export function renderHeader(active) {
  const nav = NAV.map((n) => `<a href="${page(n.id)}"${n.id === active ? ' aria-current="page"' : ''}><span class="flip" data-text="${n.label}">${n.label}</span></a>`).join('');
  return `
  <header class="masthead${active === 'index' ? '' : ' masthead--inner'}" data-masthead>
    <div class="masthead__rail" aria-hidden="true">
      <span>Railway Bookstalls · Since 1877</span>
      <span class="masthead__rail-hi" lang="hi">पढ़ने का सफ़र</span>
      <span>Allahabad <i>→</i> Today</span>
    </div>
    <div class="masthead__bar">
      <a class="masthead__logo" href="${page('index')}" aria-label="A.H. Wheeler & Co., home">
        <span class="emblem" aria-hidden="true"><span class="emblem__inner">AHW</span></span>
        <span class="masthead__name">
          <span class="wordmark">A.H. Wheeler <em>&amp;</em> Co.</span>
          <span class="masthead__est">Est. 1877 · Booksellers</span>
        </span>
      </a>
      <nav class="masthead__nav" aria-label="Primary">${nav}</nav>
      <a class="masthead__cta" href="${page('share')}"${active === 'share' ? ' aria-current="page"' : ''}>
        <span class="masthead__cta-face">Share Your Story</span>
        <span class="masthead__cta-face masthead__cta-face--back" aria-hidden="true">Contribute <i>→</i></span>
      </a>
      <button class="masthead__menu" type="button" aria-expanded="false" aria-controls="mobile-menu" data-menu-toggle>
        <span class="sr-only">Menu</span><span class="masthead__menu-bars" aria-hidden="true"></span>
      </button>
    </div>
  </header>
  <div class="mobile-menu" id="mobile-menu" hidden data-mobile-menu>
    <nav aria-label="Mobile">
      <a href="${page('index')}">Home</a>
      ${NAV.map((n) => `<a href="${page(n.id)}">${n.id === 'history' ? 'History &amp; Legacy' : n.label}</a>`).join('')}
      <a href="${page('share')}">Share Your Story</a>
    </nav>
  </div>`;
}

export function renderFooter(data, { share = true } = {}) {
  const logo = im(data, 'site.footer', 'logo');
  const email = f(data, 'site.contact.email');
  const phone = f(data, 'site.contact.phone');
  const social = SOCIAL.map(([key, label]) => {
    const href = f(data, `site.social.${key}`);
    return href
      ? `<li><a href="${esc(href)}" target="_blank" rel="noopener" aria-label="${label}">${ICONS[key]}<span>${label}</span></a></li>`
      : `<li><a aria-disabled="true" title="${label}: link coming soon">${ICONS[key]}<span>${label}</span></a></li>`;
  }).join('');

  return `
  <footer class="site-footer" id="footer" data-chapter="Share Your Story">
    ${share ? `
    <div class="share" id="share">
      <div class="container share__grid">
        <div class="share__intro">
          <p class="eyebrow">Share your story</p>
          <h2 class="share__title" data-cube>${esc(f(data, 'site.footer.shareTitle'))}</h2>
          <div class="share__text">${paras(f(data, 'site.footer.shareText'))}</div>
          <a class="btn btn--brass" href="${page('share')}">Contribute to the archive <span aria-hidden="true">→</span></a>
        </div>
        <ol class="share__steps" role="list">
          <li class="step"><span class="step__no">01</span><span class="step__title">Choose format</span><span class="step__text">Written story, photograph or video</span></li>
          <li class="step"><span class="step__no">02</span><span class="step__title">Add context</span><span class="step__text">Title, date, people, location and a description</span></li>
          <li class="step"><span class="step__no">03</span><span class="step__title">Attribution &amp; consent</span><span class="step__text">Your name or stay anonymous, plus permission to publish</span></li>
          <li class="step"><span class="step__no">04</span><span class="step__title">Review &amp; publish</span><span class="step__text">Our editors review every submission before it joins the archive</span></li>
        </ol>
      </div>
    </div>` : ''}

    <div class="footer__main">
      <div class="container footer__grid">
        <div class="footer__brand">
          <a class="footer__logo" href="${page('index')}" aria-label="A.H. Wheeler home">
            ${logo?.src ? `<img src="${esc(asset(logo.src))}" alt="${esc(logo.alt || 'A.H. Wheeler')}" loading="lazy" decoding="async">` : '<span class="wordmark">A.H. Wheeler</span>'}
          </a>
          <p class="footer__tag">${esc(f(data, 'site.footer.tagline'))}</p>
          <p class="footer__sub">${esc(f(data, 'site.footer.sub'))}</p>
        </div>

        <nav class="footer__col" aria-label="Explore">
          <p class="footer__label">Explore</p>
          <a href="${page('about')}">About Us</a>
          <a href="${page('history')}">History &amp; Legacy</a>
          <a href="${page('chronicles')}">Chronicles</a>
          <a href="${page('timeline')}">Timeline &amp; Milestones</a>
          <a href="${page('news')}">News</a>
          <a href="${page('share')}">Share Your Story</a>
        </nav>

        <div class="footer__col">
          <p class="footer__label">Contact</p>
          <address class="footer__address">${esc(f(data, 'site.contact.company'))}<br>${esc(f(data, 'site.contact.address')).replace(/\n/g, '<br>')}</address>
          ${email ? `<a href="mailto:${esc(email)}">${esc(email)}</a>` : ''}
          ${phone ? `<a href="tel:${esc(phone.replace(/[^\d+]/g, ''))}">${esc(phone)}</a>` : ''}
        </div>

        <div class="footer__col">
          <p class="footer__label">Follow</p>
          <ul class="social" role="list">${social}</ul>
        </div>
      </div>
    </div>

    <div class="footer__base">
      <div class="container footer__base-row">
        <span>© ${new Date().getFullYear()} ${esc(f(data, 'site.contact.company').replace(/\.$/, ''))}. All rights reserved.</span>
        <a class="footer__top" href="#top">Back to the platform <span aria-hidden="true">↑</span></a>
        <span class="footer__draft">Archive photographs and documents: A.H. Wheeler &amp; Co.</span>
      </div>
    </div>
  </footer>`;
}

export function mountChrome(data, active, opts) {
  document.body.id ||= 'top';
  document.querySelector('[data-site-header]')?.insertAdjacentHTML('afterend', renderHeader(active));
  document.querySelector('[data-site-header]')?.remove();
  document.querySelector('[data-site-footer]')?.insertAdjacentHTML('afterend', renderFooter(data, opts));
  document.querySelector('[data-site-footer]')?.remove();
}
