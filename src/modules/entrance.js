/**
 * First-load choreography.
 *   chrome → hairline draws → name condenses out of ink (SVG goo filter) →
 *   statement rises out of its masks → ink stroke → supporting copy.
 *
 * The name reveal drives the #goo-N filters: a turbulence-displaced blur pushed
 * through an alpha threshold. At high blur the letters are sub-threshold (invisible);
 * as the blur relaxes they appear as soft blobs and resolve into crisp type.
 */
import { gsap } from 'gsap';

function gooReveal(line, index) {
  const filter = document.getElementById(`goo-${index}`);
  const blur = filter.querySelector('feGaussianBlur');
  const disp = filter.querySelector('feDisplacementMap');
  const state = { p: 1 };
  const apply = () => {
    blur.setAttribute('stdDeviation', (state.p * 22).toFixed(2));
    disp.setAttribute('scale', (state.p * 70).toFixed(1));
  };
  apply();
  line.style.filter = `url(#goo-${index})`;
  return gsap.to(state, {
    p: 0,
    duration: 1.9,
    ease: 'power3.out',
    onUpdate: apply,
    onComplete: () => { line.style.filter = 'none'; },
  });
}

export function setEntranceStart() {
  gsap.set('.brand__p', { autoAlpha: 0, y: 180 });
  gsap.set('.brand__s', { autoAlpha: 0, x: 180, y: 180 });
  gsap.set('.site-header__actions .pill', { autoAlpha: 0, y: -12 });
  gsap.set('[data-hero-rule]', { scaleY: 0 });
  gsap.set('.hero__statement .ml > span', { yPercent: 112 });
  gsap.set('[data-hero-meta] > span', { autoAlpha: 0, y: 10 });
  gsap.set('[data-hero-intro]', { autoAlpha: 0, y: 14 });
  gsap.set('[data-hero-hint]', { autoAlpha: 0 });
  gsap.set('.hero__name-line', { yPercent: 6 });
  gsap.set('.hero__portrait', { clipPath: 'inset(100% 0% 0% 0%)' });
  gsap.set('.hero__portrait img', { yPercent: 10, scale: 1.06, transformOrigin: '50% 100%' });
}

export function playEntrance({ ink }) {
  const lines = [...document.querySelectorAll('.hero__name-line')];
  const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
  // Monogram assembles like the name: P rises, then the italic S steps in from the lower right.
  tl.to('.brand__p', { autoAlpha: 1, y: 0, duration: 1.1, clearProps: 'transform' }, 0)
    .to('.brand__s', { autoAlpha: 1, x: 0, y: 0, duration: 1.2, clearProps: 'transform' }, 0.14)
    .to('.site-header__actions .pill', { autoAlpha: 1, y: 0, duration: 1, stagger: 0.08 }, 0.1)
    .to('[data-hero-rule]', { scaleY: 1, duration: 1.6, ease: 'expo.inOut' }, 0.15)
    // Portrait: uncovered bottom-up while the figure rises into place behind the name.
    .to('.hero__portrait', { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.6, ease: 'expo.inOut', clearProps: 'clipPath' }, 0.2)
    .to('.hero__portrait img', { yPercent: 0, scale: 1, duration: 2.1, ease: 'expo.out', clearProps: 'transform' }, 0.25);

  lines.forEach((line, i) => {
    tl.add(gooReveal(line, i), 0.35 + i * 0.2);
    tl.to(line, { yPercent: 0, duration: 1.8 }, 0.35 + i * 0.2);
  });

  tl.to('[data-hero-meta] > span', { autoAlpha: 1, y: 0, duration: 0.9, stagger: 0.05 }, 0.7)
    .to('.hero__statement .ml > span', { yPercent: 0, duration: 1.25, stagger: 0.11 }, 0.8)
    .add(() => ink && ink.intro(1900), 0.95)
    .to('[data-hero-intro]', { autoAlpha: 1, y: 0, duration: 1, stagger: 0.1 }, 1.15)
    .to('[data-hero-hint]', { autoAlpha: 1, duration: 1 }, 2.2);

  return tl;
}
