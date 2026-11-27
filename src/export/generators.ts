import { getActiveMask, StudioConfig } from '../engine/presets';
import { STATE_DEFINITIONS, ThinkingStateId } from '../engine/states';

export function generateReactComponent(config: StudioConfig, activeState: ThinkingStateId): string {
  const mask = getActiveMask(config.gridSize, config.maskShape, config.customMask);
  const maskLiteral = JSON.stringify(mask);
  const color = config.theme === 'light' ? '#0a0a0c' : '#ffffff';

  return `import React, { useEffect, useRef } from 'react';

export type ThinkingStateId =
  | 'thinking'
  | 'searching'
  | 'reading'
  | 'running'
  | 'browsing'
  | 'diffing'
  | 'verifying'
  | 'shipping';

interface ThinkingStateProps {
  state?: ThinkingStateId;
  label?: string;
  size?: number;
  speed?: number;
  color?: string;
}

const GRID_SIZE = ${config.gridSize};
const GAP_RATIO = ${config.gapRatio.toFixed(2)};
const RADIUS_RATIO = ${config.cornerRadius.toFixed(2)};
const FLOOR = ${config.floor.toFixed(2)};
const WARP = ${config.warp.toFixed(2)};
const STEPPED = ${config.stepped};
const MASK: boolean[][] = ${maskLiteral};

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

function evaluateCell(row: number, col: number, state: ThinkingStateId, t: number) {
  const denom = Math.max(1, GRID_SIZE - 1);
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
    intensity = Math.pow(0.5 + 0.5 * Math.sin(((ux + uy) * 0.5) * Math.PI * 2.2 - phase), 1.55);
    scale = 0.88 + 0.14 * intensity;
  } else if (state === 'searching') {
    const angle = t * 2.35;
    const d = Math.hypot(nx - Math.cos(angle) * 0.68, ny - Math.sin(angle * 1.5) * 0.58);
    intensity = Math.exp(-(d * d) / 0.34);
    scale = 0.86 + 0.16 * intensity;
  } else if (state === 'reading') {
    const total = GRID_SIZE * GRID_SIZE;
    let delta = (((t * 0.58) % 1) * total) - (row * GRID_SIZE + col);
    if (delta < 0) delta += total;
    const tail = Math.max(3, total * 0.28);
    intensity = delta < 1.15 ? 1 : delta < tail ? Math.pow(1 - (delta - 1.15) / (tail - 1.15), 1.65) * 0.82 : 0.06;
    scale = 0.88 + 0.14 * intensity;
  } else if (state === 'running') {
    const bar = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(Math.sin(col * 1.7 + 0.6) * 0.8 + t * 3.4 + col * 0.85));
    const edge = bar - (1 - uy);
    intensity = edge >= 0 ? clamp01(0.45 + 0.55 * Math.exp(-edge * 2.2)) : clamp01(Math.exp(edge * 6.5) * 0.35);
    scale = 0.86 + 0.14 * intensity;
  } else if (state === 'browsing') {
    const phase = t * 2.75;
    intensity = Math.pow(0.5 + 0.5 * Math.sin(ndist * Math.PI * 3.0 - phase), 1.35);
    const bulge = Math.sin(ndist * Math.PI * 1.8 - phase) * 0.14 * WARP;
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
    intensity = clamp01((b + (a - b) * snap) * (beat % 4 < 2 ? (ux < 0.5 ? 1 : 0.45) : (ux >= 0.5 ? 1 : 0.45)));
    scale = 0.86 + 0.14 * intensity;
  } else if (state === 'verifying') {
    const pull = Math.pow(Math.sin(((t * 0.52) % 1) * Math.PI), 1.25);
    dx = -nx * pull * 0.28 * WARP;
    dy = -ny * pull * 0.28 * WARP;
    intensity = clamp01(Math.exp(-(dist * dist) / (0.65 - pull * 0.38)) * (0.45 + 0.55 * pull));
    scale = 0.96 - 0.22 * pull * (0.4 + 0.6 * ndist);
  } else if (state === 'shipping') {
    const cycle = (t * 0.82) % 1;
    const d = Math.abs(nx - (cycle * 3.0 - 1.5));
    const beam = Math.exp(-(d * d) / 0.24);
    dx = beam * 0.2 * WARP;
    intensity = clamp01(beam * 0.95);
    scale = 0.86 + 0.18 * beam;
  }

  const q = STEPPED ? Math.round(intensity * 4) / 4 : intensity;
  return { opacity: FLOOR + q * (1 - FLOOR), scale, dx, dy };
}

export function ThinkingState({
  state = '${activeState}',
  label = '${config.labels[activeState]}',
  size = 36,
  speed = ${config.speed.toFixed(2)},
  color = '${color}',
}: ThinkingStateProps) {
  const rectsRef = useRef<(SVGRectElement | null)[]>([]);

  useEffect(() => {
    let raf = 0;
    const start = performance.now();
    const cellSpan = 100 / GRID_SIZE;
    const gap = cellSpan * GAP_RATIO;
    const cellSize = cellSpan - gap;

    const frame = (now: number) => {
      const t = ((now - start) / 1000) * speed;
      let idx = 0;
      for (let r = 0; r < GRID_SIZE; r++) {
        for (let c = 0; c < GRID_SIZE; c++) {
          if (!MASK[r][c]) continue;
          const el = rectsRef.current[idx++];
          if (!el) continue;
          const s = evaluateCell(r, c, state, t);
          const cx = c * cellSpan + cellSpan / 2 + s.dx * cellSpan;
          const cy = r * cellSpan + cellSpan / 2 + s.dy * cellSpan;
          const w = cellSize * s.scale;
          el.setAttribute('x', (cx - w / 2).toFixed(2));
          el.setAttribute('y', (cy - w / 2).toFixed(2));
          el.setAttribute('width', w.toFixed(2));
          el.setAttribute('height', w.toFixed(2));
          el.setAttribute('opacity', s.opacity.toFixed(3));
        }
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [state, speed]);

  const cellSpan = 100 / GRID_SIZE;
  const rx = cellSpan * (1 - GAP_RATIO) * RADIUS_RATIO;

  const cells: { r: number; c: number }[] = [];
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      if (MASK[r][c]) cells.push({ r, c });
    }
  }

  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
      <svg width={size} height={size} viewBox="-8 -8 116 116" aria-hidden="true">
        {cells.map((cell, i) => (
          <rect
            key={\`\${cell.r}-\${cell.c}\`}
            ref={(el) => { rectsRef.current[i] = el; }}
            rx={rx}
            ry={rx}
            fill={color}
          />
        ))}
      </svg>
      {label && (
        <span style={{ fontSize: 13, letterSpacing: '-0.015em', color }}>{label}</span>
      )}
    </span>
  );
}
`;
}

