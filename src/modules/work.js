/**
 * Work section:
 *  - a 3D ring of project plates turning around the giant "Work" word (scroll-scrubbed, pinned on desktop);
 *  - the project index, whose hover preview follows the cursor and opens through an ink-blob clip.
 */
import { gsap } from 'gsap';
import { motionOK, finePointer } from './env.js';

/* ---------- 3D ring ---------- */
const HEIGHTS = [-0.36, 0.1, -0.08, 0.32, -0.26, 0.2, 0.02, -0.4, 0.28, -0.14, 0.38, -0.02, 0.16, -0.3];
const TILTS = [-6, 4, -2, 7, -5, 3, -8, 2, -3, 6, -4, 5, -7, 3];

export function initRing() {
  const stage = document.querySelector('[data-ring-stage]');
  const spin = document.querySelector('[data-ring]');
  if (!stage || !spin) return;
  const srcs = [...document.querySelectorAll('.project[data-plate]')].map((p) => p.dataset.plate);
  const count = srcs.length * 2; // each project appears twice around the ring
  const plates = [];
  for (let k = 0; k < count; k++) {
    const el = document.createElement('div');
    el.className = 'plate';
    const img = document.createElement('img');
    img.src = srcs[k % srcs.length];
    img.alt = '';
    img.decoding = 'async';
    img.loading = 'lazy';
    el.append(img);
    spin.append(el);
    plates.push(el);
  }

  const state = { ry: 18 };
  let R = 500;

  function layout() {
    const w = stage.clientWidth, h = stage.clientHeight;
    R = Math.max(170, Math.min(600, w * (w < 861 ? 0.44 : 0.36)));
    const vy = Math.min(h * 0.62, 560);
    plates.forEach((el, k) => {
      el.style.transform = `rotateY(${(k * 360) / count}deg) translateZ(${R}px) translateY(${HEIGHTS[k % HEIGHTS.length] * vy}px) rotateZ(${TILTS[k % TILTS.length]}deg)`;
    });
    render();
  }

  function render() {
    spin.style.transform = `rotateX(-9deg) rotateY(${state.ry}deg)`;
    plates.forEach((el, k) => {
      let a = ((k * 360) / count + state.ry) % 360;
      if (a > 180) a -= 360;
      if (a < -180) a += 360;
      const facing = (Math.cos((a * Math.PI) / 180) + 1) / 2;
      el.style.opacity = (0.14 + 0.86 * Math.pow(facing, 1.6)).toFixed(3);
    });
  }

  layout();
  window.addEventListener('resize', layout);

  if (!motionOK) return;
  const mm = gsap.matchMedia();
  mm.add('(min-width: 861px)', () => {
    gsap.timeline({
      scrollTrigger: { trigger: stage, start: 'top top', end: '+=130%', pin: true, scrub: 1, anticipatePin: 1 },
    })
      .to(state, { ry: -170, ease: 'none', onUpdate: render }, 0)
      .fromTo('.work__word', { scale: 0.84 }, { scale: 1, ease: 'none' }, 0);
  });
  mm.add('(max-width: 860px)', () => {
    gsap.to(state, {
      ry: -120, ease: 'none', onUpdate: render,
      scrollTrigger: { trigger: stage, start: 'top bottom', end: 'bottom top', scrub: 0.6 },
    });
  });
}

/* ---------- Ink-clip hover preview ---------- */
function blobPath(seed, points = 56) {
  // A closed organic blob in objectBoundingBox units (centre .5,.5, radius ~.5).
  const p1 = seed * 1.7, p2 = seed * 3.1, p3 = seed * 0.6;
  let d = '';
  for (let i = 0; i <= points; i++) {
    const th = (i / points) * Math.PI * 2;
    const r = 0.5 * (1 + 0.07 * Math.sin(3 * th + p1) + 0.045 * Math.sin(5 * th + p2) + 0.03 * Math.sin(9 * th + p3));
    const x = 0.5 + Math.cos(th) * r, y = 0.5 + Math.sin(th) * r;
    d += `${i ? 'L' : 'M'}${x.toFixed(4)} ${y.toFixed(4)}`;
  }
  return `${d}Z`;
}

export function initPreview() {
  const list = document.querySelector('[data-projects]');
  const preview = document.querySelector('[data-preview]');
  const path = document.querySelector('.ink-clip__path');
  if (!list || !preview || !path) return;
  if (!finePointer || !motionOK) return;

  const img = preview.querySelector('img');
  const mq = window.matchMedia('(min-width: 1024px)');
  const pos = { x: innerWidth / 2, y: innerHeight / 2, tx: innerWidth / 2, ty: innerHeight / 2, vx: 0 };
  const clip = { s: 0, rot: 0 };
  let raf = 0, current = '', visible = false;

  path.setAttribute('d', blobPath(Math.random() * 10));
  const applyClip = () => {
    path.setAttribute('transform', `translate(.5 .5) rotate(${clip.rot.toFixed(2)}) scale(${clip.s.toFixed(4)}) translate(-.5 -.5)`);
  };
  applyClip();

  const loop = () => {
    const w = preview.offsetWidth, h = preview.offsetHeight;
    const nx = pos.x + (pos.tx - pos.x) * 0.14;
    pos.vx = nx - pos.x;
    pos.x = nx;
    pos.y += (pos.ty - pos.y) * 0.14;
    preview.style.transform = `translate3d(${pos.x - w / 2}px, ${pos.y - h / 2}px, 0) rotate(${Math.max(-6, Math.min(6, pos.vx * 0.35)).toFixed(2)}deg)`;
    raf = visible || clip.s > 0.001 ? requestAnimationFrame(loop) : 0;
  };

  const show = (src) => {
    if (src !== current) {
      current = src;
      img.src = src;
      if (visible) gsap.fromTo(img, { scale: 1.12 }, { scale: 1, duration: 0.8, ease: 'expo.out' });
    }
    if (!visible) {
      visible = true;
      preview.classList.add('is-on');
      path.setAttribute('d', blobPath(Math.random() * 10));
      // Rest at 1.36: the image keeps a soft ink-blot silhouette instead of becoming a rectangle.
      gsap.to(clip, { s: 1.36, rot: 0, duration: 0.9, ease: 'expo.out', onUpdate: applyClip, overwrite: true });
      gsap.fromTo(img, { scale: 1.2 }, { scale: 1, duration: 1.1, ease: 'expo.out' });
      if (!raf) raf = requestAnimationFrame(loop);
    }
  };
  const hide = () => {
    if (!visible) return;
    visible = false;
    gsap.to(clip, {
      s: 0, rot: -25, duration: 0.5, ease: 'power3.in', onUpdate: applyClip, overwrite: true,
      onComplete: () => preview.classList.remove('is-on'),
    });
  };

  list.querySelectorAll('.project').forEach((item) => {
    const row = item.querySelector('.project__row');
    row.addEventListener('pointerenter', (e) => {
      if (!mq.matches || item.classList.contains('is-open')) return;
      if (!visible) { pos.x = pos.tx = e.clientX; pos.y = pos.ty = e.clientY; }
      show(item.dataset.plate);
    });
    row.addEventListener('pointerleave', hide);
    row.addEventListener('click', hide);
  });
  window.addEventListener('pointermove', (e) => { pos.tx = e.clientX; pos.ty = e.clientY; }, { passive: true });
  window.addEventListener('scroll', () => { if (visible) hide(); }, { passive: true });
}
