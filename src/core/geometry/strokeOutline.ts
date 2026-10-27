/**
 * Contornear trazo: un trazo abierto pasa a un relleno.
 * La punta redonda y la unión redonda son arcos del radio del trazo,
 * que es como se construye un ángulo de logotipo con grosor constante.
 */

import { parsePathModel } from './joinSplitOps.ts';

export interface OutlinePoint {
  x: number;
  y: number;
}

export type StrokeCap = 'butt' | 'round' | 'square';
export type StrokeJoin = 'miter' | 'round' | 'bevel';

function fmt(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  return Object.is(rounded, -0) ? '0' : String(rounded);
}

function add(a: OutlinePoint, b: OutlinePoint): OutlinePoint {
  return { x: a.x + b.x, y: a.y + b.y };
}

function mul(a: OutlinePoint, scale: number): OutlinePoint {
  return { x: a.x * scale, y: a.y * scale };
}

function dot(a: OutlinePoint, b: OutlinePoint): number {
  return a.x * b.x + a.y * b.y;
}

interface Segment {
  d: OutlinePoint;
  n: OutlinePoint;
}

function segmentsOf(points: OutlinePoint[]): Segment[] {
  const segments: Segment[] = [];
  for (let index = 0; index < points.length - 1; index += 1) {
    const vx = points[index + 1].x - points[index].x;
    const vy = points[index + 1].y - points[index].y;
    const length = Math.hypot(vx, vy);
    if (length < 0.05) continue;
    const d = { x: vx / length, y: vy / length };
    segments.push({ d, n: { x: -d.y, y: d.x } });
  }
  return segments;
}

function dedupe(points: OutlinePoint[]): OutlinePoint[] {
  const clean: OutlinePoint[] = [];
  for (const point of points) {
    const previous = clean[clean.length - 1];
    if (!previous || Math.hypot(point.x - previous.x, point.y - previous.y) >= 0.05) clean.push(point);
  }
  return clean;
}

function arcBetween(from: OutlinePoint, to: OutlinePoint, center: OutlinePoint, radius: number, prefer: OutlinePoint | null): string {
  const a0 = Math.atan2(from.y - center.y, from.x - center.x);
  const a1 = Math.atan2(to.y - center.y, to.x - center.x);
  let delta = a1 - a0;
  while (delta <= -Math.PI) delta += Math.PI * 2;
  while (delta > Math.PI) delta -= Math.PI * 2;
  let sweep = delta >= 0 ? 1 : 0;
  if (prefer) {
    const mid = a0 + delta / 2;
    const agree = Math.cos(mid) * prefer.x + Math.sin(mid) * prefer.y;
    if (agree < 0) sweep = sweep === 1 ? 0 : 1;
  }
  return `A ${fmt(radius)} ${fmt(radius)} 0 0 ${sweep} ${fmt(to.x)} ${fmt(to.y)}`;
}

function joinTo(
  from: OutlinePoint,
  to: OutlinePoint,
  vertex: OutlinePoint,
  radius: number,
  join: StrokeJoin,
  incoming: OutlinePoint,
  outgoing: OutlinePoint,
  miterLimit: number,
): string {
  if (Math.hypot(to.x - from.x, to.y - from.y) < 0.05) return '';
  if (join === 'bevel') return `L ${fmt(to.x)} ${fmt(to.y)}`;
  if (join === 'round') return arcBetween(from, to, vertex, radius, null);
  const turn = Math.acos(Math.min(1, Math.max(-1, dot(incoming, outgoing))));
  const miterLength = radius * 2 / Math.max(0.08, Math.sin(turn / 2));
  const cross = incoming.x * outgoing.y - incoming.y * outgoing.x;
  if (!Number.isFinite(miterLength) || miterLength > miterLimit * radius * 2 || Math.abs(cross) < 1e-6) {
    return `L ${fmt(to.x)} ${fmt(to.y)}`;
  }
  const t = ((to.x - from.x) * outgoing.y - (to.y - from.y) * outgoing.x) / cross;
  const hit = { x: from.x + incoming.x * t, y: from.y + incoming.y * t };
  if (!Number.isFinite(hit.x) || !Number.isFinite(hit.y)) return `L ${fmt(to.x)} ${fmt(to.y)}`;
  return `L ${fmt(hit.x)} ${fmt(hit.y)} L ${fmt(to.x)} ${fmt(to.y)}`;
}

function capTo(from: OutlinePoint, to: OutlinePoint, center: OutlinePoint, direction: OutlinePoint, radius: number, cap: StrokeCap, forward: boolean): string {
  if (cap === 'butt') return `L ${fmt(to.x)} ${fmt(to.y)}`;
  if (cap === 'square') {
    const extend = forward ? direction : { x: -direction.x, y: -direction.y };
    const start = add(from, mul(extend, radius));
    const end = add(to, mul(extend, radius));
    return `L ${fmt(start.x)} ${fmt(start.y)} L ${fmt(end.x)} ${fmt(end.y)} L ${fmt(to.x)} ${fmt(to.y)}`;
  }
  const bulge = forward ? direction : { x: -direction.x, y: -direction.y };
  return arcBetween(from, to, center, radius, bulge);
}

