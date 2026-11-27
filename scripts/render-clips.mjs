import { spawn } from 'node:child_process';
import { mkdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const W = 1280;
const H = 720;
const FPS = 60;
const TOTAL_SEC = 10.6;
const TOTAL_FRAMES = Math.round(TOTAL_SEC * FPS);

const FONT_CANDIDATES = [
  '/System/Library/Fonts/SFNS.ttf',
  '/System/Library/Fonts/HelveticaNeue.ttc',
  '/System/Library/Fonts/Supplemental/Arial.ttf',
];
const FONT_PATH = FONT_CANDIDATES.find((p) => existsSync(p)) || '';

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

function evaluateCell(row, col, gridSize, state, t, stepped = true, floor = 0.12, warp = 1.0) {
  const denom = Math.max(1, gridSize - 1);
  const nx = (col / denom) * 2 - 1;
  const ny = (row / denom) * 2 - 1;
  const ux = col / denom;
  const uy = row / denom;
  const dist = Math.hypot(nx, ny);
  const ndist = dist / Math.SQRT2;

  let intensity = 0.2;
  let scale = 1;
  let dx = 0;
  let dy = 0;

  if (state === 'thinking') {
    const phase = t * 2.55;
    const wave = 0.5 + 0.5 * Math.sin(((ux + uy) * 0.5) * Math.PI * 2.2 - phase);
    intensity = Math.pow(wave, 1.55) * (0.85 + 0.15 * Math.sin(phase * 0.5 - ndist * 2.0));
    scale = 0.88 + 0.14 * intensity;
  } else if (state === 'searching') {
    const angle = t * 2.35;
    const d = Math.hypot(nx - Math.cos(angle) * 0.68, ny - Math.sin(angle * 1.5) * 0.58);
    const spot = Math.exp(-(d * d) / 0.34);
    const trail =
      Math.exp(
        -((nx - Math.cos(angle - 0.55) * 0.68) ** 2 + (ny - Math.sin((angle - 0.55) * 1.5) * 0.58) ** 2) /
          0.42
      ) * 0.38;
    intensity = clamp01(spot + trail);
    scale = 0.86 + 0.16 * spot;
  } else if (state === 'reading') {
    const total = gridSize * gridSize;
    let delta = ((t * 0.58) % 1) * total - (row * gridSize + col);
    if (delta < 0) delta += total;
    const tail = Math.max(3, total * 0.28);
    intensity =
      delta < 1.15
        ? 1
        : delta < tail
        ? Math.pow(1 - (delta - 1.15) / (tail - 1.15), 1.65) * 0.82
        : 0.06;
    scale = 0.88 + 0.14 * intensity;
  } else if (state === 'running') {
    const colPhase = Math.sin(col * 1.7 + 0.6) * 0.8 + t * 3.4;
    const bar = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(colPhase + col * 0.85));
    const edge = bar - (1 - uy);
    intensity =
      edge >= 0
        ? clamp01(0.45 + 0.55 * Math.exp(-edge * 2.2))
        : clamp01(Math.exp(edge * 6.5) * 0.35);
    scale = 0.86 + 0.14 * intensity;
  } else if (state === 'browsing') {
    const phase = t * 2.75;
    intensity = Math.pow(0.5 + 0.5 * Math.sin(ndist * Math.PI * 3.0 - phase), 1.35);
    const bulge = Math.sin(ndist * Math.PI * 1.8 - phase) * 0.14 * warp;
    dx = nx * bulge;
    dy = ny * bulge;
    scale = 0.82 + 0.24 * intensity;
  } else if (state === 'diffing') {
    const st = t * 2.2;
    const beat = Math.floor(st);
    const frac = st - beat;
    const snap = frac < 0.32 ? Math.pow(frac / 0.32, 0.45) : 1;
    const a = (row + col + beat) % 2 === 0 ? 1 : 0;
    const b = (row + col + beat - 1) % 2 === 0 ? 1 : 0;
    intensity = clamp01(
      (b + (a - b) * snap) * (beat % 4 < 2 ? (ux < 0.5 ? 1 : 0.45) : ux >= 0.5 ? 1 : 0.45)
    );
    scale = 0.86 + 0.14 * intensity;
  } else if (state === 'verifying') {
    const pull = Math.pow(Math.sin(((t * 0.52) % 1) * Math.PI), 1.25);
    dx = -nx * pull * 0.28 * warp;
    dy = -ny * pull * 0.28 * warp;
    intensity = clamp01(
      Math.exp(-(dist * dist) / (0.65 - pull * 0.38)) * (0.45 + 0.55 * pull) * (1 - ndist * 0.55 * pull)
    );
    scale = 0.96 - 0.22 * pull * (0.4 + 0.6 * ndist);
  } else if (state === 'shipping') {
    const cycle = (t * 0.82) % 1;
    const d = Math.abs(nx - (cycle * 3.0 - 1.5));
    const beam = Math.exp(-(d * d) / 0.24);
    dx = beam * 0.2 * warp;
    const lockIn = cycle > 0.82 ? Math.sin(((cycle - 0.82) / 0.18) * Math.PI) * 0.42 : 0;
    intensity = clamp01(beam * 0.95 + lockIn);
    scale = 0.86 + 0.18 * beam;
  }

  const q = stepped ? Math.round(intensity * 4) / 4 : intensity;
  return { opacity: floor + q * (1 - floor), scale, dx, dy };
}

