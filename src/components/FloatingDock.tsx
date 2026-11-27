import React, { useState } from 'react';
import { Pause, Play, SlidersHorizontal, Sun, Moon } from 'lucide-react';
import { GridSize, MaskShape, StudioConfig } from '../engine/presets';

interface FloatingDockProps {
  config: StudioConfig;
  paused: boolean;
  hasUploadedLogo: boolean;
  logoThreshold: number;
  logoInvert: boolean;
  onTogglePause: () => void;
  onChange: (patch: Partial<StudioConfig>) => void;
  onChangeLogoThreshold: (v: number) => void;
  onToggleLogoInvert: () => void;
  onTick: (kind?: 'soft' | 'crisp' | 'snap') => void;
}

export const FloatingDock: React.FC<FloatingDockProps> = ({
  config,
  paused,
  hasUploadedLogo,
  logoThreshold,
  logoInvert,
  onTogglePause,
  onChange,
  onChangeLogoThreshold,
  onToggleLogoInvert,
  onTick,
}) => {
  const [expanded, setExpanded] = useState(false);
  const isLight = config.theme === 'light';

  const barBg = isLight
    ? 'bg-[#f4f4f6] text-[#0a0a0c]'
    : 'bg-[#0e0e11] text-white';

  const activeBtn = isLight ? 'bg-[#0a0a0c] text-white' : 'bg-white text-black';
  const idleBtn = isLight
    ? 'text-black/55 hover:text-black hover:bg-black/[0.06]'
    : 'text-white/50 hover:text-white hover:bg-white/[0.08]';

  return (
    <div className="fixed bottom-5 left-1/2 z-30 -translate-x-1/2 flex flex-col items-center gap-2 max-w-[calc(100vw-24px)]">
      {/* Expanded Precision Controls Drawer */}
      {expanded && (
        <div
          className={`animate-stage-enter w-[min(92vw,680px)] grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-x-5 gap-y-3.5 px-5 py-4 text-[12px] ${barBg}`}
        >
          <label className="flex flex-col gap-1.5 min-w-0">
            <div className="flex justify-between gap-2 opacity-65">
              <span>Gap</span>
              <span>{Math.round(config.gapRatio * 100)}%</span>
            </div>
            <input
              type="range"
              min={0.04}
              max={0.36}
              step={0.02}
              value={config.gapRatio}
              onChange={(e) => onChange({ gapRatio: parseFloat(e.target.value) })}
              className="studio-slider w-full"
            />
          </label>

          <label className="flex flex-col gap-1.5 min-w-0">
            <div className="flex justify-between gap-2 opacity-65">
              <span>Radius</span>
              <span>{Math.round(config.cornerRadius * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={0.5}
              step={0.02}
              value={config.cornerRadius}
              onChange={(e) => onChange({ cornerRadius: parseFloat(e.target.value) })}
              className="studio-slider w-full"
            />
          </label>

          <label className="flex flex-col gap-1.5 min-w-0">
            <div className="flex justify-between gap-2 opacity-65">
              <span>Speed</span>
              <span>{config.speed.toFixed(1)}×</span>
            </div>
            <input
              type="range"
              min={0.4}
              max={2.4}
              step={0.05}
              value={config.speed}
              onChange={(e) => onChange({ speed: parseFloat(e.target.value) })}
              className="studio-slider w-full"
            />
          </label>

          <label className="flex flex-col gap-1.5 min-w-0">
            <div className="flex justify-between gap-2 opacity-65">
              <span>Floor</span>
              <span>{Math.round(config.floor * 100)}%</span>
            </div>
            <input
              type="range"
              min={0.03}
              max={0.34}
              step={0.01}
              value={config.floor}
              onChange={(e) => onChange({ floor: parseFloat(e.target.value) })}
              className="studio-slider w-full"
            />
          </label>

          <label className="flex flex-col gap-1.5 min-w-0">
            <div className="flex justify-between gap-2 opacity-65">
              <span>Warp</span>
              <span>{config.warp.toFixed(1)}×</span>
            </div>
            <input
              type="range"
              min={0}
              max={1.8}
              step={0.1}
              value={config.warp}
              onChange={(e) => onChange({ warp: parseFloat(e.target.value) })}
              className="studio-slider w-full"
            />
          </label>

          {hasUploadedLogo && (
            <>
              <label className="flex flex-col gap-1.5 min-w-0">
                <div className="flex justify-between gap-2 opacity-65">
                  <span>Threshold</span>
                  <span>{Math.round(logoThreshold * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0.08}
                  max={0.85}
                  step={0.02}
                  value={logoThreshold}
                  onChange={(e) => onChangeLogoThreshold(parseFloat(e.target.value))}
                  className="studio-slider w-full"
                />
              </label>

              <div className="flex items-end">
                <button
                  type="button"
                  onClick={() => {
                    onTick('crisp');
                    onToggleLogoInvert();
                  }}
                  className={`px-3 py-1.5 text-[12px] transition-colors cursor-pointer ${
                    logoInvert ? activeBtn : idleBtn
                  }`}
                >
                  Invert logo
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {/* Primary Quiet Instrument Bar */}
      <div className={`flex flex-wrap items-center justify-center gap-1.5 px-2.5 py-2 text-[12px] ${barBg}`}>
        <button
          type="button"
          onClick={onTogglePause}
          title="Play / Pause"
          className={`flex h-7 w-7 items-center justify-center transition-colors cursor-pointer ${idleBtn}`}
        >
          {paused ? <Play className="h-3.5 w-3.5 fill-current" /> : <Pause className="h-3.5 w-3.5" />}
        </button>

        {/* Grid Resolution */}
        <div className="flex items-center gap-0.5">
          {([3, 5, 7, 9, 11] as GridSize[]).map((sz) => (
            <button
              key={sz}
              type="button"
              onClick={() => {
                onTick('crisp');
                onChange({ gridSize: sz });
              }}
              className={`px-2 py-1 transition-colors cursor-pointer ${
                config.gridSize === sz ? activeBtn : idleBtn
              }`}
            >
              {sz}
            </button>
          ))}
        </div>

        {/* Mask Shape */}
        <div className="flex items-center gap-0.5 pl-1">
          {(
            [
              { id: 'tembo', label: 'Tembo' },
              { id: 'circle', label: 'Circle' },
              { id: 'full', label: 'Square' },
            ] as { id: MaskShape; label: string }[]
          ).map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => {
                onTick('crisp');
                onChange({ maskShape: m.id });
              }}
              className={`px-2.5 py-1 transition-colors cursor-pointer ${
                config.maskShape === m.id ? activeBtn : idleBtn
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        {/* Stepped / Shimmer */}
        <div className="hidden sm:flex items-center gap-0.5 pl-1">
          <button
            type="button"
            onClick={() => {
              onTick('soft');
              onChange({ stepped: !config.stepped });
            }}
            className={`px-2.5 py-1 transition-colors cursor-pointer ${
              config.stepped ? activeBtn : idleBtn
            }`}
          >
            Stepped
          </button>
          <button
            type="button"
            onClick={() => {
              onTick('soft');
              onChange({ shimmer: !config.shimmer });
            }}
            className={`px-2.5 py-1 transition-colors cursor-pointer ${
              config.shimmer ? activeBtn : idleBtn
            }`}
          >
            Shimmer
          </button>
        </div>

        {/* Theme */}
        <button
          type="button"
          title="Toggle light / dark"
          onClick={() => {
            onTick('snap');
            onChange({ theme: isLight ? 'monochrome' : 'light' });
          }}
          className={`flex h-7 w-7 items-center justify-center transition-colors cursor-pointer ${idleBtn}`}
        >
          {isLight ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
        </button>

        {/* Expand Adjust */}
        <button
          type="button"
          onClick={() => {
            onTick('crisp');
            setExpanded((v) => !v);
          }}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 transition-colors cursor-pointer ${
            expanded ? activeBtn : idleBtn
          }`}
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          <span>Adjust</span>
        </button>
      </div>
    </div>
  );
};
