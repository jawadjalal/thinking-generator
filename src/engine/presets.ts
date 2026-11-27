import { ThinkingStateId } from './states';

export type GridSize = 3 | 5 | 6 | 7 | 9;
export type MaskShape = 'tembo' | 'circle' | 'full' | 'diamond' | 'ring' | 'custom';
export type CellShape = 'square' | 'squircle' | 'dot' | 'diamond';
export type SymmetryMode = 'none' | 'horizontal' | 'quad';

export interface ColorPalette {
  id: string;
  name: string;
  primary: string;    // Peak hot highlight
  mid: string;        // Mid-wave vibrant body
  secondary: string;  // Deep shadow / base tint
  canvas: string;     // Stage background
  glow: number;       // 0..1 OLED bloom
  hueSpin: number;    // 0..1 spatial/temporal spectral iridescence
}

export const COLOR_PALETTES: ColorPalette[] = [
  {
    id: 'tembo-electric',
    name: 'Tembo',
    primary: '#E0F2FE',
    mid: '#38BDF8',
    secondary: '#1D4ED8',
    canvas: '#05080F',
    glow: 0.45,
    hueSpin: 0,
  },
  {
    id: 'iridescent',
    name: 'Prism',
    primary: '#F0FDFA',
    mid: '#22D3EE',
    secondary: '#9333EA',
    canvas: '#05040A',
    glow: 0.55,
    hueSpin: 0.75,
  },
  {
    id: 'thermal',
    name: 'Thermal',
    primary: '#FEF9C3',
    mid: '#F97316',
    secondary: '#4C1D95',
    canvas: '#08040A',
    glow: 0.5,
    hueSpin: 0.15,
  },
  {
    id: 'acid',
    name: 'Acid',
    primary: '#F7FEE7',
    mid: '#A3E635',
    secondary: '#065F46',
    canvas: '#040906',
    glow: 0.45,
    hueSpin: 0.1,
  },
  {
    id: 'plasma',
    name: 'Plasma',
    primary: '#FCE7F3',
    mid: '#EC4899',
    secondary: '#4338CA',
    canvas: '#09040C',
    glow: 0.55,
    hueSpin: 0.35,
  },
  {
    id: 'solar',
    name: 'Solar',
    primary: '#FFFBEB',
    mid: '#F59E0B',
    secondary: '#B91C1C',
    canvas: '#0A0403',
    glow: 0.5,
    hueSpin: 0.08,
  },
  {
    id: 'mono',
    name: 'Mono',
    primary: '#FFFFFF',
    mid: '#D4D4D8',
    secondary: '#52525B',
    canvas: '#000000',
    glow: 0,
    hueSpin: 0,
  },
  {
    id: 'tembo-sky',
    name: 'Sky',
    primary: '#1E3A8A',
    mid: '#2563EB',
    secondary: '#93C5FD',
    canvas: '#FFFFFF',
    glow: 0,
    hueSpin: 0,
  },
];

export interface StudioConfig {
  brandName: string;
  gridSize: GridSize;
  maskShape: MaskShape;
  cellShape: CellShape;
  customMask: boolean[][];
  gapRatio: number;
  speed: number;
  floor: number;
  warp: number;
  scaleDepth: number;
  stepped: boolean;
  shimmer: boolean;
  paletteId: string;
  primaryColor: string;
  midColor: string;
  secondaryColor: string;
  canvasColor: string;
  glow: number;
  hueSpin: number;
  labels: Record<ThinkingStateId, string>;
  reelStates: [ThinkingStateId, ThinkingStateId, ThinkingStateId];
}

/**
 * 100% Exact Official Tembo Mark (from tembo.io/favicon.svg & logo-full.svg):
 * ■ ■ ■
 * · ■ ·
 * ■ · ■
 */
const TEMBO_CORE_3X3: boolean[][] = [
  [true, true, true],
  [false, true, false],
  [true, false, true],
];

export function createTemboMask(size: GridSize): boolean[][] {
  if (size === 3) return TEMBO_CORE_3X3.map((r) => [...r]);
  return Array.from({ length: size }, (_, r) =>
    Array.from({ length: size }, (_, c) => {
      const br = Math.min(2, Math.floor((r / size) * 3));
      const bc = Math.min(2, Math.floor((c / size) * 3));
      return TEMBO_CORE_3X3[br][bc];
    })
  );
}

export function createFullMask(size: GridSize): boolean[][] {
  return Array.from({ length: size }, () => Array.from({ length: size }, () => true));
}

export function createCircleMask(size: GridSize): boolean[][] {
  const center = (size - 1) / 2;
  const radius = size / 2 - 0.06;
  return Array.from({ length: size }, (_, r) =>
    Array.from({ length: size }, (_, c) => {
      if (size === 3) return Math.hypot(r - center, c - center) <= 1.15;
      return Math.hypot(r - center, c - center) <= radius;
    })
  );
}

