/**
 * Contact transition: drops of paper-white ink land and spread until the section
 * is flooded, inverting the palette for the closing call to action.
 *
 * The blobs are dense noisy SVG paths scaled by scroll progress (no per-frame filters).
 * The SVG reaches above the section, so the ink spills over the boundary instead of
 * being cut by a straight edge.
 */
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { motionOK } from './env.js';

const NS = 'http://www.w3.org/2000/svg';

function unitBlob(seed) {
  const pts = 240;
  const ph = [seed * 1.3, seed * 2.9, seed * 4.1, seed * 0.7];
  let d = '';
  for (let i = 0; i <= pts; i++) {
    const th = (i / pts) * Math.PI * 2;
    const r = 1
      + 0.08 * Math.sin(3 * th + ph[0])
      + 0.05 * Math.sin(5 * th + ph[1])
      + 0.025 * Math.sin(9 * th + ph[2])
      + 0.012 * Math.sin(23 * th + ph[3]);
    d += `${i ? 'L' : 'M'}${(Math.cos(th) * r).toFixed(4)} ${(Math.sin(th) * r).toFixed(4)}`;
  }
  return `${d}Z`;
}

// Drop layout relative to the section: [x, y, final radius / diagonal, start delay 0..1].
// Early drops sit near the top edge so the spread is visible while the section enters.
const DROPS = [
  [0.3, 0.08, 0.3, 0], [0.74, 0.04, 0.26, 0.06], [0.52, 0.3, 0.62, 0.14],
  [0.08, 0.34, 0.28, 0.24], [0.92, 0.4, 0.3, 0.3], [0.24, 0.78, 0.36, 0.42], [0.78, 0.82, 0.36, 0.46],
];

export function initFlood() {
  const section = document.querySelector('[data-contact]');
  const svg = section?.querySelector('[data-flood]');
  if (!section || !svg) return;
  if (!motionOK) { section.classList.add('is-flooded'); return; }

  let blobs = [];
  let progress = 0;

  function build() {
    const w = section.clientWidth, h = section.clientHeight;
    const spill = svg.clientHeight - h; // the part of the SVG above the section
    const diag = Math.hypot(w, h);
    const H = svg.clientHeight;
    svg.setAttribute('viewBox', `0 0 ${w} ${H}`);
    svg.replaceChildren();

    // Soak line: the ink stops at an irregular horizon inside the spill zone, never a ruler-straight edge.
    const clip = document.createElementNS(NS, 'clipPath');
    clip.id = 'flood-clip';
    const edge = document.createElementNS(NS, 'path');
    let d = `M0 ${H}`;
    for (let x = 0; x <= w; x += 8) {
      const u = x / w;
      const y = spill * (0.5 + 0.22 * Math.sin(u * 7.1 + 0.6) + 0.14 * Math.sin(u * 17.3 + 2.1) + 0.06 * Math.sin(u * 41 + 1.3));
      d += ` L${x} ${y.toFixed(1)}`;
    }
    edge.setAttribute('d', `${d} L${w} ${H} Z`);
    clip.append(edge);
    const defs = document.createElementNS(NS, 'defs');
    defs.append(clip);
    const group = document.createElementNS(NS, 'g');
    group.setAttribute('clip-path', 'url(#flood-clip)');
    svg.append(defs, group);

    blobs = DROPS.map(([x, y, r, delay], i) => {
      const p = document.createElementNS(NS, 'path');
      p.setAttribute('d', unitBlob(i * 2.37 + 1));
      group.append(p);
      return { el: p, cx: x * w, cy: spill + y * h, r: r * diag, delay, spin: (i % 2 ? 1 : -1) * (8 + i * 3) };
    });
    render(progress);
  }

  function render(p) {
    blobs.forEach((b) => {
      const local = Math.min(1, Math.max(0, (p - b.delay) / (1 - b.delay)));
      // A drop lands small, then spreads faster as it soaks in (ease-in-out).
      const e = local < 0.5 ? 2 * local * local : 1 - Math.pow(-2 * local + 2, 2) / 2;
      const s = Math.max(0.0001, e * b.r);
      b.el.setAttribute('transform', `translate(${b.cx.toFixed(1)} ${b.cy.toFixed(1)}) rotate(${(e * b.spin).toFixed(2)}) scale(${s.toFixed(2)})`);
    });
    section.classList.toggle('is-flooded', p > 0.985);
  }

  build();
  ScrollTrigger.create({
    trigger: section, start: 'top 92%', end: 'top 8%',
    onUpdate: (st) => { progress = st.progress; render(progress); },
  });
  let t = 0;
  window.addEventListener('resize', () => { clearTimeout(t); t = setTimeout(build, 150); });
}
