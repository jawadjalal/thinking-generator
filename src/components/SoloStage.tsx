import React, { useState } from 'react';
import { Pencil } from 'lucide-react';
import { STATE_DEFINITIONS, ThinkingStateId } from '../engine/states';
import {
  createCircleMask,
  createFullMask,
  createTemboMask,
  getActiveMask,
  isLightHex,
  StudioConfig,
  SymmetryMode,
} from '../engine/presets';
import { ThinkingGrid } from './ThinkingGrid';
import { ShimmerLabel } from './ShimmerLabel';

interface SoloStageProps {
  config: StudioConfig;
  activeState: ThinkingStateId;
  paused: boolean;
  onSelectState: (id: ThinkingStateId) => void;
  onUpdateLabel: (id: ThinkingStateId, next: string) => void;
  onUpdateCustomMask: (nextMask: boolean[][]) => void;
  onTick: (kind?: 'soft' | 'crisp' | 'snap') => void;
}

export const SoloStage: React.FC<SoloStageProps> = ({
  config,
  activeState,
  paused,
  onSelectState,
  onUpdateLabel,
  onUpdateCustomMask,
  onTick,
}) => {
  const [sculptMode, setSculptMode] = useState(false);
  const [symmetry, setSymmetry] = useState<SymmetryMode>('horizontal');
  const [editingLabel, setEditingLabel] = useState(false);

  const mask = getActiveMask(config.gridSize, config.maskShape, config.customMask);
  const isLight = isLightHex(config.canvasColor);

  const handleToggleCell = (row: number, col: number, forceValue?: boolean) => {
    const size = config.gridSize;
    const next = mask.map((r) => [...r]);
    const targetVal = forceValue !== undefined ? forceValue : !next[row][col];

    next[row][col] = targetVal;
    if (symmetry === 'horizontal' || symmetry === 'quad') {
      next[row][size - 1 - col] = targetVal;
    }
    if (symmetry === 'quad') {
      next[size - 1 - row][col] = targetVal;
      next[size - 1 - row][size - 1 - col] = targetVal;
    }

    onTick('soft');
    onUpdateCustomMask(next);
  };

  const applyQuickMask = (kind: 'tembo' | 'circle' | 'full' | 'clear') => {
    onTick('crisp');
    if (kind === 'tembo') onUpdateCustomMask(createTemboMask(config.gridSize));
    else if (kind === 'circle') onUpdateCustomMask(createCircleMask(config.gridSize));
    else if (kind === 'full') onUpdateCustomMask(createFullMask(config.gridSize));
    else {
      const empty = Array.from({ length: config.gridSize }, () =>
        Array.from({ length: config.gridSize }, () => false)
      );
      const mid = Math.floor(config.gridSize / 2);
      empty[mid][mid] = true;
      onUpdateCustomMask(empty);
    }
  };

  const mutedText = isLight ? 'text-black/50 hover:text-black' : 'text-white/45 hover:text-white';
  const surfaceBg = isLight ? 'bg-black/[0.05]' : 'bg-white/[0.06]';

  return (
    <div className="w-full max-w-[680px] px-6 animate-stage-enter flex flex-col items-center">
      {/* Hero Matrix */}
      <div className={`rounded-2xl p-8 transition-colors ${sculptMode ? surfaceBg : ''}`}>
        <ThinkingGrid
          state={activeState}
          gridSize={config.gridSize}
          mask={mask}
          cellShape={config.cellShape}
          gapRatio={config.gapRatio}
          speed={config.speed}
          floor={config.floor}
          warp={config.warp}
          scaleDepth={config.scaleDepth}
          stepped={config.stepped}
          size={196}
          primaryColor={config.primaryColor}
          midColor={config.midColor}
          secondaryColor={config.secondaryColor}
          glow={config.glow}
          hueSpin={config.hueSpin}
          paused={paused}
          sculptMode={sculptMode}
          symmetry={symmetry}
          onToggleCell={handleToggleCell}
        />
      </div>

      {/* Click-to-rename Shimmer Label */}
      <div className="mt-5">
        {editingLabel ? (
          <input
            autoFocus
            value={config.labels[activeState]}
            onChange={(e) => onUpdateLabel(activeState, e.target.value)}
            onBlur={() => setEditingLabel(false)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === 'Escape') setEditingLabel(false);
            }}
            className={`w-48 bg-transparent text-center text-[19px] tracking-[-0.02em] outline-none ${
              isLight ? 'text-[#0a0a0c]' : 'text-white'
            }`}
          />
        ) : (
          <button
            type="button"
            title="Click to rename label"
            onClick={() => setEditingLabel(true)}
            className="cursor-text"
          >
            <ShimmerLabel
              text={config.labels[activeState]}
              shimmer={config.shimmer}
              speed={config.speed}
              primaryColor={config.primaryColor}
              canvasColor={config.canvasColor}
              size="lg"
            />
          </button>
        )}
      </div>

      {/* Sculpt toggle & inline helpers */}
      <div className="mt-6 flex flex-wrap items-center justify-center gap-1.5 text-[11.5px]">
        <button
          type="button"
          onClick={() => {
            onTick('crisp');
            setSculptMode((v) => !v);
          }}
          className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 transition-colors cursor-pointer ${
            sculptMode
              ? isLight
                ? 'bg-[#0a0a0c] text-white'
                : 'bg-white text-black font-medium'
              : `${surfaceBg} ${mutedText}`
          }`}
        >
          <Pencil className="h-3 w-3" />
          {sculptMode ? 'Done sculpting' : 'Sculpt cells'}
        </button>

        {sculptMode && (
          <>
            {(['none', 'horizontal', 'quad'] as SymmetryMode[]).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => {
                  onTick('soft');
                  setSymmetry(mode);
                }}
                className={`rounded-md px-2 py-1 capitalize transition-colors cursor-pointer ${
                  symmetry === mode
                    ? isLight
                      ? 'bg-[#0a0a0c] text-white'
                      : 'bg-white text-black'
                    : mutedText
                }`}
              >
                {mode}
              </button>
            ))}
            <button
              type="button"
              onClick={() => applyQuickMask('tembo')}
              className={`rounded-md px-2 py-1 cursor-pointer ${mutedText}`}
            >
              Tembo
            </button>
            <button
              type="button"
              onClick={() => applyQuickMask('clear')}
              className={`rounded-md px-2 py-1 cursor-pointer ${mutedText}`}
            >
              Clear
            </button>
          </>
        )}
      </div>

      {/* State Switcher Row */}
      <div className="mt-7 flex flex-wrap items-center justify-center gap-1 rounded-lg bg-white/[0.04] p-1">
        {STATE_DEFINITIONS.map((def) => {
          const selected = def.id === activeState;
          return (
            <button
              key={def.id}
              type="button"
              onClick={() => onSelectState(def.id)}
              className={`rounded-md px-2.5 py-1 text-[12px] transition-all cursor-pointer ${
                selected
                  ? isLight
                    ? 'bg-[#0a0a0c] text-white font-medium'
                    : 'bg-white/[0.14] text-white font-medium shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]'
                  : mutedText
              }`}
            >
              {config.labels[def.id]}
            </button>
          );
        })}
      </div>
    </div>
  );
};
