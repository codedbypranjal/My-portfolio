/**
 * Full-screen menu: ink-drop circle grows from the Menu pill, labels rise out of masks.
 * Accessible: aria-expanded, Escape, focus trap, focus return, scroll lock, inert when closed.
 */
import { gsap } from 'gsap';
import { motionOK } from './env.js';

export function initMenu() {
  const btn = document.querySelector('[data-menu-toggle]');
  const menu = document.querySelector('[data-menu]');
  if (!btn || !menu) return;
  const labels = menu.querySelectorAll('.menu__label > span');
  const idx = menu.querySelectorAll('.menu__idx');
  const aside = menu.querySelector('.menu__aside');
  let open = false;
  let tween;
  menu.inert = true;

  const origin = () => {
    const r = btn.getBoundingClientRect();
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    const R = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 40;
    return { x, y, R };
  };

  function show() {
    open = true;
    const { x, y, R } = origin();
    menu.inert = false;
    menu.classList.add('is-open');
    document.documentElement.classList.add('menu-open');
    btn.classList.add('is-active');
    btn.setAttribute('aria-expanded', 'true');
    btn.setAttribute('aria-label', 'Close menu');
    tween?.kill();
    if (!motionOK) {
      gsap.set(menu, { clipPath: 'none' });
    } else {
      tween = gsap.timeline()
        .fromTo(menu, { clipPath: `circle(0px at ${x}px ${y}px)` }, { clipPath: `circle(${R}px at ${x}px ${y}px)`, duration: 0.95, ease: 'expo.inOut' }, 0)
        .fromTo(labels, { yPercent: 110 }, { yPercent: 0, duration: 1.1, ease: 'expo.out', stagger: 0.055 }, 0.32)
        .fromTo(idx, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.6, stagger: 0.05 }, 0.5)
        .fromTo(aside, { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 0.9, ease: 'expo.out' }, 0.6);
    }
    menu.querySelector('a')?.focus({ preventScroll: true });
  }

  function hide({ restoreFocus = true } = {}) {
    if (!open) return;
    open = false;
    btn.classList.remove('is-active');
    btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-label', 'Open menu');
    document.documentElement.classList.remove('menu-open');
    const finish = () => { menu.classList.remove('is-open'); menu.inert = true; };
    tween?.kill();
    if (!motionOK) finish();
    else {
      const { x, y } = origin();
      tween = gsap.to(menu, { clipPath: `circle(0px at ${x}px ${y}px)`, duration: 0.7, ease: 'expo.inOut', onComplete: finish });
    }
    if (restoreFocus) btn.focus({ preventScroll: true });
  }

  btn.addEventListener('click', () => (open ? hide() : show()));

  menu.querySelectorAll('[data-menu-link]').forEach((a) => {
    a.addEventListener('click', (e) => {
      const target = document.querySelector(a.getAttribute('href'));
      if (!target) return;
      e.preventDefault();
      hide({ restoreFocus: false });
      // Scroll after the overlay starts closing; then move focus to the section for keyboard users.
      setTimeout(() => {
        target.scrollIntoView({ behavior: motionOK ? 'smooth' : 'auto' });
        target.setAttribute('tabindex', '-1');
        target.focus({ preventScroll: true });
      }, motionOK ? 250 : 0);
    });
  });

  document.addEventListener('keydown', (e) => {
    if (!open) return;
    if (e.key === 'Escape') { e.preventDefault(); hide(); return; }
    if (e.key !== 'Tab') return;
    const focusables = [btn, ...menu.querySelectorAll('a, button')];
    const first = focusables[0], last = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });
}
