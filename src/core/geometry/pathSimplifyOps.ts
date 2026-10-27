/**
 * Simplify Path — F4.4-C.2
 *
 * Quita anclas de corridas de líneas o de cúbicas si el error queda
 * dentro de la tolerancia local del d. No usa paper-core.
 * Un arco se copia. Una línea no pasa a cúbica. Una cúbica no pasa a línea.
 */

import { parsePathModel, type PathCommand, type PathModel, type SubpathModel } from './joinSplitOps.ts';

export const SIMPLIFY_TOLERANCE_DEFAULT = 0.5;
export const SIMPLIFY_TOLERANCE_MIN = 0.001;
export const SIMPLIFY_TOLERANCE_MAX = 100;

interface Pt {
  x: number;
  y: number;
}

interface Curve {
  p0: Pt;
  c1: Pt;
  c2: Pt;
  p3: Pt;
  raw: string | null;
}

export function normalizeSimplifyTolerance(value: number | undefined): number | null {
  const tolerance = value === undefined ? SIMPLIFY_TOLERANCE_DEFAULT : value;
  if (!Number.isFinite(tolerance)) return null;
  if (tolerance < SIMPLIFY_TOLERANCE_MIN || tolerance > SIMPLIFY_TOLERANCE_MAX) return null;
  return tolerance;
}

export function countAnchors(model: PathModel): number {
  return model.commands.reduce((count, command) => count + (command.op === 'Z' ? 0 : 1), 0);
}

/** Devuelve el d reducido, o null si no hay nada que quitar o el d no es válido. */
export function simplifyPathData(d: string, tolerance: number | undefined): string | null {
  const accepted = normalizeSimplifyTolerance(tolerance);
  if (accepted == null) return null;
  const model = parsePathModel(d);
  if (!model || model.subpaths.length === 0) return null;
  const before = countAnchors(model);
  let changed = false;
  const parts: string[] = [];
  for (const subpath of model.subpaths) {
    const simplified = simplifySubpath(subpath, accepted);
    if (simplified == null) parts.push(subpath.raw);
    else {
      parts.push(simplified);
      changed = true;
    }
  }
  if (!changed) return null;
  const next = joinParts(parts);
  const parsed = parsePathModel(next);
  if (!parsed || countAnchors(parsed) >= before) return null;
  if (!sameArcs(model, parsed)) return null;
  if (!sameFamilies(model, parsed)) return null;
  if (subpathShape(model) !== subpathShape(parsed)) return null;
  return next;
}

function subpathShape(model: PathModel): string {
  return model.subpaths.map((subpath) => (subpath.closed ? 'z' : 'o')).join('');
}

function sameArcs(before: PathModel, after: PathModel): boolean {
  const left = before.commands.filter((command) => command.op === 'A').map((command) => command.raw.trim());
  const right = after.commands.filter((command) => command.op === 'A').map((command) => command.raw.trim());
  if (left.length !== right.length) return false;
  return left.every((raw, index) => raw === right[index]);
}

function sameFamilies(before: PathModel, after: PathModel): boolean {
  const count = (model: PathModel, family: (op: PathCommand['op']) => boolean) => (
    model.commands.reduce((total, command) => total + (family(command.op) ? 1 : 0), 0)
  );
  const line = (op: PathCommand['op']) => op === 'L' || op === 'H' || op === 'V';
  const cubic = (op: PathCommand['op']) => op === 'C';
  if (count(before, cubic) > 0 && count(after, cubic) === 0) return false;
  if (count(before, line) > 0 && count(after, line) === 0 && count(after, cubic) > count(before, cubic)) return false;
  if (count(before, cubic) === 0 && count(after, cubic) > 0) return false;
  if (count(before, line) === 0 && count(after, line) > count(before, line)) return false;
  return true;
}

function simplifySubpath(subpath: SubpathModel, tolerance: number): string | null {
  const commands = subpath.commands;
  if (commands.length === 0) return null;
  const parts: string[] = [commands[0].raw];
  let changed = false;
  let index = 1;
  while (index < commands.length) {
    const op = commands[index].op;
    if (op === 'L' || op === 'H' || op === 'V') {
      let end = index;
      while (end < commands.length && isLine(commands[end].op)) end += 1;
      const run = commands.slice(index, end);
      const simplified = simplifyLineRun(commands[index - 1], run, tolerance);
      if (simplified == null) parts.push(...run.map((command) => command.raw));
      else {
        parts.push(simplified);
        changed = true;
      }
      index = end;
      continue;
    }
    if (op === 'C') {
      let end = index;
      while (end < commands.length && commands[end].op === 'C') end += 1;
      const run = commands.slice(index, end);
      const simplified = simplifyCubicRun(commands[index - 1], run, tolerance);
      if (simplified == null) parts.push(...run.map((command) => command.raw));
      else {
        parts.push(simplified);
        changed = true;
      }
      index = end;
      continue;
    }
    parts.push(commands[index].raw);
    index += 1;
  }
  return changed ? joinParts(parts) : null;
}

