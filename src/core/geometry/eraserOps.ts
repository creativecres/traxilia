/**
 * Eraser — F4.4-E.2
 *
 * Corta un path en la frontera de la cápsula de un trazo libre y descarta
 * el interior. El borde del borrador no entra en el d.
 * No usa paper-core, Boolean Core ni Knife.
 * L sigue siendo línea, C sigue siendo C, A no degenerado sigue siendo A.
 */

import { parsePathModel, type PathCommand, type SubpathModel } from './joinSplitOps.ts';

export const ERASER_DEFAULT_RADIUS = 8;
export const ERASER_RADIUS_MIN = 0.001;
export const ERASER_RADIUS_MAX = 200;

const NODE_EPS = 0.001;
const TAU = Math.PI * 2;

export interface Affine {
  a: number;
  b: number;
  c: number;
  d: number;
  e: number;
  f: number;
}

export type EraserResult =
  | { status: 'unchanged' }
  | { status: 'remove' }
  | { status: 'pieces'; pieces: string[] }
  | { status: 'invalid' };

interface Pt {
  x: number;
  y: number;
}

interface Hit {
  seg: number;
  t: number;
  at: Pt;
  vertex: boolean;
}

interface Edge {
  start: Pt;
  end: Pt;
  text: string;
  cutStart: boolean;
  sample: Pt;
}

interface DrawSeg {
  index: number;
  kind: PathCommand['op'];
  start: Pt;
  end: Pt;
  cmd: PathCommand | null;
}

interface CenterArc {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  phi: number;
  theta1: number;
  dtheta: number;
}

interface Stroke {
  points: Pt[];
  radius: number;
}

function fmt(value: number): string {
  if (!Number.isFinite(value)) return '0';
  const rounded = Math.round(value * 1e6) / 1e6;
  return Object.is(rounded, -0) ? '0' : String(rounded);
}

function hypot(x: number, y: number): number {
  return Math.hypot(x, y);
}

function dist(a: Pt, b: Pt): number {
  return hypot(a.x - b.x, a.y - b.y);
}

function cross(ax: number, ay: number, bx: number, by: number): number {
  return ax * by - ay * bx;
}

function lerp(a: Pt, b: Pt, t: number): Pt {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}

function apply(matrix: Affine | null, point: Pt): Pt {
  if (!matrix) return point;
  return {
    x: matrix.a * point.x + matrix.c * point.y + matrix.e,
    y: matrix.b * point.x + matrix.d * point.y + matrix.f,
  };
}

function distToSegment(point: Pt, a: Pt, b: Pt): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len2 = dx * dx + dy * dy;
  if (len2 < 1e-18) return dist(point, a);
  let u = ((point.x - a.x) * dx + (point.y - a.y) * dy) / len2;
  u = Math.max(0, Math.min(1, u));
  return hypot(point.x - (a.x + u * dx), point.y - (a.y + u * dy));
}

function distToStroke(point: Pt, stroke: Stroke): number {
  let best = Infinity;
  for (let i = 1; i < stroke.points.length; i += 1) {
    best = Math.min(best, distToSegment(point, stroke.points[i - 1], stroke.points[i]));
  }
  return best;
}

function collapseStroke(points: Pt[]): Pt[] {
  const kept: Pt[] = [];
  points.forEach((point) => {
    const prev = kept[kept.length - 1];
    if (!prev || dist(prev, point) > NODE_EPS) kept.push(point);
  });
  return kept;
}

function lineCommand(from: Pt, to: Pt): string {
  if (Math.abs(from.y - to.y) <= 1e-8) return `H${fmt(to.x)}`;
  if (Math.abs(from.x - to.x) <= 1e-8) return `V${fmt(to.y)}`;
  return `L${fmt(to.x)},${fmt(to.y)}`;
}

function cubicCommand(c1: Pt, c2: Pt, end: Pt): string {
  return `C${fmt(c1.x)},${fmt(c1.y)} ${fmt(c2.x)},${fmt(c2.y)} ${fmt(end.x)},${fmt(end.y)}`;
}

function arcCommand(rx: number, ry: number, angle: number, large: number, sweep: number, end: Pt): string {
  return `A${fmt(rx)},${fmt(ry)} ${fmt(angle)} ${large} ${sweep} ${fmt(end.x)},${fmt(end.y)}`;
}

function bezier(p0: Pt, p1: Pt, p2: Pt, p3: Pt, t: number): Pt {
  const u = 1 - t;
  return {
    x: u * u * u * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t * t * t * p3.x,
    y: u * u * u * p0.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t * t * t * p3.y,
  };
}

