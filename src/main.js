import '@fontsource-variable/inter-tight';
import '@fontsource/instrument-serif/400.css';
import '@fontsource/instrument-serif/400-italic.css';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/500.css';
import '@fontsource/jetbrains-mono/600.css';

import './styles/base.css';
import './styles/chrome.css';
import './styles/hero.css';
import './styles/sections.css';

import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

import { motionOK, finePointer } from './modules/env.js';
import { initClock } from './modules/clock.js';
import { createInkField } from './modules/ink/inkField.js';
import { setEntranceStart, playEntrance } from './modules/entrance.js';
import { initMenu } from './modules/menu.js';
import { initChat } from './modules/chat/chatWidget.js';
import { initAccordion } from './modules/accordion.js';
import { initRing, initPreview } from './modules/work.js';
import { initScrollScenes } from './modules/scrollScenes.js';
import { initFlood } from './modules/flood.js';

gsap.registerPlugin(ScrollTrigger);
window.__booted = true;

const root = document.documentElement;

// Hide the entrance targets in the same task that lifts .preload: no flash of final state.
if (motionOK) setEntranceStart();

initClock();
initMenu();
initChat();
// Accordions change page height: re-measure scroll scenes once a panel settles.
let refreshQueued = 0;
const refreshScroll = () => {
  cancelAnimationFrame(refreshQueued);
  refreshQueued = requestAnimationFrame(() => ScrollTrigger.refresh());
};
initAccordion('.ledger__item', { rowSelector: '.ledger__row', panelSelector: '.ledger__detail', openFirst: true, onSettled: refreshScroll });
initAccordion('.project', { rowSelector: '.project__row', panelSelector: '.project__detail', onSettled: refreshScroll });
initRing();
initPreview();
initScrollScenes();
initFlood();

// Hint disappears once someone paints.
const hint = document.querySelector('[data-hero-hint]');
document.querySelector('[data-hero]')?.addEventListener('pointermove', () => {
  // GSAP owns this element's opacity after the entrance, so fade it with GSAP too.
  setTimeout(() => gsap.to(hint, { autoAlpha: 0, duration: 0.8, overwrite: true }), 2400);
}, { once: true });

// Wait for the display face (capped) so the name never reflows mid-reveal,
// then draw the ink with real font metrics for its labels.
const fontsReady = Promise.race([
  document.fonts?.ready ?? Promise.resolve(),
  new Promise((r) => setTimeout(r, 1200)),
]);

fontsReady.then(() => {
  const ink = createInkField(document.querySelector('[data-ink]'), { motionOK, finePointer });
  ink.init();
  requestAnimationFrame(() => {
    root.classList.remove('preload');
    if (motionOK) playEntrance({ ink });
    ScrollTrigger.refresh();
  });
});

// Late layout changes (lazy images, font swaps) also invalidate trigger positions.
window.addEventListener('load', refreshScroll);