function drawRoundedRect(buf, cx, cy, size, radius, alpha) {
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
        const cov = clamp01(0.75 - sdf);
        const lum = Math.round(255 * alpha * cov);
        const idx = (y * W + x) * 4;
        if (lum > buf[idx]) {
          buf[idx] = lum;
          buf[idx + 1] = lum;
          buf[idx + 2] = lum;
          buf[idx + 3] = 255;
        }
      }
    }
  }
}

function drawMatrix(buf, cx, cy, boxSize, gridSize, mask, gapRatio, radiusRatio, stateId, t, alpha) {
  const cellSpan = boxSize / gridSize;
  const gap = cellSpan * gapRatio;
  const baseCell = cellSpan - gap;
  const ox = cx - boxSize / 2;
  const oy = cy - boxSize / 2;

  for (let r = 0; r < gridSize; r++) {
    for (let c = 0; c < gridSize; c++) {
      if (!mask[r][c]) continue;
      const s = evaluateCell(r, c, gridSize, stateId, t, true, 0.12, 1.05);
      const x = ox + c * cellSpan + cellSpan / 2 + s.dx * cellSpan;
      const y = oy + r * cellSpan + cellSpan / 2 + s.dy * cellSpan;
      const w = baseCell * s.scale;
      drawRoundedRect(buf, x, y, w, w * radiusRatio, s.opacity * alpha);
    }
  }
}

const TEMBO_MASK_7 = [
  [false, true, true, true, true, true, false],
  [true, true, true, true, true, true, true],
  [true, true, false, true, false, true, true],
  [true, true, true, true, true, true, true],
  [false, true, true, false, true, true, false],
  [false, true, true, false, true, true, false],
  [false, true, false, false, false, true, false],
];

const CIRCLE_MASK_7 = Array.from({ length: 7 }, (_, r) =>
  Array.from({ length: 7 }, (_, c) => Math.hypot(r - 3, c - 3) <= 3.44)
);

const ALL_STATES = [
  'thinking',
  'searching',
  'reading',
  'running',
  'browsing',
  'diffing',
  'verifying',
  'shipping',
];

