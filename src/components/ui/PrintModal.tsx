import { useEffect, useMemo, useState } from 'react';
import { Printer, X } from 'lucide-react';
import { svgBridge } from '../../core/svgEngine/svgCanvasBridge';
import { PRINT_PAPERS, layoutPrint, openSystemPrint, type PrintRequest } from '../../core/print/printSheet';

interface PrintModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function PrintModal({ isOpen, onClose }: PrintModalProps) {
  const [paperId, setPaperId] = useState('a4');
  const [orientation, setOrientation] = useState<'portrait' | 'landscape'>('portrait');
  const [bleedMm, setBleedMm] = useState(3);
  const [cropMarks, setCropMarks] = useState(true);
  const [previewUrl, setPreviewUrl] = useState('');
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const url = URL.createObjectURL(new Blob([svgBridge.getSvgString()], { type: 'image/svg+xml;charset=utf-8' }));
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [isOpen]);

  const request = useMemo<PrintRequest>(() => {
    const art = svgBridge.getResolution();
    return {
      paperId,
      orientation,
      bleedMm,
      cropMarks,
      artWidth: art.w || 1200,
      artHeight: art.h || 800,
    };
  }, [paperId, orientation, bleedMm, cropMarks, isOpen]);

  const layout = useMemo(() => layoutPrint(request), [request]);

  if (!isOpen) return null;

  const exportPdf = async () => {
    setExporting(true);
    try {
      await svgBridge.exportPrintPdf(request);
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md">
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[var(--color-border-main)] bg-[var(--color-bg-surface)] text-[var(--color-text-primary)] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[var(--color-border-main)] bg-[var(--color-bg-header)] px-5 py-3">
          <div className="flex items-center gap-2">
            <Printer size={16} />
            <h2 className="text-sm font-bold">Imprimir</h2>
          </div>
          <button id="btn-close-print" type="button" aria-label="Cerrar impresión" onClick={onClose} className="rounded-lg p-2 text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-card-hover)]">
            <X size={16} />
          </button>
        </div>
        <div className="grid min-h-0 flex-1 gap-4 overflow-auto p-4 md:grid-cols-[220px_1fr]">
          <div className="flex flex-col gap-3 text-xs font-semibold">
            <label className="flex flex-col gap-1">
              Papel
              <select
                id="print-paper"
                value={paperId}
                onChange={(event) => {
                  const next = event.target.value;
                  setPaperId(next);
                  setOrientation(next === 'card' ? 'landscape' : 'portrait');
                }}
                className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-bg-input)] px-2 py-2 text-[var(--color-text-primary)]"
              >
                {PRINT_PAPERS.map((paper) => (
                  <option key={paper.id} value={paper.id}>{paper.label}</option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1">
              Orientación
              <select
                id="print-orientation"
                value={orientation}
                onChange={(event) => setOrientation(event.target.value as 'portrait' | 'landscape')}
                className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-bg-input)] px-2 py-2 text-[var(--color-text-primary)]"
              >
                <option value="portrait">Vertical</option>
                <option value="landscape">Horizontal</option>
              </select>
            </label>
            <label className="flex flex-col gap-1">
              Sangrado (mm)
              <input
                id="print-bleed"
                type="number"
                min={0}
                max={20}
                value={bleedMm}
                onChange={(event) => setBleedMm(Number(event.target.value))}
                className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-bg-input)] px-2 py-2 text-[var(--color-text-primary)]"
              />
            </label>
            <label className="flex items-center gap-2">
              <input
                id="print-marks"
                type="checkbox"
                checked={cropMarks}
                onChange={(event) => setCropMarks(event.target.checked)}
              />
              Marcas de corte
            </label>
            <p id="print-measures" className="text-[11px] font-medium leading-5 text-[var(--color-text-secondary)]">
              Corte {layout.trimWidth} × {layout.trimHeight} mm. Hoja {layout.pageWidth} × {layout.pageHeight} mm.
            </p>
            <button
              id="btn-print-system"
              type="button"
              onClick={() => openSystemPrint(layout, svgBridge.getSvgString())}
              className="mt-1 rounded-lg bg-cyan-700 px-3 py-2 text-xs font-bold text-white"
            >
              Imprimir
            </button>
            <p className="text-[11px] font-medium leading-5 text-[var(--color-text-secondary)]">
              Se abre el cuadro de Windows para elegir la impresora instalada en este equipo.
            </p>
            <button
              id="btn-print-pdf"
              type="button"
              disabled={exporting}
              onClick={() => { void exportPdf(); }}
              className="rounded-lg border border-[var(--color-border-subtle)] px-3 py-2 text-xs font-bold text-[var(--color-text-primary)] disabled:opacity-60"
            >
              {exporting ? 'Guardando…' : 'Guardar PDF'}
            </button>
          </div>
          <div className="flex min-h-64 items-center justify-center rounded-xl bg-[var(--color-bg-app)] p-4">
            <svg
              id="print-preview"
              viewBox={`0 0 ${layout.pageWidth} ${layout.pageHeight}`}
              className="h-auto max-h-[420px] w-full max-w-[420px] bg-white shadow-lg"
              data-page-w={layout.pageWidth}
              data-page-h={layout.pageHeight}
              data-trim-w={layout.trimWidth}
              data-trim-h={layout.trimHeight}
              data-marks={layout.marks.length}
            >
              <rect width={layout.pageWidth} height={layout.pageHeight} fill="#ffffff" />
              {previewUrl && (
                <image
                  href={previewUrl}
                  x={layout.artX}
                  y={layout.artY}
                  width={layout.artWidth}
                  height={layout.artHeight}
                  preserveAspectRatio="xMidYMid meet"
                />
              )}
              <rect
                id="print-trim"
                x={layout.trimX}
                y={layout.trimY}
                width={layout.trimWidth}
                height={layout.trimHeight}
                fill="none"
                stroke="#94a3b8"
                strokeDasharray="1.2 1.2"
                strokeWidth="0.25"
              />
              <g id="print-crop-marks" stroke="#111827" strokeWidth="0.2">
                {layout.marks.map((mark, index) => (
                  <line key={index} x1={mark.x1} y1={mark.y1} x2={mark.x2} y2={mark.y2} />
                ))}
              </g>
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
}
