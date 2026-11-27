import React, { useEffect, useRef, useState } from 'react';
import { Circle, Download, RotateCcw, X } from 'lucide-react';
import { evaluateCell, STATE_DEFINITIONS, ThinkingStateId } from '../engine/states';
import { getActiveMask, hexToRgb, isLightHex, sampleCellColor, StudioConfig } from '../engine/presets';
import { ThinkingGrid } from './ThinkingGrid';
import { ShimmerLabel } from './ShimmerLabel';

interface ReelPlayerProps {
  config: StudioConfig;
  onClose: () => void;
}

const TOTAL_DURATION = 11.2;

type ReelAct =
  | { kind: 'overview' }
  | { kind: 'solo'; state: ThinkingStateId; trailingDots: boolean }
  | { kind: 'endcard' };

function getActAt(
  elapsed: number,
  reelStates: [ThinkingStateId, ThinkingStateId, ThinkingStateId]
): ReelAct {
  const t = elapsed % TOTAL_DURATION;
  if (t < 3.6) return { kind: 'overview' };
  if (t < 5.6) return { kind: 'solo', state: reelStates[0], trailingDots: false };
  if (t < 7.6) return { kind: 'solo', state: reelStates[1], trailingDots: false };
  if (t < 9.6) return { kind: 'solo', state: reelStates[2], trailingDots: true };
  return { kind: 'endcard' };
}

