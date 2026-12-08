/**
 * The hidden layer that the ink reveals: a contour map of ridged terrain with the
 * shape of an applied-AI system drawn over it (an agent wired to its tools).
 * Rendered once per resize into an offscreen canvas.
 */

const DEFAULT_FG = '239, 231, 214';

function mulberry32(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Smooth value-noise sampler over a random lattice. */
function valueNoise(rand, gw, gh) {
  const g = new Float32Array(gw * gh);
  for (let i = 0; i < g.length; i++) g[i] = rand();
  const s = (t) => t * t * (3 - 2 * t);
  return (x, y) => {
    const x0 = Math.floor(x), y0 = Math.floor(y);
    const fx = s(x - x0), fy = s(y - y0);
    const i = (Math.min(gh - 2, Math.max(0, y0)) * gw) + Math.min(gw - 2, Math.max(0, x0));
    const a = g[i], b = g[i + 1], c = g[i + gw], d = g[i + gw + 1];
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
  };
}

/** Marching squares for one iso level, appended to the current path. */
function contour(ctx, h, cols, rows, sx, sy, level) {
  const lerp = (p, q) => (level - p) / (q - p);
  for (let j = 0; j < rows - 1; j++) {
    for (let i = 0; i < cols - 1; i++) {
      const a = h[j * cols + i], b = h[j * cols + i + 1];
      const c = h[(j + 1) * cols + i + 1], d = h[(j + 1) * cols + i];
      const idx = (a > level ? 8 : 0) | (b > level ? 4 : 0) | (c > level ? 2 : 0) | (d > level ? 1 : 0);
      if (idx === 0 || idx === 15) continue;
      const X = i * sx, Y = j * sy;
      const T = () => [X + sx * lerp(a, b), Y];
      const R = () => [X + sx, Y + sy * lerp(b, c)];
      const B = () => [X + sx * lerp(d, c), Y + sy];
      const L = () => [X, Y + sy * lerp(a, d)];
      const seg = (p, q) => { ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); };
      switch (idx) {
        case 1: case 14: seg(L(), B()); break;
        case 2: case 13: seg(B(), R()); break;
        case 3: case 12: seg(L(), R()); break;
        case 4: case 11: seg(T(), R()); break;
        case 6: case 9: seg(T(), B()); break;
        case 7: case 8: seg(L(), T()); break;
        case 5: seg(T(), R()); seg(L(), B()); break;
        case 10: seg(T(), L()); seg(R(), B()); break;
      }
    }
  }
}

