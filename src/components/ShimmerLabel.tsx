import React from 'react';
import { SurfaceThemeId } from '../engine/presets';

interface ShimmerLabelProps {
  text: string;
  shimmer: boolean;
  speed: number;
  theme: SurfaceThemeId;
  size?: 'md' | 'lg';
  className?: string;
}

export const ShimmerLabel: React.FC<ShimmerLabelProps> = ({
  text,
  shimmer,
  speed,
  theme,
  size = 'md',
  className = '',
}) => {
  const isLight = theme === 'light';
  const duration = `${(2.35 / Math.max(0.35, speed)).toFixed(2)}s`;

  const sizeClasses =
    size === 'lg'
      ? 'text-[18px] tracking-[-0.02em]'
      : 'text-[13px] tracking-[-0.015em]';

  const baseColor = isLight ? 'text-[#0a0a0c]/85' : 'text-white/80';
  const shimmerClass = shimmer ? (isLight ? 'shimmer-light' : 'shimmer-dark') : baseColor;

  return (
    <span
      className={`font-normal select-none leading-none ${sizeClasses} ${shimmerClass} ${className}`}
      style={{ '--shimmer-duration': duration } as React.CSSProperties}
    >
      {text}
    </span>
  );
};