function deCasteljau(p0: Pt, p1: Pt, p2: Pt, p3: Pt, t: number): { left: [Pt, Pt, Pt, Pt]; right: [Pt, Pt, Pt, Pt] } {
  const mix = (a: Pt, b: Pt): Pt => lerp(a, b, t);
  const p01 = mix(p0, p1);
  const p12 = mix(p1, p2);
  const p23 = mix(p2, p3);
  const p012 = mix(p01, p12);
  const p123 = mix(p12, p23);
  const mid = mix(p012, p123);
  return { left: [p0, p01, p012, mid], right: [mid, p123, p23, p3] };
}

function arcLambda(x1: number, y1: number, x2: number, y2: number, rx: number, ry: number, phiDeg: number): number {
  const phi = (phiDeg * Math.PI) / 180;
  const cos = Math.cos(phi);
  const sin = Math.sin(phi);
  const dx = (x1 - x2) / 2;
  const dy = (y1 - y2) / 2;
  const x1p = cos * dx + sin * dy;
  const y1p = -sin * dx + cos * dy;
  const rxAbs = Math.abs(rx);
  const ryAbs = Math.abs(ry);
  if (rxAbs < 1e-12 || ryAbs < 1e-12) return Infinity;
  return (x1p * x1p) / (rxAbs * rxAbs) + (y1p * y1p) / (ryAbs * ryAbs);
}

function endpointToCenter(
  x1: number, y1: number, x2: number, y2: number,
  large: number, sweep: number, rx: number, ry: number, phiDeg: number,
): CenterArc | null {
  if (![x1, y1, x2, y2, rx, ry, phiDeg].every(Number.isFinite)) return null;
  const phi = (phiDeg * Math.PI) / 180;
  const cos = Math.cos(phi);
  const sin = Math.sin(phi);
  let rxAbs = Math.abs(rx);
  let ryAbs = Math.abs(ry);
  if (rxAbs < 1e-12 || ryAbs < 1e-12) return null;
  const dx = (x1 - x2) / 2;
  const dy = (y1 - y2) / 2;
  const x1p = cos * dx + sin * dy;
  const y1p = -sin * dx + cos * dy;
  const lambda = (x1p * x1p) / (rxAbs * rxAbs) + (y1p * y1p) / (ryAbs * ryAbs);
  if (lambda > 1) {
    const scale = Math.sqrt(lambda);
    rxAbs *= scale;
    ryAbs *= scale;
  }
  const rxsq = rxAbs * rxAbs;
  const rysq = ryAbs * ryAbs;
  const num = rxsq * rysq - rxsq * y1p * y1p - rysq * x1p * x1p;
  const den = rxsq * y1p * y1p + rysq * x1p * x1p;
  if (!(den > 0)) return null;
  let coef = Math.sqrt(Math.max(0, num / den));
  if (large === sweep) coef = -coef;
  const cxp = (coef * rxAbs * y1p) / ryAbs;
  const cyp = (coef * -ryAbs * x1p) / rxAbs;
  const cx = cos * cxp - sin * cyp + (x1 + x2) / 2;
  const cy = sin * cxp + cos * cyp + (y1 + y2) / 2;
  const angleBetween = (ux: number, uy: number, vx: number, vy: number): number => {
    const dot = ux * vx + uy * vy;
    const len = hypot(ux, uy) * hypot(vx, vy);
    if (!(len > 0)) return 0;
    let angle = Math.acos(Math.min(1, Math.max(-1, dot / len)));
    if (ux * vy - uy * vx < 0) angle = -angle;
    return angle;
  };
  const theta1 = angleBetween(1, 0, (x1p - cxp) / rxAbs, (y1p - cyp) / ryAbs);
  let dtheta = angleBetween((x1p - cxp) / rxAbs, (y1p - cyp) / ryAbs, (-x1p - cxp) / rxAbs, (-y1p - cyp) / ryAbs);
  if (sweep === 0 && dtheta > 0) dtheta -= TAU;
  if (sweep === 1 && dtheta < 0) dtheta += TAU;
  return { cx, cy, rx: rxAbs, ry: ryAbs, phi, theta1, dtheta };
}

function toUnit(px: number, py: number, arc: CenterArc): Pt {
  const dx = px - arc.cx;
  const dy = py - arc.cy;
  const cos = Math.cos(arc.phi);
  const sin = Math.sin(arc.phi);
  return { x: (cos * dx + sin * dy) / arc.rx, y: (-sin * dx + cos * dy) / arc.ry };
}

