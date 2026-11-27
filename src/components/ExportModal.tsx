import React, { useState } from 'react';
import { Check, Copy, X } from 'lucide-react';
import { StudioConfig } from '../engine/presets';
import { ThinkingStateId } from '../engine/states';
import {
  generateAgentsMd,
  generateReactComponent,
  generateSvgCss,
} from '../export/generators';

interface ExportModalProps {
  config: StudioConfig;
  activeState: ThinkingStateId;
  onClose: () => void;
}

type ExportTab = 'react' | 'svg' | 'agents';

export const ExportModal: React.FC<ExportModalProps> = ({
  config,
  activeState,
  onClose,
}) => {
  const [tab, setTab] = useState<ExportTab>('react');
  const [copied, setCopied] = useState(false);

  const code =
    tab === 'react'
      ? generateReactComponent(config, activeState)
      : tab === 'svg'
      ? generateSvgCss(config, activeState)
      : generateAgentsMd(config);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // ignore
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
      onClick={onClose}
    >
      <div
        className="animate-stage-enter w-full max-w-[740px] bg-[#0e0e11] text-white overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-3.5 bg-[#141418]">
          <div className="flex items-center gap-1">
            {(
              [
                { id: 'react', label: 'React' },
                { id: 'svg', label: 'SVG + CSS' },
                { id: 'agents', label: 'AGENTS.md' },
              ] as { id: ExportTab; label: string }[]
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setTab(t.id);
                  setCopied(false);
                }}
                className={`px-3 py-1 text-[12px] transition-colors cursor-pointer ${
                  tab === t.id
                    ? 'bg-white text-black'
                    : 'text-white/55 hover:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 bg-white px-3 py-1 text-[12px] text-black hover:opacity-90 cursor-pointer"
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? 'Copied' : 'Copy'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1 text-white/50 hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="code-scroll max-h-[64vh] overflow-auto bg-[#070709] p-5">
          <pre className="font-code text-[12px] leading-relaxed text-white/80 whitespace-pre">
            <code>{code}</code>
          </pre>
        </div>
      </div>
    </div>
  );
};
