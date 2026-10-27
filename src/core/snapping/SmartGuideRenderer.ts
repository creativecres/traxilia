import type { SmartGuideMark, SmartGuidePoint } from './SmartGuideEngine';
import type { GuideRecord } from './types';

const SVG_NS = 'http://www.w3.org/2000/svg';

/**
 * Dibuja las marcas en el overlay del workspace.
 * No toca #svgcontent, Layers ni UndoMgr.
 */
export class SmartGuideRenderer {
  private svg: SVGSVGElement | null = null;
  private origin = { left: 0, top: 0 };
  private size = { width: 0, height: 0 };
  private scale = { x: 1, y: 1, originX: 0, originY: 0 };

  attach(svg: SVGSVGElement): void {
    this.svg = svg;
    this.remeasure();
    this.clear();
  }

  detach(): void {
    this.clear();
    this.svg = null;
  }

  remeasure(): void {
    if (!this.svg) return;
    const rect = this.svg.getBoundingClientRect();
    this.origin = { left: rect.left, top: rect.top };
    this.size = { width: rect.width, height: rect.height };
  }

  setScale(scale: { x: number; y: number; originX: number; originY: number }): void {
    this.scale = scale;
  }

  show(marks: SmartGuideMark[], points: SmartGuidePoint[] = [], guides: GuideRecord[] = []): void {
    if (!this.svg) return;
    const nextMarks = marks.filter((mark) => mark.visible);
    const nextPoints = points.filter((point) => point.visible);
    const nextGuides = guides.filter((guide) => guide.visible && guide.enabled);

    // Manejar líneas (marcas de eje)
    const lines = [...this.svg.querySelectorAll<SVGLineElement>('line:not([data-type="guide"])')];
    while (lines.length > nextMarks.length) {
      lines.pop()?.remove();
    }
    nextMarks.forEach((mark, index) => {
      const line = lines[index] ?? this.createLine();
      const local = mark.orientation === 'vertical'
        ? mark.positionCssPx - this.origin.left
        : mark.positionCssPx - this.origin.top;
      if (mark.orientation === 'vertical') {
        line.setAttribute('x1', String(local));
        line.setAttribute('x2', String(local));
        line.setAttribute('y1', '0');
        line.setAttribute('y2', String(this.size.height));
      } else {
        line.setAttribute('x1', '0');
        line.setAttribute('x2', String(this.size.width));
        line.setAttribute('y1', String(local));
        line.setAttribute('y2', String(local));
      }
      line.dataset.orientation = mark.orientation;
      line.dataset.target = String(mark.target);
      line.dataset.candidateId = mark.candidateId;
      line.dataset.distance = String(mark.distanceCssPx);
      line.dataset.snapped = mark.snapped ? 'true' : 'false';
    });

    // Manejar puntos (marcadores geométricos)
    const circles = [...this.svg.querySelectorAll<SVGCircleElement>('circle')];
    while (circles.length > nextPoints.length) {
      circles.pop()?.remove();
    }
    nextPoints.forEach((point, index) => {
      const circle = circles[index] ?? this.createCircle();
      const localX = point.x - this.origin.left;
      const localY = point.y - this.origin.top;
      circle.setAttribute('cx', String(localX));
      circle.setAttribute('cy', String(localY));
      circle.setAttribute('r', '4');
      circle.dataset.kind = point.kind;
      circle.dataset.candidateId = point.candidateId;
    });

    // Manejar guías de documento
    const guideLines = [...this.svg.querySelectorAll<SVGLineElement>('line[data-type="guide"]')];
    while (guideLines.length > nextGuides.length) {
      guideLines.pop()?.remove();
    }
    nextGuides.forEach((guide, index) => {
      const line = guideLines[index] ?? this.createGuideLine();
      const local = guide.orientation === 'vertical'
        ? guide.position * this.scale.x + this.scale.originX - this.origin.left
        : guide.position * this.scale.y + this.scale.originY - this.origin.top;
      if (guide.orientation === 'vertical') {
        line.setAttribute('x1', String(local));
        line.setAttribute('x2', String(local));
        line.setAttribute('y1', '0');
        line.setAttribute('y2', String(this.size.height));
      } else {
        line.setAttribute('x1', '0');
        line.setAttribute('x2', String(this.size.width));
        line.setAttribute('y1', String(local));
        line.setAttribute('y2', String(local));
      }
      line.dataset.type = 'guide';
      line.dataset.orientation = guide.orientation;
      line.dataset.guideId = guide.id;
    });
  }

  clear(): void {
    if (!this.svg) return;
    this.svg.replaceChildren();
  }

  private createLine(): SVGLineElement {
    const line = document.createElementNS(SVG_NS, 'line');
    line.setAttribute('stroke', '#22d3ee');
    line.setAttribute('stroke-width', '1');
    line.setAttribute('vector-effect', 'non-scaling-stroke');
    line.setAttribute('pointer-events', 'none');
    this.svg?.append(line);
    return line;
  }

  private createCircle(): SVGCircleElement {
    const circle = document.createElementNS(SVG_NS, 'circle');
    circle.setAttribute('fill', '#f472b6');
    circle.setAttribute('stroke', '#be185d');
    circle.setAttribute('stroke-width', '1');
    circle.setAttribute('vector-effect', 'non-scaling-stroke');
    circle.setAttribute('pointer-events', 'none');
    this.svg?.append(circle);
    return circle;
  }

  private createGuideLine(): SVGLineElement {
    const line = document.createElementNS(SVG_NS, 'line');
    line.setAttribute('stroke', '#a855f7');
    line.setAttribute('stroke-width', '1');
    line.setAttribute('stroke-dasharray', '4,4');
    line.setAttribute('vector-effect', 'non-scaling-stroke');
    line.setAttribute('pointer-events', 'none');
    this.svg?.append(line);
    return line;
  }
}

export const smartGuideRenderer = new SmartGuideRenderer();
