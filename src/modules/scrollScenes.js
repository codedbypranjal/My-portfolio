/**
 * Scroll choreography. Each section gets its own kind of motion, so the page has rhythm
 * instead of one repeated fade-up:
 *   hero      → parallax drift, ink fades back
 *   headings  → masked line rise (staggered)
 *   about     → scroll-linked word-by-word opacity (the paragraph is read at scroll pace)
 *   stats     → count-up
 *   ledger    → rows unclip from the top, one by one
 *   toolkit   → opposing marquee rows driven by scroll
 *   blocks    → IntersectionObserver reveal (CSS transitions)
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { motionOK } from './env.js';

/* Split a paragraph into word spans, keeping inline elements (e.g. .hl highlights). */
function splitWords(root) {
  const walk = (node) => [...node.childNodes].forEach((n) => {
    if (n.nodeType === Node.ELEMENT_NODE) return walk(n);
    if (n.nodeType !== Node.TEXT_NODE) return;
    const frag = document.createDocumentFragment();
    n.textContent.split(/(\s+)/).forEach((part) => {
      if (!part) return;
      if (/^\s+$/.test(part)) { frag.append(' '); return; }
      const s = document.createElement('span');
      s.className = 'w';
      s.textContent = part;
      frag.append(s);
    });
    n.replaceWith(frag);
  });
  walk(root);
  return [...root.querySelectorAll('.w')];
}

function wordReveal(el) {
  const words = splitWords(el);
  const N = words.length;
  const ends = words.map((w) => (w.closest('.hl') ? 1 : 0.58));
  const from = 0.13;
  const paint = (p) => {
    words.forEach((w, i) => {
      const a = i / N - 0.08, b = i / N + 0.04;
      const t = Math.min(1, Math.max(0, (p - a) / (b - a)));
      w.style.opacity = (from + (ends[i] - from) * t).toFixed(3);
    });
  };
  if (!motionOK) { paint(1); return; }
  paint(0);
  ScrollTrigger.create({
    trigger: el, start: 'top 82%', end: 'bottom 38%',
    onUpdate: (st) => paint(st.progress),
  });
}

function countUp(el) {
  const target = Number(el.dataset.count);
  if (!motionOK) return;
  const state = { v: 0 };
  el.textContent = '0';
  ScrollTrigger.create({
    trigger: el, start: 'top 88%', once: true,
    onEnter: () => gsap.to(state, {
      v: target, duration: 1.8, ease: 'power2.out',
      onUpdate: () => { el.textContent = Math.round(state.v).toString(); },
    }),
  });
}

function buildMarquee() {
  const rows = document.querySelectorAll('[data-marquee] .marquee__row');
  const sets = [
    ['MCP', 'RAG', 'Agentic AI', 'Generative AI', 'Workflow Automation'],
    ['Python', 'FastAPI', 'PostgreSQL', 'AWS', 'JavaScript', 'Selenium'],
  ];
  rows.forEach((row, r) => {
    for (let copy = 0; copy < 3; copy++) {
      const set = document.createElement('div');
      set.className = 'marquee__set';
      sets[r].forEach((word) => {
        const span = document.createElement('span');
        span.textContent = word;
        const dot = document.createElement('span');
        dot.className = 'marquee__dot';
        set.append(span, dot);
      });
      row.append(set);
    }
  });
  if (!motionOK) return;
  rows.forEach((row) => {
    const dir = Number(row.dataset.dir);
    gsap.fromTo(row, { xPercent: -33.333 - 9 * dir }, {
      xPercent: -33.333 + 9 * dir, ease: 'none',
      scrollTrigger: { trigger: row.parentElement, start: 'top bottom', end: 'bottom top', scrub: 0.5 },
    });
  });
}

function revealObserver() {
  document.querySelectorAll('[data-stagger]').forEach((group) => {
    group.querySelectorAll('[data-reveal]').forEach((el, i) => el.style.setProperty('--d', `${i * 0.1}s`));
  });
  const io = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
  }), { threshold: 0.15, rootMargin: '0px 0px -8% 0px' });
  document.querySelectorAll('[data-reveal]').forEach((el) => io.observe(el));
}

export function initScrollScenes() {
  document.querySelectorAll('[data-word-reveal]').forEach(wordReveal);
  document.querySelectorAll('[data-count]').forEach(countUp);
  buildMarquee();
  if (!motionOK) return;

  revealObserver();

  // Hero drifts apart as it leaves: name sinks slower, side column lifts faster, ink recedes.
  const heroST = { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true };
  // Portrait and name move together, so the gap between them never changes.
  gsap.to('[data-hero-id]', { y: () => -0.16 * document.querySelector('.hero__name').offsetHeight, ease: 'none', scrollTrigger: { ...heroST, invalidateOnRefresh: true } });
  gsap.to('.hero__side', { y: -110, ease: 'none', scrollTrigger: { ...heroST } });
  gsap.to('[data-hero-portrait]', { y: -70, ease: 'none', scrollTrigger: { ...heroST } });
  gsap.to('[data-ink]', { opacity: 0.2, ease: 'none', scrollTrigger: { ...heroST } });
  gsap.to('[data-hero-rule]', { scaleY: 0.2, transformOrigin: '50% 0%', ease: 'none', scrollTrigger: { ...heroST } });

  // Display headings: masked line rise.
  document.querySelectorAll('[data-lines]').forEach((h) => {
    const spans = h.querySelectorAll('.ml > span');
    gsap.set(spans, { yPercent: 115 });
    const inContact = h.closest('.contact');
    ScrollTrigger.create({
      trigger: h, start: inContact ? 'top 62%' : 'top 86%', once: true,
      onEnter: () => gsap.to(spans, { yPercent: 0, duration: 1.3, ease: 'expo.out', stagger: 0.12 }),
    });
  });

  // Ledger rows unclip downward, one after another.
  const rows = gsap.utils.toArray('.ledger__item');
  gsap.set(rows, { clipPath: 'inset(0% 0% 100% 0%)' });
  gsap.set('.ledger__row > span:not(.ledger__fill)', { yPercent: 60 });
  ScrollTrigger.batch(rows, {
    start: 'top 92%', once: true,
    onEnter: (batch) => {
      gsap.to(batch, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.1, ease: 'expo.out', stagger: 0.09, clearProps: 'clipPath' });
      batch.forEach((row, i) => gsap.to(row.querySelectorAll('.ledger__row > span:not(.ledger__fill)'), {
        yPercent: 0, duration: 1.1, ease: 'expo.out', delay: i * 0.09, stagger: 0.03,
      }));
    },
  });
  gsap.from('.ledger__head', {
    autoAlpha: 0, duration: 1, ease: 'power2.out',
    scrollTrigger: { trigger: '.ledger', start: 'top 92%', once: true },
  });

  // Project rows: titles rise out of their row.
  gsap.utils.toArray('.project__title').forEach((t) => {
    gsap.from(t, {
      yPercent: 70, autoAlpha: 0, duration: 1.2, ease: 'expo.out',
      clearProps: 'transform,opacity,visibility', // hand control back to the CSS hover states
      scrollTrigger: { trigger: t, start: 'top 94%', once: true },
    });
  });
}
