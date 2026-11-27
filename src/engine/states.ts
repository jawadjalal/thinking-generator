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
  { id: 'thinking', defaultLabel: 'Thinking', description: 'Fluid multi-octave diagonal wave' },
  { id: 'searching', defaultLabel: 'Searching', description: 'Orbital spotlight with phosphor trail' },
  { id: 'reading', defaultLabel: 'Reading', description: 'Line-by-line scanline with decay' },
  { id: 'running', defaultLabel: 'Running', description: 'Harmonic vertical telemetry bars' },
  { id: 'browsing', defaultLabel: 'Browsing', description: 'Concentric radial wave' },
  { id: 'diffing', defaultLabel: 'Diffing', description: 'Damped-spring binary evaluation' },
  { id: 'verifying', defaultLabel: 'Verifying', description: 'Inward core convergence' },
  { id: 'shipping', defaultLabel: 'Shipping', description: 'Directional launch sweep' },
];

export interface CellSample {
  /** Final opacity [floor, 1] */
  opacity: number;
  /** Scale multiplier around cell center (strictly non-overlapping) */
  scale: number;
  /** Normalized x offset in cell-unit space */
  dx: number;
  /** Normalized y offset in cell-unit space */
  dy: number;
  /** 0 = secondary/base tint, 1 = primary peak highlight */
  colorMix: number;
}

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smoothstep = (e0: number, e1: number, x: number) => {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
};
const easeOutExpo = (x: number) => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * x));
const easeInOutCubic = (x: number) =>
  x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;

function quantize(v: number, steps: number): number {
  return Math.round(v * steps) / steps;
}

/**
 * Refined 60fps deterministic kinetic field engine.
 * Emphasizes contraction on dimmed cells (0.58 -> 1.03) and tight displacement bounds
 * so adjacent cells NEVER collide or overlap, preserving razor-sharp matrix clarity.
 */
