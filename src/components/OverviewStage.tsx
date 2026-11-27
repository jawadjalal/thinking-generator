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

  return (
    <div className="w-full max-w-[760px] px-6">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-8 gap-y-11 sm:gap-x-12 sm:gap-y-14">
        {STATE_DEFINITIONS.map((def, idx) => (
          <button
            key={def.id}
            type="button"
            onClick={() => onSelectState(def.id)}
            style={{ animationDelay: `${idx * 35}ms` }}
            className="group animate-stage-enter flex flex-col items-center justify-center gap-4 py-2 focus:outline-none cursor-pointer"
          >
            <div className="transition-transform duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:scale-[1.09]">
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
                size={72}
                primaryColor={config.primaryColor}
                midColor={config.midColor}
                secondaryColor={config.secondaryColor}
                glow={config.glow}
                hueSpin={config.hueSpin}
                paused={paused}
                timeOffset={idx * 0.25}
              />
            </div>

            <ShimmerLabel
              text={config.labels[def.id]}
              shimmer={config.shimmer}
              speed={config.speed}
              primaryColor={config.primaryColor}
              canvasColor={config.canvasColor}
              size="md"
            />
          </button>
        ))}
      </div>
    </div>
  );
};
