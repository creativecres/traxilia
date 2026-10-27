import { useEffect, useState } from 'react';
import { svgBridge } from '../../core/svgEngine/svgCanvasBridge';
import { useBrandSystem } from '../../core/brand/brandSystem';
import { buildBrandVariants, type BrandVariant } from '../../core/brand/brandVariants';
import { renderSvgPng } from '../../core/brand/brandProofs';

export function BrandVariantsPanel() {
  const brand = useBrandSystem();
  const [variants, setVariants] = useState<BrandVariant[]>([]);
  const [previews, setPreviews] = useState<Record<string, string>>({});

  useEffect(() => {
    let cancelled = false;
    const rebuild = async () => {
      const markup = svgBridge.getSvgString();
      const next = buildBrandVariants(markup, brand);
      if (cancelled) return;
      setVariants(next);
      const images: Record<string, string> = {};
      for (const variant of next) {
        if (!variant.available) continue;
        images[variant.id] = await renderSvgPng(variant.svg, { width: 360, background: brand.roles.paper });
        if (cancelled) return;
      }
      setPreviews(images);
    };
    void rebuild();
    const unsub = svgBridge.subscribe(() => { void rebuild(); });
    return () => {
      cancelled = true;
      unsub();
    };
  }, [brand]);

  const missing = variants.find((variant) => !variant.available && variant.reason)?.reason;

  return (
    <div className="flex flex-col gap-4">
      {missing && (
        <p className="rounded-xl border border-amber-400/40 bg-amber-500/10 px-4 py-3 text-xs text-[var(--color-text-primary)]">
          {missing} Una tinta y negativo sí se generan con el dibujo completo.
        </p>
      )}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {variants.map((variant) => (
          <article key={variant.id} className="rounded-2xl border border-[var(--color-border-main)] bg-[var(--color-bg-card)] p-3">
            <div className="mb-2 flex h-36 items-center justify-center overflow-hidden rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-app)]">
              {variant.available && previews[variant.id] ? (
                <img src={previews[variant.id]} alt={variant.label} className="h-full w-full object-contain p-3" />
              ) : (
                <span className="px-4 text-center text-[11px] text-[var(--color-text-muted)]">{variant.reason}</span>
              )}
            </div>
            <h3 className="text-xs font-bold text-[var(--color-text-primary)]">{variant.label}</h3>
            <p className="font-mono text-[10px] text-[var(--color-text-muted)]">{variant.fileName}</p>
          </article>
        ))}
      </div>
    </div>
  );
}
