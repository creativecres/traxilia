/**
 * Medición del SVG maestro para variantes, reserva y pruebas.
 * Trabaja sobre una copia montada fuera de pantalla o sobre el lienzo vivo.
 * No escribe en #svgcontent.
 */

const SVG_NS = 'http://www.w3.org/2000/svg';

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

export function mountSvg(markup: string): { svg: SVGSVGElement; cleanup: () => void } {
  const parsed = new DOMParser().parseFromString(markup, 'image/svg+xml');
  if (parsed.querySelector('parsererror') || parsed.documentElement.tagName.toLowerCase() !== 'svg') {
    throw new Error('El documento no es un SVG válido.');
  }
  const svg = document.importNode(parsed.documentElement, true) as unknown as SVGSVGElement;
  const host = document.createElement('div');
  host.setAttribute('data-brand-mount', 'true');
  host.style.cssText = 'position:fixed;left:-14000px;top:0;opacity:0;pointer-events:none;';
  host.appendChild(svg);
  document.body.appendChild(host);
  return { svg, cleanup: () => host.remove() };
}

export function serializeSvg(svg: SVGSVGElement): string {
  return new XMLSerializer().serializeToString(svg);
}

export function unionBoxes(boxes: Box[]): Box | null {
  if (boxes.length === 0) return null;
  const minX = Math.min(...boxes.map((box) => box.x));
  const minY = Math.min(...boxes.map((box) => box.y));
  const maxX = Math.max(...boxes.map((box) => box.x + box.width));
  const maxY = Math.max(...boxes.map((box) => box.y + box.height));
  return { x: minX, y: minY, width: Math.max(0, maxX - minX), height: Math.max(0, maxY - minY) };
}

export function graphicUserBox(el: SVGGraphicsElement, svg: SVGSVGElement): Box | null {
  try {
    const bbox = el.getBBox();
    if (!bbox || (!bbox.width && !bbox.height)) return null;
    const local = el.getCTM();
    const root = svg.getCTM();
    if (!local || !root) {
      return { x: bbox.x, y: bbox.y, width: bbox.width, height: bbox.height };
    }
    const matrix = root.inverse().multiply(local);
    const corners: [number, number][] = [
      [bbox.x, bbox.y],
      [bbox.x + bbox.width, bbox.y],
      [bbox.x, bbox.y + bbox.height],
      [bbox.x + bbox.width, bbox.y + bbox.height],
    ];
    const points = corners.map(([x, y]) => {
      const point = svg.createSVGPoint();
      point.x = x;
      point.y = y;
      return point.matrixTransform(matrix);
    });
    return unionBoxes(points.map((point) => ({ x: point.x, y: point.y, width: 0, height: 0 })));
  } catch {
    return null;
  }
}

export function outermostByPart(svg: SVGSVGElement, part: 'symbol' | 'wordmark'): SVGGraphicsElement[] {
  const all = [...svg.querySelectorAll(`[data-brand-part="${part}"]`)] as SVGGraphicsElement[];
  return all.filter((el) => !all.some((other) => other !== el && other.contains(el)));
}

export function artworkBox(svg: SVGSVGElement): Box | null {
  const nodes = [...svg.querySelectorAll('path,rect,circle,ellipse,line,polyline,polygon,text,image,use')] as SVGGraphicsElement[];
  return unionBoxes(nodes.map((node) => graphicUserBox(node, svg)).filter((box): box is Box => Boolean(box)));
}

export function partBox(svg: SVGSVGElement, part: 'symbol' | 'wordmark'): Box | null {
  return unionBoxes(outermostByPart(svg, part).map((node) => graphicUserBox(node, svg)).filter((box): box is Box => Boolean(box)));
}

export function svgSpan(svg: SVGSVGElement): { width: number; height: number } {
  const viewBox = svg.viewBox?.baseVal;
  if (viewBox && viewBox.width > 0 && viewBox.height > 0) {
    return { width: viewBox.width, height: viewBox.height };
  }
  const width = parseFloat(svg.getAttribute('width') || '0');
  const height = parseFloat(svg.getAttribute('height') || '0');
  if (width > 0 && height > 0) return { width, height };
  const art = artworkBox(svg);
  return { width: art?.width || 1, height: art?.height || 1 };
}

export function clearSpaceFrame(svg: SVGSVGElement, ratio: number): { art: Box; margin: number; outer: Box } | null {
  const symbol = partBox(svg, 'symbol');
  const art = symbol || artworkBox(svg);
  if (!art || art.height <= 0) return null;
  const margin = art.height * ratio;
  return {
    art,
    margin,
    outer: {
      x: art.x - margin,
      y: art.y - margin,
      width: art.width + margin * 2,
      height: art.height + margin * 2,
    },
  };
}

export function readPaint(el: Element, name: 'fill' | 'stroke' | 'stop-color'): string | null {
  const direct = el.getAttribute(name);
  if (direct) return direct.trim();
  const style = el.getAttribute('style') || '';
  const match = style.match(new RegExp(`(?:^|;)\\s*${name}\\s*:\\s*([^;]+)`, 'i'));
  return match?.[1]?.trim() || null;
}

export function readStrokeWidth(el: Element): number {
  const direct = el.getAttribute('stroke-width');
  if (direct) return parseFloat(direct) || 0;
  const style = el.getAttribute('style') || '';
  const match = style.match(/(?:^|;)\s*stroke-width\s*:\s*([^;]+)/i);
  return match ? parseFloat(match[1]) || 0 : 1;
}

export function elementScale(el: SVGGraphicsElement, svg: SVGSVGElement): number {
  try {
    const local = el.getCTM();
    const root = svg.getCTM();
    if (!local || !root) return 1;
    const matrix = root.inverse().multiply(local);
    return Math.max(0.001, Math.hypot(matrix.a, matrix.b));
  } catch {
    return 1;
  }
}

export function translateElement(el: SVGGraphicsElement, dx: number, dy: number): void {
  const previous = el.getAttribute('transform') || '';
  el.setAttribute('transform', `translate(${round(dx)} ${round(dy)})${previous ? ` ${previous}` : ''}`);
}

export function round(value: number): string {
  return String(Math.round(value * 100) / 100);
}

export function createSvgElement<K extends keyof SVGElementTagNameMap>(name: K): SVGElementTagNameMap[K] {
  return document.createElementNS(SVG_NS, name);
}