export const ReelPlayer: React.FC<ReelPlayerProps> = ({ config, onClose }) => {
  const [elapsed, setElapsed] = useState(0);
  const [recording, setRecording] = useState(false);
  const [recordProgress, setRecordProgress] = useState(0);
  const [brandTitle, setBrandTitle] = useState(`Thinking states for ${config.brandName}`);
  const [showHud, setShowHud] = useState(true);
  const hudTimeoutRef = useRef<number | null>(null);

  const mask = getActiveMask(config.gridSize, config.maskShape, config.customMask);
  const isLight = isLightHex(config.canvasColor);

  useEffect(() => {
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      setElapsed((now - start) / 1000);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    const bump = () => {
      setShowHud(true);
      if (hudTimeoutRef.current) window.clearTimeout(hudTimeoutRef.current);
      hudTimeoutRef.current = window.setTimeout(() => setShowHud(false), 2000);
    };
    bump();
    window.addEventListener('mousemove', bump);
    return () => {
      window.removeEventListener('mousemove', bump);
      if (hudTimeoutRef.current) window.clearTimeout(hudTimeoutRef.current);
    };
  }, []);

  const handleRecordWebM = async () => {
    if (recording || typeof MediaRecorder === 'undefined') return;
    setRecording(true);
    setRecordProgress(0);

    const W = 1920;
    const H = 1080;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d')!;

    const stream = canvas.captureStream(60);
    const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
      ? 'video/webm;codecs=vp9'
      : 'video/webm';
    const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 14_000_000 });
    const chunks: Blob[] = [];

    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunks.push(e.data);
    };

    const donePromise = new Promise<void>((resolve) => {
      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: mimeType });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `thinking-states-${config.brandName.toLowerCase().replace(/\s+/g, '-')}.webm`;
        a.click();
        URL.revokeObjectURL(url);
        resolve();
      };
    });

    recorder.start();

    const secRgb = hexToRgb(config.secondaryColor);
    const midRgb = hexToRgb(config.midColor);
    const priRgb = hexToRgb(config.primaryColor);
    const isDiamond = config.cellShape === 'diamond';
    const radiusRatio =
      config.cellShape === 'dot'
        ? 0.5
        : config.cellShape === 'squircle'
        ? 0.24
        : config.cellShape === 'diamond'
        ? 0.12
        : 0.04;

    const drawMatrix = (
      cx: number,
      cy: number,
      boxSize: number,
      stateId: ThinkingStateId,
      t: number,
      alpha: number
    ) => {
      const cellSpan = boxSize / config.gridSize;
      const gap = cellSpan * config.gapRatio;
      const baseCell = cellSpan - gap;
      const ox = cx - boxSize / 2;
      const oy = cy - boxSize / 2;

      for (let r = 0; r < config.gridSize; r++) {
        for (let c = 0; c < config.gridSize; c++) {
          if (!mask[r]?.[c]) continue;
          const s = evaluateCell(
            r,
            c,
            config.gridSize,
            stateId,
            t * config.speed,
            config.stepped,
            config.floor,
            config.warp,
            config.scaleDepth
          );
          const x = ox + c * cellSpan + cellSpan / 2 + s.dx * cellSpan;
          const y = oy + r * cellSpan + cellSpan / 2 + s.dy * cellSpan;
          const w = baseCell * s.scale * (isDiamond ? 0.76 : 1);
          const rad = w * radiusRatio;

          const spatialPhase = (r + c) / Math.max(1, config.gridSize * 2 - 2);
          const [cr, cg, cb] = sampleCellColor(
            secRgb,
            midRgb,
            priRgb,
            s.colorMix,
            config.hueSpin,
            spatialPhase,
            t * config.speed
          );

          ctx.save();
          ctx.globalAlpha = s.opacity * alpha;
          ctx.fillStyle = `rgb(${cr},${cg},${cb})`;
          if (config.glow > 0.01) {
            ctx.shadowColor = config.midColor;
            ctx.shadowBlur = config.glow * 26 * s.colorMix;
          }
          ctx.translate(x, y);
          if (isDiamond) ctx.rotate(Math.PI / 4);
          ctx.beginPath();
          ctx.roundRect(-w / 2, -w / 2, w, w, rad);
          ctx.fill();
          ctx.restore();
        }
      }
    };

    const drawShimmerText = (
      text: string,
      cx: number,
      cy: number,
      fontSize: number,
      t: number,
      alpha: number
    ) => {
      ctx.save();
      ctx.font = `400 ${fontSize}px Switzer, Inter, system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.globalAlpha = alpha;

      if (config.shimmer) {
        const w = ctx.measureText(text).width + 40;
        const cycle = (t * config.speed * 0.45) % 1;
        const sweepX = cx - w + cycle * (w * 2);
        const grad = ctx.createLinearGradient(sweepX - 90, cy, sweepX + 90, cy);
        const dim = isLight ? 'rgba(10,10,12,0.34)' : 'rgba(255,255,255,0.32)';
        grad.addColorStop(0, dim);
        grad.addColorStop(0.5, config.primaryColor);
        grad.addColorStop(1, dim);
        ctx.fillStyle = grad;
      } else {
        ctx.fillStyle = isLight ? 'rgba(10,10,12,0.85)' : 'rgba(255,255,255,0.85)';
      }

      ctx.fillText(text, cx, cy);
      ctx.restore();
    };

    const startTime = performance.now();
    await new Promise<void>((resolve) => {
      const renderLoop = (now: number) => {
        const t = (now - startTime) / 1000;
        setRecordProgress(Math.min(1, t / TOTAL_DURATION));

        ctx.fillStyle = config.canvasColor;
        ctx.fillRect(0, 0, W, H);

        const act = getActAt(t, config.reelStates);

        if (act.kind === 'overview') {
          const cols = 4;
          const colGap = 310;
          const rowGap = 290;
          const startX = W / 2 - ((cols - 1) * colGap) / 2;
          const startY = H / 2 - rowGap / 2 - 14;

          STATE_DEFINITIONS.forEach((def, idx) => {
            const col = idx % cols;
            const row = Math.floor(idx / cols);
            const fade = Math.min(1, Math.max(0, (t - idx * 0.08) / 0.4));
            const x = startX + col * colGap;
            const y = startY + row * rowGap;
            drawMatrix(x, y, 128, def.id, t + idx * 0.2, fade);
            drawShimmerText(config.labels[def.id], x, y + 106, 26, t + idx * 0.15, fade);
          });
        } else if (act.kind === 'solo') {
          drawMatrix(W / 2, H / 2 - 36, 290, act.state, t, 1);
          const label = act.trailingDots
            ? `${config.labels[act.state]}...`
            : config.labels[act.state];
          drawShimmerText(label, W / 2, H / 2 + 172, 36, t, 1);
        } else {
          const endAlpha = Math.min(1, (t - 9.6) / 0.4);
          drawShimmerText(brandTitle, W / 2, H / 2 - 14, 42, t, endAlpha);
          ctx.save();
          ctx.globalAlpha = endAlpha * 0.45;
          ctx.fillStyle = isLight ? '#0a0a0c' : '#ffffff';
          ctx.font = '400 22px Switzer, system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('jawadjalal.com/thinking', W / 2, H / 2 + 42);
          ctx.restore();
        }

        if (t < TOTAL_DURATION) requestAnimationFrame(renderLoop);
        else resolve();
      };
      requestAnimationFrame(renderLoop);
    });

    recorder.stop();
    await donePromise;
    setRecording(false);
    setRecordProgress(0);
  };

  const act = getActAt(elapsed, config.reelStates);
  const progressPct = ((elapsed % TOTAL_DURATION) / TOTAL_DURATION) * 100;

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden"
      style={{ backgroundColor: config.canvasColor }}
    >
      {act.kind === 'overview' && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-12 gap-y-12 sm:gap-x-16 sm:gap-y-16">
          {STATE_DEFINITIONS.map((def, idx) => (
            <div
              key={def.id}
              style={{ animationDelay: `${idx * 70}ms` }}
              className="animate-stage-enter flex flex-col items-center gap-4"
            >
              <ThinkingGrid
                state={def.id}
                gridSize={config.gridSize}
                mask={mask}
                cellShape={config.cellShape}
                gapRatio={config.gapRatio}
                speed={config.speed}
                floor={config.floor}
                warp={config.warp}
                scaleDepth={config.scaleDepth}
                stepped={config.stepped}
                size={80}
                primaryColor={config.primaryColor}
                midColor={config.midColor}
                secondaryColor={config.secondaryColor}
                glow={config.glow}
                hueSpin={config.hueSpin}
                timeOffset={idx * 0.2}
              />
              <ShimmerLabel
                text={config.labels[def.id]}
                shimmer={config.shimmer}
                speed={config.speed}
                primaryColor={config.primaryColor}
                canvasColor={config.canvasColor}
                size="md"
              />
            </div>
          ))}
        </div>
      )}

      {act.kind === 'solo' && (
        <div key={act.state} className="flex flex-col items-center gap-7">
          <ThinkingGrid
            state={act.state}
            gridSize={config.gridSize}
            mask={mask}
            cellShape={config.cellShape}
            gapRatio={config.gapRatio}
            speed={config.speed}
            floor={config.floor}
            warp={config.warp}
            scaleDepth={config.scaleDepth}
            stepped={config.stepped}
            size={208}
            primaryColor={config.primaryColor}
            midColor={config.midColor}
            secondaryColor={config.secondaryColor}
            glow={config.glow}
            hueSpin={config.hueSpin}
          />
          <ShimmerLabel
            text={act.trailingDots ? `${config.labels[act.state]}...` : config.labels[act.state]}
            shimmer={config.shimmer}
            speed={config.speed}
            primaryColor={config.primaryColor}
            canvasColor={config.canvasColor}
            size="lg"
          />
        </div>
      )}

      {act.kind === 'endcard' && (
        <div className="animate-stage-enter flex flex-col items-center gap-3 text-center px-6">
          <ShimmerLabel
            text={brandTitle}
            shimmer={config.shimmer}
            speed={config.speed}
            primaryColor={config.primaryColor}
            canvasColor={config.canvasColor}
            size="lg"
            className="!text-[26px]"
          />
          <span className={`text-[13px] ${isLight ? 'text-black/45' : 'text-white/40'}`}>
            jawadjalal.com/thinking
          </span>
        </div>
      )}

      {/* Auto-hiding Reel HUD */}
      <div
        className={`fixed bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-3 rounded-lg border border-white/[0.1] bg-[#0d0d10]/95 px-4 py-2 text-white backdrop-blur-md transition-opacity duration-300 ${
          showHud || recording ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      >
        <input
          value={brandTitle}
          onChange={(e) => setBrandTitle(e.target.value)}
          aria-label="End card title"
          className="w-44 bg-transparent text-[12px] text-white outline-none"
        />

        <div className="w-20 h-1 rounded-full bg-white/15 overflow-hidden">
          <div
            className="h-full bg-white transition-[width] duration-75"
            style={{ width: `${recording ? recordProgress * 100 : progressPct}%` }}
          />
        </div>

        <button
          type="button"
          onClick={() => setElapsed(0)}
          title="Restart"
          className="p-1 text-white/60 hover:text-white cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          disabled={recording}
          onClick={handleRecordWebM}
          className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-[12px] font-medium transition-colors cursor-pointer ${
            recording ? 'bg-red-600 text-white' : 'bg-white text-black hover:bg-white/90'
          }`}
        >
          {recording ? (
            <>
              <Circle className="h-2.5 w-2.5 fill-current animate-pulse" />
              {Math.round(recordProgress * 100)}%
            </>
          ) : (
            <>
              <Download className="h-3 w-3" />
              Export WebM
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onClose}
          title="Close"
          className="p-1 text-white/60 hover:text-white cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};
