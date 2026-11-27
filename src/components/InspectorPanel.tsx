import React from 'react';
import { Upload, X } from 'lucide-react';
import {
  CellShape,
  COLOR_PALETTES,
  GridSize,
  MaskShape,
  StudioConfig,
} from '../engine/presets';

interface InspectorPanelProps {
  config: StudioConfig;
  uploadedLogoName: string | null;
  logoThreshold: number;
  logoInvert: boolean;
  onChange: (patch: Partial<StudioConfig>) => void;
  onTriggerUpload: () => void;
  onClearLogo: () => void;
  onChangeLogoThreshold: (v: number) => void;
  onToggleLogoInvert: () => void;
  onTick: (kind?: 'soft' | 'crisp' | 'snap') => void;
}

interface PrecisionSliderProps {
  label: string;
  valueLabel: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (val: number) => void;
}

const PrecisionSlider: React.FC<PrecisionSliderProps> = ({
  label,
  valueLabel,
  value,
  min,
  max,
  step,
  onChange,
}) => {
  const pct = Math.max(0, Math.min(100, ((value - min) / (max - min)) * 100));
  return (
    <label className="block group">
      <div className="flex items-center justify-between text-[11.5px] mb-1.5">
        <span className="text-white/55 group-hover:text-white/80 transition-colors">{label}</span>
        <span className="text-white/45 tabular-nums">{valueLabel}</span>
      </div>
      <div className="relative flex items-center h-4">
        <div className="w-full h-[3px] rounded-full bg-white/[0.1] overflow-hidden">
          <div
            className="h-full rounded-full bg-white/80 transition-[width] duration-75"
            style={{ width: `${pct}%` }}
          />
        </div>
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(parseFloat(e.target.value))}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
        />
        <div
          className="pointer-events-none absolute h-2.5 w-2.5 -translate-x-1/2 rounded-full bg-white shadow-[0_1px_4px_rgba(0,0,0,0.65)] transition-transform group-hover:scale-125"
          style={{ left: `${pct}%` }}
        />
      </div>
    </label>
  );
};

