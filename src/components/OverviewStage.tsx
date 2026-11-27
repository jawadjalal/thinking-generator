import React from 'react';
import { STATE_DEFINITIONS, ThinkingStateId } from '../engine/states';
import { getActiveMask, StudioConfig } from '../engine/presets';
import { ThinkingGrid } from './ThinkingGrid';
import { ShimmerLabel } from './ShimmerLabel';

interface OverviewStageProps {
  config: StudioConfig;
  paused: boolean;
  onSelectState: (id: ThinkingStateId) => void;
}

export const OverviewStage: React.FC<OverviewStageProps> = ({
  config,
  paused,
  onSelectState,
}) => {
  const mask = getActiveMask(config.gridSize, config.maskShape, config.customMask);
  const cellColor = config.theme === 'light' ? '#0a0a0c' : '#ffffff';

  return (
    <div className="w-full max-w-[780px] px-6">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-10 gap-y-12 sm:gap-x-16 sm:gap-y-16">
        {STATE_DEFINITIONS.map((def, idx) => (
          <button
            key={def.id}
            type="button"
            onClick={() => onSelectState(def.id)}
            style={{ animationDelay: `${idx * 40}ms` }}
            className="group animate-stage-enter flex flex-col items-center justify-center gap-4 py-2 focus:outline-none cursor-pointer"
          >
            <div className="transition-transform duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:scale-[1.08]">
              <ThinkingGrid
                state={def.id}
                gridSize={config.gridSize}
                mask={mask}
                gapRatio={config.gapRatio}
                cornerRadius={config.cornerRadius}
                speed={config.speed}
                floor={config.floor}
                warp={config.warp}
                stepped={config.stepped}
                size={68}
                color={cellColor}
                paused={paused}
                timeOffset={idx * 0.22}
              />
            </div>

            <ShimmerLabel
              text={config.labels[def.id]}
              shimmer={config.shimmer}
              speed={config.speed}
              theme={config.theme}
              size="md"
            />
          </button>
        ))}
      </div>
    </div>
  );
};