function fromUnit(ux: number, uy: number, arc: CenterArc): Pt {
  const cos = Math.cos(arc.phi);
  const sin = Math.sin(arc.phi);
  return {
    x: arc.cx + arc.rx * cos * ux - arc.ry * sin * uy,
    y: arc.cy + arc.rx * sin * ux + arc.ry * cos * uy,
  };
}

function offsetAlong(theta: number, theta1: number, dtheta: number): number | null {
  let delta = theta - theta1;
  if (dtheta >= 0) {
    while (delta < -1e-7) delta += TAU;
    while (delta > TAU + 1e-7) delta -= TAU;
    if (delta < -1e-6 || delta > dtheta + 1e-6) return null;
    return delta;
  }
  while (delta > 1e-7) delta -= TAU;
  while (delta < -TAU - 1e-7) delta += TAU;
  if (delta > 1e-6 || delta < dtheta - 1e-6) return null;
  return delta;
}

function pieceFitsArc(start: Pt, end: Pt, cmd: PathCommand, large: number): boolean {
  if (arcLambda(start.x, start.y, end.x, end.y, cmd.rx, cmd.ry, cmd.angle) > 1 + 1e-4) return false;
  const center = endpointToCenter(start.x, start.y, end.x, end.y, large, cmd.sweep, cmd.rx, cmd.ry, cmd.angle);
  if (!center) return false;
  if (Math.abs(center.rx - Math.abs(cmd.rx)) > 1e-3 || Math.abs(center.ry - Math.abs(cmd.ry)) > 1e-3) return false;
  return (cmd.sweep === 1) === (center.dtheta >= 0);
}

function drawingSegments(subpath: SubpathModel): DrawSeg[] {
  const segs: DrawSeg[] = [];
  let prev = subpath.start;
  subpath.commands.forEach((cmd, index) => {
    if (cmd.op === 'M') {
      prev = { x: cmd.x, y: cmd.y };
      return;
    }
    if (cmd.op === 'Z') {
      const end = subpath.start;
      if (dist(prev, end) > 1e-9) segs.push({ index, kind: 'Z', start: prev, end, cmd: null });
      prev = end;
      return;
    }
    segs.push({ index, kind: cmd.op, start: prev, end: { x: cmd.x, y: cmd.y }, cmd });
    prev = { x: cmd.x, y: cmd.y };
  });
  return segs;
}

type Cloud = 'in' | 'out' | 'bad';

function classify(distances: number[], radius: number): Cloud {
  const inside = distances.some((value) => value < radius - NODE_EPS);
  const outside = distances.some((value) => value > radius + NODE_EPS);
  if (inside && outside) return 'bad';
  if (inside) return 'in';
  if (outside) return 'out';
  return 'bad';
}

function segmentSamples(seg: DrawSeg, matrix: Affine | null, count: number): Pt[] {
  const samples: Pt[] = [];
  const push = (point: Pt) => samples.push(apply(matrix, point));
  if ((seg.kind === 'L' || seg.kind === 'H' || seg.kind === 'V' || seg.kind === 'Z') && !seg.cmd) {
    for (let i = 0; i <= count; i += 1) push(lerp(seg.start, seg.end, i / count));
    return samples;
  }
  if (seg.kind === 'C' && seg.cmd) {
    const p1 = { x: seg.cmd.x1, y: seg.cmd.y1 };
    const p2 = { x: seg.cmd.x2, y: seg.cmd.y2 };
    for (let i = 0; i <= count; i += 1) push(bezier(seg.start, p1, p2, seg.end, i / count));
    return samples;
  }
  if ((seg.kind === 'Q' || seg.kind === 'T') && seg.cmd) {
    const ctrl = { x: seg.cmd.x1, y: seg.cmd.y1 };
    for (let i = 0; i <= count; i += 1) {
      const t = i / count;
      const u = 1 - t;
      push({
        x: u * u * seg.start.x + 2 * u * t * ctrl.x + t * t * seg.end.x,
        y: u * u * seg.start.y + 2 * u * t * ctrl.y + t * t * seg.end.y,
      });
    }
    return samples;
  }
  if (seg.kind === 'S' && seg.cmd) {
    const p1 = { x: seg.cmd.x1, y: seg.cmd.y1 };
    const p2 = { x: seg.cmd.x2, y: seg.cmd.y2 };
    for (let i = 0; i <= count; i += 1) push(bezier(seg.start, p1, p2, seg.end, i / count));
    return samples;
  }
  if (seg.kind === 'A' && seg.cmd && Math.abs(seg.cmd.rx) > 1e-12 && Math.abs(seg.cmd.ry) > 1e-12) {
    const center = endpointToCenter(seg.start.x, seg.start.y, seg.end.x, seg.end.y, seg.cmd.large, seg.cmd.sweep, seg.cmd.rx, seg.cmd.ry, seg.cmd.angle);
    if (!center) return [apply(matrix, seg.start), apply(matrix, seg.end)];
    for (let i = 0; i <= count; i += 1) {
      const theta = center.theta1 + center.dtheta * (i / count);
      push(fromUnit(Math.cos(theta), Math.sin(theta), center));
    }
    return samples;
  }
  push(seg.start);
  push(seg.end);
  return samples;
}

