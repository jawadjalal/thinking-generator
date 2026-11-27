import { getActiveMask, StudioConfig } from '../engine/presets';
import { STATE_DEFINITIONS, ThinkingStateId } from '../engine/states';

export function generateReactComponent(config: StudioConfig, activeState: ThinkingStateId): string {
  const mask = getActiveMask(config.gridSize, config.maskShape, config.customMask);
  const maskLiteral = JSON.stringify(mask);
  const radiusRatio =
    config.cellShape === 'dot'
      ? 0.5
      : config.cellShape === 'squircle'
      ? 0.24
      : 0.04;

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
  primaryColor?: string;
  secondaryColor?: string;
}

const GRID_SIZE = ${config.gridSize};
const GAP_RATIO = ${config.gapRatio.toFixed(2)};
const RADIUS_RATIO = ${radiusRatio.toFixed(2)};
const IS_DIAMOND = ${config.cellShape === 'diamond'};
const FLOOR = ${config.floor.toFixed(2)};
const WARP = ${config.warp.toFixed(2)};
const SCALE_DEPTH = ${config.scaleDepth.toFixed(2)};
const STEPPED = ${config.stepped};
const MASK: boolean[][] = ${maskLiteral};

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smoothstep = (e0: number, e1: number, x: number) => {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
};
const easeOutExpo = (x: number) => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * x));
const easeInOutCubic = (x: number) =>
  x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;

function hexToRgb(hex: string): [number, number, number] {
  const c = hex.replace('#', '');
  return [parseInt(c.slice(0, 2), 16), parseInt(c.slice(2, 4), 16), parseInt(c.slice(4, 6), 16)];
}

function evaluateCell(row: number, col: number, state: ThinkingStateId, t: number) {
  const denom = Math.max(1, GRID_SIZE - 1);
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
    intensity = clamp01(Math.exp(-(d0 * d0) / 0.28) + Math.exp(-(d1 * d1) / 0.36) * 0.52);
    scaleDelta = intensity * 0.2 - 0.08;
  } else if (state === 'reading') {
    const total = GRID_SIZE * GRID_SIZE;
    let delta = (((t * 0.48) % 1) * total) - (row * GRID_SIZE + col);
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
    const bulge = Math.sin(ndist * Math.PI * 1.9 - p) * 0.16 * WARP;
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
    dx = -nx * pull * 0.32 * WARP;
    dy = -ny * pull * 0.32 * WARP;
    intensity = clamp01(Math.exp(-(dist * dist) / Math.max(0.14, 0.72 - pull * 0.46)) * (0.35 + 0.65 * pull));
    scaleDelta = -0.24 * pull * (0.35 + 0.65 * ndist);
  } else if (state === 'shipping') {
    const c = (t * 0.72) % 1;
    const d = nx - (easeInOutCubic(clamp01(c / 0.76)) * 3.2 - 1.6);
    const beam = d > 0 ? Math.exp(-(d * d) / 0.12) : Math.exp(-(d * d) / 0.42);
    dx = beam * 0.24 * WARP;
    intensity = clamp01(beam * 0.96);
    scaleDelta = beam * 0.24 - 0.08;
  }

  const q = STEPPED ? Math.round(intensity * 4) / 4 : intensity;
  return { opacity: FLOOR + q * (1 - FLOOR), scale: Math.max(0.45, 1 + scaleDelta * SCALE_DEPTH), dx, dy, mix: q };
}

export function ThinkingState({
  state = '${activeState}',
  label = '${config.labels[activeState]}',
  size = 40,
  speed = ${config.speed.toFixed(2)},
  primaryColor = '${config.primaryColor}',
  secondaryColor = '${config.secondaryColor}',
}: ThinkingStateProps) {
  const rectsRef = useRef<(SVGRectElement | null)[]>([]);

  useEffect(() => {
    let raf = 0;
    const start = performance.now();
    const cellSpan = 100 / GRID_SIZE;
    const cellSize = cellSpan * (1 - GAP_RATIO);
    const [r1, g1, b1] = hexToRgb(secondaryColor);
    const [r2, g2, b2] = hexToRgb(primaryColor);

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
          const w = cellSize * s.scale * (IS_DIAMOND ? 0.78 : 1);
          el.setAttribute('x', (cx - w / 2).toFixed(2));
          el.setAttribute('y', (cy - w / 2).toFixed(2));
          el.setAttribute('width', w.toFixed(2));
          el.setAttribute('height', w.toFixed(2));
          el.setAttribute('opacity', s.opacity.toFixed(3));
          el.setAttribute('fill', \`rgb(\${Math.round(r1 + (r2 - r1) * s.mix)},\${Math.round(g1 + (g2 - g1) * s.mix)},\${Math.round(b1 + (b2 - b1) * s.mix)})\`);
          if (IS_DIAMOND) el.setAttribute('transform', \`rotate(45 \${cx.toFixed(2)} \${cy.toFixed(2)})\`);
        }
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [state, speed, primaryColor, secondaryColor]);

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
      <svg width={size} height={size} viewBox="-10 -10 120 120" aria-hidden="true">
        {cells.map((cell, i) => (
          <rect key={\`\${cell.r}-\${cell.c}\`} ref={(el) => { rectsRef.current[i] = el; }} rx={rx} ry={rx} />
        ))}
      </svg>
      {label && <span style={{ fontSize: 13, letterSpacing: '-0.015em', color: primaryColor }}>{label}</span>}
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
  const radiusRatio =
    config.cellShape === 'dot' ? 0.5 : config.cellShape === 'squircle' ? 0.24 : 0.04;
  const rx = (cellSize * radiusRatio).toFixed(2);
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
  <svg width="40" height="40" viewBox="0 0 100 100" aria-hidden="true">
${rects.join('\n')}
  </svg>
  <span class="ts-label">${config.labels[activeState]}</span>
</div>

<style>
  .ts-wrap { display: inline-flex; align-items: center; gap: 10px; font-family: Switzer, system-ui, sans-serif; }
  .ts-cell { fill: ${config.primaryColor}; transform-box: fill-box; transform-origin: center; animation: ts-pulse ${duration}s cubic-bezier(0.23, 1, 0.32, 1) infinite; }
  @keyframes ts-pulse {
    0%, 100% { opacity: ${config.floor.toFixed(2)}; transform: scale(0.84); fill: ${config.secondaryColor}; }
    45%      { opacity: 1; transform: scale(1.04); fill: ${config.primaryColor}; }
  }
  .ts-label { font-size: 13px; color: ${config.primaryColor}; }
</style>`;
}

export function generateAgentsMd(config: StudioConfig): string {
  const mask = getActiveMask(config.gridSize, config.maskShape, config.customMask);
  const stateList = STATE_DEFINITIONS.map(
    (s) => `- \`${s.id}\` ("${config.labels[s.id]}"): ${s.description}`
  ).join('\n');

  return `# Thinking States Design Spec (${config.brandName})

- Grid: ${config.gridSize}x${config.gridSize} (${config.maskShape}, cell shape: ${config.cellShape})
- Colors: primary \`${config.primaryColor}\` · secondary \`${config.secondaryColor}\` · canvas \`${config.canvasColor}\` · glow \`${Math.round(config.glow * 100)}%\`
- Motion: speed \`${config.speed.toFixed(2)}x\` · floor \`${config.floor.toFixed(2)}\` · warp \`${config.warp.toFixed(2)}x\` · stepped \`${config.stepped}\`

## Semantic States
${stateList}

## Active Matrix Mask
\`\`\`json
${JSON.stringify(mask)}
\`\`\`
`;
}
