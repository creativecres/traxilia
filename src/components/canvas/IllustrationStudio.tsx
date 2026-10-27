import React, { useEffect, useRef, useState } from 'react';
import Atrament from 'atrament';
import { svgBridge } from '../../core/svgEngine/svgCanvasBridge';
import {
  BRUSHES,
  BRUSH_PRESETS,
  buildBrush,
  rainbowStops,
  widthsFor,
  type BrushDrawing,
  type BrushId,
  type ScreenSample,
} from '../../core/illustration/brushes';
import { useIllustrationStore } from '../../core/illustration/illustrationStore';
import { finishToCursor, followCursor } from '../../core/illustration/stabilizer';
import { useDocumentStore } from '../../store/documentStore';

const SVG_NS = 'http://www.w3.org/2000/svg';
const PEN_ICON = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19l7-7 3 3-7 7-3-3z"/><path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"/><path d="M2 2l7.586 7.586"/></svg>`;

interface LivePoint {
  x: number;
  y: number;
  clientX: number;
  clientY: number;
  pressure: number;
  realPressure: boolean;
  time: number;
}

function readPressure(event: React.PointerEvent | PointerEvent): { value: number; real: boolean } {
  if (event.pointerType === 'pen') {
    const pressure = event.pressure > 0 ? event.pressure : 0.08;
    return { value: Math.min(1, pressure), real: true };
  }
  return { value: 0.5, real: false };
}

function layerSpace(): { node: SVGGraphicsElement; svg: SVGSVGElement } | null {
  const layer = svgBridge.getCanvas()?.getCurrentDrawing?.()?.getCurrentLayer?.() as SVGGraphicsElement | undefined;
  const svg = (layer?.ownerSVGElement || document.getElementById('svgcontent')) as SVGSVGElement | null;
  const node = layer || svg;
  if (!node || !svg) return null;
  return { node, svg };
}

function clientToLayer(clientX: number, clientY: number): { x: number; y: number } | null {
  const space = layerSpace();
  if (!space) return null;
  const ctm = space.node.getScreenCTM();
  if (!ctm) return null;
  const point = space.svg.createSVGPoint();
  point.x = clientX;
  point.y = clientY;
  const mapped = point.matrixTransform(ctm.inverse());
  if (!Number.isFinite(mapped.x) || !Number.isFinite(mapped.y)) return null;
  return { x: mapped.x, y: mapped.y };
}

function screenScale(): number {
  const space = layerSpace();
  const ctm = space?.node.getScreenCTM();
  if (!ctm) return 1;
  const scale = Math.hypot(ctm.a, ctm.b);
  return scale > 0.0001 ? scale : 1;
}

function shapeUnder(clientX: number, clientY: number): SVGElement | null {
  const surface = document.getElementById('illustration-surface');
  if (surface) surface.style.pointerEvents = 'none';
  const stack = document.elementsFromPoint(clientX, clientY);
  if (surface) surface.style.pointerEvents = '';
  const content = document.getElementById('svgcontent');
  const drawable = new Set(['path', 'rect', 'circle', 'ellipse', 'polygon', 'polyline', 'line', 'text']);
  for (const node of stack) {
    if (!(node instanceof SVGElement) || !content?.contains(node)) continue;
    const tag = node.tagName.toLowerCase();
    if (tag === 'g' && node.classList.contains('layer')) continue;
    if (!drawable.has(tag)) continue;
    return node;
  }
  return null;
}

function commitDrawing(brush: BrushId, drawing: BrushDrawing): void {
  const space = layerSpace();
  if (!space || drawing.paths.length === 0) return;
  const doc = space.svg.ownerDocument;
  const elements: SVGElement[] = [];
  let gradientId = '';
  if (drawing.gradient) {
    gradientId = `lcs-rainbow-${Date.now()}`;
    const gradient = doc.createElementNS(SVG_NS, 'linearGradient');
    gradient.setAttribute('id', gradientId);
    gradient.setAttribute('gradientUnits', 'userSpaceOnUse');
    gradient.setAttribute('x1', String(drawing.gradient.x1));
    gradient.setAttribute('y1', String(drawing.gradient.y1));
    gradient.setAttribute('x2', String(drawing.gradient.x2));
    gradient.setAttribute('y2', String(drawing.gradient.y2));
    rainbowStops().forEach((stop) => {
      const node = doc.createElementNS(SVG_NS, 'stop');
      node.setAttribute('offset', stop.offset);
      node.setAttribute('stop-color', stop.color);
      gradient.appendChild(node);
    });
    elements.push(gradient);
  }
  const host = drawing.paths.length === 1 && !drawing.gradient
    ? null
    : doc.createElementNS(SVG_NS, 'g');
  drawing.paths.forEach((path, index) => {
    const node = doc.createElementNS(SVG_NS, 'path');
    node.setAttribute('d', path.d);
    node.setAttribute('fill', drawing.gradient ? `url(#${gradientId})` : path.fill);
    node.setAttribute('stroke', path.stroke);
    node.setAttribute('stroke-width', String(path.strokeWidth));
    node.setAttribute('stroke-linecap', 'round');
    node.setAttribute('stroke-linejoin', 'round');
    node.setAttribute('opacity', String(path.opacity));
    if (host) host.appendChild(node);
    else {
      node.setAttribute('id', `ink-${Date.now()}-${index}`);
      node.setAttribute('data-lcs-brush', brush);
      elements.push(node);
    }
  });
  if (host) {
    host.setAttribute('id', `ink-${Date.now()}`);
    host.setAttribute('data-lcs-brush', brush);
    elements.push(host);
  }
  svgBridge.insertIllustration(elements);
}