function collinearLine(start: Pt, end: Pt, stroke: Stroke, matrix: Affine | null): boolean {
  const parentStart = apply(matrix, start);
  const parentEnd = apply(matrix, end);
  const dx = parentEnd.x - parentStart.x;
  const dy = parentEnd.y - parentStart.y;
  const span = hypot(dx, dy);
  if (span <= NODE_EPS) return false;
  for (let i = 1; i < stroke.points.length; i += 1) {
    const a = stroke.points[i - 1];
    const b = stroke.points[i];
    const sx = b.x - a.x;
    const sy = b.y - a.y;
    const slen = hypot(sx, sy);
    if (slen <= NODE_EPS) continue;
    const scale = span * slen;
    if (Math.abs(cross(dx, dy, sx, sy)) > 1e-8 * Math.max(scale, 1)) continue;
    const lineDist = Math.abs(cross(sx, sy, parentStart.x - a.x, parentStart.y - a.y)) / slen;
    if (Math.abs(lineDist - stroke.radius) > 1e-4) continue;
    const proj = (point: Pt) => ((point.x - a.x) * sx + (point.y - a.y) * sy) / slen;
    const lo = Math.max(0, Math.min(proj(parentStart), proj(parentEnd)));
    const hi = Math.min(slen, Math.max(proj(parentStart), proj(parentEnd)));
    if (hi - lo > NODE_EPS) return true;
  }
  return false;
}

function lineCircleParams(start: Pt, end: Pt, center: Pt, radius: number): number[] {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const fx = start.x - center.x;
  const fy = start.y - center.y;
  const a = dx * dx + dy * dy;
  if (a < 1e-18) return [];
  const b = 2 * (fx * dx + fy * dy);
  const c = fx * fx + fy * fy - radius * radius;
  const disc = b * b - 4 * a * c;
  if (disc <= 1e-10) return [];
  const root = Math.sqrt(disc);
  return [(-b - root) / (2 * a), (-b + root) / (2 * a)].filter((t) => t > 1e-8 && t < 1 - 1e-8);
}

function lineLineParam(start: Pt, end: Pt, a: Pt, b: Pt): number | null {
  const sx = end.x - start.x;
  const sy = end.y - start.y;
  const rx = b.x - a.x;
  const ry = b.y - a.y;
  const den = cross(rx, ry, sx, sy);
  const scale = hypot(rx, ry) * hypot(sx, sy);
  if (Math.abs(den) <= 1e-9 * Math.max(scale, 1)) return null;
  const qpx = start.x - a.x;
  const qpy = start.y - a.y;
  const t = cross(qpx, qpy, sx, sy) / den;
  const u = cross(qpx, qpy, rx, ry) / den;
  if (t < -1e-8 || t > 1 + 1e-8 || u <= 1e-8 || u >= 1 - 1e-8) return null;
  return u;
}

