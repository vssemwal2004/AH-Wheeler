// Masthead (the signboard): on the home page it stays full height over the stall and condenses once
// the History section comes up; on inner pages it condenses after a short scroll.
// Small screens get a full-screen menu.

import { ScrollTrigger } from 'gsap/ScrollTrigger';

export function initMasthead({ lenis }) {
  const header = document.querySelector('[data-masthead]');
  const toggles = [...document.querySelectorAll('[data-menu-toggle]')]; // header button + app tab bar "More"
  const menu = document.querySelector('[data-mobile-menu]');
  let opener = toggles[0];
  const home = document.querySelector('#history');

  // Publish the header's heights: --masthead-h (full: the home page's stall stands right
  // under it, page heroes clear it) and --masthead-hc (condensed: sticky bars sit below it).
  const setHeight = () => {
    const name = header.classList.contains('is-condensed') ? '--masthead-hc' : '--masthead-h';
    document.documentElement.style.setProperty(name, `${header.offsetHeight}px`);
  };
  setHeight();
  new ResizeObserver(setHeight).observe(header);

  ScrollTrigger.create({
    ...(home
      ? { trigger: home, start: 'top 90%', refreshPriority: -1 } // measured after the hero's pin spacer
      : { start: 60 }),
    end: () => ScrollTrigger.maxScroll(window) + 1,
    onToggle: (self) => header.classList.toggle('is-condensed', self.isActive),
  });

  const setOpen = (open) => {
    menu.hidden = !open;
    toggles.forEach((t) => t.setAttribute('aria-expanded', String(open)));
    document.body.style.overflow = open ? 'hidden' : '';
    open ? lenis?.stop() : lenis?.start();
    if (open) menu.querySelector('.sheet__tile')?.focus({ preventScroll: true });
  };
  toggles.forEach((t) => t.addEventListener('click', () => { opener = t; setOpen(menu.hidden); }));
  menu.addEventListener('click', (e) => {
    if (e.target.closest('a, [data-menu-close]')) setOpen(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !menu.hidden) { setOpen(false); opener.focus(); }
  });
}