function isLine(op: PathCommand['op']): boolean {
  return op === 'L' || op === 'H' || op === 'V';
}

function simplifyLineRun(prev: PathCommand, run: PathCommand[], tolerance: number): string | null {
  if (run.length < 2) return null;
  const points: Pt[] = [{ x: prev.x, y: prev.y }, ...run.map((command) => ({ x: command.x, y: command.y }))];
  const kept = keepWithinChord(points, tolerance);
  if (kept.length === points.length) return null;
  const commands: string[] = [];
  for (let index = 1; index < kept.length; index += 1) {
    commands.push(emitLine(points[kept[index - 1]], points[kept[index]]));
  }
  return commands.join(' ');
}

function keepWithinChord(points: Pt[], tolerance: number): number[] {
  const keep = new Array<boolean>(points.length).fill(false);
  keep[0] = true;
  keep[points.length - 1] = true;
  const stack: Array<[number, number]> = [[0, points.length - 1]];
  while (stack.length > 0) {
    const range = stack.pop();
    if (!range) break;
    const [start, end] = range;
    let maxDistance = 0;
    let maxIndex = -1;
    for (let index = start + 1; index < end; index += 1) {
      const distance = distanceToSegment(points[index], points[start], points[end]);
      if (distance > maxDistance) {
        maxDistance = distance;
        maxIndex = index;
      }
    }
    if (maxIndex >= 0 && maxDistance > tolerance) {
      keep[maxIndex] = true;
      stack.push([start, maxIndex], [maxIndex, end]);
    }
  }
  const indices: number[] = [];
  keep.forEach((marked, index) => {
    if (marked) indices.push(index);
  });
  return indices;
}

function emitLine(from: Pt, to: Pt): string {
  if (to.y === from.y) return `H${fmt(to.x)}`;
  if (to.x === from.x) return `V${fmt(to.y)}`;
  return `L${fmt(to.x)},${fmt(to.y)}`;
}

function simplifyCubicRun(prev: PathCommand, run: PathCommand[], tolerance: number): string | null {
  if (run.length < 2) return null;
  const curves: Curve[] = [];
  let current: Pt = { x: prev.x, y: prev.y };
  for (const command of run) {
    curves.push({
      p0: current,
      c1: { x: command.x1, y: command.y1 },
      c2: { x: command.x2, y: command.y2 },
      p3: { x: command.x, y: command.y },
      raw: command.raw,
    });
    current = { x: command.x, y: command.y };
  }
  const cover = coverCubics(curves, tolerance);
  if (!cover) return null;
  return cover.map((curve) => (curve.raw ? curve.raw : emitCubic(curve))).join(' ');
}

function coverCubics(curves: Curve[], tolerance: number): Curve[] | null {
  const count = curves.length;
  const cost = new Array<number>(count + 1).fill(Number.POSITIVE_INFINITY);
  const from = new Array<number>(count + 1).fill(-1);
  const chosen: Array<Curve | null> = new Array(count + 1).fill(null);
  cost[0] = 0;
  for (let end = 1; end <= count; end += 1) {
    for (let start = 0; start < end; start += 1) {
      if (!Number.isFinite(cost[start])) continue;
      const span = curves.slice(start, end);
      const fitted = span.length === 1 ? span[0] : fitCubicSpan(span, tolerance);
      if (!fitted) continue;
      if (cost[start] + 1 < cost[end]) {
        cost[end] = cost[start] + 1;
        from[end] = start;
        chosen[end] = fitted;
      }
    }
  }
  if (!(cost[count] < count)) return null;
  const reversed: Curve[] = [];
  let cursor = count;
  while (cursor > 0) {
    const curve = chosen[cursor];
    if (!curve || from[cursor] < 0) return null;
    reversed.push(curve);
    cursor = from[cursor];
  }
  return reversed.reverse();
}

