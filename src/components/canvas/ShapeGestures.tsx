import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { svgBridge } from '../../core/svgEngine/svgCanvasBridge';
import { useDocumentStore } from '../../store/documentStore';

/** Difuminar, torbellino, atraer, repeler y agreste. El gesto no tapa la caja de herramientas. */
export function DeformGesture() {
  const [host, setHost] = useState<HTMLElement | null>(null);
  const drag = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    setHost(document.getElementById('workarea'));
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      useDocumentStore.getState().setActiveTool('select');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  if (!host) return null;

  return createPortal(
    <div
      id="deform-gesture"
      className="absolute inset-0 z-10 cursor-crosshair"
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        event.preventDefault();
        svgBridge.beginDeform();
        drag.current = { x: event.clientX, y: event.clientY };
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerMove={(event) => {
        const start = drag.current;
        if (!start) return;
        svgBridge.previewDeform(event.clientX, event.clientY, event.clientX - start.x, event.clientY - start.y);
      }}
      onPointerUp={() => {
        if (!drag.current) return;
        drag.current = null;
        svgBridge.commitDeform();
      }}
    />,
    host,
  );
}

/** Selecciona lo que queda dentro del lazo. */
export function LassoGesture() {
  const [host, setHost] = useState<HTMLElement | null>(null);
  const points = useRef<{ x: number; y: number }[]>([]);
  const [draw, setDraw] = useState('');

  useEffect(() => {
    setHost(document.getElementById('workarea'));
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      points.current = [];
      setDraw('');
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
      id="lasso-gesture"
      className="absolute inset-0 z-10 cursor-crosshair"
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        event.preventDefault();
        const point = local(event);
        points.current = [{ x: event.clientX, y: event.clientY }];
        setDraw(`M ${point.x} ${point.y}`);
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerMove={(event) => {
        if (points.current.length === 0) return;
        const point = local(event);
        points.current.push({ x: event.clientX, y: event.clientY });
        setDraw((value) => `${value} L ${point.x} ${point.y}`);
      }}
      onPointerUp={() => {
        const captured = points.current;
        points.current = [];
        setDraw('');
        svgBridge.selectInside(captured);
      }}
    >
      {draw && (
        <svg className="pointer-events-none absolute inset-0 h-full w-full">
          <path d={draw} fill="rgba(255,122,26,0.12)" stroke="#FF7A1A" strokeWidth="1.5" />
        </svg>
      )}
    </div>,
    host,
  );
}