async function renderClip({ filename, title, mask, labels, gapRatio, radiusRatio }) {
  mkdirSync('clips', { recursive: true });
  const outPath = join('clips', filename);

  // Build drawtext filtergraph for clean editorial labels
  const filters = [];
  const colGap = 220;
  const rowGap = 200;
  const startX = W / 2 - (3 * colGap) / 2;
  const startY = H / 2 - rowGap / 2 - 10;

  if (FONT_PATH) {
    ALL_STATES.forEach((id, idx) => {
      const col = idx % 4;
      const row = Math.floor(idx / 4);
      const x = Math.round(startX + col * colGap);
      const y = Math.round(startY + row * rowGap + 74);
      const fadeStart = (idx * 0.08).toFixed(2);
      filters.push(
        `drawtext=fontfile='${FONT_PATH}':text='${labels[id]}':fontsize=18:fontcolor=white@0.82:x=${x}-tw/2:y=${y}:enable='between(t,${fadeStart},3.58)'`
      );
    });

    // Solo labels
    const solos = [
      { id: 'searching', start: 3.6, end: 5.58, suffix: '' },
      { id: 'diffing', start: 5.6, end: 7.58, suffix: '' },
      { id: 'shipping', start: 7.6, end: 9.58, suffix: '...' },
    ];
    for (const s of solos) {
      filters.push(
        `drawtext=fontfile='${FONT_PATH}':text='${labels[s.id]}${s.suffix}':fontsize=26:fontcolor=white@0.9:x=(w-tw)/2:y=${H / 2 + 118}:enable='between(t,${s.start},${s.end})'`
      );
    }

    // End card
    filters.push(
      `drawtext=fontfile='${FONT_PATH}':text='${title}':fontsize=30:fontcolor=white@0.95:x=(w-tw)/2:y=${H / 2 - 26}:enable='gte(t,9.6)'`
    );
    filters.push(
      `drawtext=fontfile='${FONT_PATH}':text='jawadjalal.com/thinking':fontsize=16:fontcolor=white@0.45:x=(w-tw)/2:y=${H / 2 + 20}:enable='gte(t,9.6)'`
    );
  }

  const args = [
    '-y',
    '-f', 'rawvideo',
    '-pix_fmt', 'rgba',
    '-s', `${W}x${H}`,
    '-r', String(FPS),
    '-i', '-',
  ];
  if (filters.length > 0) {
    args.push('-vf', filters.join(','));
  }
  args.push(
    '-c:v', 'libx264',
    '-preset', 'medium',
    '-crf', '16',
    '-pix_fmt', 'yuv420p',
    '-movflags', '+faststart',
    outPath
  );

  const ff = spawn('ffmpeg', args, { stdio: ['pipe', 'ignore', 'pipe'] });
  let stderr = '';
  ff.stderr.on('data', (d) => (stderr += d.toString()));

  const frameBuf = new Uint8Array(W * H * 4);

  for (let f = 0; f < TOTAL_FRAMES; f++) {
    const t = f / FPS;
    // Clear to pure black (0,0,0,255)
    frameBuf.fill(0);
    for (let i = 3; i < frameBuf.length; i += 4) frameBuf[i] = 255;

    if (t < 3.6) {
      ALL_STATES.forEach((id, idx) => {
        const col = idx % 4;
        const row = Math.floor(idx / 4);
        const fade = clamp01((t - idx * 0.08) / 0.35);
        const x = startX + col * colGap;
        const y = startY + row * rowGap;
        drawMatrix(frameBuf, x, y, 88, 7, mask, gapRatio, radiusRatio, id, t + idx * 0.2, fade);
      });
    } else if (t < 5.6) {
      drawMatrix(frameBuf, W / 2, H / 2 - 22, 196, 7, mask, gapRatio, radiusRatio, 'searching', t, 1);
    } else if (t < 7.6) {
      drawMatrix(frameBuf, W / 2, H / 2 - 22, 196, 7, mask, gapRatio, radiusRatio, 'diffing', t, 1);
    } else if (t < 9.6) {
      drawMatrix(frameBuf, W / 2, H / 2 - 22, 196, 7, mask, gapRatio, radiusRatio, 'shipping', t, 1);
    }

    if (!ff.stdin.write(frameBuf)) {
      await new Promise((r) => ff.stdin.once('drain', r));
    }
  }

  ff.stdin.end();
  await new Promise((resolve, reject) => {
    ff.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`ffmpeg exited ${code}: ${stderr.slice(-400)}`));
    });
  });
  console.log(`Rendered ${outPath}`);
}

await renderClip({
  filename: 'tembo-thinking-states.mp4',
  title: 'Thinking states for Tembo',
  mask: TEMBO_MASK_7,
  gapRatio: 0.16,
  radiusRatio: 0.1,
  labels: {
    thinking: 'Thinking',
    searching: 'Searching',
    reading: 'Reading',
    running: 'Running',
    browsing: 'Browsing',
    diffing: 'Diffing',
    verifying: 'Verifying',
    shipping: 'Shipping',
  },
});

await renderClip({
  filename: 'sphere-thinking-states.mp4',
  title: 'Thinking states',
  mask: CIRCLE_MASK_7,
  gapRatio: 0.15,
  radiusRatio: 0.06,
  labels: {
    thinking: 'Thinking',
    searching: 'Searching',
    reading: 'Exploring',
    running: 'Generating',
    browsing: 'Defining',
    diffing: 'Deciding',
    verifying: 'Extracting',
    shipping: 'Accelerating',
  },
});
