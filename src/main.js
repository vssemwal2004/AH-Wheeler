// A.H. Wheeler: landing page
// Hero (the stall) · History & Legacy (cube) · Milestones preview · Footer.
// Text and images come from the admin (see shared/schema.js); built-in defaults otherwise.

import 'lenis/dist/lenis.css';
import './styles/tokens.css';
import './styles/base.css';
import './styles/components.css';
import './styles/chapters/hero.css';
import './styles/chapters/history.css';
import './styles/chapters/timeline.css';
import './styles/chapters/footer.css';
import './styles/mobile.css';

import { bootPage } from './lib/boot.js';
import { initTicket } from './components/ticket.js';
import { initHero } from './chapters/hero.js';
import { initHistory } from './chapters/history.js';
import { initCarriageWindow } from './chapters/carriage-window.js';

bootPage('index', (data, ctx) => {
  initHero(data, ctx);
  initHistory(data, ctx);
  initCarriageWindow(data, ctx);
  initTicket(ctx);
});