export const InspectorPanel: React.FC<InspectorPanelProps> = ({
  config,
  uploadedLogoName,
  logoThreshold,
  logoInvert,
  onChange,
  onTriggerUpload,
  onClearLogo,
  onChangeLogoThreshold,
  onToggleLogoInvert,
  onTick,
}) => {
  const segTrack = 'grid gap-0.5 rounded-lg bg-white/[0.045] p-0.5';
  const segActive =
    'bg-white/[0.14] text-white font-medium shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]';
  const segIdle = 'text-white/50 hover:text-white/85';

  return (
    <aside className="studio-scroll w-[308px] shrink-0 h-full overflow-y-auto bg-[#0b0b0e] border-l border-white/[0.07] text-white select-none">
      {/* 1. MARK & LOGO */}
      <section className="px-4 py-3.5 border-b border-white/[0.06] space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-[11.5px] font-medium text-white/85">Mark</span>
          {uploadedLogoName && (
            <button
              type="button"
              onClick={onClearLogo}
              className="inline-flex items-center gap-1 text-[11px] text-white/45 hover:text-white cursor-pointer"
            >
              <X className="h-3 w-3" />
              Reset
            </button>
          )}
        </div>

        {/* Clean Tactile Logo Upload Row */}
        <button
          type="button"
          onClick={onTriggerUpload}
          className="w-full flex items-center gap-2.5 rounded-lg bg-white/[0.045] hover:bg-white/[0.08] px-3 py-2 text-left transition-colors cursor-pointer"
        >
          <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-white/[0.08] text-white/80">
            <Upload className="h-3.5 w-3.5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[12px] text-white/90">
              {uploadedLogoName ? uploadedLogoName : 'Drop or upload logo'}
            </div>
            <div className="text-[10.5px] text-white/40">SVG, PNG, or JPG</div>
          </div>
        </button>

        {uploadedLogoName && (
          <div className="space-y-2.5 rounded-lg bg-white/[0.03] p-2.5">
            <PrecisionSlider
              label="Threshold"
              valueLabel={`${Math.round(logoThreshold * 100)}%`}
              value={logoThreshold}
              min={0.08}
              max={0.85}
              step={0.02}
              onChange={onChangeLogoThreshold}
            />
            <div className="flex items-center justify-between text-[11.5px]">
              <span className="text-white/55">Invert silhouette</span>
              <button
                type="button"
                onClick={() => {
                  onTick('crisp');
                  onToggleLogoInvert();
                }}
                className={`rounded-md px-2.5 py-1 text-[11px] transition-colors cursor-pointer ${
                  logoInvert ? segActive : 'bg-white/[0.05] text-white/60 hover:text-white'
                }`}
              >
                {logoInvert ? 'Inverted' : 'Normal'}
              </button>
            </div>
          </div>
        )}

        {/* Shape Segmented Control */}
        <div className={`${segTrack} grid-cols-5`}>
          {(
            [
              { id: 'tembo', label: 'Tembo' },
              { id: 'circle', label: 'Sphere' },
              { id: 'full', label: 'Grid' },
              { id: 'diamond', label: 'Gem' },
              { id: 'ring', label: 'Ring' },
            ] as { id: MaskShape; label: string }[]
          ).map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => {
                onTick('crisp');
                onChange({
                  maskShape: m.id,
                  brandName: m.id === 'tembo' ? 'Tembo' : m.label,
                });
              }}
              className={`rounded-md py-1.5 text-[11px] transition-all cursor-pointer ${
                config.maskShape === m.id ? segActive : segIdle
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </section>

      {/* 2. COLORS & SPECTRAL */}
      <section className="px-4 py-3.5 border-b border-white/[0.06] space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-[11.5px] font-medium text-white/85">Color</span>
          <span className="text-[11px] text-white/40">
            {COLOR_PALETTES.find((p) => p.id === config.paletteId)?.name ?? 'Custom'}
          </span>
        </div>

        {/* Clean Swatch Chips (zero text truncation!) */}
        <div className="grid grid-cols-4 gap-1.5">
          {COLOR_PALETTES.map((pal) => {
            const active = config.paletteId === pal.id;
            return (
              <button
                key={pal.id}
                type="button"
                onClick={() => {
                  onTick('snap');
                  onChange({
                    paletteId: pal.id,
                    primaryColor: pal.primary,
                    midColor: pal.mid,
                    secondaryColor: pal.secondary,
                    canvasColor: pal.canvas,
                    glow: pal.glow,
                    hueSpin: pal.hueSpin,
                  });
                }}
                className={`group flex flex-col items-center gap-1.5 rounded-lg p-1.5 transition-all cursor-pointer ${
                  active
                    ? 'bg-white/[0.12] ring-1 ring-white/30'
                    : 'bg-white/[0.03] hover:bg-white/[0.07]'
                }`}
              >
                <span
                  className="h-3 w-full rounded-[4px]"
                  style={{
                    background: `linear-gradient(90deg, ${pal.secondary} 0%, ${pal.mid} 55%, ${pal.primary} 100%)`,
                  }}
                />
                <span className="text-[10.5px] leading-none text-white/75 group-hover:text-white">
                  {pal.name}
                </span>
              </button>
            );
          })}
        </div>

        {/* Custom 4-Stop Color Dots (hides native browser input box!) */}
        <div className="grid grid-cols-4 gap-1.5">
          {(
            [
              { key: 'primaryColor', label: 'Hot', val: config.primaryColor },
              { key: 'midColor', label: 'Mid', val: config.midColor },
              { key: 'secondaryColor', label: 'Deep', val: config.secondaryColor },
              { key: 'canvasColor', label: 'Bg', val: config.canvasColor },
            ] as const
          ).map((item) => (
            <label
              key={item.key}
              className="flex items-center justify-center gap-1.5 rounded-md bg-white/[0.04] hover:bg-white/[0.08] py-1.5 px-1.5 cursor-pointer transition-colors"
            >
              <input
                type="color"
                value={item.val}
                onChange={(e) =>
                  onChange({
                    paletteId: 'custom',
                    [item.key]: e.target.value.toUpperCase(),
                  })
                }
                className="sr-only"
              />
              <span
                className="h-3 w-3 shrink-0 rounded-full ring-1 ring-white/25"
                style={{ backgroundColor: item.val }}
              />
              <span className="text-[10.5px] text-white/60">{item.label}</span>
            </label>
          ))}
        </div>

        <PrecisionSlider
          label="Bloom glow"
          valueLabel={`${Math.round(config.glow * 100)}%`}
          value={config.glow}
          min={0}
          max={1}
          step={0.05}
          onChange={(glow) => onChange({ glow })}
        />

        <PrecisionSlider
          label="Spectral shift"
          valueLabel={`${Math.round(config.hueSpin * 100)}%`}
          value={config.hueSpin}
          min={0}
          max={1}
          step={0.05}
          onChange={(hueSpin) => onChange({ hueSpin })}
        />
      </section>

      {/* 3. GEOMETRY */}
      <section className="px-4 py-3.5 border-b border-white/[0.06] space-y-2.5">
        <span className="block text-[11.5px] font-medium text-white/85">Geometry</span>

        <div className={`${segTrack} grid-cols-5`}>
          {([3, 5, 6, 7, 9] as GridSize[]).map((sz) => (
            <button
              key={sz}
              type="button"
              onClick={() => {
                onTick('crisp');
                onChange({ gridSize: sz });
              }}
              className={`rounded-md py-1 text-[11px] transition-all cursor-pointer ${
                config.gridSize === sz ? segActive : segIdle
              }`}
            >
              {sz}×{sz}
            </button>
          ))}
        </div>

        <div className={`${segTrack} grid-cols-4`}>
          {(
            [
              { id: 'square', label: 'Square' },
              { id: 'squircle', label: 'Soft' },
              { id: 'dot', label: 'Dot' },
              { id: 'diamond', label: 'Gem' },
            ] as { id: CellShape; label: string }[]
          ).map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                onTick('soft');
                onChange({ cellShape: s.id });
              }}
              className={`rounded-md py-1 text-[11px] transition-all cursor-pointer ${
                config.cellShape === s.id ? segActive : segIdle
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>

        <div className="pt-0.5 space-y-2.5">
          <PrecisionSlider
            label="Gap"
            valueLabel={`${Math.round(config.gapRatio * 100)}%`}
            value={config.gapRatio}
            min={0.08}
            max={0.36}
            step={0.02}
            onChange={(gapRatio) => onChange({ gapRatio })}
          />
          <PrecisionSlider
            label="Pulse depth"
            valueLabel={`${config.scaleDepth.toFixed(1)}×`}
            value={config.scaleDepth}
            min={0}
            max={1.6}
            step={0.1}
            onChange={(scaleDepth) => onChange({ scaleDepth })}
          />
        </div>
      </section>

      {/* 4. MOTION */}
      <section className="px-4 py-3.5 space-y-2.5">
        <span className="block text-[11.5px] font-medium text-white/85">Motion</span>

        <PrecisionSlider
          label="Speed"
          valueLabel={`${config.speed.toFixed(1)}×`}
          value={config.speed}
          min={0.4}
          max={2.2}
          step={0.05}
          onChange={(speed) => onChange({ speed })}
        />

        <PrecisionSlider
          label="Base contrast"
          valueLabel={`${Math.round(config.floor * 100)}%`}
          value={config.floor}
          min={0.04}
          max={0.34}
          step={0.01}
          onChange={(floor) => onChange({ floor })}
        />

        <PrecisionSlider
          label="Spatial warp"
          valueLabel={`${config.warp.toFixed(1)}×`}
          value={config.warp}
          min={0}
          max={1.6}
          step={0.1}
          onChange={(warp) => onChange({ warp })}
        />

        <div className="grid grid-cols-2 gap-1.5 pt-0.5">
          <button
            type="button"
            onClick={() => {
              onTick('soft');
              onChange({ stepped: !config.stepped });
            }}
            className={`rounded-md py-1.5 text-[11.5px] transition-all cursor-pointer ${
              config.stepped ? segActive : 'bg-white/[0.04] text-white/55 hover:text-white'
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
            className={`rounded-md py-1.5 text-[11.5px] transition-all cursor-pointer ${
              config.shimmer ? segActive : 'bg-white/[0.04] text-white/55 hover:text-white'
            }`}
          >
            Shimmer
          </button>
        </div>
      </section>
    </aside>
  );
};
