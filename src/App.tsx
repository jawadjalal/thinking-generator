import { useCallback, useEffect, useRef, useState } from 'react';
import { Code2, Film, Upload, Volume2, VolumeX } from 'lucide-react';
import { STATE_DEFINITIONS, ThinkingStateId } from './engine/states';
import { GridSize, PRESETS, StudioConfig } from './engine/presets';
import { loadLogoFile, SampledLogo, sampleImageToMask } from './engine/logoSampler';
import { playTick } from './engine/sound';
import { OverviewStage } from './components/OverviewStage';
import { SoloStage } from './components/SoloStage';
import { FloatingDock } from './components/FloatingDock';
import { ReelPlayer } from './components/ReelPlayer';
import { ExportModal } from './components/ExportModal';

export function App() {
  const [config, setConfig] = useState<StudioConfig>(() => PRESETS[0].config);
  const [soloState, setSoloState] = useState<ThinkingStateId | null>(null);
  const [paused, setPaused] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [reelOpen, setReelOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);

  // Uploaded logo state
  const [uploadedLogo, setUploadedLogo] = useState<SampledLogo | null>(null);
  const [logoThreshold, setLogoThreshold] = useState(0.35);
  const [logoInvert, setLogoInvert] = useState(false);
  const [draggingFile, setDraggingFile] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const tick = useCallback(
    (kind: 'soft' | 'crisp' | 'snap' = 'soft') => {
      playTick(kind, soundEnabled);
    },
    [soundEnabled]
  );

  // Re-sample uploaded logo whenever resolution, threshold, or invert changes
  const resampleLogo = useCallback(
    (logo: SampledLogo, size: GridSize, threshold: number, invert: boolean) => {
      const mask = sampleImageToMask(logo.image, size, threshold, invert);
      setConfig((prev) => ({
        ...prev,
        presetId: 'custom',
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
        const targetSize: GridSize = config.gridSize < 7 ? 7 : config.gridSize;
        resampleLogo(loaded, targetSize, logoThreshold, logoInvert);
        tick('snap');
      } catch {
        // Ignore invalid files silently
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

  const applyPreset = (presetId: string) => {
    const found = PRESETS.find((p) => p.id === presetId);
    if (!found) return;
    tick('snap');
    setConfig({
      ...found.config,
      labels: { ...found.config.labels },
      customMask: found.config.customMask.map((r) => [...r]),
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
        else if (soloState) setSoloState(null);
        return;
      }
      if (reelOpen || exportOpen) return;

      if (e.key === ' ') {
        e.preventDefault();
        setPaused((p) => !p);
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
          tick('crisp');
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [reelOpen, exportOpen, soloState, tick]);

  const isLight = config.theme === 'light';
  const mutedBtn = isLight
    ? 'text-black/55 hover:text-black'
    : 'text-white/50 hover:text-white';
  const activeBtn = isLight ? 'bg-[#0a0a0c] text-white' : 'bg-white text-black';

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
      className={`relative min-h-[100dvh] w-full flex flex-col justify-between transition-colors duration-300 ${
        isLight ? 'bg-white text-[#0a0a0c]' : 'bg-black text-white'
      }`}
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

      {/* Quiet Single-Line Top Bar */}
      <header className="relative z-20 flex items-center justify-between px-6 sm:px-8 h-14">
        <button
          type="button"
          onClick={() => {
            setSoloState(null);
            tick('soft');
          }}
          className="text-[14px] font-medium tracking-[-0.02em] cursor-pointer"
        >
          thinking
        </button>

        {/* Presets */}
        <nav aria-label="Presets" className="hidden sm:flex items-center gap-1 text-[12.5px]">
          {PRESETS.map((preset) => {
            const active = config.presetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset.id)}
                className={`px-2.5 py-1 transition-colors cursor-pointer ${
                  active ? activeBtn : mutedBtn
                }`}
              >
                {preset.name}
              </button>
            );
          })}
          {uploadedLogo && (
            <button
              type="button"
              onClick={() => resampleLogo(uploadedLogo, config.gridSize, logoThreshold, logoInvert)}
              className={`px-2.5 py-1 transition-colors cursor-pointer ${
                config.presetId === 'custom' ? activeBtn : mutedBtn
              }`}
            >
              {uploadedLogo.name}
            </button>
          )}
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-1.5 text-[12.5px]">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 transition-colors cursor-pointer ${
              isLight
                ? 'bg-black/[0.06] text-[#0a0a0c] hover:bg-black/[0.11]'
                : 'bg-white/[0.08] text-white hover:bg-white/[0.14]'
            }`}
          >
            <Upload className="h-3.5 w-3.5" />
            <span>Upload logo</span>
          </button>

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
            className={`flex h-8 w-8 items-center justify-center transition-colors cursor-pointer ${mutedBtn}`}
          >
            {soundEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
          </button>

          <button
            type="button"
            onClick={() => {
              tick('snap');
              setReelOpen(true);
            }}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 transition-colors cursor-pointer ${mutedBtn}`}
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
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 transition-opacity hover:opacity-90 cursor-pointer ${activeBtn}`}
          >
            <Code2 className="h-3.5 w-3.5" />
            <span>Export</span>
          </button>
        </div>
      </header>

      {/* Main Stage */}
      <main className="relative z-10 flex flex-1 flex-col items-center justify-center py-8 pb-24">
        {soloState ? (
          <SoloStage
            config={config}
            activeState={soloState}
            paused={paused}
            onBack={() => {
              tick('soft');
              setSoloState(null);
            }}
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
                presetId: 'custom',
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
            }}
          />
        )}
      </main>

      {/* Quiet Bottom Instrument Bar */}
      <FloatingDock
        config={config}
        paused={paused}
        hasUploadedLogo={Boolean(uploadedLogo)}
        logoThreshold={logoThreshold}
        logoInvert={logoInvert}
        onTogglePause={() => {
          tick('soft');
          setPaused((p) => !p);
        }}
        onChange={patchConfig}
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

      {/* Drag & Drop Logo Overlay */}
      {draggingFile && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 text-white pointer-events-none">
          <div className="px-6 py-4 bg-[#141418] text-[14px]">
            Drop SVG or PNG logo to generate thinking states
          </div>
        </div>
      )}

      {reelOpen && <ReelPlayer config={config} onClose={() => setReelOpen(false)} />}

      {exportOpen && (
        <ExportModal
          config={config}
          activeState={soloState ?? 'searching'}
          onClose={() => setExportOpen(false)}
        />
      )}
    </div>
  );
}

export default App;
