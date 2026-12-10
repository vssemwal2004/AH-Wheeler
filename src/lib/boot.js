// Common start-up for every public page: content → header/footer → text → smooth
// scroll → masthead → the page's own renderer → shared reveals.
// Order matters: pages create their pinned ScrollTriggers before the reveals that follow them.

import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';

import { loadContent, hydrate } from './content.js';
import { mountChrome } from '../components/chrome.js';
import { initSmoothScroll } from '../scroll/smooth.js';
import { initReveals } from '../scroll/reveals.js';
import { initMasthead } from '../components/masthead.js';

gsap.registerPlugin(ScrollTrigger, SplitText);

export async function bootPage(active, render, { share = true } = {}) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.documentElement.classList.toggle('reduce-motion', reduce);

  const data = await loadContent();
  mountChrome(data, active, { share });
  hydrate(data);
  await document.fonts.ready; // split text only after real fonts are measured

  const { lenis, scrollTo } = initSmoothScroll({ reduce });
  const ctx = { reduce, lenis, scrollTo, data };
  initMasthead(ctx);
  await render?.(data, ctx);
  initReveals(ctx);
  ScrollTrigger.refresh();
  document.documentElement.classList.add('is-ready');
  return ctx;
}
