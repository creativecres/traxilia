/**
 * Contorno al estilo de un logo: cada paso sigue el borde, no escala desde el centro.
 * Por fuera crece el contorno exterior y encoge los huecos. Por dentro, al revés.
 */

import { parsePathModel } from './joinSplitOps.ts';

interface Point {
  x: number;
  y: number;
}

function fmt(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  return Object.is(rounded, -0) ? '0' : String(rounded);
}

function sample(d: string): Point[][] | null {
  const model = parsePathModel(d);
  if (!model) return null;
  const rings: Point[][] = [];
  for (const sub of model.subpaths) {
    const points: Point[] = [];
    let cx = 0;
    let cy = 0;
    let sx = 0;
    let sy = 0;
    const push = (x: number, y: number) => {
      const prev = points[points.length - 1];
      if (!prev || Math.hypot(x - prev.x, y - prev.y) >= 0.4) points.push({ x, y });
      cx = x;
      cy = y;
    };
    for (const command of sub.commands) {
      if (command.op === 'M') {
        cx = command.x;
        cy = command.y;
        sx = cx;
        sy = cy;
        push(cx, cy);
      } else if (command.op === 'L' || command.op === 'T' || command.op === 'H' || command.op === 'V') {
        const x = command.op === 'V' ? cx : command.x;
        const y = command.op === 'H' ? cy : command.y;
        push(x, y);
      } else if (command.op === 'Q') {
        const p0x = cx;
        const p0y = cy;
        const p1x = command.x1 || cx;
        const p1y = command.y1 || cy;
        const p2x = command.x;
        const p2y = command.y;
        for (let step = 1; step <= 8; step += 1) {
          const t = step / 8;
          const u = 1 - t;
          push(u * u * p0x + 2 * u * t * p1x + t * t * p2x, u * u * p0y + 2 * u * t * p1y + t * t * p2y);
        }
      } else if (command.op === 'C' || command.op === 'S') {
        const p0 = { x: cx, y: cy };
        const p3 = { x: command.x, y: command.y };
        const p1 = { x: command.x1 || cx, y: command.y1 || cy };
        const p2 = { x: command.x2 || command.x, y: command.y2 || command.y };
        for (let step = 1; step <= 8; step += 1) {
          const t = step / 8;
          const u = 1 - t;
          push(
            u * u * u * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t * t * t * p3.x,
            u * u * u * p0.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t * t * t * p3.y,
          );
        }
      } else if (command.op === 'A') {
        push(command.x, command.y);
      } else if (command.op === 'Z') {
        push(sx, sy);
      }
    }
    if (points.length >= 4) rings.push(points);
  }
  return rings.length > 0 ? rings : null;
}

function area(points: Point[]): number {
  let sum = 0;
  for (let i = 0; i < points.length; i += 1) {
    const next = points[(i + 1) % points.length];
    sum += points[i].x * next.y - next.x * points[i].y;
  }
  return Math.abs(sum) / 2;
}

function center(points: Point[]): Point {
  let x = 0;
  let y = 0;
  points.forEach((point) => { x += point.x; y += point.y; });
  return { x: x / points.length, y: y / points.length };
}

function contains(ring: Point[], point: Point): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i, i += 1) {
    const pi = ring[i];
    const pj = ring[j];
    const cross = ((pi.y > point.y) !== (pj.y > point.y))
      && (point.x < ((pj.x - pi.x) * (point.y - pi.y)) / ((pj.y - pi.y) || 1e-9) + pi.x);
    if (cross) inside = !inside;
  }
  return inside;
}

function offsetRing(points: Point[], delta: number): Point[] {
  const ring = points.length > 1 && Math.hypot(points[0].x - points[points.length - 1].x, points[0].y - points[points.length - 1].y) < 0.8
    ? points.slice(0, -1)
    : points;
  const count = ring.length;
  const lines = ring.map((point, index) => {
    const next = ring[(index + 1) % count];
    const dx = next.x - point.x;
    const dy = next.y - point.y;
    const length = Math.hypot(dx, dy) || 1;
    const nx = -dy / length;
    const ny = dx / length;
    return {
      x: point.x + nx * delta,
      y: point.y + ny * delta,
      dx: dx / length,
      dy: dy / length,
    };
  });
  return lines.map((line, index) => {
    const other = lines[(index + 1) % count];
    const det = line.dx * other.dy - line.dy * other.dx;
    if (Math.abs(det) < 1e-6) return { x: line.x, y: line.y };
    const t = ((other.x - line.x) * other.dy - (other.y - line.y) * other.dx) / det;
    const limited = Math.max(-80, Math.min(80, t));
    return { x: line.x + line.dx * limited, y: line.y + line.dy * limited };
  });
}

function toPath(rings: Point[][]): string {
  return rings
    .filter((ring) => ring.length >= 3)
    .map((ring) => `M ${ring.map((point) => `${fmt(point.x)} ${fmt(point.y)}`).join(' L ')} Z`)
    .join(' ');
}

/** distance positivo agranda la figura. Negativo la encoge. */
export function offsetPathData(d: string, distance: number): string | null {
  if (!Number.isFinite(distance) || Math.abs(distance) < 0.2) return d;
  const rings = sample(d);
  if (!rings) return null;
  const outward = distance > 0;
  const amount = Math.abs(distance);
  const sized = rings.map((ring) => ({ ring, area: area(ring), center: center(ring) }));
  const result = sized.map((item, index) => {
    const hole = sized.some((other, otherIndex) => (
      otherIndex !== index && other.area > item.area * 1.15 && contains(other.ring, item.center)
    ));
    const grow = outward ? !hole : hole;
    const plus = offsetRing(item.ring, amount);
    const minus = offsetRing(item.ring, -amount);
    const grown = area(plus) >= area(minus) ? plus : minus;
    const shrunk = grown === plus ? minus : plus;
    return grow ? grown : shrunk;
  });
  const path = toPath(result);
  return path && !/NaN|Infinity/.test(path) ? path : null;
}

export function spiralPath(cx: number, cy: number, radius: number, turns = 3): string {
  const steps = Math.max(24, turns * 28);
  const points: string[] = [];
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const angle = t * turns * Math.PI * 2;
    const reach = Math.max(0.5, radius * t);
    points.push(`${fmt(cx + Math.cos(angle) * reach)} ${fmt(cy + Math.sin(angle) * reach)}`);
  }
  return `M ${points.join(' L ')}`;
}