function lineHits(start: Pt, end: Pt, stroke: Stroke, matrix: Affine | null): number[] {
  const parentStart = apply(matrix, start);
  const parentEnd = apply(matrix, end);
  const found: number[] = [];
  const consider = (parentT: number) => {
    if (!Number.isFinite(parentT) || parentT <= 1e-8 || parentT >= 1 - 1e-8) return;
    const at = lerp(parentStart, parentEnd, parentT);
    if (Math.abs(distToStroke(at, stroke) - stroke.radius) > 1e-3) return;
    const step = 1e-3;
    const left = distToStroke(lerp(parentStart, parentEnd, Math.max(0, parentT - step)), stroke) - stroke.radius;
    const right = distToStroke(lerp(parentStart, parentEnd, Math.min(1, parentT + step)), stroke) - stroke.radius;
    if (left * right > 0) return;
    found.push(parentT);
  };
  for (let i = 1; i < stroke.points.length; i += 1) {
    const a = stroke.points[i - 1];
    const b = stroke.points[i];
    const sx = b.x - a.x;
    const sy = b.y - a.y;
    const slen = hypot(sx, sy);
    if (slen <= NODE_EPS) continue;
    const nx = (-sy / slen) * stroke.radius;
    const ny = (sx / slen) * stroke.radius;
    const offsets = [
      [ { x: a.x + nx, y: a.y + ny }, { x: b.x + nx, y: b.y + ny } ],
      [ { x: a.x - nx, y: a.y - ny }, { x: b.x - nx, y: b.y - ny } ],
    ];
    offsets.forEach(([from, to]) => {
      const hit = lineLineParam(parentStart, parentEnd, from, to);
      if (hit != null) consider(hit);
    });
    lineCircleParams(parentStart, parentEnd, a, stroke.radius).forEach(consider);
    lineCircleParams(parentStart, parentEnd, b, stroke.radius).forEach(consider);
  }
  return found;
}

function curveHits(evalParent: (t: number) => Pt, stroke: Stroke): number[] {
  const steps = 96;
  const found: number[] = [];
  let prevT = 0;
  let prev = distToStroke(evalParent(0), stroke) - stroke.radius;
  for (let i = 1; i <= steps; i += 1) {
    const t = i / steps;
    const value = distToStroke(evalParent(t), stroke) - stroke.radius;
    if (prev * value < 0) {
      let lo = prevT;
      let hi = t;
      let flo = prev;
      for (let k = 0; k < 42; k += 1) {
        const mid = (lo + hi) / 2;
        const fm = distToStroke(evalParent(mid), stroke) - stroke.radius;
        if (flo * fm <= 0) hi = mid;
        else {
          lo = mid;
          flo = fm;
        }
      }
      const root = (lo + hi) / 2;
      if (root > 1e-6 && root < 1 - 1e-6) found.push(root);
    }
    prevT = t;
    prev = value;
  }
  return found;
}

function dedupe(hits: Hit[]): Hit[] {
  const sorted = [...hits].sort((a, b) => a.seg - b.seg || a.t - b.t);
  const kept: Hit[] = [];
  sorted.forEach((hit) => {
    if (kept.some((prev) => dist(prev.at, hit.at) <= NODE_EPS)) return;
    kept.push(hit);
  });
  return kept;
}

function placeHit(segIndex: number, t: number, seg: DrawSeg, segs: DrawSeg[], closed: boolean): Hit | null {
  const at = lerp(seg.start, seg.end, t);
  if (dist(at, seg.start) <= NODE_EPS) {
    if (!closed && segIndex === 0) return null;
    return { seg: segIndex, t: 0, at: seg.start, vertex: true };
  }
  if (dist(at, seg.end) <= NODE_EPS) {
    const next = segIndex + 1;
    if (next < segs.length) return { seg: next, t: 0, at: segs[next].start, vertex: true };
    if (closed) return { seg: 0, t: 0, at: segs[0].start, vertex: true };
    return null;
  }
  return { seg: segIndex, t, at, vertex: false };
}

function unsupportedKind(kind: DrawSeg['kind']): boolean {
  return kind === 'Q' || kind === 'S' || kind === 'T';
}

