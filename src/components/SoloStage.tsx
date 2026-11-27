import React, { useState } from 'react';
import { ArrowLeft, Pencil } from 'lucide-react';
import { STATE_DEFINITIONS, ThinkingStateId } from '../engine/states';
import {
  createCircleMask,
  createFullMask,
  createTemboMask,
  getActiveMask,
  StudioConfig,
  SymmetryMode,
} from '../engine/presets';
import { ThinkingGrid } from './ThinkingGrid';
import { ShimmerLabel } from './ShimmerLabel';

interface SoloStageProps {
  config: StudioConfig;
  activeState: ThinkingStateId;
  paused: boolean;
  onBack: () => void;
  onSelectState: (id: ThinkingStateId) => void;
  onUpdateLabel: (id: ThinkingStateId, next: string) => void;
  onUpdateCustomMask: (nextMask: boolean[][]) => void;
  onTick: (kind?: 'soft' | 'crisp' | 'snap') => void;
}

export const SoloStage: React.FC<SoloStageProps> = ({
  config,
  activeState,
  paused,
  onBack,
  onSelectState,
  onUpdateLabel,
  onUpdateCustomMask,
  onTick,
}) => {
  const [sculptMode, setSculptMode] = useState(false);
  const [symmetry, setSymmetry] = useState<SymmetryMode>('horizontal');
  const [editingLabel, setEditingLabel] = useState(false);

  const mask = getActiveMask(config.gridSize, config.maskShape, config.customMask);
  const isLight = config.theme === 'light';
  const cellColor = isLight ? '#0a0a0c' : '#ffffff';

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
    <div className="w-full max-w-[740px] px-6 animate-stage-enter flex flex-col items-center">
      {/* Minimal top utility row */}
      <div className="mb-10 flex items-center gap-3 text-[12.5px]">
        <button
          type="button"
          onClick={onBack}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 transition-colors cursor-pointer ${mutedText}`}
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          All states
        </button>

        <button
          type="button"
          onClick={() => {
            onTick('crisp');
            setSculptMode((v) => !v);
          }}
          className={`inline-flex items-center gap-1.5 px-3 py-1 transition-colors cursor-pointer ${
            sculptMode
              ? isLight
                ? 'bg-[#0a0a0c] text-white'
                : 'bg-white text-black'
              : `${surfaceBg} ${isLight ? 'text-black/75 hover:text-black' : 'text-white/75 hover:text-white'}`
          }`}
        >
          <Pencil className="h-3 w-3" />
          {sculptMode ? 'Done sculpting' : 'Sculpt'}
        </button>
      </div>

      {/* Hero enlarged matrix */}
      <div className={`p-8 transition-colors ${sculptMode ? surfaceBg : ''}`}>
        <ThinkingGrid
          state={activeState}
          gridSize={config.gridSize}
          mask={mask}
          gapRatio={config.gapRatio}
          cornerRadius={config.cornerRadius}
          speed={config.speed}
          floor={config.floor}
          warp={config.warp}
          stepped={config.stepped}
          size={184}
          color={cellColor}
          paused={paused}
          sculptMode={sculptMode}
          symmetry={symmetry}
          onToggleCell={handleToggleCell}
        />
      </div>

      {/* Inline sculpt controls (only visible while sculpting) */}
      {sculptMode && (
        <div
          className={`mt-4 flex flex-wrap items-center justify-center gap-1.5 px-3 py-1.5 text-[12px] ${surfaceBg}`}
        >
          {(['none', 'horizontal', 'quad'] as SymmetryMode[]).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => {
                onTick('soft');
                setSymmetry(mode);
              }}
              className={`px-2 py-0.5 capitalize transition-colors cursor-pointer ${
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
          <span className="mx-1 opacity-25">|</span>
          <button
            type="button"
            onClick={() => applyQuickMask('tembo')}
            className={`px-2 py-0.5 cursor-pointer ${mutedText}`}
          >
            Tembo
          </button>
          <button
            type="button"
            onClick={() => applyQuickMask('circle')}
            className={`px-2 py-0.5 cursor-pointer ${mutedText}`}
          >
            Circle
          </button>
          <button
            type="button"
            onClick={() => applyQuickMask('full')}
            className={`px-2 py-0.5 cursor-pointer ${mutedText}`}
          >
            Fill
          </button>
          <button
            type="button"
            onClick={() => applyQuickMask('clear')}
            className={`px-2 py-0.5 cursor-pointer ${mutedText}`}
          >
            Clear
          </button>
        </div>
      )}

      {/* Editable label */}
      <div className="mt-7">
        {editingLabel ? (
          <input
            autoFocus
            value={config.labels[activeState]}
            onChange={(e) => onUpdateLabel(activeState, e.target.value)}
            onBlur={() => setEditingLabel(false)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === 'Escape') setEditingLabel(false);
            }}
            className={`w-44 bg-transparent text-center text-[18px] tracking-[-0.02em] outline-none ${
              isLight ? 'text-[#0a0a0c]' : 'text-white'
            }`}
          />
        ) : (
          <button
            type="button"
            title="Click to rename"
            onClick={() => setEditingLabel(true)}
            className="cursor-text"
          >
            <ShimmerLabel
              text={config.labels[activeState]}
              shimmer={config.shimmer}
              speed={config.speed}
              theme={config.theme}
              size="lg"
            />
          </button>
        )}
      </div>

      {/* State switcher */}
      <div className="mt-8 flex flex-wrap items-center justify-center gap-1">
        {STATE_DEFINITIONS.map((def) => {
          const selected = def.id === activeState;
          return (
            <button
              key={def.id}
              type="button"
              onClick={() => onSelectState(def.id)}
              className={`px-2.5 py-1 text-[12px] transition-colors cursor-pointer ${
                selected
                  ? isLight
                    ? 'bg-[#0a0a0c] text-white'
                    : 'bg-white text-black'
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
