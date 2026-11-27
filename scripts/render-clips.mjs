import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

const W = 1280;
const H = 720;
const FPS = 60;
const TOTAL_SEC = 10.6;
const TOTAL_FRAMES = Math.round(TOTAL_SEC * FPS);

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smoothstep = (e0, e1, x) => {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
};
const easeOutExpo = (x) => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * x));
const easeInOutCubic = (x) =>
  x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;

function hexToRgb(hex) {
  const c = hex.replace('#', '');
  return [parseInt(c.slice(0, 2), 16), parseInt(c.slice(2, 4), 16), parseInt(c.slice(4, 6), 16)];
}

function evaluateCell(row, col, gridSize, state, t, stepped = false, floor = 0.14, warp = 1.0) {
  const denom = Math.max(1, gridSize - 1);
  const nx = (col / denom) * 2 - 1;
  const ny = (row / denom) * 2 - 1;
  const ux = col / denom;
  const uy = row / denom;
  const dist = Math.hypot(nx, ny);
  const ndist = dist / Math.SQRT2;

  let intensity = 0.2;
  let scaleDelta = 0;
  let dx = 0;
  let dy = 0;

  if (state === 'thinking') {
    const p1 = t * 2.2;
    const w1 = 0.5 + 0.5 * Math.sin((ux * 1.15 + uy * 0.85) * Math.PI * 2 - p1);
    const w2 = 0.5 + 0.5 * Math.sin((ux * 0.6 - uy * 1.1) * Math.PI * 1.6 + p1 * 0.72);
    intensity = smoothstep(0.16, 0.96, (w1 * 0.68 + w2 * 0.32) * (0.84 + 0.16 * Math.sin(p1 * 0.65 - ndist * 2.4)));
    scaleDelta = (intensity - 0.35) * 0.22;
  } else if (state === 'searching') {
    const a = t * 2.1;
    const d0 = Math.hypot(nx - Math.sin(a) * 0.72, ny - Math.sin(a * 2) * 0.48);
    const d1 = Math.hypot(nx - Math.sin(a - 0.36) * 0.72, ny - Math.sin((a - 0.36) * 2) * 0.48);
    const d2 = Math.hypot(nx - Math.sin(a - 0.72) * 0.72, ny - Math.sin((a - 0.72) * 2) * 0.48);
    intensity = clamp01(Math.exp(-(d0 * d0) / 0.28) + Math.exp(-(d1 * d1) / 0.36) * 0.52 + Math.exp(-(d2 * d2) / 0.46) * 0.24);
    scaleDelta = intensity * 0.22 - 0.08;
  } else if (state === 'reading') {
    const total = gridSize * gridSize;
    let delta = (((t * 0.48) % 1) * total) - (row * gridSize + col);
    if (delta < 0) delta += total;
    const tail = Math.max(4, total * 0.3);
    intensity = delta < 1.35 ? 1 : delta < tail ? smoothstep(0, 1, 1 - (delta - 1.35) / (tail - 1.35)) * 0.85 : 0;
    scaleDelta = intensity * 0.18 - 0.08;
  } else if (state === 'running') {
    const bar = 0.18 + 0.82 * clamp01(0.5 + 0.3 * Math.sin(t * 3.1 + col * 1.15) + 0.2 * Math.cos(t * 2.05 - col * 1.85));
    const diff = bar - (1 - uy);
    intensity = diff >= 0 ? clamp01(0.32 + 0.68 * Math.exp(-diff * 4.5)) : clamp01(Math.exp(diff * 8.5) * 0.28);
    scaleDelta = intensity * 0.16 - 0.08;
  } else if (state === 'browsing') {
    const p = t * 2.55;
    intensity = smoothstep(0.1, 0.95, 0.5 + 0.5 * Math.sin(ndist * Math.PI * 2.8 - p));
    const bulge = Math.sin(ndist * Math.PI * 1.9 - p) * 0.16 * warp;
    dx = nx * bulge;
    dy = ny * bulge;
    scaleDelta = (intensity - 0.4) * 0.3;
  } else if (state === 'diffing') {
    const st = t * 1.9;
    const beat = Math.floor(st);
    const snap = easeOutExpo(clamp01((st - beat) / 0.42));
    const a = (row + col + beat) % 2 === 0 ? 1 : 0;
    const b = (row + col + beat - 1) % 2 === 0 ? 1 : 0;
    intensity = clamp01((b + (a - b) * snap) * (beat % 4 < 2 ? (ux < 0.5 ? 1 : 0.36) : (ux >= 0.5 ? 1 : 0.36)));
    scaleDelta = (intensity - 0.35) * 0.22;
  } else if (state === 'verifying') {
    const c = (t * 0.46) % 1;
    const pull = c < 0.5 ? easeInOutCubic(c * 2) : easeInOutCubic((1 - c) * 2);
    dx = -nx * pull * 0.32 * warp;
    dy = -ny * pull * 0.32 * warp;
    intensity = clamp01(Math.exp(-(dist * dist) / Math.max(0.14, 0.72 - pull * 0.46)) * (0.35 + 0.65 * pull));
    scaleDelta = -0.24 * pull * (0.35 + 0.65 * ndist);
  } else if (state === 'shipping') {
    const c = (t * 0.72) % 1;
    const d = nx - (easeInOutCubic(clamp01(c / 0.76)) * 3.2 - 1.6);
    const beam = d > 0 ? Math.exp(-(d * d) / 0.12) : Math.exp(-(d * d) / 0.42);
    const settle = c > 0.76 ? Math.sin(((c - 0.76) / 0.24) * Math.PI) * 0.45 : 0;
    dx = beam * 0.24 * warp;
    intensity = clamp01(beam * 0.96 + settle);
    scaleDelta = beam * 0.24 + settle * 0.08 - 0.08;
  }

  const q = stepped ? Math.round(intensity * 4) / 4 : intensity;
  return { opacity: floor + q * (1 - floor), scale: Math.max(0.45, 1 + scaleDelta), dx, dy, mix: q };
}

