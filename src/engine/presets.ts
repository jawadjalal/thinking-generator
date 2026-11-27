import { ThinkingStateId } from './states';

export type SurfaceThemeId = 'monochrome' | 'light';
export type GridSize = 3 | 5 | 7 | 9 | 11;
export type MaskShape = 'full' | 'circle' | 'tembo' | 'custom';
export type SymmetryMode = 'none' | 'horizontal' | 'quad';

export interface StudioConfig {
  presetId: string;
  brandName: string;
  gridSize: GridSize;
  maskShape: MaskShape;
  customMask: boolean[][];
  gapRatio: number; // 0.04 to 0.36
  cornerRadius: number; // 0 to 0.5
  speed: number; // 0.4 to 2.4
  floor: number; // 0.04 to 0.32 (dimmed tile contrast)
  warp: number; // 0 to 1.8 (spatial distortion intensity)
  stepped: boolean;
  shimmer: boolean;
  theme: SurfaceThemeId;
  labels: Record<ThinkingStateId, string>;
  reelStates: [ThinkingStateId, ThinkingStateId, ThinkingStateId];
}

export function createFullMask(size: GridSize): boolean[][] {
  return Array.from({ length: size }, () => Array.from({ length: size }, () => true));
}

export function createCircleMask(size: GridSize): boolean[][] {
  const center = (size - 1) / 2;
  const radius = size / 2 - 0.06;
  return Array.from({ length: size }, (_, r) =>
    Array.from({ length: size }, (_, c) => {
      if (size === 3) {
        return Math.hypot(r - center, c - center) <= 1.15;
      }
      return Math.hypot(r - center, c - center) <= radius;
    })
  );
}

/**
 * Modular geometric block mark inspired by Tembo's square-grid brand mark.
 */
export function createTemboMask(size: GridSize): boolean[][] {
  if (size === 3) {
    return [
      [true, true, true],
      [true, false, true],
      [true, false, true],
    ];
  }
  if (size === 5) {
    return [
      [true, true, true, true, true],
      [true, true, true, true, true],
      [false, true, false, true, false],
      [true, true, false, true, true],
      [true, false, false, false, true],
    ];
  }
  if (size === 7) {
    return [
      [false, true, true, true, true, true, false],
      [true, true, true, true, true, true, true],
      [true, true, false, true, false, true, true],
      [true, true, true, true, true, true, true],
      [false, true, true, false, true, true, false],
      [false, true, true, false, true, true, false],
      [false, true, false, false, false, true, false],
    ];
  }
  // Upscale 7x7 template smoothly for 9x9 or 11x11
  const base = createTemboMask(7);
  return Array.from({ length: size }, (_, r) =>
    Array.from({ length: size }, (_, c) => {
      const br = Math.min(6, Math.floor((r / size) * 7));
      const bc = Math.min(6, Math.floor((c / size) * 7));
      return base[br][bc];
    })
  );
}

export function getActiveMask(
  size: GridSize,
  shape: MaskShape,
  customMask: boolean[][]
): boolean[][] {
  if (shape === 'circle') return createCircleMask(size);
  if (shape === 'tembo') return createTemboMask(size);
  if (shape === 'custom' && customMask.length === size && customMask[0]?.length === size) {
    return customMask;
  }
  return createFullMask(size);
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

export const SPHERE_LABELS: Record<ThinkingStateId, string> = {
  thinking: 'Thinking',
  searching: 'Searching',
  reading: 'Exploring',
  running: 'Generating',
  browsing: 'Defining',
  diffing: 'Deciding',
  verifying: 'Extracting',
  shipping: 'Accelerating',
};

export interface PresetEntry {
  id: string;
  name: string;
  config: StudioConfig;
}

export const PRESETS: PresetEntry[] = [
  {
    id: 'tembo',
    name: 'Tembo',
    config: {
      presetId: 'tembo',
      brandName: 'Tembo',
      gridSize: 7,
      maskShape: 'tembo',
      customMask: createTemboMask(7),
      gapRatio: 0.16,
      cornerRadius: 0.1,
      speed: 1.0,
      floor: 0.12,
      warp: 1.0,
      stepped: true,
      shimmer: true,
      theme: 'monochrome',
      labels: { ...TEMBO_LABELS },
      reelStates: ['searching', 'diffing', 'shipping'],
    },
  },
  {
    id: 'sphere',
    name: 'Sphere',
    config: {
      presetId: 'sphere',
      brandName: 'Sphere',
      gridSize: 7,
      maskShape: 'circle',
      customMask: createCircleMask(7),
      gapRatio: 0.15,
      cornerRadius: 0.06,
      speed: 1.05,
      floor: 0.11,
      warp: 1.15,
      stepped: true,
      shimmer: true,
      theme: 'monochrome',
      labels: { ...SPHERE_LABELS },
      reelStates: ['searching', 'diffing', 'shipping'],
    },
  },
  {
    id: 'micro',
    name: '3×3',
    config: {
      presetId: 'micro',
      brandName: 'Agent',
      gridSize: 3,
      maskShape: 'full',
      customMask: createFullMask(3),
      gapRatio: 0.22,
      cornerRadius: 0.2,
      speed: 1.1,
      floor: 0.14,
      warp: 0.85,
      stepped: false,
      shimmer: true,
      theme: 'monochrome',
      labels: { ...TEMBO_LABELS },
      reelStates: ['thinking', 'searching', 'shipping'],
    },
  },
];
