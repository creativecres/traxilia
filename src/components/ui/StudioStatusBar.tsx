import { useEffect, useState } from 'react';
import { svgBridge, type SelectedElementState } from '../../core/svgEngine/svgCanvasBridge';
import { useDocumentStore } from '../../store/documentStore';

const SWATCHES = [
  '#1B2838', '#FF7A1A', '#FFB03A', '#FFFFFF',
  '#111827', '#0f766e', '#0369a1', '#7c3aed', '#be123c',
];

const TOOL_NAMES: Record<string, string> = {
  select: 'Seleccionar',
  shape: 'Forma',
  zoom: 'Zoom',
  text: 'Texto',
  textedit: 'Texto',
  image: 'Imagen',
  'node-edit': 'Nodos',
  pathedit: 'Nodos',
  rect: 'Rectángulo',
  ellipse: 'Elipse',
  eyedropper: 'Cuentagotas',
  smartfill: 'Relleno inteligente',
  crop: 'Recortar',
  knife: 'Cuchillo',
  eraser: 'Borrador',
  'virtual-segment': 'Segmento virtual',
};

function readHex(value: string | undefined): string {
  const raw = value?.trim() || '';
  return /^#[0-9a-fA-F]{6}$/.test(raw) ? raw : '';
}

export function StudioStatusBar() {
  const activeTool = useDocumentStore((state) => state.activeTool);
  const [state, setState] = useState<SelectedElementState | null>(null);
  const [zoom, setZoom] = useState(100);
  const [cursor, setCursor] = useState<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const sync = () => {
      setState(svgBridge.getSelectedState());
      setZoom(Math.round(svgBridge.getZoom() * 100));
    };
    sync();
    const off = svgBridge.subscribe(sync);
    const move = (event: PointerEvent) => {
      const work = document.getElementById('workarea');
      if (!work?.contains(event.target as Node)) return;
      const point = svgBridge.clientToLayer(event.clientX, event.clientY);
      if (point) setCursor({ x: Math.round(point.x), y: Math.round(point.y) });
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', sync);
    return () => {
      off();
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', sync);
    };
  }, []);

  const fill = readHex(state?.fill);
  const stroke = readHex(state?.stroke);
  const hasSelection = Boolean(state);
  const toolName = TOOL_NAMES[activeTool] || 'Seleccionar';

  return (
    <footer
      id="studio-status"
      className="flex h-9 shrink-0 items-center gap-3 overflow-x-auto border-t border-[var(--color-border-main)] bg-[var(--color-bg-header)] px-3 text-[11px] text-[var(--color-text-secondary)]"
    >
      <span id="status-tool" className="shrink-0 font-semibold text-[var(--color-text-primary)]">{toolName}</span>
      <div className="flex shrink-0 items-center gap-2 tabular-nums">
        <span id="status-cursor">Cursor {cursor ? `${cursor.x}, ${cursor.y}` : '—'}</span>
        <span>X {state ? Math.round(state.x) : '—'}</span>
        <span>Y {state ? Math.round(state.y) : '—'}</span>
      </div>

      <div id="studio-palette" className="flex min-w-0 flex-1 items-center justify-center gap-1">
        {SWATCHES.map((color) => {
          const active = fill.toLowerCase() === color.toLowerCase();
          return (
            <button
              key={color}
              type="button"
              aria-label={`Relleno ${color}`}
              title="Clic: relleno. Botón derecho: trazo."
              disabled={!hasSelection}
              onClick={() => svgBridge.setFill(color)}
              onContextMenu={(event) => {
                event.preventDefault();
                if (!hasSelection) return;
                svgBridge.setStroke(color);
              }}
              className={`h-4 w-4 shrink-0 rounded-sm border ${
                active ? 'border-cyan-400 ring-1 ring-cyan-400' : 'border-[var(--color-border-main)]'
              } disabled:opacity-40`}
              style={{ background: color }}
            />
          );
        })}
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <label className="inline-flex items-center gap-1">
          Relleno
          <input
            id="status-fill"
            type="color"
            aria-label="Relleno"
            disabled={!hasSelection}
            value={fill || '#FF7A1A'}
            onChange={(event) => svgBridge.setFill(event.target.value)}
            className="h-5 w-6 bg-transparent disabled:opacity-40"
          />
        </label>
        <label className="inline-flex items-center gap-1">
          Trazo
          <input
            id="status-stroke"
            type="color"
            aria-label="Trazo"
            disabled={!hasSelection}
            value={stroke || '#1B2838'}
            onChange={(event) => svgBridge.setStroke(event.target.value)}
            className="h-5 w-6 bg-transparent disabled:opacity-40"
          />
        </label>
        <span className="tabular-nums">{zoom}%</span>
      </div>
    </footer>
  );
}
