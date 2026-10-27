/**
 * Pinceles que mueven el borde, y el dibujo inteligente que reconoce la figura.
 */

import { parsePathModel } from './joinSplitOps.ts';
import { ellipseToPathData, rectToPathData } from './svgGeometryResolve.ts';

interface Point {
  x: number;
  y: number;
}

export type DeformMode = 'smudge' | 'twirl' | 'attract' | 'repel' | 'roughen';

function fmt(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  return Object.is(rounded, -0) ? '0' : String(rounded);
}

function sample(d: string): { rings: Point[][]; closed: boolean[] } | null {
  const model = parsePathModel(d);
  if (!model) return null;
  const rings: Point[][] = [];
  const closed: boolean[] = [];
  for (const sub of model.subpaths) {
    const points: Point[] = [];
    let cx = 0;
    let cy = 0;
    const push = (x: number, y: number) => {
      const prev = points[points.length - 1];
      if (!prev || Math.hypot(x - prev.x, y - prev.y) >= 1.2) points.push({ x, y });
      cx = x;
      cy = y;
    };
    for (const command of sub.commands) {
      if (command.op === 'M') {
        cx = command.x;
        cy = command.y;
        push(cx, cy);
      } else if (command.op === 'C' || command.op === 'S' || command.op === 'Q') {
        const p0x = cx;
        const p0y = cy;
        const p1x = command.x1 || cx;
        const p1y = command.y1 || cy;
        const p2x = command.op === 'Q' ? p1x : (command.x2 || command.x);
        const p2y = command.op === 'Q' ? p1y : (command.y2 || command.y);
        for (let step = 1; step <= 6; step += 1) {
          const t = step / 6;
          const u = 1 - t;
          if (command.op === 'Q') push(u * u * p0x + 2 * u * t * p1x + t * t * command.x, u * u * p0y + 2 * u * t * p1y + t * t * command.y);
          else push(
            u * u * u * p0x + 3 * u * u * t * p1x + 3 * u * t * t * p2x + t * t * t * command.x,
            u * u * u * p0y + 3 * u * u * t * p1y + 3 * u * t * t * p2y + t * t * t * command.y,
          );
        }
      } else if (command.op !== 'Z') {
        const x = command.op === 'V' ? cx : command.x;
        const y = command.op === 'H' ? cy : command.y;
        push(x, y);
      }
    }
    if (points.length >= 2) {
      const end = points[points.length - 1];
      const shut = sub.closed || (Math.hypot(end.x - points[0].x, end.y - points[0].y) < 1.5 && points.length > 2);
      rings.push(points);
      closed.push(shut);
    }
  }
  return rings.length > 0 ? { rings, closed } : null;
}

function toPath(rings: Point[][], closed: boolean[]): string {
  return rings.map((ring, index) => {
    const body = `M ${ring.map((point) => `${fmt(point.x)} ${fmt(point.y)}`).join(' L ')}`;
    return closed[index] ? `${body} Z` : body;
  }).join(' ');
}

function falloff(distance: number, radius: number): number {
  if (distance >= radius) return 0;
  const t = 1 - distance / radius;
  return t * t;
}

export function deformPathData(
  d: string,
  mode: DeformMode,
  cx: number,
  cy: number,
  radius: number,
  dx: number,
  dy: number,
): string | null {
  const sampled = sample(d);
  if (!sampled) return null;
  const reach = Math.max(8, radius);
  sampled.rings.forEach((ring) => {
    ring.forEach((point, index) => {
      const dist = Math.hypot(point.x - cx, point.y - cy);
      const weight = falloff(dist, reach);
      if (weight <= 0) return;
      if (mode === 'smudge') {
        point.x += dx * weight;
        point.y += dy * weight;
      } else if (mode === 'twirl') {
        const angle = Math.hypot(dx, dy) * 0.03 * weight;
        const ox = point.x - cx;
        const oy = point.y - cy;
        point.x = cx + ox * Math.cos(angle) - oy * Math.sin(angle);
        point.y = cy + ox * Math.sin(angle) + oy * Math.cos(angle);
      } else if (mode === 'attract') {
        point.x += (cx - point.x) * 0.35 * weight;
        point.y += (cy - point.y) * 0.35 * weight;
      } else if (mode === 'repel') {
        const len = dist || 1;
        point.x += ((point.x - cx) / len) * reach * 0.35 * weight;
        point.y += ((point.y - cy) / len) * reach * 0.35 * weight;
      } else {
        const nx = point.y - cy;
        const ny = cx - point.x;
        const len = Math.hypot(nx, ny) || 1;
        const jitter = Math.sin(index * 2.4) * reach * 0.22 * weight;
        point.x += (nx / len) * jitter;
        point.y += (ny / len) * jitter;
      }
    });
  });
  const path = toPath(sampled.rings, sampled.closed);
  return path && !/NaN|Infinity/.test(path) ? path : null;
}

/** Cinta del trazo con un ancho fijo en ángulo, como una pluma ancha. */
export function calligraphyPath(d: string, width: number, angle = 35): string | null {
  const sampled = sample(d);
  if (!sampled) return null;
  const parts: string[] = [];
  const ox = Math.cos((angle * Math.PI) / 180) * width * 0.5;
  const oy = Math.sin((angle * Math.PI) / 180) * width * 0.5;
  sampled.rings.forEach((ring, index) => {
    if (sampled.closed[index] || ring.length < 2) return;
    const forth = ring.map((point) => `${fmt(point.x + ox)} ${fmt(point.y + oy)}`);
    const back = [...ring].reverse().map((point) => `${fmt(point.x - ox)} ${fmt(point.y - oy)}`);
    parts.push(`M ${forth.join(' L ')} L ${back.join(' L ')} Z`);
  });
  return parts.length > 0 ? parts.join(' ') : null;
}

/** Convierte un trazo casi recto, redondo o cuadrado en esa figura. */
export function recognizePath(d: string): string | null {
  const sampled = sample(d);
  if (!sampled || sampled.rings.length === 0) return null;
  const points = sampled.rings[0];
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  points.forEach((point) => {
    minX = Math.min(minX, point.x);
    minY = Math.min(minY, point.y);
    maxX = Math.max(maxX, point.x);
    maxY = Math.max(maxY, point.y);
  });
  const w = maxX - minX;
  const h = maxY - minY;
  if (w < 4 && h < 4) return null;
  const closed = sampled.closed[0];
  if (!closed && (h < w * 0.14 || w < h * 0.14)) {
    const start = points[0];
    const end = points[points.length - 1];
    return `M ${fmt(start.x)} ${fmt(start.y)} L ${fmt(end.x)} ${fmt(end.y)}`;
  }
  if (!closed) return null;
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  const radii = points.map((point) => Math.hypot(point.x - cx, point.y - cy));
  const mean = radii.reduce((sum, value) => sum + value, 0) / radii.length;
  const deviation = radii.reduce((sum, value) => sum + Math.abs(value - mean), 0) / radii.length;
  if (mean > 4 && deviation / mean < 0.18) return ellipseToPathData(cx, cy, Math.max(1, w / 2), Math.max(1, h / 2));
  const diag = Math.hypot(w, h) || 1;
  const onEdge = points.filter((point) => {
    const edge = Math.min(point.x - minX, maxX - point.x, point.y - minY, maxY - point.y);
    return edge < diag * 0.08;
  }).length / points.length;
  if (onEdge > 0.72) return rectToPathData(minX, minY, Math.max(1, w), Math.max(1, h));
  return null;
}