export function createDiamondMask(size: GridSize): boolean[][] {
  const center = (size - 1) / 2;
  const limit = center + 0.35;
  return Array.from({ length: size }, (_, r) =>
    Array.from({ length: size }, (_, c) => Math.abs(r - center) + Math.abs(c - center) <= limit)
  );
}

export function createRingMask(size: GridSize): boolean[][] {
  const center = (size - 1) / 2;
  const outer = size / 2 - 0.05;
  const inner = Math.max(0.6, size * 0.22);
  return Array.from({ length: size }, (_, r) =>
    Array.from({ length: size }, (_, c) => {
      const d = Math.hypot(r - center, c - center);
      return d <= outer && d >= inner;
    })
  );
}

export function getActiveMask(
  size: GridSize,
  shape: MaskShape,
  customMask: boolean[][]
): boolean[][] {
  if (shape === 'tembo') return createTemboMask(size);
  if (shape === 'circle') return createCircleMask(size);
  if (shape === 'diamond') return createDiamondMask(size);
  if (shape === 'ring') return createRingMask(size);
  if (shape === 'custom' && customMask.length === size && customMask[0]?.length === size) {
    return customMask;
  }
  return createFullMask(size);
}

export function isLightHex(hex: string): boolean {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.62;
}

export function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return [255, 255, 255];
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

/** Rotate an RGB color's hue smoothly in degrees using Rodrigues' rotation around (1,1,1) */
export function shiftHueRgb(
  r: number,
  g: number,
  b: number,
  deg: number
): [number, number, number] {
  if (Math.abs(deg) < 0.5) return [r, g, b];
  const rad = (deg * Math.PI) / 180;
  const cosA = Math.cos(rad);
  const sinA = Math.sin(rad);
  const k = (1 - cosA) / 3;
  const s = Math.sqrt(1 / 3) * sinA;

  const nr = r * (cosA + k) + g * (k - s) + b * (k + s);
  const ng = r * (k + s) + g * (cosA + k) + b * (k - s);
  const nb = r * (k - s) + g * (k + s) + b * (cosA + k);
  return [
    Math.max(0, Math.min(255, Math.round(nr))),
    Math.max(0, Math.min(255, Math.round(ng))),
    Math.max(0, Math.min(255, Math.round(nb))),
  ];
}

/** 3-stop color ramp (secondary -> mid -> primary) with optional spatial/temporal hue spin */
export function sampleCellColor(
  secRgb: [number, number, number],
  midRgb: [number, number, number],
  priRgb: [number, number, number],
  mix: number,
  hueSpin: number,
  spatialPhase: number,
  t: number
): [number, number, number] {
  let r: number;
  let g: number;
  let b: number;
  if (mix < 0.5) {
    const u = mix * 2;
    r = secRgb[0] + (midRgb[0] - secRgb[0]) * u;
    g = secRgb[1] + (midRgb[1] - secRgb[1]) * u;
    b = secRgb[2] + (midRgb[2] - secRgb[2]) * u;
  } else {
    const u = (mix - 0.5) * 2;
    r = midRgb[0] + (priRgb[0] - midRgb[0]) * u;
    g = midRgb[1] + (priRgb[1] - midRgb[1]) * u;
    b = midRgb[2] + (priRgb[2] - midRgb[2]) * u;
  }
  if (hueSpin > 0.01) {
    const deg = (spatialPhase * 150 + t * 85) * hueSpin;
    return shiftHueRgb(r, g, b, deg);
  }
  return [Math.round(r), Math.round(g), Math.round(b)];
}

export const TEMBO_LABELS: Record<ThinkingStateId, string> = {
  thinking: 'Thinking',
  searching: 'Searching',
  reading: 'Reading',
  running: 'Running',
  browsing: 'Browsing',
  diffing: 'Diffing',
  verifying: 'Verifying',
  shipping: 'Shipping',
};

export const INITIAL_CONFIG: StudioConfig = {
  brandName: 'Tembo',
  gridSize: 9,
  maskShape: 'tembo',
  cellShape: 'squircle',
  customMask: createTemboMask(9),
  gapRatio: 0.16,
  speed: 1.0,
  floor: 0.14,
  warp: 1.05,
  scaleDepth: 1.1,
  stepped: false,
  shimmer: true,
  paletteId: 'tembo-electric',
  primaryColor: '#E0F2FE',
  midColor: '#38BDF8',
  secondaryColor: '#1D4ED8',
  canvasColor: '#05080F',
  glow: 0.45,
  hueSpin: 0,
  labels: { ...TEMBO_LABELS },
  reelStates: ['searching', 'diffing', 'shipping'],
};