function drawRoundedRect(buf, cx, cy, size, radius, alpha, rCol, gCol, bCol, bgR, bgG, bgB) {
  const half = size / 2;
  const r = Math.min(radius, half);
  const x0 = Math.max(0, Math.floor(cx - half - 1));
  const x1 = Math.min(W - 1, Math.ceil(cx + half + 1));
  const y0 = Math.max(0, Math.floor(cy - half - 1));
  const y1 = Math.min(H - 1, Math.ceil(cy + half + 1));
  const inner = half - r;

  for (let y = y0; y <= y1; y++) {
    const dy = Math.max(0, Math.abs(y + 0.5 - cy) - inner);
    for (let x = x0; x <= x1; x++) {
      const dx = Math.max(0, Math.abs(x + 0.5 - cx) - inner);
      const sdf = Math.hypot(dx, dy) - r;
      if (sdf < 0.75) {
        const cov = clamp01(0.75 - sdf) * alpha;
        const idx = (y * W + x) * 4;
        buf[idx] = Math.round(bgR + (rCol - bgR) * cov);
        buf[idx + 1] = Math.round(bgG + (gCol - bgG) * cov);
        buf[idx + 2] = Math.round(bgB + (bCol - bgB) * cov);
        buf[idx + 3] = 255;
      }
    }
  }
}

function shiftHueRgb(r, g, b, deg) {
  if (Math.abs(deg) < 0.5) return [r, g, b];
  const rad = (deg * Math.PI) / 180;
  const cosA = Math.cos(rad);
  const sinA = Math.sin(rad);
  const k = (1 - cosA) / 3;
  const s = Math.sqrt(1 / 3) * sinA;
  return [
    Math.max(0, Math.min(255, Math.round(r * (cosA + k) + g * (k - s) + b * (k + s)))),
    Math.max(0, Math.min(255, Math.round(r * (k + s) + g * (cosA + k) + b * (k - s)))),
    Math.max(0, Math.min(255, Math.round(r * (k - s) + g * (k + s) + b * (cosA + k)))),
  ];
}

function drawMatrix(buf, cx, cy, boxSize, gridSize, mask, gapRatio, radiusRatio, stateId, t, alpha, pRgb, mRgb, sRgb, bgRgb, stepped, hueSpin = 0) {
  const cellSpan = boxSize / gridSize;
  const gap = cellSpan * gapRatio;
  const baseCell = cellSpan - gap;
  const ox = cx - boxSize / 2;
  const oy = cy - boxSize / 2;

  for (let r = 0; r < gridSize; r++) {
    for (let c = 0; c < gridSize; c++) {
      if (!mask[r][c]) continue;
      const s = evaluateCell(r, c, gridSize, stateId, t, stepped, 0.14, 1.05);
      const x = ox + c * cellSpan + cellSpan / 2 + s.dx * cellSpan;
      const y = oy + r * cellSpan + cellSpan / 2 + s.dy * cellSpan;
      const w = baseCell * s.scale;
      let cr, cg, cb;
      if (s.mix < 0.5) {
        const u = s.mix * 2;
        cr = sRgb[0] + (mRgb[0] - sRgb[0]) * u;
        cg = sRgb[1] + (mRgb[1] - sRgb[1]) * u;
        cb = sRgb[2] + (mRgb[2] - sRgb[2]) * u;
      } else {
        const u = (s.mix - 0.5) * 2;
        cr = mRgb[0] + (pRgb[0] - mRgb[0]) * u;
        cg = mRgb[1] + (pRgb[1] - mRgb[1]) * u;
        cb = mRgb[2] + (pRgb[2] - mRgb[2]) * u;
      }
      if (hueSpin > 0.01) {
        const spatialPhase = (r + c) / Math.max(1, gridSize * 2 - 2);
        [cr, cg, cb] = shiftHueRgb(cr, cg, cb, (spatialPhase * 150 + t * 85) * hueSpin);
      } else {
        cr = Math.round(cr);
        cg = Math.round(cg);
        cb = Math.round(cb);
      }
      drawRoundedRect(buf, x, y, w, w * radiusRatio, s.opacity * alpha, cr, cg, cb, bgRgb[0], bgRgb[1], bgRgb[2]);
    }
  }
}