export const IllustrationStudio: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const atramentRef = useRef<Atrament | null>(null);
  const pens = useRef(new Set<number>());
  const stroke = useRef<{
    pointerId: number;
    points: LivePoint[];
    prevX: number;
    prevY: number;
    brushX: number;
    brushY: number;
    cursorX: number;
    cursorY: number;
  } | null>(null);
  const [box, setBox] = useState({ left: 0, top: 0, width: 0, height: 0 });
  const [preview, setPreview] = useState<BrushDrawing | null>(null);
  const [eraserPreview, setEraserPreview] = useState<{ x: number; y: number }[]>([]);
  const active = useIllustrationStore((state) => state.active);
  const brush = useIllustrationStore((state) => state.brush);
  const action = useIllustrationStore((state) => state.action);
  const weight = useIllustrationStore((state) => state.weight);
  const angle = useIllustrationStore((state) => state.angle);
  const smoothing = useIllustrationStore((state) => state.smoothing);
  const delay = useIllustrationStore((state) => state.delay);
  const finishLine = useIllustrationStore((state) => state.finishLine);
  const opacity = useIllustrationStore((state) => state.opacity);
  const color = useIllustrationStore((state) => state.color);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ink = new Atrament(canvas, { width: 32, height: 32, color: 'transparent' });
    ink.mode = 'disabled';
    ink.recordStrokes = true;
    ink.adaptiveStroke = true;
    atramentRef.current = ink;
    return () => {
      ink.destroy();
      atramentRef.current = null;
    };
  }, []);

  useEffect(() => {
    const ink = atramentRef.current;
    if (!ink) return;
    ink.weight = weight;
    ink.smoothing = smoothing;
    ink.adaptiveStroke = true;
    ink.pressureLow = brush === 'ink' ? 0.08 : 0.2;
    ink.pressureHigh = brush === 'ink' ? 2.4 : 1.8;
  }, [weight, smoothing, brush]);

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const target = event.target as Element | null;
      if (target?.closest?.('#tool_illustrate')) {
        useIllustrationStore.getState().toggle();
        return;
      }
      if (target?.closest?.('#illustration-bar')) return;
      useIllustrationStore.getState().setActive(false);
    };
    let rail: HTMLElement | null = null;
    const attach = () => {
      const next = document.getElementById('tools_left');
      if (!next) return false;
      if (!document.getElementById('tool_illustrate')) {
        const button = document.createElement('button');
        button.id = 'tool_illustrate';
        button.type = 'button';
        button.title = 'Ilustrar (N)';
        button.setAttribute('aria-label', 'Ilustrar');
        button.innerHTML = PEN_ICON;
        next.appendChild(button);
      }
      if (rail !== next) {
        rail?.removeEventListener('click', onClick, true);
        next.addEventListener('click', onClick, true);
        rail = next;
      }
      return true;
    };
    const timer = window.setInterval(() => {
      if (attach()) window.clearInterval(timer);
    }, 200);
    attach();
    return () => {
      window.clearInterval(timer);
      rail?.removeEventListener('click', onClick, true);
      document.getElementById('tool_illustrate')?.remove();
    };
  }, []);

  useEffect(() => {
    const button = document.getElementById('tool_illustrate');
    button?.classList.toggle('is-active', active);
    button?.setAttribute('aria-pressed', active ? 'true' : 'false');
    if (active) {
      useDocumentStore.getState().setActiveTool('illustrate');
      svgBridge.setTool('select');
    } else if (useDocumentStore.getState().activeTool === 'illustrate') {
      useDocumentStore.getState().setActiveTool('select');
    }
  }, [active]);

  useEffect(() => {
    if (!active) return undefined;
    const measure = () => {
      const host = document.getElementById('svgedit-host-container');
      const work = document.getElementById('workarea');
      if (!host || !work) return;
      const hostBox = host.getBoundingClientRect();
      const workBox = work.getBoundingClientRect();
      setBox({
        left: workBox.left - hostBox.left,
        top: workBox.top - hostBox.top,
        width: workBox.width,
        height: workBox.height,
      });
    };
    measure();
    const work = document.getElementById('workarea');
    work?.addEventListener('scroll', measure, { passive: true });
    window.addEventListener('resize', measure);
    const observer = new ResizeObserver(measure);
    if (work) observer.observe(work);
    return () => {
      work?.removeEventListener('scroll', measure);
      window.removeEventListener('resize', measure);
      observer.disconnect();
    };
  }, [active]);

  const previewOf = (points: LivePoint[]): BrushDrawing => {
    const samples: ScreenSample[] = points.map((point) => ({
      x: point.x,
      y: point.y,
      pressure: point.pressure,
      realPressure: point.realPressure,
      time: point.time,
    }));
    const widths = widthsFor(samples, weight, brush, angle);
    return buildBrush(
      brush,
      points.map((point, index) => ({ x: point.x, y: point.y, w: widths[index] })),
      color,
      opacity,
    );
  };

  const finishStroke = (points: LivePoint[]) => {
    const { brush: brushId, weight: size, angle: nib, color: inkColor, opacity: inkOpacity } = useIllustrationStore.getState();
    const scale = screenScale();
    const samples: ScreenSample[] = points.map((point) => ({
      x: point.x,
      y: point.y,
      pressure: point.pressure,
      realPressure: point.realPressure,
      time: point.time,
    }));
    const widths = widthsFor(samples, size, brushId, nib);
    const inkPoints = points.map((point, index) => {
      const mapped = clientToLayer(point.clientX, point.clientY);
      return mapped ? { x: mapped.x, y: mapped.y, w: widths[index] / scale } : null;
    }).filter((point): point is { x: number; y: number; w: number } => !!point);
    commitDrawing(brushId, buildBrush(brushId, inkPoints, inkColor, inkOpacity));
  };

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!event.isPrimary || event.button > 0) return;
    if (event.pointerType === 'pen') pens.current.add(event.pointerId);
    if (event.pointerType === 'touch' && pens.current.size > 0) {
      event.preventDefault();
      return;
    }
    event.preventDefault();
    if (action === 'fill') {
      const shape = shapeUnder(event.clientX, event.clientY);
      if (!shape) return;
      svgBridge.selectOnly([shape], true);
      svgBridge.setFill(useIllustrationStore.getState().color);
      return;
    }
    const rect = event.currentTarget.getBoundingClientRect();
    const localX = event.clientX - rect.left;
    const localY = event.clientY - rect.top;
    const pressure = readPressure(event);
    const point: LivePoint = {
      x: localX,
      y: localY,
      clientX: event.clientX,
      clientY: event.clientY,
      pressure: pressure.value,
      realPressure: pressure.real,
      time: performance.now(),
    };
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      /* Un evento sintético no siempre acepta la captura. */
    }
    if (action === 'erase') {
      stroke.current = {
        pointerId: event.pointerId,
        points: [point],
        prevX: localX,
        prevY: localY,
        brushX: localX,
        brushY: localY,
        cursorX: localX,
        cursorY: localY,
      };
      setEraserPreview([{ x: localX, y: localY }]);
      return;
    }
    const ink = atramentRef.current;
    ink?.beginStroke(localX, localY);
    stroke.current = {
      pointerId: event.pointerId,
      points: [point],
      prevX: localX,
      prevY: localY,
      brushX: localX,
      brushY: localY,
      cursorX: localX,
      cursorY: localY,
    };
    setPreview(previewOf([point]));
  };

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const current = stroke.current;
    if (!current || current.pointerId !== event.pointerId) return;
    if (event.pointerType === 'touch' && pens.current.size > 0 && !pens.current.has(event.pointerId)) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const coalesced = event.nativeEvent.getCoalescedEvents?.() ?? [];
    const locals = coalesced.length > 0 ? coalesced : [event.nativeEvent];
    locals.forEach((native) => {
      const localX = native.clientX - rect.left;
      const localY = native.clientY - rect.top;
      const prev = current.points[current.points.length - 1];
      if (prev && Math.hypot(localX - prev.x, localY - prev.y) < 0.4) return;
      const pressure = readPressure(native);
      let x = localX;
      let y = localY;
      if (action === 'draw') {
        const smoothed = atramentRef.current?.draw(localX, localY, current.prevX, current.prevY, pressure.value);
        if (smoothed) {
          x = smoothed.x;
          y = smoothed.y;
        }
        current.prevX = x;
        current.prevY = y;
        current.cursorX = x;
        current.cursorY = y;
        const lagged = followCursor(current.brushX, current.brushY, x, y, useIllustrationStore.getState().delay);
        x = lagged.x;
        y = lagged.y;
        current.brushX = x;
        current.brushY = y;
      }
      current.points.push({
        x,
        y,
        clientX: rect.left + x,
        clientY: rect.top + y,
        pressure: pressure.value,
        realPressure: pressure.real,
        time: performance.now(),
      });
    });
    if (action === 'erase') {
      setEraserPreview(current.points.map((point) => ({ x: point.x, y: point.y })));
    } else {
      setPreview(previewOf(current.points));
    }
  };

  const onPointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    pens.current.delete(event.pointerId);
    const current = stroke.current;
    if (!current || current.pointerId !== event.pointerId) return;
    stroke.current = null;
    const ink = atramentRef.current;
    if (action === 'draw') {
      ink?.endStroke(current.prevX, current.prevY);
      ink?.clear();
      const { delay: lag, finishLine: catchUp } = useIllustrationStore.getState();
      const short = Math.hypot(current.cursorX - current.brushX, current.cursorY - current.brushY);
      if (lag > 0 && catchUp && short > 1.5) {
        const rect = event.currentTarget.getBoundingClientRect();
        const last = current.points[current.points.length - 1];
        finishToCursor(current.brushX, current.brushY, current.cursorX, current.cursorY).forEach((step) => {
          current.points.push({
            ...last,
            x: step.x,
            y: step.y,
            clientX: rect.left + step.x,
            clientY: rect.top + step.y,
            time: performance.now(),
          });
        });
      }
    }
    setPreview(null);
    setEraserPreview([]);
    if (current.points.length === 0) return;
    if (action === 'erase') {
      const mapped = current.points
        .map((point) => clientToLayer(point.clientX, point.clientY))
        .filter((point): point is { x: number; y: number } => !!point);
      if (mapped.length === 1) mapped.push({ x: mapped[0].x + 0.4, y: mapped[0].y });
      const radius = Math.min(200, Math.max(0.5, weight / screenScale()));
      void svgBridge.eraser(mapped, radius, 'layer');
      return;
    }
    finishStroke(current.points);
  };

  return (
    <>
      <canvas ref={canvasRef} className="pointer-events-none absolute h-8 w-8 opacity-0" aria-hidden="true" />
      {active && box.width > 0 && (
        <div
          id="illustration-surface"
          className="absolute z-40 touch-none"
          style={{
            left: box.left,
            top: box.top,
            width: box.width,
            height: box.height,
            cursor: action === 'erase' ? 'cell' : action === 'fill' ? 'copy' : 'crosshair',
          }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onContextMenu={(event) => event.preventDefault()}
        >
          <svg className="pointer-events-none absolute inset-0 h-full w-full">
            {preview?.gradient && (
              <defs>
                <linearGradient
                  id="illustration-live-rainbow"
                  gradientUnits="userSpaceOnUse"
                  x1={preview.gradient.x1}
                  y1={preview.gradient.y1}
                  x2={preview.gradient.x2}
                  y2={preview.gradient.y2}
                >
                  {rainbowStops().map((stop) => (
                    <stop key={stop.offset} offset={stop.offset} stopColor={stop.color} />
                  ))}
                </linearGradient>
              </defs>
            )}
            {preview?.paths.map((path, index) => (
              <path
                key={index}
                d={path.d}
                fill={path.fill}
                stroke={path.stroke}
                strokeWidth={path.strokeWidth}
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity={path.opacity}
              />
            ))}
            {eraserPreview.length > 1 && (
              <polyline
                points={eraserPreview.map((point) => `${point.x},${point.y}`).join(' ')}
                fill="none"
                stroke="#fb7185"
                strokeWidth={Math.max(8, weight)}
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity="0.45"
              />
            )}
          </svg>
        </div>
      )}
      {active && (
        <div
          id="illustration-bar"
          className="absolute z-[45] flex max-w-[calc(100%-1rem)] flex-wrap items-center gap-2 border border-studio-line bg-studio-panel text-studio-text shadow-lg max-[1023px]:inset-x-0 max-[1023px]:bottom-[calc(68px+env(safe-area-inset-bottom))] max-[1023px]:max-w-none max-[1023px]:rounded-t-2xl max-[1023px]:border-b-0 max-[1023px]:px-3 max-[1023px]:py-3 min-[1024px]:bottom-4 min-[1024px]:left-1/2 min-[1024px]:-translate-x-1/2 min-[1024px]:rounded-2xl min-[1024px]:px-3 min-[1024px]:py-2"
        >
          <div className="flex items-center gap-1">
            {([
              ['draw', 'Trazar'],
              ['erase', 'Goma'],
              ['fill', 'Relleno'],
            ] as const).map(([id, label]) => (
              <button
                key={id}
                id={`illustration-${id}`}
                type="button"
                aria-pressed={action === id}
                onClick={() => useIllustrationStore.getState().setAction(id)}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold ${action === id ? 'bg-cyan-700 text-white' : 'bg-studio-input text-studio-text'}`}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1">
            {BRUSH_PRESETS.map((preset) => (
              <button
                key={preset.id}
                id={`illustration-preset-${preset.id}`}
                type="button"
                onClick={() => useIllustrationStore.getState().applyPreset(preset.brush, preset.weight, preset.angle)}
                className={`rounded-lg px-2 py-1.5 text-xs font-semibold ${brush === preset.brush && weight === preset.weight ? 'bg-cyan-700 text-white' : 'bg-studio-input text-studio-text'}`}
              >
                {preset.label}
              </button>
            ))}
          </div>
          <label className="flex items-center gap-1.5 text-xs font-semibold">
            Pincel
            <select
              id="illustration-brush"
              value={brush}
              onChange={(event) => useIllustrationStore.getState().setBrush(event.target.value as BrushId)}
              className="rounded-lg border border-studio-line bg-studio-input px-2 py-1.5 text-xs font-semibold text-studio-text"
            >
              {BRUSHES.map((item) => (
                <option key={item.id} value={item.id}>{item.label}</option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-1.5 text-xs font-semibold">
            Grosor
            <input
              id="illustration-weight"
              type="range"
              min={1}
              max={64}
              value={weight}
              onChange={(event) => useIllustrationStore.getState().setWeight(Number(event.target.value))}
            />
          </label>
          {brush === 'calligraphy' && (
            <label className="flex items-center gap-1.5 text-xs font-semibold">
              Ángulo
              <input
                id="illustration-angle"
                type="range"
                min={0}
                max={180}
                value={angle}
                onChange={(event) => useIllustrationStore.getState().setAngle(Number(event.target.value))}
              />
            </label>
          )}
          <label className="flex items-center gap-1.5 text-xs font-semibold">
            Suavizado
            <input
              id="illustration-smoothing"
              type="range"
              min={0}
              max={95}
              value={Math.round(smoothing * 100)}
              onChange={(event) => useIllustrationStore.getState().setSmoothing(Number(event.target.value) / 100)}
            />
          </label>
          <label className="flex items-center gap-1.5 text-xs font-semibold">
            Retraso
            <input
              id="illustration-delay"
              type="range"
              min={0}
              max={100}
              value={Math.round(delay * 100)}
              onChange={(event) => useIllustrationStore.getState().setDelay(Number(event.target.value) / 100)}
            />
          </label>
          <label className="flex items-center gap-1.5 text-xs font-semibold">
            <input
              id="illustration-finish"
              type="checkbox"
              checked={finishLine}
              onChange={(event) => useIllustrationStore.getState().setFinishLine(event.target.checked)}
            />
            Acabado
          </label>
          <label className="flex items-center gap-1.5 text-xs font-semibold">
            Opacidad
            <input
              id="illustration-opacity"
              type="range"
              min={5}
              max={100}
              value={Math.round(opacity * 100)}
              onChange={(event) => useIllustrationStore.getState().setOpacity(Number(event.target.value) / 100)}
            />
          </label>
          <label className="flex items-center gap-1.5 text-xs font-semibold">
            Color
            <input
              id="illustration-color"
              type="color"
              value={color}
              onChange={(event) => useIllustrationStore.getState().setColor(event.target.value)}
              className="h-8 w-8 cursor-pointer rounded border border-studio-line bg-studio-input"
            />
          </label>
        </div>
      )}
    </>
  );
};