/** Relleno cerrado de un trazo abierto. Menos de dos puntos devuelve null. */
export function outlineOpenStroke(
  points: OutlinePoint[],
  width: number,
  cap: StrokeCap = 'round',
  join: StrokeJoin = 'round',
  miterLimit = 4,
): string | null {
  if (!(width > 0)) return null;
  const source = dedupe(points);
  const segments = segmentsOf(source);
  if (segments.length === 0) return null;
  const radius = width / 2;
  const kept: OutlinePoint[] = [source[0]];
  let cursor = 0;
  for (let index = 0; index < source.length - 1 && cursor < segments.length; index += 1) {
    const length = Math.hypot(source[index + 1].x - source[index].x, source[index + 1].y - source[index].y);
    if (length < 0.05) continue;
    kept.push(source[index + 1]);
    cursor += 1;
  }
  if (kept.length !== segments.length + 1) return null;

  const leftAt = (index: number, end: boolean) => {
    const segment = segments[end ? index - 1 : index];
    const vertex = kept[index];
    return add(vertex, mul(segment.n, radius));
  };
  const rightAt = (index: number, end: boolean) => {
    const segment = segments[end ? index - 1 : index];
    const vertex = kept[index];
    return add(vertex, mul(segment.n, -radius));
  };

  const commands: string[] = [];
  const firstLeft = leftAt(0, false);
  commands.push(`M ${fmt(firstLeft.x)} ${fmt(firstLeft.y)}`);
  for (let index = 0; index < segments.length; index += 1) {
    const end = leftAt(index + 1, true);
    if (index > 0) {
      commands.push(joinTo(leftAt(index, true), leftAt(index, false), kept[index], radius, join, segments[index - 1].d, segments[index].d, miterLimit));
    }
    commands.push(`L ${fmt(end.x)} ${fmt(end.y)}`);
  }
  const last = kept.length - 1;
  commands.push(capTo(leftAt(last, true), rightAt(last, true), kept[last], segments[segments.length - 1].d, radius, cap, true));
  for (let index = segments.length - 1; index >= 0; index -= 1) {
    const start = rightAt(index, false);
    if (index < segments.length - 1) {
      commands.push(joinTo(rightAt(index + 1, false), rightAt(index + 1, true), kept[index + 1], radius, join, segments[index + 1].d, segments[index].d, miterLimit));
    }
    commands.push(`L ${fmt(start.x)} ${fmt(start.y)}`);
  }
  commands.push(capTo(rightAt(0, false), firstLeft, kept[0], segments[0].d, radius, cap, false));
  commands.push('Z');
  const path = commands.filter(Boolean).join(' ');
  return /NaN|Infinity/.test(path) ? null : path;
}

function push(points: OutlinePoint[], point: OutlinePoint) {
  points.push(point);
}

function sampleCubic(points: OutlinePoint[], p0: OutlinePoint, p1: OutlinePoint, p2: OutlinePoint, p3: OutlinePoint) {
  const steps = 10;
  for (let step = 1; step <= steps; step += 1) {
    const t = step / steps;
    const u = 1 - t;
    push(points, {
      x: u * u * u * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t * t * t * p3.x,
      y: u * u * u * p0.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t * t * t * p3.y,
    });
  }
}

/** Muestrea un trazo abierto. Un path cerrado no se contornea por aquí. */
export function openStrokePoints(d: string): OutlinePoint[] | null {
  const model = parsePathModel(d);
  if (!model || model.subpaths.length !== 1 || model.subpaths[0].closed) return null;
  const points: OutlinePoint[] = [];
  let cx = 0;
  let cy = 0;
  let startX = 0;
  let startY = 0;
  for (const command of model.subpaths[0].commands) {
    if (command.op === 'M') {
      cx = command.x;
      cy = command.y;
      startX = cx;
      startY = cy;
      push(points, { x: cx, y: cy });
    } else if (command.op === 'L' || command.op === 'T') {
      cx = command.x;
      cy = command.y;
      push(points, { x: cx, y: cy });
    } else if (command.op === 'H') {
      cx = command.x;
      push(points, { x: cx, y: cy });
    } else if (command.op === 'V') {
      cy = command.y;
      push(points, { x: cx, y: cy });
    } else if (command.op === 'C' || command.op === 'S') {
      const p0 = { x: cx, y: cy };
      const p3 = { x: command.x, y: command.y };
      sampleCubic(points, p0, { x: command.x1, y: command.y1 }, { x: command.x2, y: command.y2 }, p3);
      cx = p3.x;
      cy = p3.y;
    } else if (command.op === 'Q') {
      const p0 = { x: cx, y: cy };
      const p3 = { x: command.x, y: command.y };
      sampleCubic(points, p0, { x: command.x1, y: command.y1 }, { x: command.x1, y: command.y1 }, p3);
      cx = p3.x;
      cy = p3.y;
    } else if (command.op === 'Z') {
      push(points, { x: startX, y: startY });
    } else {
      return null;
    }
  }
  return dedupe(points).length >= 2 ? dedupe(points) : null;
}
