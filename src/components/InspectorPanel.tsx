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
  return (
    <aside className="studio-scroll w-[296px] shrink-0 h-full overflow-y-auto bg-[#0d0d10] border-l border-white/[0.08] text-white select-none">
      {/* 1. LOGO & SHAPE */}
      <section className="p-4 border-b border-white/[0.07]">
        <div className="flex items-center justify-between mb-3">
          <span className="text-[12px] font-medium text-white/90">Logo & Mark</span>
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

        {/* Instant Drag-or-Click Logo Dropzone */}
        <button
          type="button"
          onClick={onTriggerUpload}
          className="w-full flex items-center justify-between gap-2 rounded-lg border border-dashed border-white/[0.16] bg-white/[0.025] px-3 py-2.5 text-left transition-colors hover:border-white/35 hover:bg-white/[0.05] cursor-pointer"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-white/[0.07] text-white/80">
              <Upload className="h-3.5 w-3.5" />
            </div>
            <div className="min-w-0">
              <div className="truncate text-[12px] text-white/90">
                {uploadedLogoName ? uploadedLogoName : 'Upload logo'}
              </div>
              <div className="text-[10.5px] text-white/40">
                {uploadedLogoName ? 'Click to replace SVG / PNG' : 'Drop SVG or PNG anywhere'}
              </div>
            </div>
          </div>
        </button>

        {/* Threshold & Invert controls when a custom logo is uploaded */}
        {uploadedLogoName && (
          <div className="mt-3 space-y-2.5 rounded-lg bg-white/[0.03] p-2.5 border border-white/[0.06]">
            <label className="block">
              <div className="flex justify-between text-[11px] text-white/55 mb-1">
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
                className="inspector-slider"
              />
            </label>
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-white/55">Invert silhouette</span>
              <button
                type="button"
                onClick={() => {
                  onTick('crisp');
                  onToggleLogoInvert();
                }}
                className={`rounded-md px-2.5 py-1 text-[11px] transition-colors cursor-pointer ${
                  logoInvert
                    ? 'bg-white text-black font-medium'
                    : 'bg-white/[0.07] text-white/70 hover:text-white'
                }`}
              >
                {logoInvert ? 'Inverted' : 'Normal'}
              </button>
            </div>
          </div>
        )}

        {/* Shape Presets */}
        <div className="mt-3 grid grid-cols-5 gap-1">
          {(
            [
              { id: 'tembo', label: 'Tembo' },
              { id: 'circle', label: 'Sphere' },
              { id: 'full', label: 'Grid' },
              { id: 'diamond', label: 'Gem' },
              { id: 'ring', label: 'Ring' },
            ] as { id: MaskShape; label: string }[]
          ).map((m) => {
            const active = config.maskShape === m.id;
            return (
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
                className={`rounded-md py-1.5 text-[11px] transition-colors cursor-pointer ${
                  active
                    ? 'bg-white text-black font-medium'
                    : 'bg-white/[0.04] text-white/60 hover:bg-white/[0.09] hover:text-white'
                }`}
              >
                {m.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* 2. COLORS & GLOW */}
      <section className="p-4 border-b border-white/[0.07]">
        <div className="flex items-center justify-between mb-3">
          <span className="text-[12px] font-medium text-white/90">Colors</span>
          <span className="text-[11px] text-white/40">
            {COLOR_PALETTES.find((p) => p.id === config.paletteId)?.name ?? 'Custom'}
          </span>
        </div>

        {/* Curated 8-Palette Swatch Grid */}
        <div className="grid grid-cols-4 gap-1.5 mb-3.5">
          {COLOR_PALETTES.map((pal) => {
            const active = config.paletteId === pal.id;
            return (
              <button
                key={pal.id}
                type="button"
                title={pal.name}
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
                className={`group flex items-center gap-1.5 rounded-md border px-2 py-1.5 transition-all cursor-pointer ${
                  active
                    ? 'border-white/65 bg-white/[0.11]'
                    : 'border-white/[0.07] bg-white/[0.025] hover:border-white/25'
                }`}
              >
                <span
                  className="h-3.5 w-3.5 shrink-0 rounded-full border border-white/20"
                  style={{
                    background: `linear-gradient(135deg, ${pal.primary} 0%, ${pal.mid} 50%, ${pal.secondary} 100%)`,
                  }}
                />
                <span className="truncate text-[10.5px] text-white/75 group-hover:text-white">
                  {pal.name}
                </span>
              </button>
            );
          })}
        </div>

        {/* Custom Color Pickers (4-stop studio control) */}
        <div className="grid grid-cols-4 gap-1 mb-3">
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
              className="flex flex-col items-center gap-1 rounded-md bg-white/[0.03] border border-white/[0.07] py-1.5 px-1 cursor-pointer hover:border-white/25"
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
                className="h-4 w-6 cursor-pointer rounded border-0 bg-transparent p-0"
              />
              <span className="text-[9.5px] text-white/50">{item.label}</span>
            </label>
          ))}
        </div>

        {/* Glow & Spectral Hue Spin */}
        <div className="space-y-2.5">
          <label className="block">
            <div className="flex justify-between text-[11px] text-white/55 mb-1">
              <span>Bloom glow</span>
              <span>{Math.round(config.glow * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={config.glow}
              onChange={(e) => onChange({ glow: parseFloat(e.target.value) })}
              className="inspector-slider"
            />
          </label>

          <label className="block">
            <div className="flex justify-between text-[11px] text-white/55 mb-1">
              <span>Spectral shift</span>
              <span>{Math.round(config.hueSpin * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={config.hueSpin}
              onChange={(e) => onChange({ hueSpin: parseFloat(e.target.value) })}
              className="inspector-slider"
            />
          </label>
        </div>
      </section>

      {/* 3. GEOMETRY */}
      <section className="p-4 border-b border-white/[0.07] space-y-3">
        <span className="block text-[12px] font-medium text-white/90">Geometry</span>

        {/* Resolution */}
        <div>
          <div className="text-[11px] text-white/50 mb-1.5">Resolution</div>
          <div className="grid grid-cols-5 gap-1">
            {([3, 5, 6, 7, 9] as GridSize[]).map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => {
                  onTick('crisp');
                  onChange({ gridSize: sz });
                }}
                className={`rounded-md py-1.5 text-[11.5px] transition-colors cursor-pointer ${
                  config.gridSize === sz
                    ? 'bg-white text-black font-medium'
                    : 'bg-white/[0.04] text-white/60 hover:bg-white/[0.09] hover:text-white'
                }`}
              >
                {sz}×{sz}
              </button>
            ))}
          </div>
        </div>

        {/* Cell Shape */}
        <div>
          <div className="text-[11px] text-white/50 mb-1.5">Cell shape</div>
          <div className="grid grid-cols-4 gap-1">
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
                className={`rounded-md py-1.5 text-[11px] transition-colors cursor-pointer ${
                  config.cellShape === s.id
                    ? 'bg-white text-black font-medium'
                    : 'bg-white/[0.04] text-white/60 hover:bg-white/[0.09] hover:text-white'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        {/* Gap & Scale */}
        <label className="block">
          <div className="flex justify-between text-[11px] text-white/55 mb-1">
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
            className="inspector-slider"
          />
        </label>

        <label className="block">
          <div className="flex justify-between text-[11px] text-white/55 mb-1">
            <span>Pulse depth</span>
            <span>{config.scaleDepth.toFixed(1)}×</span>
          </div>
          <input
            type="range"
            min={0}
            max={1.8}
            step={0.1}
            value={config.scaleDepth}
            onChange={(e) => onChange({ scaleDepth: parseFloat(e.target.value) })}
            className="inspector-slider"
          />
        </label>
      </section>

      {/* 4. MOTION */}
      <section className="p-4 space-y-3">
        <span className="block text-[12px] font-medium text-white/90">Motion</span>

        <label className="block">
          <div className="flex justify-between text-[11px] text-white/55 mb-1">
            <span>Speed</span>
            <span>{config.speed.toFixed(1)}×</span>
          </div>
          <input
            type="range"
            min={0.4}
            max={2.2}
            step={0.05}
            value={config.speed}
            onChange={(e) => onChange({ speed: parseFloat(e.target.value) })}
            className="inspector-slider"
          />
        </label>

        <label className="block">
          <div className="flex justify-between text-[11px] text-white/55 mb-1">
            <span>Base contrast</span>
            <span>{Math.round(config.floor * 100)}%</span>
          </div>
          <input
            type="range"
            min={0.04}
            max={0.34}
            step={0.01}
            value={config.floor}
            onChange={(e) => onChange({ floor: parseFloat(e.target.value) })}
            className="inspector-slider"
          />
        </label>

        <label className="block">
          <div className="flex justify-between text-[11px] text-white/55 mb-1">
            <span>Spatial warp</span>
            <span>{config.warp.toFixed(1)}×</span>
          </div>
          <input
            type="range"
            min={0}
            max={1.8}
            step={0.1}
            value={config.warp}
            onChange={(e) => onChange({ warp: parseFloat(e.target.value) })}
            className="inspector-slider"
          />
        </label>

        <div className="grid grid-cols-2 gap-1.5 pt-1">
          <button
            type="button"
            onClick={() => {
              onTick('soft');
              onChange({ stepped: !config.stepped });
            }}
            className={`rounded-md py-1.5 text-[11.5px] transition-colors cursor-pointer ${
              config.stepped
                ? 'bg-white text-black font-medium'
                : 'bg-white/[0.04] text-white/60 hover:bg-white/[0.09] hover:text-white'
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
            className={`rounded-md py-1.5 text-[11.5px] transition-colors cursor-pointer ${
              config.shimmer
                ? 'bg-white text-black font-medium'
                : 'bg-white/[0.04] text-white/60 hover:bg-white/[0.09] hover:text-white'
            }`}
          >
            Shimmer
          </button>
        </div>
      </section>
    </aside>
  );
};