function scanSegments(
  segs: DrawSeg[],
  closed: boolean,
  stroke: Stroke,
  matrix: Affine | null,
): { hits: Hit[] } | null {
  const hits: Hit[] = [];
  for (let index = 0; index < segs.length; index += 1) {
    const seg = segs[index];
    const parentSamples = segmentSamples(seg, matrix, 12).map((point) => distToStroke(point, stroke));
    if (unsupportedKind(seg.kind) || (seg.kind === 'A' && seg.cmd && (Math.abs(seg.cmd.rx) < 1e-12 || Math.abs(seg.cmd.ry) < 1e-12))) {
      if (parentSamples.some((value) => value <= stroke.radius + NODE_EPS)) return null;
      continue;
    }
    if (seg.kind === 'A' && seg.cmd && arcLambda(seg.start.x, seg.start.y, seg.end.x, seg.end.y, seg.cmd.rx, seg.cmd.ry, seg.cmd.angle) > 1 + 1e-6) {
      if (parentSamples.some((value) => value <= stroke.radius + NODE_EPS)) return null;
      continue;
    }
    if (seg.kind === 'L' || seg.kind === 'H' || seg.kind === 'V' || seg.kind === 'Z') {
      if (collinearLine(seg.start, seg.end, stroke, matrix)) return null;
      lineHits(seg.start, seg.end, stroke, matrix).forEach((t) => {
        const hit = placeHit(index, t, seg, segs, closed);
        if (hit) hits.push(hit);
      });
      continue;
    }
    const evalParent = (t: number): Pt => {
      if (seg.kind === 'C' && seg.cmd) {
        return apply(matrix, bezier(seg.start, { x: seg.cmd.x1, y: seg.cmd.y1 }, { x: seg.cmd.x2, y: seg.cmd.y2 }, seg.end, t));
      }
      if (seg.kind === 'A' && seg.cmd) {
        const center = endpointToCenter(seg.start.x, seg.start.y, seg.end.x, seg.end.y, seg.cmd.large, seg.cmd.sweep, seg.cmd.rx, seg.cmd.ry, seg.cmd.angle);
        if (!center) return apply(matrix, seg.start);
        const theta = center.theta1 + center.dtheta * t;
        return apply(matrix, fromUnit(Math.cos(theta), Math.sin(theta), center));
      }
      return apply(matrix, lerp(seg.start, seg.end, t));
    };
    const evalLocal = (t: number): Pt => {
      if (seg.kind === 'C' && seg.cmd) {
        return bezier(seg.start, { x: seg.cmd.x1, y: seg.cmd.y1 }, { x: seg.cmd.x2, y: seg.cmd.y2 }, seg.end, t);
      }
      if (seg.kind === 'A' && seg.cmd) {
        const center = endpointToCenter(seg.start.x, seg.start.y, seg.end.x, seg.end.y, seg.cmd.large, seg.cmd.sweep, seg.cmd.rx, seg.cmd.ry, seg.cmd.angle);
        if (!center) return seg.start;
        const theta = center.theta1 + center.dtheta * t;
        return fromUnit(Math.cos(theta), Math.sin(theta), center);
      }
      return lerp(seg.start, seg.end, t);
    };
    curveHits(evalParent, stroke).forEach((t) => {
      const at = evalLocal(t);
      if (dist(at, seg.start) <= NODE_EPS) {
        if (!( !closed && index === 0)) hits.push({ seg: index, t: 0, at: seg.start, vertex: true });
        return;
      }
      if (dist(at, seg.end) <= NODE_EPS) {
        const placed = placeHit(index, 1, seg, segs, closed);
        if (placed) hits.push(placed);
        return;
      }
      hits.push({ seg: index, t, at, vertex: false });
    });
  }
  return { hits: dedupe(hits) };
}

function splitCubic(seg: DrawSeg, cuts: Hit[], matrix: Affine | null): Edge[] | null {
  if (!seg.cmd) return null;
  const sampleOf = (p0: Pt, p1: Pt, p2: Pt, p3: Pt): Pt => apply(matrix, bezier(p0, p1, p2, p3, 0.5));
  if (cuts.length === 0) {
    return [{
      start: seg.start,
      end: seg.end,
      cutStart: false,
      text: seg.cmd.raw.trim(),
      sample: sampleOf(seg.start, { x: seg.cmd.x1, y: seg.cmd.y1 }, { x: seg.cmd.x2, y: seg.cmd.y2 }, seg.end),
    }];
  }
  let bez: [Pt, Pt, Pt, Pt] = [seg.start, { x: seg.cmd.x1, y: seg.cmd.y1 }, { x: seg.cmd.x2, y: seg.cmd.y2 }, seg.end];
  let t0 = 0;
  const edges: Edge[] = [];
  for (const cut of cuts) {
    const local = (cut.t - t0) / (1 - t0);
    if (!(local > 1e-8 && local < 1 - 1e-8)) return null;
    const split = deCasteljau(bez[0], bez[1], bez[2], bez[3], local);
    edges.push({
      start: split.left[0],
      end: split.left[3],
      cutStart: edges.length > 0,
      text: cubicCommand(split.left[1], split.left[2], split.left[3]),
      sample: sampleOf(split.left[0], split.left[1], split.left[2], split.left[3]),
    });
    bez = split.right;
    t0 = cut.t;
  }
  edges.push({
    start: bez[0],
    end: bez[3],
    cutStart: true,
    text: cubicCommand(bez[1], bez[2], bez[3]),
    sample: sampleOf(bez[0], bez[1], bez[2], bez[3]),
  });
  return edges;
}

