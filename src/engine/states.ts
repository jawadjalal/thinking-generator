export type ThinkingStateId =
  | 'thinking'
  | 'searching'
  | 'reading'
  | 'running'
  | 'browsing'
  | 'diffing'
  | 'verifying'
  | 'shipping';

export interface StateDefinition {
  id: ThinkingStateId;
  defaultLabel: string;
  description: string;
}

export const STATE_DEFINITIONS: StateDefinition[] = [
  { id: 'thinking', defaultLabel: 'Thinking', description: 'Diagonal luminance wave' },
  { id: 'searching', defaultLabel: 'Searching', description: 'Roving spotlight cluster' },
  { id: 'reading', defaultLabel: 'Reading', description: 'Row-by-row scanline sweep' },
  { id: 'running', defaultLabel: 'Running', description: 'Vertical column telemetry' },
  { id: 'browsing', defaultLabel: 'Browsing', description: 'Radial spherical ripple' },
  { id: 'diffing', defaultLabel: 'Diffing', description: 'Binary checkerboard evaluation' },
  { id: 'verifying', defaultLabel: 'Verifying', description: 'Inward core convergence' },
  { id: 'shipping', defaultLabel: 'Shipping', description: 'Directional acceleration sweep' },
];

export interface CellSample {
  opacity: number;
  scale: number;
  dx: number;
  dy: number;
}

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

function quantize(v: number, steps: number): number {
  if (steps <= 0) return v;
  return Math.round(v * steps) / steps;
}

export function evaluateCell(
  row: number,
  col: number,
  gridSize: number,
  state: ThinkingStateId,
  t: number,
  stepped: boolean,
  floor = 0.12,
  warp = 1.0
): CellSample {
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

  switch (state) {
    case 'thinking': {
      const phase = t * 2.55;
      const diag = (ux + uy) * 0.5;
      const wave = 0.5 + 0.5 * Math.sin(diag * Math.PI * 2.2 - phase);
      const breath = 0.85 + 0.15 * Math.sin(phase * 0.5 - ndist * 2.0);
      intensity = Math.pow(wave, 1.55) * breath;
      scale = 0.88 + 0.14 * intensity;
      break;
    }

    case 'searching': {
      const angle = t * 2.35;
      const fx = Math.cos(angle) * 0.68;
      const fy = Math.sin(angle * 1.5) * 0.58;
      const d = Math.hypot(nx - fx, ny - fy);
      const spot = Math.exp(-(d * d) / 0.34);
      const tx = Math.cos(angle - 0.55) * 0.68;
      const ty = Math.sin((angle - 0.55) * 1.5) * 0.58;
      const trail = Math.exp(-((nx - tx) ** 2 + (ny - ty) ** 2) / 0.42) * 0.38;
      intensity = clamp01(spot + trail);
      scale = 0.86 + 0.16 * spot;
      break;
    }

    case 'reading': {
      const total = gridSize * gridSize;
      const idx = row * gridSize + col;
      const cursor = ((t * 0.58) % 1) * total;
      let delta = cursor - idx;
      if (delta < 0) delta += total;
      const tailLen = Math.max(3, total * 0.28);
      if (delta < 1.15) {
        intensity = 1;
        scale = 1.04;
      } else if (delta < tailLen) {
        const decay = 1 - (delta - 1.15) / (tailLen - 1.15);
        intensity = Math.pow(decay, 1.65) * 0.82;
        scale = 0.9 + 0.1 * decay;
      } else {
        intensity = 0.06;
        scale = 0.88;
      }
      break;
    }

    case 'running': {
      const colPhase = Math.sin(col * 1.7 + 0.6) * 0.8 + t * 3.4;
      const barHeight = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(colPhase + col * 0.85));
      const fromBottom = 1 - uy;
      const edge = barHeight - fromBottom;
      if (edge >= 0) {
        intensity = clamp01(0.45 + 0.55 * Math.exp(-edge * 2.2));
        scale = 0.94 + 0.08 * intensity;
      } else {
        intensity = clamp01(Math.exp(edge * 6.5) * 0.35);
        scale = 0.84;
      }
      const spark = Math.abs(edge) < 0.14 ? 0.3 : 0;
      intensity = clamp01(intensity + spark);
      break;
    }

    case 'browsing': {
      const phase = t * 2.75;
      const ring = 0.5 + 0.5 * Math.sin(ndist * Math.PI * 3.0 - phase);
      const bulge = Math.sin(ndist * Math.PI * 1.8 - phase) * 0.14 * warp;
      intensity = Math.pow(ring, 1.35);
      scale = 0.82 + 0.24 * intensity;
      dx = nx * bulge;
      dy = ny * bulge;
      break;
    }

    case 'diffing': {
      const stepTime = t * 2.2;
      const beat = Math.floor(stepTime);
      const frac = stepTime - beat;
      const snap = frac < 0.32 ? Math.pow(frac / 0.32, 0.45) : 1;
      const parityA = (row + col + beat) % 2 === 0 ? 1 : 0;
      const parityB = (row + col + beat - 1) % 2 === 0 ? 1 : 0;
      const checker = parityB + (parityA - parityB) * snap;
      const sideBias = beat % 4 < 2 ? (ux < 0.5 ? 1 : 0.45) : (ux >= 0.5 ? 1 : 0.45);
      intensity = clamp01(checker * sideBias);
      scale = 0.86 + 0.14 * intensity;
      dx = (parityA ? 0.035 : -0.035) * (1 - snap) * warp;
      break;
    }

    case 'verifying': {
      const cycle = (t * 0.52) % 1;
      const pull = Math.sin(cycle * Math.PI);
      const pullEase = Math.pow(pull, 1.25);
      dx = -nx * pullEase * 0.28 * warp;
      dy = -ny * pullEase * 0.28 * warp;
      const coreGlow = Math.exp(-(dist * dist) / (0.65 - pullEase * 0.38));
      const outerFade = 1 - ndist * 0.55 * pullEase;
      intensity = clamp01(coreGlow * (0.45 + 0.55 * pullEase) * outerFade);
      scale = 0.96 - 0.22 * pullEase * (0.4 + 0.6 * ndist);
      break;
    }

    case 'shipping': {
      const cycle = (t * 0.82) % 1;
      const sweepX = cycle * 3.0 - 1.5;
      const d = Math.abs(nx - sweepX);
      const beam = Math.exp(-(d * d) / 0.24);
      dx = beam * 0.2 * warp;
      const lockIn = cycle > 0.82 ? Math.sin(((cycle - 0.82) / 0.18) * Math.PI) * 0.42 : 0;
      intensity = clamp01(beam * 0.95 + lockIn);
      scale = 0.86 + 0.18 * beam;
      break;
    }
  }

  const finalIntensity = stepped ? quantize(intensity, 4) : intensity;
  const opacity = floor + finalIntensity * (1 - floor);

  return { opacity, scale, dx, dy };
}
