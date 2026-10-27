import { useEffect, useRef, useState, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent } from 'react';
import { createPortal } from 'react-dom';
import { CurveSession, type CurveFrame, type CurveKind } from '../../core/geometry/curveDraw';
import { svgBridge } from '../../core/svgEngine/svgCanvasBridge';
import { useDocumentStore } from '../../store/documentStore';

const KINDS: Record<string, CurveKind> = {
  'curve-freehand': 'freehand',
  'curve-line2': 'line2',
  'curve-bezier': 'bezier',
  'curve-pen': 'pen',
  'curve-bspline': 'bspline',
  'curve-polyline': 'polyline',
  'curve-curve3': 'curve3',
};

function publish(frame: CurveFrame, kind: CurveKind, session: { current: CurveSession | null }): void {
  if (frame.done) {
    if (frame.d) {
      svgBridge.showCurvePreview(frame.d, '');
      svgBridge.commitCurvePreview(frame.closed);
    } else {
      svgBridge.cancelCurvePreview();
    }
    session.current = new CurveSession(kind);
    return;
  }
  if (!frame.d && !frame.guides) {
    svgBridge.cancelCurvePreview();
    return;
  }
  svgBridge.showCurvePreview(frame.d, frame.guides);
}

function closeRadius(): number {
  const zoom = svgBridge.getZoom() || 1;
  return Math.max(14, 22 / zoom);
}

export function CurveGesture({ tool }: { tool: string }) {
  const kind = KINDS[tool];
  const session = useRef<CurveSession | null>(null);
  const lastDown = useRef(0);
  const lastPoint = useRef<{ x: number; y: number } | null>(null);
  const [closing, setClosing] = useState(false);

  useEffect(() => {
    if (!kind) return undefined;
    session.current = new CurveSession(kind);
    const onKey = (event: KeyboardEvent) => {
      if (!session.current) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        const drawing = session.current.hasDrawing();
        svgBridge.cancelCurvePreview();
        session.current = new CurveSession(kind);
        setClosing(false);
        if (!drawing) useDocumentStore.getState().setActiveTool('select');
      }
      if (event.key === 'Enter' && kind !== 'line2' && kind !== 'curve3') {
        event.preventDefault();
        publish(session.current.doubleClick(), kind, session);
        setClosing(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      const current = session.current;
      if (current?.hasDrawing()) {
        const frame = current.doubleClick();
        if (frame.done && frame.d) {
          svgBridge.showCurvePreview(frame.d, '');
          svgBridge.commitCurvePreview(frame.closed);
        }
      }
      svgBridge.cancelCurvePreview();
      session.current = null;
    };
  }, [kind]);

  if (!kind) return null;

  const at = (event: ReactPointerEvent<HTMLDivElement>) => svgBridge.clientToLayer(event.clientX, event.clientY);

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || !session.current) return;
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    const now = performance.now();
    const point = at(event);
    const nearLast = Boolean(point && lastPoint.current && Math.hypot(point.x - lastPoint.current.x, point.y - lastPoint.current.y) < 6);
    const repeated = event.detail > 1 || (nearLast && now - lastDown.current < 320);
    lastDown.current = now;
    if (point) lastPoint.current = point;
    if (repeated && kind !== 'line2' && kind !== 'curve3') {
      lastDown.current = 0;
      lastPoint.current = null;
      const frame = session.current.doubleClick();
      publish(frame, kind, session);
      setClosing(false);
      return;
    }
    if (!point) return;
    const frame = session.current.pointerDown(point, event.shiftKey || event.ctrlKey, event.altKey, closeRadius());
    publish(frame, kind, session);
    setClosing(frame.closing);
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!session.current) return;
    const point = at(event);
    if (!point) return;
    if (event.buttons === 0) {
      const hover = session.current.pointerMove(point, event.shiftKey || event.ctrlKey, event.altKey, closeRadius());
      publish(hover, kind, session);
      setClosing(hover.closing);
      return;
    }
    const frame = session.current.pointerMove(point, event.shiftKey || event.ctrlKey, event.altKey, closeRadius());
    publish(frame, kind, session);
    setClosing(frame.closing);
  };

  const onPointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || !session.current) return;
    const point = at(event);
    if (!point) return;
    const frame = session.current.pointerUp(point, event.shiftKey || event.ctrlKey);
    publish(frame, kind, session);
    setClosing(frame.closing);
  };

  const finish = (event: ReactMouseEvent<HTMLDivElement>) => {
    if (!session.current || kind === 'line2' || kind === 'curve3') return;
    event.preventDefault();
    event.stopPropagation();
    const frame = session.current.doubleClick();
    publish(frame, kind, session);
    setClosing(false);
  };

  const workarea = document.getElementById('workarea');
  if (!workarea) return null;

  return createPortal(
    <div
      id="curve-gesture"
      className={`absolute inset-0 z-10 ${closing ? 'cursor-pointer' : 'cursor-crosshair'}`}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onContextMenu={finish}
    />,
    workarea,
  );
}
