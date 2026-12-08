/**
 * Ink field: the hero's signature.
 *
 * A low-resolution float buffer holds "ink density". Each frame it
 *   1. receives brush stamps (pointer, or an autonomous ghost brush),
 *   2. bleeds (a partial blur, so ink spreads into the paper),
 *   3. dries (multiplicative + linear decay).
 * Density plus a fixed paper-grain noise is thresholded twice:
 *   level A → the charcoal ink body (ragged, paper-like edges),
 *   level B → the dense core, which reveals the hidden terrain/system art.
 * Both masks are upscaled onto the full-resolution canvas with destination-in.
 */
import { terrainArt } from './terrainArt.js';

// Ink colours come from the active theme (--ink-body, --ink-line in the CSS).
const cssVar = (name, fallback) =>
  getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;

const smooth = (e0, e1, x) => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};

function paperNoise(w, h) {
  // Two octaves of smooth noise + a little white grain, centred on 0.
  const lattice = (step) => {
    const gw = Math.ceil(w / step) + 2, gh = Math.ceil(h / step) + 2;
    const g = new Float32Array(gw * gh);
    for (let i = 0; i < g.length; i++) g[i] = Math.random();
    return { g, gw, step };
  };
  const sample = ({ g, gw, step }, x, y) => {
    const fx = x / step, fy = y / step;
    const x0 = fx | 0, y0 = fy | 0;
    let tx = fx - x0, ty = fy - y0;
    tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty);
    const i = y0 * gw + x0;
    const a = g[i], b = g[i + 1], c = g[i + gw], d = g[i + gw + 1];
    return a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty;
  };
  const L1 = lattice(22), L2 = lattice(7);
  const n = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      n[y * w + x] = sample(L1, x, y) * 0.55 + sample(L2, x, y) * 0.3 + Math.random() * 0.15 - 0.5;
    }
  }
  return n;
}