function splitArc(seg: DrawSeg, cuts: Hit[], matrix: Affine | null): Edge[] | null {
  if (!seg.cmd) return null;
  const center = endpointToCenter(seg.start.x, seg.start.y, seg.end.x, seg.end.y, seg.cmd.large, seg.cmd.sweep, seg.cmd.rx, seg.cmd.ry, seg.cmd.angle);
  if (!center) return null;
  const alongOf = (point: Pt): number | null => {
    if (dist(point, seg.start) <= 1e-6) return 0;
    if (dist(point, seg.end) <= 1e-6) return center.dtheta;
    const unit = toUnit(point.x, point.y, center);
    return offsetAlong(Math.atan2(unit.y, unit.x), center.theta1, center.dtheta);
  };
  const sampleAt = (a: number, b: number): Pt => {
    const theta = center.theta1 + (a + b) / 2;
    return apply(matrix, fromUnit(Math.cos(theta), Math.sin(theta), center));
  };
  if (cuts.length === 0) {
    return [{
      start: seg.start,
      end: seg.end,
      cutStart: false,
      text: seg.cmd.raw.trim(),
      sample: sampleAt(0, center.dtheta),
    }];
  }
  const marks = [seg.start, ...cuts.map((hit) => hit.at), seg.end];
  const edges: Edge[] = [];
  for (let i = 0; i < marks.length - 1; i += 1) {
    const start = marks[i];
    const end = i === marks.length - 2 ? seg.end : marks[i + 1];
    const a = alongOf(start);
    const b = alongOf(end);
    if (a == null || b == null) return null;
    const delta = b - a;
    const large = Math.abs(delta) > Math.PI + 1e-8 ? 1 : 0;
    if (!pieceFitsArc(start, end, seg.cmd, large)) return null;
    edges.push({
      start,
      end,
      cutStart: i > 0,
      text: arcCommand(seg.cmd.rx, seg.cmd.ry, seg.cmd.angle, large, seg.cmd.sweep, end),
      sample: sampleAt(a, b),
    });
  }
  return edges;
}

function edgesFor(segs: DrawSeg[], hits: Hit[], matrix: Affine | null): Edge[] | null {
  const edges: Edge[] = [];
  for (let index = 0; index < segs.length; index += 1) {
    const seg = segs[index];
    const cuts = hits.filter((hit) => hit.seg === index && !hit.vertex).sort((a, b) => a.t - b.t);
    const vertex = hits.some((hit) => hit.seg === index && hit.vertex);
    let parts: Edge[] | null;
    if (seg.kind === 'C' && seg.cmd) parts = splitCubic(seg, cuts, matrix);
    else if (seg.kind === 'A' && seg.cmd) parts = splitArc(seg, cuts, matrix);
    else if (unsupportedKind(seg.kind)) {
      if (!seg.cmd) return null;
      parts = [{
        start: seg.start,
        end: seg.end,
        cutStart: false,
        text: seg.cmd.raw.trim(),
        sample: apply(matrix, lerp(seg.start, seg.end, 0.5)),
      }];
    } else {
      const points = [seg.start, ...cuts.map((hit) => hit.at), seg.end];
      parts = [];
      for (let i = 0; i < points.length - 1; i += 1) {
        const start = points[i];
        const end = points[i + 1];
        if (dist(start, end) <= 1e-9) continue;
        const whole = cuts.length === 0 && !vertex;
        parts.push({
          start,
          end,
          cutStart: i > 0,
          text: whole && seg.cmd ? seg.cmd.raw.trim() : lineCommand(start, end),
          sample: apply(matrix, lerp(start, end, 0.5)),
        });
      }
    }
    if (!parts) return null;
    if (vertex && parts.length > 0) parts[0].cutStart = true;
    edges.push(...parts);
  }
  return edges;
}

function groupsOf(subpath: SubpathModel, edges: Edge[]): Edge[][] {
  const cutAt = edges.map((edge, index) => (edge.cutStart ? index : -1)).filter((index) => index >= 0);
  if (cutAt.length === 0) return [edges];
  if (!subpath.closed) {
    const groups: Edge[][] = [];
    let current: Edge[] = [];
    edges.forEach((edge) => {
      if (edge.cutStart && current.length > 0) {
        groups.push(current);
        current = [];
      }
      current.push(edge);
    });
    if (current.length > 0) groups.push(current);
    return groups;
  }
  if (cutAt.length === 1) {
    const index = cutAt[0];
    return [edges.slice(index).concat(edges.slice(0, index))];
  }
  const start = cutAt[0];
  const rotated = edges.slice(start).concat(edges.slice(0, start));
  const groups: Edge[][] = [];
  let current: Edge[] = [];
  rotated.forEach((edge) => {
    if (edge.cutStart && current.length > 0) {
      groups.push(current);
      current = [];
    }
    current.push(edge);
  });
  if (current.length > 0) groups.push(current);
  return groups;
}

