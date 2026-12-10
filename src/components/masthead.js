// Masthead: on the home page it stays full height over the stall and condenses once
// the History section comes up; on inner pages it condenses after a short scroll.
// Small screens get a full-screen menu.

import { ScrollTrigger } from 'gsap/ScrollTrigger';

export function initMasthead({ lenis }) {
  const header = document.querySelector('[data-masthead]');
  const toggle = header.querySelector('[data-menu-toggle]');
  const menu = document.querySelector('[data-mobile-menu]');
  const home = document.querySelector('#history');

  ScrollTrigger.create({
    ...(home
      ? { trigger: home, start: 'top 90%', refreshPriority: -1 } // measured after the hero's pin spacer
      : { start: 60 }),
    end: () => ScrollTrigger.maxScroll(window) + 1,
    onToggle: (self) => header.classList.toggle('is-condensed', self.isActive),
  });

  const setOpen = (open) => {
    menu.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
    document.body.style.overflow = open ? 'hidden' : '';
    open ? lenis?.stop() : lenis?.start();
  };
  toggle.addEventListener('click', () => setOpen(menu.hidden));
  menu.addEventListener('click', (e) => e.target.closest('a') && setOpen(false));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !menu.hidden) { setOpen(false); toggle.focus(); }
  });
}
