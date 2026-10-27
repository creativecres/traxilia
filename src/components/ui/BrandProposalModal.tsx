import { useState } from 'react';
import { X, Sparkles } from 'lucide-react';
import { buildLogoPrompt, updateBrandSystem, useBrandSystem } from '../../core/brand/brandSystem';
import { REPLICATE_COST_NOTICE, continueBrandStyle, proposeIsotype } from '../../core/brand/replicateClient';

interface BrandProposalModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function BrandProposalModal({ isOpen, onClose }: BrandProposalModalProps) {
  const brand = useBrandSystem();
  const [busy, setBusy] = useState<'propose' | 'style' | null>(null);
  const [error, setError] = useState<string | null>(null);
  if (!isOpen) return null;
  const prompt = buildLogoPrompt(brand);

  const run = async (action: 'propose' | 'style') => {
    if (!window.confirm(REPLICATE_COST_NOTICE)) return;
    setBusy(action);
    setError(null);
    try {
      if (action === 'propose') await proposeIsotype(prompt);
      else await continueBrandStyle(prompt);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo generar la propuesta.');
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 p-4">
      <div className="w-full max-w-lg rounded-2xl border border-[var(--color-border-main)] bg-[var(--color-bg-surface)] p-5 text-[var(--color-text-primary)] shadow-2xl">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-bold">Proponer isotipo</h2>
            <p className="text-xs text-[var(--color-text-secondary)]">El SVG entra como un grupo editable. No reemplaza el original.</p>
          </div>
          <button type="button" aria-label="Cerrar propuesta" onClick={onClose} className="rounded-lg p-2 text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-card)]">
            <X size={16} />
          </button>
        </div>
        <div className="mb-3 grid grid-cols-2 gap-2">
          <label className="flex flex-col gap-1 text-[11px] font-semibold text-[var(--color-text-secondary)]">
            Sector
            <input value={brand.sector} onChange={(event) => updateBrandSystem({ sector: event.target.value })} className="h-8 rounded-lg border border-[var(--color-border-main)] bg-[var(--color-bg-input)] px-2 text-xs text-[var(--color-text-primary)]" />
          </label>
          <label className="flex flex-col gap-1 text-[11px] font-semibold text-[var(--color-text-secondary)]">
            Tono
            <input value={brand.tone} onChange={(event) => updateBrandSystem({ tone: event.target.value })} className="h-8 rounded-lg border border-[var(--color-border-main)] bg-[var(--color-bg-input)] px-2 text-xs text-[var(--color-text-primary)]" />
          </label>
        </div>
        <p className="mb-4 rounded-xl bg-[var(--color-bg-card)] p-3 text-[11px] leading-5 text-[var(--color-text-secondary)]">{prompt}</p>
        {brand.styleId && <p className="mb-3 text-[10px] text-[var(--color-text-muted)]">Estilo guardado: {brand.styleId}</p>}
        {error && <p className="mb-3 text-xs text-red-400">{error}</p>}
        <div className="flex flex-wrap gap-2">
          <button type="button" disabled={busy !== null} onClick={() => { void run('propose'); }} className="flex items-center gap-1.5 rounded-xl bg-cyan-600 px-3 py-2 text-xs font-bold text-white disabled:opacity-50">
            <Sparkles size={14} /> {busy === 'propose' ? 'Proponiendo…' : 'Proponer isotipo'}
          </button>
          <button type="button" disabled={busy !== null} onClick={() => { void run('style'); }} className="rounded-xl border border-[var(--color-border-main)] px-3 py-2 text-xs font-bold disabled:opacity-50">
            {busy === 'style' ? 'Siguiendo…' : 'Seguir este estilo'}
          </button>
        </div>
      </div>
    </div>
  );
}
