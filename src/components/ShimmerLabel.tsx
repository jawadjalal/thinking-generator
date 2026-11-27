import React from 'react';
import { hexToRgb, isLightHex } from '../engine/presets';

interface ShimmerLabelProps {
  text: string;
  shimmer: boolean;
  speed: number;
  primaryColor: string;
  canvasColor: string;
  size?: 'md' | 'lg';
  className?: string;
}

export const ShimmerLabel: React.FC<ShimmerLabelProps> = ({
  text,
  shimmer,
  speed,
  primaryColor,
  canvasColor,
  size = 'md',
  className = '',
}) => {
  const isLight = isLightHex(canvasColor);
  const duration = `${(2.35 / Math.max(0.35, speed)).toFixed(2)}s`;

  const sizeClasses =
    size === 'lg'
      ? 'text-[19px] tracking-[-0.02em]'
      : 'text-[13px] tracking-[-0.015em]';

  if (!shimmer) {
    return (
      <span
        className={`font-normal select-none leading-none ${sizeClasses} ${className}`}
        style={{ color: isLight ? 'rgba(10,10,12,0.82)' : 'rgba(255,255,255,0.82)' }}
      >
        {text}
      </span>
    );
  }

  const [r, g, b] = hexToRgb(primaryColor);
  const dim = isLight ? 'rgba(10,10,12,0.34)' : 'rgba(255,255,255,0.32)';
  const peak = `rgb(${r},${g},${b})`;

  return (
    <span
      className={`shimmer-label font-normal select-none leading-none ${sizeClasses} ${className}`}
      style={
        {
          '--shimmer-duration': duration,
          backgroundImage: `linear-gradient(90deg, ${dim} 0%, ${dim} 35%, ${peak} 50%, ${dim} 65%, ${dim} 100%)`,
        } as React.CSSProperties
      }
    >
      {text}
    </span>
  );
};