export function evaluateCell(
  row: number,
  col: number,
  gridSize: number,
  state: ThinkingStateId,
  t: number,
  stepped: boolean,
  floor = 0.14,
  warp = 1.0,
  scaleDepth = 1.0,
  gapRatio = 0.18
): CellSample {
  const denom = Math.max(1, gridSize - 1);
  const nx = (col / denom) * 2 - 1;
  const ny = (row / denom) * 2 - 1;
  const ux = col / denom;
  const uy = row / denom;
  const dist = Math.hypot(nx, ny);
  const ndist = dist / Math.SQRT2;

  let intensity = 0.2;
  let scaleNorm = 0.5; // 0 = smallest contracted, 1 = crisp full cell
  let dx = 0;
  let dy = 0;

  switch (state) {
    case 'thinking': {
      const p1 = t * 2.15;
      const w1 = 0.5 + 0.5 * Math.sin((ux * 1.15 + uy * 0.85) * Math.PI * 2.0 - p1);
      const w2 = 0.5 + 0.5 * Math.sin((ux * 0.6 - uy * 1.1) * Math.PI * 1.6 + p1 * 0.72);
      const radial = 0.85 + 0.15 * Math.sin(p1 * 0.65 - ndist * 2.4);
      intensity = smoothstep(0.16, 0.96, (w1 * 0.68 + w2 * 0.32) * radial);
      scaleNorm = intensity;
      dy = Math.sin(ux * Math.PI + p1) * 0.025 * warp;
      break;
    }

    case 'searching': {
      const a = t * 2.05;
      const fx = Math.sin(a) * 0.72;
      const fy = Math.sin(a * 2) * 0.48;
      const d0 = Math.hypot(nx - fx, ny - fy);
      const core = Math.exp(-(d0 * d0) / 0.28);

      const fx1 = Math.sin(a - 0.36) * 0.72;
      const fy1 = Math.sin((a - 0.36) * 2) * 0.48;
      const d1 = Math.hypot(nx - fx1, ny - fy1);
      const trail1 = Math.exp(-(d1 * d1) / 0.36) * 0.52;

      const fx2 = Math.sin(a - 0.72) * 0.72;
      const fy2 = Math.sin((a - 0.72) * 2) * 0.48;
      const d2 = Math.hypot(nx - fx2, ny - fy2);
      const trail2 = Math.exp(-(d2 * d2) / 0.46) * 0.24;

      intensity = clamp01(core + trail1 + trail2);
      scaleNorm = clamp01(0.25 + intensity * 0.75);
      dx = (fx - nx) * core * 0.04 * warp;
      dy = (fy - ny) * core * 0.04 * warp;
      break;
    }

    case 'reading': {
      const total = gridSize * gridSize;
      const idx = row * gridSize + col;
      const cycle = (t * 0.48) % 1;
      const cursor = cycle * total;
      let delta = cursor - idx;
      if (delta < 0) delta += total;
      const tailLen = Math.max(4, total * 0.3);
      if (delta < 1.35) {
        intensity = 1;
        scaleNorm = 1;
      } else if (delta < tailLen) {
        const u = 1 - (delta - 1.35) / (tailLen - 1.35);
        intensity = smoothstep(0, 1, u) * 0.85;
        scaleNorm = 0.35 + intensity * 0.65;
      } else {
        intensity = 0;
        scaleNorm = 0.25;
      }
      break;
    }

    case 'running': {
      const colWave =
        0.5 +
        0.3 * Math.sin(t * 3.0 + col * 1.15) +
        0.2 * Math.cos(t * 2.0 - col * 1.85);
      const barTop = 0.18 + 0.82 * clamp01(colWave);
      const fromBottom = 1 - uy;
      const diff = barTop - fromBottom;
      if (diff >= 0) {
        const crest = Math.exp(-diff * 4.5);
        intensity = clamp01(0.32 + 0.68 * crest);
        scaleNorm = 0.55 + 0.45 * crest;
      } else {
        const bleed = Math.exp(diff * 8.5) * 0.28;
        intensity = clamp01(bleed);
        scaleNorm = 0.22;
      }
      break;
    }

    case 'browsing': {
      const p = t * 2.45;
      const wave = 0.5 + 0.5 * Math.sin(ndist * Math.PI * 2.8 - p);
      const smooth = smoothstep(0.1, 0.95, wave);
      const bulge = Math.sin(ndist * Math.PI * 1.9 - p) * 0.06 * warp;
      intensity = smooth;
      scaleNorm = smooth;
      dx = nx * bulge;
      dy = ny * bulge;
      break;
    }

    case 'diffing': {
      const st = t * 1.85;
      const beat = Math.floor(st);
      const frac = st - beat;
      const snap = easeOutExpo(clamp01(frac / 0.42));
      const a = (row + col + beat) % 2 === 0 ? 1 : 0;
      const b = (row + col + beat - 1) % 2 === 0 ? 1 : 0;
      const parity = b + (a - b) * snap;
      const leftActive = beat % 4 < 2;
      const splitWeight = leftActive
        ? ux < 0.5 ? 1.0 : 0.36
        : ux >= 0.5 ? 1.0 : 0.36;
      intensity = clamp01(parity * splitWeight);
      scaleNorm = 0.3 + intensity * 0.7;
      const kick = (1 - snap) * 0.045 * warp;
      dx = (a ? kick : -kick) * (leftActive ? -1 : 1);
      break;
    }

    case 'verifying': {
      const cycle = (t * 0.46) % 1;
      const pull =
        cycle < 0.5
          ? easeInOutCubic(cycle * 2)
          : easeInOutCubic((1 - cycle) * 2);
      dx = -nx * pull * 0.11 * warp;
      dy = -ny * pull * 0.11 * warp;
      const focusSigma = 0.72 - pull * 0.46;
      const coreGlow = Math.exp(-(dist * dist) / Math.max(0.14, focusSigma));
      const lockPulse =
        cycle > 0.42 && cycle < 0.58
          ? Math.sin(((cycle - 0.42) / 0.16) * Math.PI) * 0.35
          : 0;
      intensity = clamp01(coreGlow * (0.35 + 0.65 * pull) + lockPulse * (1 - ndist * 0.6));
      scaleNorm = clamp01(0.85 - 0.55 * pull * (0.35 + 0.65 * ndist) + lockPulse * 0.2);
      break;
    }

    case 'shipping': {
      const cycle = (t * 0.72) % 1;
      const sweepPos = easeInOutCubic(clamp01(cycle / 0.76)) * 3.2 - 1.6;
      const d = nx - sweepPos;
      const beam =
        d > 0
          ? Math.exp(-(d * d) / 0.12)
          : Math.exp(-(d * d) / 0.42);
      const settle =
        cycle > 0.76
          ? Math.sin(((cycle - 0.76) / 0.24) * Math.PI) * 0.45
          : 0;
      intensity = clamp01(beam * 0.96 + settle);
      scaleNorm = clamp01(0.28 + beam * 0.72 + settle * 0.25);
      dx = beam * 0.08 * warp;
      break;
    }
  }

  const finalIntensity = stepped ? quantize(intensity, 4) : intensity;
  const opacity = floor + finalIntensity * (1 - floor);

  // Strictly non-overlapping scale: peak stays safely inside cell + gap margin
  const maxSafeScale = 1 + Math.min(0.06, gapRatio * 0.25);
  const minScale = Math.max(0.45, 1 - 0.34 * scaleDepth);
  const scale = minScale + scaleNorm * (maxSafeScale - minScale);

  return {
    opacity,
    scale,
    dx,
    dy,
    colorMix: finalIntensity,
  };
}
