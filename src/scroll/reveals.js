// Shared reveals used on every page:
//  · station boards swing down
//  · headings (.h2 and [data-cube]) roll in word by word like the faces of a cube,
//    tied to the scroll position (scrub), so they turn as the reader scrolls
//  · paragraphs fade up, archive images unclip, [data-tilt-in] panels turn in

import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';

export function initReveals({ reduce }) {
  if (reduce) return;

  gsap.utils.toArray('[data-board]').forEach((board) => {
    gsap.from(board, {
      rotateX: -75, transformOrigin: '50% 0%', transformPerspective: 600, opacity: 0,
      duration: 1.2, ease: 'expo.out',
      scrollTrigger: { trigger: board, start: 'top 88%', once: true },
    });
  });

  // Cube roll: each word is the next face of a cube, turning up into view
  gsap.utils.toArray('.h2, [data-cube]').forEach((h) => {
    if (h.hidden || h.closest('[data-no-cube]')) return;
    h.classList.add('cube-title');
    SplitText.create(h, {
      type: 'words', wordsClass: 'cube-word',
      onSplit: (self) => gsap.fromTo(self.words,
        { rotationX: -92, yPercent: 30, opacity: 0, transformOrigin: '50% 50% -0.55em' },
        {
          rotationX: 0, yPercent: 0, opacity: 1, ease: 'power1.out', stagger: 0.12,
          scrollTrigger: { trigger: h, start: 'top 94%', end: 'top 62%', scrub: 0.6 },
        }),
    });
  });

  ScrollTrigger.batch('.reveal-up', {
    start: 'top 90%', once: true,
    onEnter: (els) => gsap.from(els, { y: 28, opacity: 0, duration: 1, ease: 'expo.out', stagger: 0.12 }),
  });

  gsap.utils.toArray('.reveal-clip').forEach((el) => {
    gsap.fromTo(el,
      { clipPath: 'inset(14% 10% 14% 10%)' },
      { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.6, ease: 'expo.out',
        scrollTrigger: { trigger: el, start: 'top 85%', once: true } });
  });

  // Panels turn in from below like a cube side, scrubbed with the scroll
  gsap.utils.toArray('[data-tilt-in]').forEach((el) => {
    gsap.fromTo(el,
      { rotationX: 14, y: 60, opacity: 0.2, transformPerspective: 1400, transformOrigin: '50% 100%' },
      { rotationX: 0, y: 0, opacity: 1, ease: 'none',
        scrollTrigger: { trigger: el, start: 'top 98%', end: 'top 65%', scrub: 0.8 } });
  });
}