function emitChain(edges: Edge[], startRaw: string | null): string {
  const head = startRaw ?? `M${fmt(edges[0].start.x)},${fmt(edges[0].start.y)}`;
  return [head.trim(), ...edges.map((edge) => edge.text.trim()).filter(Boolean)].join(' ');
}

function subpathCloud(segs: DrawSeg[], stroke: Stroke, matrix: Affine | null): Cloud {
  const distances = segs.flatMap((seg) => segmentSamples(seg, matrix, 16).map((point) => distToStroke(point, stroke)));
  if (distances.length === 0) return 'out';
  return classify(distances, stroke.radius);
}

/**
 * Recorta el d con la cápsula del trazo. Los puntos del trazo y el radio
 * están en el espacio del padre. La matriz lleva el d local a ese espacio.
 * null en la matriz es la identidad.
 */
export function eraserPathData(
  d: string,
  points: Pt[],
  radius: number,
  matrix: Affine | null,
): EraserResult {
  if (!(radius > ERASER_RADIUS_MIN && radius <= ERASER_RADIUS_MAX)) return { status: 'invalid' };
  if (!points.every((point) => Number.isFinite(point.x) && Number.isFinite(point.y))) return { status: 'invalid' };
  const strokePoints = collapseStroke(points);
  if (strokePoints.length < 2) return { status: 'invalid' };
  let length = 0;
  for (let i = 1; i < strokePoints.length; i += 1) length += dist(strokePoints[i - 1], strokePoints[i]);
  if (length <= NODE_EPS) return { status: 'invalid' };
  const model = parsePathModel(d);
  if (!model) return { status: 'invalid' };
  const stroke: Stroke = { points: strokePoints, radius };
  const atoms: { d: string; chain: boolean }[] = [];
  let mutated = false;
  for (const subpath of model.subpaths) {
    const segs = drawingSegments(subpath);
    const scan = scanSegments(segs, subpath.closed, stroke, matrix);
    if (!scan) return { status: 'invalid' };
    if (subpath.closed && scan.hits.length % 2 === 1) return { status: 'invalid' };
    if (scan.hits.length === 0) {
      const cloud = subpathCloud(segs, stroke, matrix);
      if (cloud === 'bad') return { status: 'invalid' };
      if (cloud === 'in') {
        mutated = true;
        continue;
      }
      atoms.push({ d: subpath.raw.trim(), chain: false });
      continue;
    }
    const edges = edgesFor(segs, scan.hits, matrix);
    if (!edges || edges.length === 0) return { status: 'invalid' };
    const groups = groupsOf(subpath, edges);
    const startRaw = subpath.commands[0]?.op === 'M' ? subpath.commands[0].raw.trim() : null;
    let kept = 0;
    for (let index = 0; index < groups.length; index += 1) {
      const group = groups[index];
      const cloud = classify(group.map((edge) => distToStroke(edge.sample, stroke)), stroke.radius);
      if (cloud === 'bad') return { status: 'invalid' };
      if (cloud === 'in') {
        mutated = true;
        continue;
      }
      const text = emitChain(group, !subpath.closed && index === 0 ? startRaw : null);
      if (!parsePathModel(text)) return { status: 'invalid' };
      atoms.push({ d: text, chain: true });
      kept += 1;
      mutated = true;
    }
    if (kept === 0) mutated = true;
  }
  if (!mutated) return { status: 'unchanged' };
  if (atoms.length === 0) return { status: 'remove' };
  const objects: string[][] = [];
  let current: string[] = [];
  let seenChain = false;
  atoms.forEach((atom) => {
    if (atom.chain && seenChain) {
      objects.push(current);
      current = [atom.d];
    } else {
      current.push(atom.d);
      if (atom.chain) seenChain = true;
    }
  });
  if (current.length > 0) objects.push(current);
  const pieces = objects.map((parts) => parts.join(' ')).filter((piece) => piece.trim().length > 0);
  if (pieces.length === 0) return { status: 'remove' };
  if (pieces.some((piece) => !parsePathModel(piece))) return { status: 'invalid' };
  return { status: 'pieces', pieces };
}