export function generateSvgCss(config: StudioConfig, activeState: ThinkingStateId): string {
  const mask = getActiveMask(config.gridSize, config.maskShape, config.customMask);
  const cellSpan = 100 / config.gridSize;
  const gap = cellSpan * config.gapRatio;
  const cellSize = cellSpan - gap;
  const rx = (cellSize * config.cornerRadius).toFixed(2);
  const fill = config.theme === 'light' ? '#0a0a0c' : '#ffffff';
  const duration = (2.1 / config.speed).toFixed(2);

  const rects: string[] = [];
  for (let r = 0; r < config.gridSize; r++) {
    for (let c = 0; c < config.gridSize; c++) {
      if (!mask[r][c]) continue;
      const x = (c * cellSpan + gap / 2).toFixed(2);
      const y = (r * cellSpan + gap / 2).toFixed(2);
      const delay = (((r + c) / (config.gridSize * 2)) * Number(duration)).toFixed(2);
      rects.push(
        `  <rect class="ts-cell" x="${x}" y="${y}" width="${cellSize.toFixed(2)}" height="${cellSize.toFixed(2)}" rx="${rx}" style="animation-delay: -${delay}s" />`
      );
    }
  }

  return `<!-- ${config.brandName} · ${config.labels[activeState]} -->
<div class="ts-wrap">
  <svg width="36" height="36" viewBox="0 0 100 100" aria-hidden="true">
${rects.join('\n')}
  </svg>
  <span class="ts-label">${config.labels[activeState]}</span>
</div>

<style>
  .ts-wrap { display: inline-flex; align-items: center; gap: 10px; font-family: Switzer, system-ui, sans-serif; }
  .ts-cell { fill: ${fill}; transform-box: fill-box; transform-origin: center; animation: ts-pulse ${duration}s cubic-bezier(0.23, 1, 0.32, 1) infinite; }
  @keyframes ts-pulse {
    0%, 100% { opacity: ${config.floor.toFixed(2)}; transform: scale(0.86); }
    45%      { opacity: 1; transform: scale(1.02); }
  }
  .ts-label {
    font-size: 13px; letter-spacing: -0.015em;
    background: linear-gradient(90deg, rgba(255,255,255,0.32) 36%, #fff 50%, rgba(255,255,255,0.32) 64%);
    background-size: 240% 100%; -webkit-background-clip: text; background-clip: text; color: transparent;
    animation: ts-shimmer ${duration}s linear infinite;
  }
  @keyframes ts-shimmer { 0% { background-position: 180% 0; } 100% { background-position: -80% 0; } }
</style>`;
}

export function generateAgentsMd(config: StudioConfig): string {
  const mask = getActiveMask(config.gridSize, config.maskShape, config.customMask);
  const stateList = STATE_DEFINITIONS.map(
    (s) => `- \`${s.id}\` ("${config.labels[s.id]}"): ${s.description}`
  ).join('\n');

  return `# Thinking States Spec (${config.brandName})

- Grid: ${config.gridSize}x${config.gridSize} (${config.maskShape})
- Gap: ${config.gapRatio.toFixed(2)} | Radius: ${config.cornerRadius.toFixed(2)} | Floor: ${config.floor.toFixed(2)} | Warp: ${config.warp.toFixed(2)}
- Speed: ${config.speed.toFixed(2)}x | Stepped: ${config.stepped} | Shimmer: ${config.shimmer}

## States
${stateList}

## Mask
\`\`\`json
${JSON.stringify(mask)}
\`\`\`
`;
}
