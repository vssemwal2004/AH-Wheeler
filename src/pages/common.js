// Building blocks shared by the inner pages: the page hero, galleries with a
// lightbox, empty states and the scroll effects that tie them together.

import '../styles/tokens.css';
import '../styles/base.css';
import '../styles/components.css';
import '../styles/chapters/history.css';
import '../styles/chapters/footer.css';
import '../styles/pages.css';
import '../styles/mobile.css';
import 'lenis/dist/lenis.css';

import gsap from 'gsap';
import { esc, asset, imageBox, page } from '../lib/content.js';

export const main = () => document.querySelector('[data-page]');
export const param = (k) => new URLSearchParams(location.search).get(k) || '';

// Dark page hero: station board, title, introduction, optional mounted photograph
export function pageHero({ en, hi, title, lede = '', ledeHtml = '', image, crumbs = [] }) {
  const trail = [['Home', page('index')], ...crumbs];
  return `
  <header class="page-hero theme-dark" data-page-hero>
    <div class="page-hero__inner container${image ? '' : ' page-hero__inner--solo'}" data-page-hero-inner>
      <div class="page-hero__text">
        <nav class="crumbs" aria-label="Breadcrumb">${trail.map(([label, href], i) =>
          i === trail.length - 1 && !href ? `<span aria-current="page">${esc(label)}</span>` : `<a href="${href}">${esc(label)}</a>`).join('<span aria-hidden="true">/</span>')}</nav>
        <div class="board board--hero"><span class="board__en">${esc(en)}</span>${hi ? `<span class="board__hi" lang="hi">${hi}</span>` : ''}</div>
        <h1 class="page-hero__title" data-cube>${esc(title)}</h1>
        ${ledeHtml ? `<div class="page-hero__lede">${ledeHtml}</div>` : lede ? `<p class="page-hero__lede">${esc(lede)}</p>` : ''}
      </div>
      ${image?.src ? `<figure class="page-hero__figure mount">${imageBox(image, { ratio: '4/3', eager: true })}${image.caption ? `<figcaption class="mount__caption">${esc(image.caption)}</figcaption>` : ''}</figure>` : ''}
    </div>
    <span class="page-hero__rail" aria-hidden="true"></span>
  </header>`;
}

// Mosaic of mounted photographs; each opens in the lightbox
export function gallery(images = [], { cls = '' } = {}) {
  const list = images.filter((i) => i?.src);
  if (!list.length) return '';
  return `<div class="mosaic mosaic--${Math.min(list.length, 4)} ${cls}">${list.map((im, i) => `
    <figure class="mosaic__item mount" data-tilt-in>
      <button type="button" class="mosaic__open" data-lightbox="${esc(asset(im.src))}" data-caption="${esc(im.caption || '')}" aria-label="Enlarge: ${esc(im.caption || `image ${i + 1}`)}">
        ${imageBox(im, { ratio: i === 0 && list.length > 2 ? '4/3' : '1/1' })}
      </button>
      ${im.caption ? `<figcaption class="mount__caption">${esc(im.caption)}</figcaption>` : ''}
    </figure>`).join('')}</div>`;
}

export const empty = (title, text) => `<div class="empty"><span class="empty__mark" aria-hidden="true"></span><p class="empty__title">${esc(title)}</p><p class="empty__text">${esc(text)}</p></div>`;

// One lightbox per page, shared by every [data-lightbox] button
export function initLightbox() {
  const box = document.createElement('dialog');
  box.className = 'lightbox';
  box.innerHTML = '<figure><img alt=""><figcaption></figcaption></figure><button type="button" class="lightbox__close" aria-label="Close">×</button>';
  document.body.append(box);
  const img = box.querySelector('img');
  const cap = box.querySelector('figcaption');
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-lightbox]');
    if (!btn) return;
    img.src = btn.dataset.lightbox;
    img.alt = btn.dataset.caption || '';
    cap.textContent = btn.dataset.caption || '';
    box.showModal();
  });
  box.addEventListener('click', (e) => { if (e.target === box || e.target.closest('.lightbox__close')) box.close(); });
}

// The hero rolls away like the top face of a cube as the page scrolls
export function initPageHero({ reduce }) {
  const inner = document.querySelector('[data-page-hero-inner]');
  if (!inner || reduce) return;
  gsap.to(inner, {
    rotationX: 24, yPercent: -10, opacity: 0.15, transformPerspective: 1200, transformOrigin: '50% 100%', ease: 'none',
    scrollTrigger: { trigger: '[data-page-hero]', start: 'top top', end: 'bottom top', scrub: true },
  });
}

export function done() { main().removeAttribute('aria-busy'); }