const TEMBO_CORE = [
  [true, true, true],
  [false, true, false],
  [true, false, true],
];

const TEMBO_MASK_9 = Array.from({ length: 9 }, (_, r) =>
  Array.from({ length: 9 }, (_, c) => TEMBO_CORE[Math.floor(r / 3)][Math.floor(c / 3)])
);

const CIRCLE_MASK_7 = Array.from({ length: 7 }, (_, r) =>
  Array.from({ length: 7 }, (_, c) => Math.hypot(r - 3, c - 3) <= 3.44)
);

const ALL_STATES = [
  'thinking', 'searching', 'reading', 'running',
  'browsing', 'diffing', 'verifying', 'shipping',
];

async function renderClip({ filename, gridSize, mask, primary, mid, secondary, canvasHex, stepped, gapRatio, radiusRatio, hueSpin = 0 }) {
  mkdirSync('clips', { recursive: true });
  const outPath = join('clips', filename);
  const pRgb = hexToRgb(primary);
  const mRgb = hexToRgb(mid);
  const sRgb = hexToRgb(secondary);
  const bgRgb = hexToRgb(canvasHex);

  const ff = spawn(
    'ffmpeg',
    [
      '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', String(FPS), '-i', '-',
      '-c:v', 'libx264', '-preset', 'fast', '-crf', '16', '-pix_fmt', 'yuv420p', '-movflags', '+faststart',
      outPath,
    ],
    { stdio: ['pipe', 'ignore', 'pipe'] }
  );

  const frameBuf = new Uint8Array(W * H * 4);
  const colGap = 230;
  const rowGap = 210;
  const startX = W / 2 - (3 * colGap) / 2;
  const startY = H / 2 - rowGap / 2;

  for (let f = 0; f < TOTAL_FRAMES; f++) {
    const t = f / FPS;
    for (let i = 0; i < frameBuf.length; i += 4) {
      frameBuf[i] = bgRgb[0];
      frameBuf[i + 1] = bgRgb[1];
      frameBuf[i + 2] = bgRgb[2];
      frameBuf[i + 3] = 255;
    }

    if (t < 3.6) {
      ALL_STATES.forEach((id, idx) => {
        const col = idx % 4;
        const row = Math.floor(idx / 4);
        const fade = clamp01((t - idx * 0.07) / 0.35);
        drawMatrix(
          frameBuf, startX + col * colGap, startY + row * rowGap, 96, gridSize, mask,
          gapRatio, radiusRatio, id, t + idx * 0.22, fade, pRgb, mRgb, sRgb, bgRgb, stepped, hueSpin
        );
      });
    } else if (t < 5.6) {
      drawMatrix(frameBuf, W / 2, H / 2, 224, gridSize, mask, gapRatio, radiusRatio, 'searching', t, 1, pRgb, mRgb, sRgb, bgRgb, stepped, hueSpin);
    } else if (t < 7.6) {
      drawMatrix(frameBuf, W / 2, H / 2, 224, gridSize, mask, gapRatio, radiusRatio, 'diffing', t, 1, pRgb, mRgb, sRgb, bgRgb, stepped, hueSpin);
    } else {
      drawMatrix(frameBuf, W / 2, H / 2, 224, gridSize, mask, gapRatio, radiusRatio, 'shipping', t, 1, pRgb, mRgb, sRgb, bgRgb, stepped, hueSpin);
    }

    if (!ff.stdin.write(frameBuf)) {
      await new Promise((r) => ff.stdin.once('drain', r));
    }
  }

  ff.stdin.end();
  await new Promise((resolve, reject) => {
    ff.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg exited ${code}`))));
  });
  console.log(`Rendered ${outPath}`);
}

await renderClip({
  filename: 'tembo-prism-9x9.mp4',
  gridSize: 9,
  mask: TEMBO_MASK_9,
  primary: '#F0FDFA',
  mid: '#22D3EE',
  secondary: '#9333EA',
  canvasHex: '#05040A',
  stepped: false,
  gapRatio: 0.16,
  radiusRatio: 0.24,
  hueSpin: 0.75,
});

await renderClip({
  filename: 'tembo-thermal-9x9.mp4',
  gridSize: 9,
  mask: TEMBO_MASK_9,
  primary: '#FEF9C3',
  mid: '#F97316',
  secondary: '#4C1D95',
  canvasHex: '#08040A',
  stepped: false,
  gapRatio: 0.16,
  radiusRatio: 0.24,
  hueSpin: 0.15,
});
