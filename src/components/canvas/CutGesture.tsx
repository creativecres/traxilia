import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { svgBridge } from '../../core/svgEngine/svgCanvasBridge';
import { useDocumentStore } from '../../store/documentStore';

/** Recortar y Eliminar segmento virtual. El gesto vive dentro del lienzo, no tapa la barra. */
export function CutGesture({ tool }: { tool: 'crop' | 'virtual-segment' }) {
  const [host, setHost] = useState<HTMLElement | null>(null);
  const [box, setBox] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const drag = useRef<{ x: number; y: number; clientX: number; clientY: number } | null>(null);

  useEffect(() => {
    setHost(document.getElementById('workarea'));
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setBox(null);
      useDocumentStore.getState().setActiveTool('select');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  if (!host) return null;

  const local = (event: React.PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  };

  return createPortal(
    <div
      id={tool === 'crop' ? 'crop-gesture' : 'virtual-segment-gesture'}
      className="absolute inset-0 z-10 cursor-crosshair"
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        if (tool === 'virtual-segment') {
          event.preventDefault();
          void svgBridge.deleteVirtualSegment(event.clientX, event.clientY);
          return;
        }
        event.preventDefault();
        const point = local(event);
        drag.current = { x: point.x, y: point.y, clientX: event.clientX, clientY: event.clientY };
        setBox({ x: point.x, y: point.y, w: 0, h: 0 });
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerMove={(event) => {
        const start = drag.current;
        if (tool !== 'crop' || !start) return;
        const point = local(event);
        setBox({ x: start.x, y: start.y, w: point.x - start.x, h: point.y - start.y });
      }}
      onPointerUp={(event) => {
        const start = drag.current;
        drag.current = null;
        setBox(null);
        if (tool !== 'crop' || !start) return;
        void svgBridge.crop(
          Math.min(start.clientX, event.clientX),
          Math.min(start.clientY, event.clientY),
          Math.max(start.clientX, event.clientX),
          Math.max(start.clientY, event.clientY),
        );
      }}
    >
      {box && Math.abs(box.w) > 1 && Math.abs(box.h) > 1 && (
        <svg className="absolute inset-0 h-full w-full pointer-events-none">
          <rect
            x={Math.min(box.x, box.x + box.w)}
            y={Math.min(box.y, box.y + box.h)}
            width={Math.abs(box.w)}
            height={Math.abs(box.h)}
            fill="rgba(2, 132, 199, 0.12)"
            stroke="#0284c7"
            strokeWidth="1.5"
          />
        </svg>
      )}
    </div>,
    host,
  );
}