export function createInkField(canvas, { motionOK = true, finePointer = false } = {}) {
  const CHARCOAL = cssVar('--ink-body', '#173a6e');
  const LINE = cssVar('--ink-line', '239, 231, 214');
  const host = canvas.parentElement;
  const ctx = canvas.getContext('2d');
  const layer = document.createElement('canvas');
  const lctx = layer.getContext('2d');
  const cA = document.createElement('canvas'), cB = document.createElement('canvas');
  const xA = cA.getContext('2d'), xB = cB.getContext('2d');

  let W = 0, H = 0, dpr = 1;
  let mw = 0, mh = 0, ms = 1;
  let field, tmp, noise, imgA, imgB, art;
  let raf = 0, running = false, inView = true;
  let frame = 0, idleFrames = 0;

  // Pointer brush state (CSS px, relative to the hero).
  const pointer = { x: 0, y: 0, sx: 0, sy: 0, lx: null, ly: null, active: false, last: 0 };
  // Ghost brush: an intro stroke, then a slow wander while nobody is painting.
  const ghost = { intro: null, wanderT: Math.random() * 100, lx: null, ly: null };

  function resize() {
    const r = host.getBoundingClientRect();
    const nw = Math.max(1, Math.round(r.width)), nh = Math.max(1, Math.round(r.height));
    if (nw === W && Math.abs(nh - H) < 2) return false;
    W = nw; H = nh;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = layer.width = Math.round(W * dpr);
    canvas.height = layer.height = Math.round(H * dpr);

    mw = W < 700 ? 300 : 520;
    ms = mw / W;
    mh = Math.max(2, Math.round(H * ms));
    field = new Float32Array(mw * mh);
    tmp = new Float32Array(mw * mh);
    noise = paperNoise(mw, mh);
    cA.width = cB.width = mw;
    cA.height = cB.height = mh;
    imgA = xA.createImageData(mw, mh);
    imgB = xB.createImageData(mw, mh);
    for (let i = 0; i < imgA.data.length; i += 4) {
      imgA.data[i] = imgA.data[i + 1] = imgA.data[i + 2] = 255;
      imgB.data[i] = imgB.data[i + 1] = imgB.data[i + 2] = 255;
    }
    art = terrainArt(W, H, dpr, CHARCOAL, LINE);
    return true;
  }

  /** One irregular brush dab. x, y, r in CSS px. */
  function stamp(x, y, r, strength) {
    const cx = x * ms, cy = y * ms, R = Math.max(1.5, r * ms);
    const p1 = Math.random() * 6.283, p2 = Math.random() * 6.283;
    const a1 = 0.14 + Math.random() * 0.14, a2 = 0.06 + Math.random() * 0.1;
    const reach = R * 1.3;
    const x0 = Math.max(1, Math.floor(cx - reach)), x1 = Math.min(mw - 2, Math.ceil(cx + reach));
    const y0 = Math.max(1, Math.floor(cy - reach)), y1 = Math.min(mh - 2, Math.ceil(cy + reach));
    for (let y = y0; y <= y1; y++) {
      const dy = y - cy;
      for (let x = x0; x <= x1; x++) {
        const dx = x - cx;
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d > reach) continue;
        const th = Math.atan2(dy, dx);
        const re = R * (1 + a1 * Math.sin(3 * th + p1) + a2 * Math.sin(5 * th + p2));
        const t = 1 - d / re;
        if (t <= 0) continue;
        const i = y * mw + x;
        field[i] = Math.min(1.7, field[i] + t * t * (3 - 2 * t) * strength);
      }
    }
  }

  /** Lay dabs along a segment so fast strokes stay continuous. */
  function strokeTo(state, x, y, r, strength) {
    if (state.lx === null) { state.lx = x; state.ly = y; stamp(x, y, r, strength); return; }
    const dx = x - state.lx, dy = y - state.ly;
    const dist = Math.hypot(dx, dy);
    const step = Math.max(2, r * 0.32);
    const n = Math.min(14, Math.floor(dist / step));
    for (let k = 1; k <= n; k++) {
      const t = k / n;
      stamp(state.lx + dx * t, state.ly + dy * t, r, strength);
    }
    if (n > 0) { state.lx = x; state.ly = y; }
  }

  function simulate() {
    // Bleed: separable 1-2-1 blur mixed partially back in. Then dry.
    const mix = 0.32;
    for (let y = 0; y < mh; y++) {
      const row = y * mw;
      for (let x = 1; x < mw - 1; x++) {
        const i = row + x;
        tmp[i] = (field[i - 1] + field[i] * 2 + field[i + 1]) * 0.25;
      }
    }
    let energy = 0;
    for (let y = 1; y < mh - 1; y++) {
      const row = y * mw;
      for (let x = 1; x < mw - 1; x++) {
        const i = row + x;
        const blurred = (tmp[i - mw] + tmp[i] * 2 + tmp[i + mw]) * 0.25;
        let v = field[i] + (blurred - field[i]) * mix;
        v = v * 0.9945 - 0.0011;
        if (v < 0) v = 0;
        field[i] = v;
        energy += v;
      }
    }
    return energy;
  }

  function threshold() {
    const a = imgA.data, b = imgB.data;
    for (let i = 0, p = 3; i < field.length; i++, p += 4) {
      const v = field[i] + noise[i] * 0.42;
      a[p] = smooth(0.24, 0.31, v) * 255;
      b[p] = smooth(0.56, 0.63, v) * 255;
    }
    xA.putImageData(imgA, 0, 0);
    xB.putImageData(imgB, 0, 0);
  }

  function compose() {
    const cw = canvas.width, ch = canvas.height;
    lctx.globalCompositeOperation = 'source-over';
    lctx.clearRect(0, 0, cw, ch);
    lctx.drawImage(art, 0, 0);
    lctx.globalCompositeOperation = 'destination-in';
    lctx.imageSmoothingEnabled = true;
    lctx.drawImage(cB, 0, 0, cw, ch);

    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, cw, ch);
    ctx.fillStyle = CHARCOAL;
    ctx.fillRect(0, 0, cw, ch);
    ctx.globalCompositeOperation = 'destination-in';
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(cA, 0, 0, cw, ch);
    ctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(layer, 0, 0);
  }

  // Intro stroke: an S-curve through the empty upper-middle of the hero.
  function introPoint(t) {
    const mobile = W < 700;
    const P = mobile
      ? [[0.14, 0.34], [0.4, 0.12], [0.62, 0.62], [0.88, 0.3]]
      : [[0.17, 0.4], [0.3, 0.02], [0.46, 0.78], [0.6, 0.22]];
    const u = 1 - t;
    const k = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
    return [
      W * (k[0] * P[0][0] + k[1] * P[1][0] + k[2] * P[2][0] + k[3] * P[3][0]),
      H * (k[0] * P[0][1] + k[1] * P[1][1] + k[2] * P[2][1] + k[3] * P[3][1]),
    ];
  }

  function tick(now) {
    raf = 0;
    if (!running) return;
    frame++;
    const mobile = W < 700;
    let painted = false;

    if (ghost.intro) {
      const g = ghost.intro;
      const t = Math.min(1, (now - g.t0) / g.dur);
      const e = 1 - Math.pow(1 - t, 2.2);
      const [x, y] = introPoint(e);
      const r = (mobile ? 18 : 26) + Math.sin(Math.PI * e) * (mobile ? 30 : 52);
      strokeTo(ghost, x, y, r, 0.95);
      painted = true;
      if (t >= 1) { ghost.intro = null; ghost.lx = null; }
    }

    if (pointer.active) {
      pointer.sx += (pointer.x - pointer.sx) * 0.35;
      pointer.sy += (pointer.y - pointer.sy) * 0.35;
      const speed = pointer.lx === null ? 0 : Math.hypot(pointer.sx - pointer.lx, pointer.sy - pointer.ly);
      const r = Math.min(74, 24 + speed * 1.1);
      strokeTo(pointer, pointer.sx, pointer.sy, r, 0.72);
      painted = true;
      if (now - pointer.last > 140 && speed < 0.4) { pointer.active = false; pointer.lx = null; }
    }

    // Wander: keeps the centre alive when nobody is painting (and on touch screens).
    const quiet = !pointer.active && now - pointer.last > 3500 && !ghost.intro;
    if (quiet && motionOK) {
      ghost.wanderT += 0.0042;
      const t = ghost.wanderT;
      const x = W * ((mobile ? 0.5 : 0.4) + 0.17 * Math.sin(t * 1.3) * Math.cos(t * 0.37));
      const y = H * ((mobile ? 0.4 : 0.34) + 0.12 * Math.sin(t * 1.9 + 1.2));
      if (frame % 2 === 0) strokeTo(ghost, x, y, mobile ? 22 : 34, 0.34);
      painted = true;
    }

    const energy = simulate();
    threshold();
    compose();

    idleFrames = painted || energy > 0.5 ? 0 : idleFrames + 1;
    if (inView && idleFrames < 30) raf = requestAnimationFrame(tick);
    else running = false;
  }

  function wake() {
    if (!motionOK || !inView || document.hidden) return;
    if (!running) { running = true; idleFrames = 0; }
    if (!raf) raf = requestAnimationFrame(tick);
  }

  // ---- Input
  const local = (e) => {
    const r = host.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };
  function onMove(e) {
    if (e.pointerType === 'touch' && !finePointer) {
      // Touch: paint only while the finger is down and actually dragging.
      if (e.buttons === 0 && e.pressure === 0) return;
    }
    const [x, y] = local(e);
    if (!pointer.active) { pointer.sx = x; pointer.sy = y; }
    pointer.x = x; pointer.y = y;
    pointer.active = true;
    pointer.last = performance.now();
    wake();
  }

  // ---- Public API
  function init() {
    resize();
    if (!motionOK) {
      // Static composition: one finished stroke, no simulation loop.
      for (let k = 0; k <= 60; k++) {
        const t = k / 60;
        const [x, y] = introPoint(t);
        const r = (W < 700 ? 18 : 26) + Math.sin(Math.PI * t) * (W < 700 ? 30 : 52);
        strokeTo(ghost, x, y, r, 0.95);
      }
      for (let k = 0; k < 10; k++) simulate();
      threshold();
      compose();
      return;
    }
    host.addEventListener('pointermove', onMove, { passive: true });
    host.addEventListener('pointerdown', onMove, { passive: true });

    const io = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      if (inView) wake();
    }, { threshold: 0.02 });
    io.observe(host);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });

    let rt = 0;
    window.addEventListener('resize', () => {
      clearTimeout(rt);
      rt = setTimeout(() => { if (resize()) wake(); }, 150);
    });
  }

  function intro(duration = 1900) {
    if (!motionOK) return;
    ghost.lx = null;
    ghost.intro = { t0: performance.now(), dur: duration };
    wake();
  }

  return { init, intro, wake };
}
