import { useEffect, useState } from 'react';
import { svgBridge } from '../../core/svgEngine/svgCanvasBridge';
import { clearSpaceFrame } from '../../core/brand/brandGeometry';
import { updateBrandSystem, useBrandSystem } from '../../core/brand/brandSystem';
import { evaluateBrandProofs, renderSvgPng, type BrandProofReport } from '../../core/brand/brandProofs';
import { hasBrandTags } from '../../core/brand/brandVariants';

const STATUS_LABEL = { pass: 'Pasa', warn: 'Aviso', fail: 'Falla' } as const;

export function BrandProofsPanel() {
  const brand = useBrandSystem();
  const [report, setReport] = useState<BrandProofReport | null>(null);
  const [images, setImages] = useState<Record<string, string>>({});
  const [padding, setPadding] = useState(18);

  useEffect(() => {
    let cancelled = false;
    const rebuild = async () => {
      const markup = svgBridge.getSvgString();
      const tags = hasBrandTags(markup);
      const next = evaluateBrandProofs(markup, brand, tags);
      if (cancelled) return;
      setReport(next);
      try {
        const { mountSvg } = await import('../../core/brand/brandGeometry');
        const mounted = mountSvg(markup);
        const frame = clearSpaceFrame(mounted.svg, brand.clearSpaceRatio);
        mounted.cleanup();
        if (frame && frame.outer.height > 0) setPadding((frame.margin / frame.outer.height) * 100);
      } catch {
        setPadding(18);
      }
      const rendered = {
        mini: await renderSvgPng(markup, { width: Math.max(16, brand.minSizePx), background: brand.roles.paper }),
        gray: await renderSvgPng(markup, { width: 360, background: '#f4f4f5', mode: 'gray' }),
        ink: await renderSvgPng(markup, { width: 360, background: brand.roles.paper, mode: 'ink', ink: brand.roles.ink }),
        light: await renderSvgPng(markup, { width: 360, background: '#ffffff' }),
        dark: await renderSvgPng(markup, { width: 360, background: '#111111' }),
      };
      if (!cancelled) setImages(rendered);
    };
    void rebuild();
    const unsub = svgBridge.subscribe(() => { void rebuild(); });
    return () => {
      cancelled = true;
      unsub();
    };
  }, [brand]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1 text-[11px] font-semibold text-[var(--color-text-secondary)]">
          Reserva (× altura)
          <input
            type="number"
            min={0.25}
            max={3}
            step={0.25}
            value={brand.clearSpaceRatio}
            onChange={(event) => updateBrandSystem({ clearSpaceRatio: Number(event.target.value) })}
            className="h-8 w-24 rounded-lg border border-[var(--color-border-main)] bg-[var(--color-bg-input)] px-2 text-xs text-[var(--color-text-primary)]"
          />
        </label>
        <label className="flex flex-col gap-1 text-[11px] font-semibold text-[var(--color-text-secondary)]">
          Tamaño mínimo (px)
          <input
            type="number"
            min={8}
            max={256}
            value={brand.minSizePx}
            onChange={(event) => updateBrandSystem({ minSizePx: Number(event.target.value) })}
            className="h-8 w-24 rounded-lg border border-[var(--color-border-main)] bg-[var(--color-bg-input)] px-2 text-xs text-[var(--color-text-primary)]"
          />
        </label>
      </div>

      <div className="grid gap-2">
        {report?.items.map((item) => (
          <div key={item.id} className="rounded-xl border border-[var(--color-border-main)] bg-[var(--color-bg-card)] px-3 py-2 text-xs">
            <div className="flex items-center justify-between gap-3">
              <span className="font-bold text-[var(--color-text-primary)]">{item.label}</span>
              <span className={item.status === 'fail' ? 'font-bold text-red-400' : item.status === 'warn' ? 'font-bold text-amber-300' : 'font-bold text-emerald-400'}>
                {STATUS_LABEL[item.status]}
              </span>
            </div>
            <p className="mt-1 text-[var(--color-text-secondary)]">{item.detail}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        <Preview title={`A ${brand.minSizePx} px`} src={images.mini} pixelated />
        <Preview title="Gris" src={images.gray} />
        <Preview title="Una tinta" src={images.ink} />
        <Preview title="Fondo claro" src={images.light} />
        <Preview title="Fondo oscuro" src={images.dark} />
        <div className="rounded-2xl border border-[var(--color-border-main)] bg-[var(--color-bg-card)] p-2">
          <p className="mb-2 text-[10px] font-bold uppercase tracking-wide text-[var(--color-text-muted)]">Área de reserva</p>
          <div className="border border-dashed border-amber-400/80" style={{ padding: `${padding}%` }}>
            {images.light && <img src={images.light} alt="Reserva" className="h-24 w-full object-contain" />}
          </div>
        </div>
      </div>
    </div>
  );
}

function Preview({ title, src, pixelated = false }: { title: string; src?: string; pixelated?: boolean }) {
  return (
    <div className="rounded-2xl border border-[var(--color-border-main)] bg-[var(--color-bg-card)] p-2">
      <p className="mb-2 text-[10px] font-bold uppercase tracking-wide text-[var(--color-text-muted)]">{title}</p>
      <div className="flex h-28 items-center justify-center rounded-xl bg-[var(--color-bg-app)]">
        {src ? (
          <img src={src} alt={title} className={`max-h-full max-w-full ${pixelated ? 'h-16 w-16 image-render-pixel' : 'object-contain'}`} style={pixelated ? { imageRendering: 'pixelated' } : undefined} />
        ) : (
          <span className="text-[11px] text-[var(--color-text-muted)]">Sin vista</span>
        )}
      </div>
    </div>
  );
}
