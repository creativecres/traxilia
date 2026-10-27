import { useEffect, useState } from 'react';
import { svgBridge } from '../../core/svgEngine/svgCanvasBridge';
import { clearSpaceFrame } from '../../core/brand/brandGeometry';
import { getBrandSystem, useBrandSystem } from '../../core/brand/brandSystem';
import { useDocumentStore } from '../../store/documentStore';

/**
 * Marco de reserva sobre el lienzo. No captura el ratón y no entra en el SVG.
 */
export function ClearSpaceGuide() {
  const visible = useDocumentStore((state) => state.showClearSpace);
  const brand = useBrandSystem();
  const [rect, setRect] = useState<{ x: number; y: number; width: number; height: number } | null>(null);

  useEffect(() => {
    if (!visible) return undefined;
    const update = () => {
      const svg = document.getElementById('svgcontent') as SVGSVGElement | null;
      const host = document.getElementById('studio-canvas-host');
      if (!svg || !host) {
        setRect(null);
        return;
      }
      const frame = clearSpaceFrame(svg, getBrandSystem().clearSpaceRatio);
      const ctm = svg.getScreenCTM();
      if (!frame || !ctm) {
        setRect(null);
        return;
      }
      const hostBox = host.getBoundingClientRect();
      const point = (x: number, y: number) => {
        const svgPoint = svg.createSVGPoint();
        svgPoint.x = x;
        svgPoint.y = y;
        const screen = svgPoint.matrixTransform(ctm);
        return { x: screen.x - hostBox.left, y: screen.y - hostBox.top };
      };
      const start = point(frame.outer.x, frame.outer.y);
      const end = point(frame.outer.x + frame.outer.width, frame.outer.y + frame.outer.height);
      setRect({ x: start.x, y: start.y, width: end.x - start.x, height: end.y - start.y });
    };
    update();
    const unsub = svgBridge.subscribe(update);
    const workarea = document.getElementById('workarea');
    workarea?.addEventListener('scroll', update);
    window.addEventListener('resize', update);
    return () => {
      unsub();
      workarea?.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [visible, brand.clearSpaceRatio]);

  if (!visible || !rect) return null;
  return (
    <div className="pointer-events-none absolute inset-0 z-20">
      <div
        className="absolute border-2 border-dashed border-amber-400/80"
        style={{ left: rect.x, top: rect.y, width: rect.width, height: rect.height }}
      />
    </div>
  );
}
