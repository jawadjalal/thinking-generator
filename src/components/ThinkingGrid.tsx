import React, { useEffect, useMemo, useRef } from 'react';
import { evaluateCell, ThinkingStateId } from '../engine/states';
import { CellShape, GridSize, hexToRgb, sampleCellColor, SymmetryMode } from '../engine/presets';

interface ThinkingGridProps {
  state: ThinkingStateId;
  gridSize: GridSize;
  mask: boolean[][];
  cellShape: CellShape;
  gapRatio: number;
  speed: number;
  floor: number;
  warp: number;
  scaleDepth: number;
  stepped: boolean;
  size: number;
  primaryColor: string;
  midColor: string;
  secondaryColor: string;
  glow: number;
  hueSpin: number;
  paused?: boolean;
  sculptMode?: boolean;
  symmetry?: SymmetryMode;
  onToggleCell?: (row: number, col: number, forceValue?: boolean) => void;
  timeOffset?: number;
}

export const ThinkingGrid: React.FC<ThinkingGridProps> = ({
  state,
  gridSize,
  mask,
  cellShape,
  gapRatio,
  speed,
  floor,
  warp,
  scaleDepth,
  stepped,
  size,
  primaryColor,
  midColor,
  secondaryColor,
  glow,
  hueSpin,
  paused = false,
  sculptMode = false,
  onToggleCell,
  timeOffset = 0,
}) => {
  const rectsRef = useRef<(SVGRectElement | null)[]>([]);
  const elapsedRef = useRef<number>(timeOffset);
  const lastFrameRef = useRef<number | null>(null);
  const paintingRef = useRef<{ active: boolean; paintValue: boolean }>({
    active: false,
    paintValue: true,
  });

  const cells = useMemo(() => {
    const list: { r: number; c: number; active: boolean }[] = [];
    for (let r = 0; r < gridSize; r++) {
      for (let c = 0; c < gridSize; c++) {
        list.push({ r, c, active: Boolean(mask[r]?.[c]) });
      }
    }
    return list;
  }, [gridSize, mask]);

  useEffect(() => {
    let raf = 0;
    const cellSpan = 100 / gridSize;
    const gap = cellSpan * gapRatio;
    const baseCell = cellSpan - gap;
    const isDiamond = cellShape === 'diamond';
    const secRgb = hexToRgb(secondaryColor);
    const midRgb = hexToRgb(midColor);
    const priRgb = hexToRgb(primaryColor);

    const renderAt = (t: number) => {
      for (let i = 0; i < cells.length; i++) {
        const cell = cells[i];
        const el = rectsRef.current[i];
        if (!el) continue;

        if (!cell.active) {
          if (sculptMode) {
            const x = cell.c * cellSpan + gap / 2;
            const y = cell.r * cellSpan + gap / 2;
            el.setAttribute('x', x.toFixed(2));
            el.setAttribute('y', y.toFixed(2));
            el.setAttribute('width', baseCell.toFixed(2));
            el.setAttribute('height', baseCell.toFixed(2));
            el.setAttribute('fill', midColor);
            el.setAttribute('opacity', '0.09');
            el.removeAttribute('transform');
          } else {
            el.setAttribute('opacity', '0');
          }
          continue;
        }

        const s = evaluateCell(
          cell.r,
          cell.c,
          gridSize,
          state,
          t,
          stepped,
          floor,
          warp,
          scaleDepth,
          gapRatio
        );
        const cx = cell.c * cellSpan + cellSpan / 2 + s.dx * cellSpan;
        const cy = cell.r * cellSpan + cellSpan / 2 + s.dy * cellSpan;
        const w = baseCell * s.scale * (isDiamond ? 0.76 : 1);

        const spatialPhase = (cell.r + cell.c) / Math.max(1, gridSize * 2 - 2);
        const [r, g, b] = sampleCellColor(
          secRgb,
          midRgb,
          priRgb,
          s.colorMix,
          hueSpin,
          spatialPhase,
          t
        );

        el.setAttribute('x', (cx - w / 2).toFixed(2));
        el.setAttribute('y', (cy - w / 2).toFixed(2));
        el.setAttribute('width', w.toFixed(2));
        el.setAttribute('height', w.toFixed(2));
        el.setAttribute('opacity', s.opacity.toFixed(3));
        el.setAttribute('fill', `rgb(${r},${g},${b})`);
        if (isDiamond) {
          el.setAttribute('transform', `rotate(45 ${cx.toFixed(2)} ${cy.toFixed(2)})`);
        } else {
          el.removeAttribute('transform');
        }
      }
    };

    const tick = (now: number) => {
      if (lastFrameRef.current === null) lastFrameRef.current = now;
      const dt = (now - lastFrameRef.current) / 1000;
      lastFrameRef.current = now;
      if (!paused) {
        elapsedRef.current += Math.min(dt, 0.05) * speed;
      }
      renderAt(elapsedRef.current);
      raf = requestAnimationFrame(tick);
    };

    renderAt(elapsedRef.current);
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      lastFrameRef.current = null;
    };
  }, [
    cells,
    gridSize,
    cellShape,
    gapRatio,
    state,
    speed,
    floor,
    warp,
    scaleDepth,
    stepped,
    primaryColor,
    midColor,
    secondaryColor,
    hueSpin,
    paused,
    sculptMode,
  ]);

  useEffect(() => {
    if (!sculptMode) return;
    const stopPainting = () => {
      paintingRef.current.active = false;
    };
    window.addEventListener('pointerup', stopPainting);
    return () => window.removeEventListener('pointerup', stopPainting);
  }, [sculptMode]);

  const cellSpan = 100 / gridSize;
  const baseCell = cellSpan * (1 - gapRatio);
  const rx =
    cellShape === 'dot'
      ? baseCell * 0.5
      : cellShape === 'squircle'
      ? baseCell * 0.24
      : cellShape === 'diamond'
      ? baseCell * 0.12
      : baseCell * 0.04;

  const glowStyle =
    glow > 0.01
      ? { filter: `drop-shadow(0 0 ${(glow * 16).toFixed(1)}px ${midColor}90)` }
      : undefined;

  return (
    <svg
      width={size}
      height={size}
      viewBox="-12 -12 124 124"
      style={glowStyle}
      className={sculptMode ? 'select-none touch-none cursor-crosshair' : 'select-none'}
      aria-hidden={!sculptMode}
    >
      {cells.map((cell, i) => (
        <rect
          key={`${gridSize}-${cell.r}-${cell.c}`}
          ref={(el) => {
            rectsRef.current[i] = el;
          }}
          rx={rx}
          ry={rx}
          onPointerDown={
            sculptMode && onToggleCell
              ? (e) => {
                  e.preventDefault();
                  const nextVal = !cell.active;
                  paintingRef.current = { active: true, paintValue: nextVal };
                  onToggleCell(cell.r, cell.c, nextVal);
                }
              : undefined
          }
          onPointerEnter={
            sculptMode && onToggleCell
              ? () => {
                  if (paintingRef.current.active) {
                    onToggleCell(cell.r, cell.c, paintingRef.current.paintValue);
                  }
                }
              : undefined
          }
        />
      ))}
    </svg>
  );
};
