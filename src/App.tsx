import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Code2,
  Film,
  Grid2x2,
  PanelRight,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { STATE_DEFINITIONS, ThinkingStateId } from './engine/states';
import { GridSize, INITIAL_CONFIG, isLightHex, StudioConfig } from './engine/presets';
import { loadLogoFile, SampledLogo, sampleImageToMask } from './engine/logoSampler';
import { playTick } from './engine/sound';
import { OverviewStage } from './components/OverviewStage';
import { SoloStage } from './components/SoloStage';
import { InspectorPanel } from './components/InspectorPanel';
import { ReelPlayer } from './components/ReelPlayer';
import { ExportModal } from './components/ExportModal';

export function App() {
  const [config, setConfig] = useState<StudioConfig>(() => ({
    ...INITIAL_CONFIG,
    labels: { ...INITIAL_CONFIG.labels },
    customMask: INITIAL_CONFIG.customMask.map((r) => [...r]),
  }));
  const [view, setView] = useState<'grid' | 'solo'>('grid');
  const [soloState, setSoloState] = useState<ThinkingStateId>('searching');
  const [paused, setPaused] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [inspectorOpen, setInspectorOpen] = useState(true);
  const [showDots, setShowDots] = useState(true);
  const [reelOpen, setReelOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);

  // Uploaded logo state
  const [uploadedLogo, setUploadedLogo] = useState<SampledLogo | null>(null);
  const [logoThreshold, setLogoThreshold] = useState(0.34);
  const [logoInvert, setLogoInvert] = useState(false);
  const [draggingFile, setDraggingFile] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const tick = useCallback(
    (kind: 'soft' | 'crisp' | 'snap' = 'soft') => {
      playTick(kind, soundEnabled);
    },
    [soundEnabled]
  );

  const resampleLogo = useCallback(
    (logo: SampledLogo, size: GridSize, threshold: number, invert: boolean) => {
      const mask = sampleImageToMask(logo.image, size, threshold, invert);
      setConfig((prev) => ({
        ...prev,
        brandName: logo.name,
        gridSize: size,
        maskShape: 'custom',
        customMask: mask,
      }));
    },
    []
  );

  const handleFile = useCallback(
    async (file: File) => {
      try {
        const loaded = await loadLogoFile(file);
        setUploadedLogo(loaded);
        const targetSize: GridSize = config.gridSize < 7 ? 9 : config.gridSize;
        resampleLogo(loaded, targetSize, logoThreshold, logoInvert);
        tick('snap');
      } catch {
        // Ignore unsupported files
      }
    },
    [config.gridSize, logoThreshold, logoInvert, resampleLogo, tick]
  );

  const patchConfig = useCallback(
    (patch: Partial<StudioConfig>) => {
      if (patch.gridSize && uploadedLogo && config.maskShape === 'custom') {
        resampleLogo(uploadedLogo, patch.gridSize, logoThreshold, logoInvert);
        return;
      }
      setConfig((prev) => ({ ...prev, ...patch }));
    },
    [uploadedLogo, config.maskShape, logoThreshold, logoInvert, resampleLogo]
  );

  const handleReset = () => {
    tick('snap');
    setUploadedLogo(null);
    setLogoInvert(false);
    setLogoThreshold(0.34);
    setConfig({
      ...INITIAL_CONFIG,
      labels: { ...INITIAL_CONFIG.labels },
      customMask: INITIAL_CONFIG.customMask.map((r) => [...r]),
    });
  };

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

      if (e.key === 'Escape') {
        if (reelOpen) setReelOpen(false);
        else if (exportOpen) setExportOpen(false);
        else if (view === 'solo') setView('grid');
        return;
      }
      if (reelOpen || exportOpen) return;

      if (e.key === ' ') {
        e.preventDefault();
        setPaused((p) => !p);
        tick('soft');
      } else if (e.key === 'Tab') {
        e.preventDefault();
        setInspectorOpen((v) => !v);
        tick('soft');
      } else if (e.key.toLowerCase() === 'r') {
        setReelOpen(true);
        tick('snap');
      } else if (e.key.toLowerCase() === 'e') {
        setExportOpen(true);
        tick('crisp');
      } else if (e.key >= '1' && e.key <= '8') {
        const def = STATE_DEFINITIONS[Number(e.key) - 1];
        if (def) {
          setSoloState(def.id);
          setView('solo');
          tick('crisp');
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [reelOpen, exportOpen, view, tick]);

  const canvasIsLight = isLightHex(config.canvasColor);

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setDraggingFile(true);
      }}
      onDragLeave={() => setDraggingFile(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDraggingFile(false);
        const file = e.dataTransfer.files?.[0];
        if (file) handleFile(file);
      }}
      className="h-[100dvh] w-full flex flex-col overflow-hidden bg-[#0d0d10] text-white"
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="image/svg+xml,image/png,image/jpeg,image/webp"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleFile(file);
          e.target.value = '';
        }}
      />

      {/* Top Studio Header (Rive / Runway inspired) */}
      <header className="h-12 shrink-0 flex items-center justify-between px-4 bg-[#0d0d10] border-b border-white/[0.08]">
        {/* Left: Exact 3x3 Tembo-inspired mark + editable brand name */}
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => {
              setView('grid');
              tick('soft');
            }}
            className="flex items-center gap-2 cursor-pointer"
          >
            <svg width="15" height="15" viewBox="0 0 15 15" className="fill-white" aria-hidden="true">
              <rect x="0" y="0" width="4.2" height="4.2" rx="0.8" />
              <rect x="5.4" y="0" width="4.2" height="4.2" rx="0.8" />
              <rect x="10.8" y="0" width="4.2" height="4.2" rx="0.8" />
              <rect x="5.4" y="5.4" width="4.2" height="4.2" rx="0.8" />
              <rect x="0" y="10.8" width="4.2" height="4.2" rx="0.8" />
              <rect x="10.8" y="10.8" width="4.2" height="4.2" rx="0.8" />
            </svg>
            <span className="text-[13.5px] font-medium tracking-[-0.02em]">thinking</span>
          </button>
          <span className="text-white/20">/</span>
          <input
            value={config.brandName}
            onChange={(e) => patchConfig({ brandName: e.target.value })}
            aria-label="Project name"
            className="w-28 bg-transparent text-[13px] text-white/70 focus:text-white outline-none truncate"
          />
        </div>

        {/* Center: Grid | Solo segmented switch (calm dark-zinc elevation) */}
        <div className="hidden sm:flex items-center rounded-lg bg-white/[0.045] p-0.5">
          <button
            type="button"
            onClick={() => {
              setView('grid');
              tick('soft');
            }}
            className={`rounded-md px-3 py-1 text-[12px] transition-all cursor-pointer ${
              view === 'grid'
                ? 'bg-white/[0.14] text-white font-medium shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]'
                : 'text-white/50 hover:text-white'
            }`}
          >
            Grid
          </button>
          <button
            type="button"
            onClick={() => {
              setView('solo');
              tick('soft');
            }}
            className={`rounded-md px-3 py-1 text-[12px] transition-all cursor-pointer ${
              view === 'solo'
                ? 'bg-white/[0.14] text-white font-medium shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]'
                : 'text-white/50 hover:text-white'
            }`}
          >
            Solo
          </button>
        </div>

        {/* Right: Primary studio actions */}
        <div className="flex items-center gap-1.5">
          <a
            href="https://jawadjalal.com/cal"
            target="_blank"
            rel="noreferrer"
            className="hidden lg:inline-flex items-center gap-1 rounded-md border border-white/[0.1] bg-white/[0.03] px-2.5 py-1 text-[12px] text-white/80 hover:border-white/25 hover:bg-white/[0.08] hover:text-white transition-colors"
          >
            <span>Are you ambitious?</span>
            <ArrowUpRight className="h-3 w-3 opacity-70" />
          </a>

          <button
            type="button"
            onClick={() => {
              setSoundEnabled((s) => {
                const next = !s;
                playTick('snap', next);
                return next;
              });
            }}
            title="Toggle sound"
            className="flex h-7 w-7 items-center justify-center rounded-md text-white/55 hover:bg-white/[0.07] hover:text-white cursor-pointer"
          >
            {soundEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
          </button>

          <button
            type="button"
            onClick={() => {
              tick('snap');
              setReelOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-md border border-white/[0.1] bg-white/[0.04] px-2.5 py-1 text-[12px] text-white/85 hover:bg-white/[0.1] cursor-pointer"
          >
            <Film className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Reel</span>
          </button>

          <button
            type="button"
            onClick={() => {
              tick('crisp');
              setExportOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-md bg-white px-3 py-1 text-[12px] font-medium text-black hover:bg-white/90 cursor-pointer"
          >
            <Code2 className="h-3.5 w-3.5" />
            <span>Export</span>
          </button>

          <button
            type="button"
            onClick={() => {
              tick('soft');
              setInspectorOpen((v) => !v);
            }}
            title="Toggle inspector (Tab)"
            className={`flex h-7 w-7 items-center justify-center rounded-md transition-colors cursor-pointer ${
              inspectorOpen
                ? 'bg-white/[0.1] text-white'
                : 'text-white/55 hover:bg-white/[0.07] hover:text-white'
            }`}
          >
            <PanelRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </header>

      {/* Main Studio Body: Canvas + Right Inspector */}
      <div className="flex flex-1 min-h-0">
        {/* Living Canvas Stage */}
        <main
          className={`relative flex-1 min-w-0 flex items-center justify-center overflow-auto transition-colors duration-300 ${
            showDots ? (canvasIsLight ? 'canvas-dots-light' : 'canvas-dots-dark') : ''
          }`}
          style={{ backgroundColor: config.canvasColor }}
        >
          {view === 'solo' ? (
            <SoloStage
              config={config}
              activeState={soloState}
              paused={paused}
              onSelectState={(id) => {
                tick('crisp');
                setSoloState(id);
              }}
              onUpdateLabel={(id, next) => {
                setConfig((prev) => ({
                  ...prev,
                  labels: { ...prev.labels, [id]: next },
                }));
              }}
              onUpdateCustomMask={(nextMask) => {
                setConfig((prev) => ({
                  ...prev,
                  maskShape: 'custom',
                  customMask: nextMask,
                }));
              }}
              onTick={tick}
            />
          ) : (
            <OverviewStage
              config={config}
              paused={paused}
              onSelectState={(id) => {
                tick('crisp');
                setSoloState(id);
                setView('solo');
              }}
            />
          )}

          {/* Compact Runway-style Bottom Canvas Micro-Bar */}
          <div className="fixed bottom-4 left-4 sm:left-1/2 sm:-translate-x-1/2 z-20 flex items-center gap-1 rounded-lg border border-white/[0.09] bg-[#0d0d10]/90 p-1 text-white backdrop-blur-md">
            <button
              type="button"
              onClick={() => {
                tick('soft');
                setPaused((p) => !p);
              }}
              title="Play / Pause (Space)"
              className="flex h-7 w-7 items-center justify-center rounded-md text-white/75 hover:bg-white/[0.09] hover:text-white cursor-pointer"
            >
              {paused ? <Play className="h-3.5 w-3.5 fill-current" /> : <Pause className="h-3.5 w-3.5" />}
            </button>
            <button
              type="button"
              onClick={() => {
                tick('soft');
                setShowDots((d) => !d);
              }}
              title="Toggle canvas dot grid"
              className={`flex h-7 w-7 items-center justify-center rounded-md transition-colors cursor-pointer ${
                showDots
                  ? 'bg-white/[0.1] text-white'
                  : 'text-white/55 hover:bg-white/[0.09] hover:text-white'
              }`}
            >
              <Grid2x2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={handleReset}
              title="Reset to Tembo defaults"
              className="flex h-7 w-7 items-center justify-center rounded-md text-white/55 hover:bg-white/[0.09] hover:text-white cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        </main>

        {/* Right-Hand Studio Inspector */}
        {inspectorOpen && (
          <div className="hidden md:block h-full">
            <InspectorPanel
              config={config}
              uploadedLogoName={uploadedLogo?.name ?? null}
              logoThreshold={logoThreshold}
              logoInvert={logoInvert}
              onChange={patchConfig}
              onTriggerUpload={() => fileInputRef.current?.click()}
              onClearLogo={() => {
                setUploadedLogo(null);
                patchConfig({ maskShape: 'tembo', brandName: 'Tembo' });
              }}
              onChangeLogoThreshold={(v) => {
                setLogoThreshold(v);
                if (uploadedLogo) resampleLogo(uploadedLogo, config.gridSize, v, logoInvert);
              }}
              onToggleLogoInvert={() => {
                const next = !logoInvert;
                setLogoInvert(next);
                if (uploadedLogo) resampleLogo(uploadedLogo, config.gridSize, logoThreshold, next);
              }}
              onTick={tick}
            />
          </div>
        )}
      </div>

      {/* Drag & Drop Logo Overlay */}
      {draggingFile && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm pointer-events-none">
          <div className="rounded-xl border border-white/20 bg-[#0d0d10] px-6 py-4 text-[14px] text-white">
            Drop SVG or PNG logo to generate thinking states
          </div>
        </div>
      )}

      {reelOpen && <ReelPlayer config={config} onClose={() => setReelOpen(false)} />}

      {exportOpen && (
        <ExportModal
          config={config}
          activeState={soloState}
          onClose={() => setExportOpen(false)}
        />
      )}
    </div>
  );
}

export default App;