function fitCubicSpan(curves: Curve[], tolerance: number): Curve | null {
  const flatness = Math.min(Math.max(tolerance / 8, 0.05), 4);
  const samples: Pt[] = [];
  if (flattenChain(curves, flatness, samples)) return null;
  if (samples.length < 2) return null;
  const p0 = curves[0].p0;
  const p3 = curves[curves.length - 1].p3;
  const lengths: number[] = [0];
  for (let index = 1; index < samples.length; index += 1) {
    lengths.push(lengths[index - 1] + distance(samples[index - 1], samples[index]));
  }
  const total = lengths[lengths.length - 1];
  if (total === 0) return null;
  let aa = 0;
  let ab = 0;
  let bb = 0;
  let ax = 0;
  let ay = 0;
  let bx = 0;
  let by = 0;
  for (let index = 1; index < samples.length - 1; index += 1) {
    const u = lengths[index] / total;
    const s = 1 - u;
    const a = 3 * s * s * u;
    const b = 3 * s * u * u;
    const restX = samples[index].x - s * s * s * p0.x - u * u * u * p3.x;
    const restY = samples[index].y - s * s * s * p0.y - u * u * u * p3.y;
    aa += a * a;
    ab += a * b;
    bb += b * b;
    ax += a * restX;
    ay += a * restY;
    bx += b * restX;
    by += b * restY;
  }
  const det = aa * bb - ab * ab;
  let c1: Pt;
  let c2: Pt;
  if (Math.abs(det) < 1e-12) {
    c1 = { x: p0.x + (p3.x - p0.x) / 3, y: p0.y + (p3.y - p0.y) / 3 };
    c2 = { x: p0.x + (2 * (p3.x - p0.x)) / 3, y: p0.y + (2 * (p3.y - p0.y)) / 3 };
  } else {
    c1 = { x: (ax * bb - bx * ab) / det, y: (ay * bb - by * ab) / det };
    c2 = { x: (aa * bx - ab * ax) / det, y: (aa * by - ab * ay) / det };
  }
  const candidate: Curve = { p0, c1, c2, p3, raw: null };
  const error = curveDistance(curves, candidate, flatness);
  if (error == null || error + flatness * 2 > tolerance) return null;
  return candidate;
}

function curveDistance(curves: Curve[], candidate: Curve, flatness: number): number | null {
  const left: Pt[] = [];
  const right: Pt[] = [];
  if (flattenChain(curves, flatness, left)) return null;
  if (flattenCubic(candidate.p0, candidate.c1, candidate.c2, candidate.p3, flatness, 0, right, { started: false })) return null;
  if (left.length < 2 || right.length < 2) return null;
  return Math.max(directedDistance(left, right), directedDistance(right, left));
}

function flattenChain(curves: Curve[], flatness: number, out: Pt[]): boolean {
  const started = { started: false };
  for (const curve of curves) {
    if (flattenCubic(curve.p0, curve.c1, curve.c2, curve.p3, flatness, 0, out, started)) return true;
  }
  return false;
}

function flattenCubic(
  p0: Pt,
  c1: Pt,
  c2: Pt,
  p3: Pt,
  flatness: number,
  depth: number,
  out: Pt[],
  state: { started: boolean },
): boolean {
  if (distanceToSegment(c1, p0, p3) <= flatness && distanceToSegment(c2, p0, p3) <= flatness) {
    if (!state.started) {
      out.push(p0);
      state.started = true;
    }
    out.push(p3);
    return false;
  }
  if (depth >= 18) return true;
  const m01 = mid(p0, c1);
  const m12 = mid(c1, c2);
  const m23 = mid(c2, p3);
  const m012 = mid(m01, m12);
  const m123 = mid(m12, m23);
  const midPoint = mid(m012, m123);
  const left = flattenCubic(p0, m01, m012, midPoint, flatness, depth + 1, out, state);
  const right = flattenCubic(midPoint, m123, m23, p3, flatness, depth + 1, out, state);
  return left || right;
}

function emitCubic(curve: Curve): string {
  return `C${fmt(curve.c1.x)},${fmt(curve.c1.y)} ${fmt(curve.c2.x)},${fmt(curve.c2.y)} ${fmt(curve.p3.x)},${fmt(curve.p3.y)}`;
}

function directedDistance(from: Pt[], onto: Pt[]): number {
  let max = 0;
  for (const point of from) {
    const distance = distanceToPolyline(point, onto);
    if (distance > max) max = distance;
  }
  return max;
}

function distanceToPolyline(point: Pt, poly: Pt[]): number {
  let best = Number.POSITIVE_INFINITY;
  for (let index = 1; index < poly.length; index += 1) {
    const distance = distanceToSegment(point, poly[index - 1], poly[index]);
    if (distance < best) best = distance;
  }
  return best;
}

function distanceToSegment(point: Pt, start: Pt, end: Pt): number {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const length2 = dx * dx + dy * dy;
  if (length2 === 0) return distance(point, start);
  const t = Math.max(0, Math.min(1, ((point.x - start.x) * dx + (point.y - start.y) * dy) / length2));
  return Math.hypot(point.x - (start.x + t * dx), point.y - (start.y + t * dy));
}

function distance(a: Pt, b: Pt): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function mid(a: Pt, b: Pt): Pt {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}

function fmt(value: number): string {
  if (!Number.isFinite(value)) return '0';
  const rounded = Math.round(value * 1e6) / 1e6;
  return Object.is(rounded, -0) ? '0' : String(rounded);
}

function joinParts(parts: string[]): string {
  let text = '';
  for (const part of parts) {
    const chunk = part.trim();
    if (!chunk) continue;
    if (text.length > 0) text += ' ';
    text += chunk;
  }
  return text;
}