export function terrainArt(W, H, dpr, background, fg = DEFAULT_FG) {
  const FG = fg; // line colour as 'r, g, b'
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  const ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr);
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, W, H);

  // ---- Heightfield: ridged noise, highest through the upper middle (where the ink lives).
  const rand = mulberry32(1729);
  const cell = W < 700 ? 7 : 9;
  const cols = Math.ceil(W / cell) + 1, rows = Math.ceil(H / cell) + 1;
  const n1 = valueNoise(rand, 14, 14), n2 = valueNoise(rand, 30, 30), n3 = valueNoise(rand, 64, 64);
  const h = new Float32Array(cols * rows);
  const aspect = W / H;
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const u = i / (cols - 1), v = j / (rows - 1);
      const ridge = 1 - Math.abs(2 * n1(u * 4.2 * Math.min(aspect, 1.8), v * 4.2) - 1);
      const detail = n2(u * 11, v * 9) * 0.35 + n3(u * 24, v * 20) * 0.12;
      const lift = Math.exp(-(((u - 0.45) / 0.55) ** 2 + ((v - 0.38) / 0.6) ** 2));
      h[j * cols + i] = ridge * 0.62 + detail + lift * 0.28;
    }
  }

  const sx = W / (cols - 1), sy = H / (rows - 1);
  const levels = 22;
  ctx.lineJoin = 'round';
  for (let l = 1; l < levels; l++) {
    const level = 0.12 + (l / levels) * 1.05;
    const major = l % 4 === 0;
    ctx.beginPath();
    contour(ctx, h, cols, rows, sx, sy, level);
    ctx.strokeStyle = `rgba(${FG}, ${major ? 0.5 : 0.2})`;
    ctx.lineWidth = major ? 1.1 : 0.7;
    ctx.stroke();
  }

  // ---- The system: one agent node wired to the tools it orchestrates.
  const mobile = W < 700;
  const agent = { x: 0.42, y: mobile ? 0.36 : 0.33, label: 'mcp · agent' };
  const tools = mobile
    ? [
        { x: 0.16, y: 0.2, label: 'rag.retrieve()' }, { x: 0.74, y: 0.22, label: 'tools/call' },
        { x: 0.78, y: 0.44, label: 'postgres' }, { x: 0.18, y: 0.5, label: 'sms.alert()' },
        { x: 0.52, y: 0.54, label: 'smtp.send()' },
      ]
    : [
        { x: 0.13, y: 0.17, label: 'rag.retrieve(k=4)' }, { x: 0.58, y: 0.12, label: 'tools/call' },
        { x: 0.74, y: 0.4, label: 'postgres.query()' }, { x: 0.55, y: 0.62, label: 'smtp.send_bulk()' },
        { x: 0.21, y: 0.6, label: 'sms.alert()' }, { x: 0.07, y: 0.4, label: 'nepse.watch()' },
        { x: 0.88, y: 0.18, label: 's3.put_object()' }, { x: 0.9, y: 0.66, label: 'fastapi /chat' },
      ];

  const ax = agent.x * W, ay = agent.y * H;
  ctx.setLineDash([3, 5]);
  ctx.lineWidth = 1;
  ctx.strokeStyle = `rgba(${FG}, 0.55)`;
  ctx.beginPath();
  for (const t of tools) {
    const tx = t.x * W, ty = t.y * H;
    const mx = (ax + tx) / 2 + (ty - ay) * 0.12, my = (ay + ty) / 2 - (tx - ax) * 0.12;
    ctx.moveTo(ax, ay);
    ctx.quadraticCurveTo(mx, my, tx, ty);
  }
  ctx.stroke();
  ctx.setLineDash([]);

  const mono = `500 ${mobile ? 10 : 11}px "JetBrains Mono", ui-monospace, monospace`;
  ctx.font = mono;
  ctx.textBaseline = 'middle';
  for (const t of tools) {
    const x = t.x * W, y = t.y * H;
    ctx.fillStyle = `rgba(${FG}, 0.95)`;
    ctx.beginPath(); ctx.arc(x, y, 2.6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = `rgba(${FG}, 0.45)`;
    ctx.beginPath(); ctx.arc(x, y, 8, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = `rgba(${FG}, 0.88)`;
    ctx.fillText(t.label, x + 14, y);
  }

  // Agent: a larger double ring.
  ctx.fillStyle = `rgba(${FG}, 1)`;
  ctx.beginPath(); ctx.arc(ax, ay, 4.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = `rgba(${FG}, 0.8)`;
  ctx.beginPath(); ctx.arc(ax, ay, 14, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = `rgba(${FG}, 0.3)`;
  ctx.beginPath(); ctx.arc(ax, ay, 26, 0, Math.PI * 2); ctx.stroke();
  ctx.font = `600 ${mobile ? 11 : 12}px "JetBrains Mono", ui-monospace, monospace`;
  ctx.fillStyle = `rgba(${FG}, 1)`;
  ctx.fillText(agent.label.toUpperCase(), ax + 34, ay);

  // Map furniture.
  ctx.font = mono;
  ctx.fillStyle = `rgba(${FG}, 0.6)`;
  ctx.fillText('28.39°N  84.12°E', W * (mobile ? 0.08 : 0.3), H * (mobile ? 0.6 : 0.47));
  ctx.fillText('ELEV. CONTOURS · 1:50 000', W * (mobile ? 0.5 : 0.62), H * (mobile ? 0.12 : 0.27));

  return canvas;
}
