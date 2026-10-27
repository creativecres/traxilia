/**
 * Geometría transitoria para el snap.
 * Lee un d y una matriz. No escribe el documento y no convierte A en C.
 */
import type { SubpathModel } from '../geometry/joinSplitOps';
import { parsePathModel } from '../geometry/joinSplitOps';
import type { AxisCandidate, PointCandidate, ScreenScale, SnapBox } from './types';

export type Affine = [number, number, number, number, number, number];

export interface GeomPoint {
  id: string;
  sourceId: string;
  kind: 'endpoint' | 'midpoint' | 'segment' | 'intersection';
  x: number;
  y: number;
}

interface Pt {
  x: number;
  y: number;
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

interface GeomSegment {
  key: string;
  pathId: string;
  kind: 'L' | 'C' | 'A';
  start: Pt;
  end: Pt;
  c1?: Pt;
  c2?: Pt;
  arc?: CenterArc;
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

export interface GeomIndex {
  segments: GeomSegment[];
  points: GeomPoint[];
}

interface PathEntry {
  id: string;
  d: string;
  matrix: Affine;
}

const TAU = Math.PI * 2;
const IDENTITY: Affine = [1, 0, 0, 1, 0, 0];

export const emptyIndex = (): GeomIndex => ({ segments: [], points: [] });

function hypot(x: number, y: number): number {
  return Math.hypot(x, y);
}

function dist2(a: Pt, b: Pt): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return dx * dx + dy * dy;
}

function cross(ax: number, ay: number, bx: number, by: number): number {
  return ax * by - ay * bx;
}

function isIdentity(matrix: Affine): boolean {
  return matrix.every((value, index) => Math.abs(value - IDENTITY[index]) < 1e-9);
}

function mapPoint(x: number, y: number, matrix: Affine): Pt {
  return {
    x: matrix[0] * x + matrix[2] * y + matrix[4],
    y: matrix[1] * x + matrix[3] * y + matrix[5],
  };
}

function mapVector(x: number, y: number, matrix: Affine): Pt {
  return {
    x: matrix[0] * x + matrix[2] * y,
    y: matrix[1] * x + matrix[3] * y,
  };
}

function solveCubic(a: number, b: number, c: number, d: number): number[] {
  const eps = 1e-12;
  if (Math.abs(a) < eps) {
    if (Math.abs(b) < eps) {
      if (Math.abs(c) < eps) return [];
      return [-d / c];
    }
    const disc = c * c - 4 * b * d;
    if (disc < -eps) return [];
    if (Math.abs(disc) <= eps) return [-c / (2 * b)];
    const s = Math.sqrt(disc);
    return [(-c + s) / (2 * b), (-c - s) / (2 * b)];
  }
  const A = b / a;
  const B = c / a;
  const C = d / a;
  const p = B - (A * A) / 3;
  const q = (2 * A * A * A) / 27 - (A * B) / 3 + C;
  const disc = (q * q) / 4 + (p * p * p) / 27;
  const shift = A / 3;
  if (disc > 1e-12) {
    const s = Math.sqrt(disc);
    const u = Math.cbrt(-q / 2 + s);
    const v = Math.cbrt(-q / 2 - s);
    return [u + v - shift];
  }
  if (disc >= -1e-12) {
    const u = Math.cbrt(-q / 2);
    return [2 * u - shift, -u - shift];
  }
  const r = Math.sqrt(Math.max(0, -p / 3));
  const arg = r === 0 ? 0 : Math.min(1, Math.max(-1, (-q / 2) / (r * r * r)));
  const phi = Math.acos(arg);
  return [
    2 * r * Math.cos(phi / 3) - shift,
    2 * r * Math.cos((phi + TAU) / 3) - shift,
    2 * r * Math.cos((phi + 2 * TAU) / 3) - shift,
  ];
}

export function bezier(p0: Pt, p1: Pt, p2: Pt, p3: Pt, t: number): Pt {
  const u = 1 - t;
  return {
    x: u * u * u * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t * t * t * p3.x,
    y: u * u * u * p0.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t * t * t * p3.y,
  };
}

function bezierDeriv(p0: Pt, p1: Pt, p2: Pt, p3: Pt, t: number): Pt {
  const u = 1 - t;
  return {
    x: 3 * u * u * (p1.x - p0.x) + 6 * u * t * (p2.x - p1.x) + 3 * t * t * (p3.x - p2.x),
    y: 3 * u * u * (p1.y - p0.y) + 6 * u * t * (p2.y - p1.y) + 3 * t * t * (p3.y - p2.y),
  };
}

function bezierSecond(p0: Pt, p1: Pt, p2: Pt, p3: Pt, t: number): Pt {
  const u = 1 - t;
  return {
    x: 6 * u * (p2.x - 2 * p1.x + p0.x) + 6 * t * (p3.x - 2 * p2.x + p1.x),
    y: 6 * u * (p2.y - 2 * p1.y + p0.y) + 6 * t * (p3.y - 2 * p2.y + p1.y),
  };
}

function endpointToCenter(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  large: number,
  sweep: number,
  rx: number,
  ry: number,
  phiDeg: number,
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

function fromUnit(ux: number, uy: number, arc: CenterArc): Pt {
  const cos = Math.cos(arc.phi);
  const sin = Math.sin(arc.phi);
  return {
    x: arc.cx + arc.rx * cos * ux - arc.ry * sin * uy,
    y: arc.cy + arc.rx * sin * ux + arc.ry * cos * uy,
  };
}

function toUnit(px: number, py: number, arc: CenterArc): Pt {
  const dx = px - arc.cx;
  const dy = py - arc.cy;
  const cos = Math.cos(arc.phi);
  const sin = Math.sin(arc.phi);
  return {
    x: (cos * dx + sin * dy) / arc.rx,
    y: (-sin * dx + cos * dy) / arc.ry,
  };
}

function offsetAlong(theta: number, theta1: number, dtheta: number): number | null {
  if (!Number.isFinite(theta) || !Number.isFinite(theta1) || !Number.isFinite(dtheta)) return null;
  let delta = theta - theta1;
  if (dtheta >= 0) {
    for (let i = 0; i < 4 && delta < -1e-7; i += 1) delta += TAU;
    for (let i = 0; i < 4 && delta > TAU + 1e-7; i += 1) delta -= TAU;
    if (!Number.isFinite(delta) || delta < -1e-6 || delta > dtheta + 1e-6) return null;
    return delta;
  }
  for (let i = 0; i < 4 && delta > 1e-7; i += 1) delta -= TAU;
  for (let i = 0; i < 4 && delta < -TAU - 1e-7; i += 1) delta += TAU;
  if (!Number.isFinite(delta) || delta > 1e-6 || delta < dtheta - 1e-6) return null;
  return delta;
}

function arcPoint(arc: CenterArc, theta: number): Pt {
  return fromUnit(Math.cos(theta), Math.sin(theta), arc);
}

function arcAt(arc: CenterArc, t: number): Pt {
  return arcPoint(arc, arc.theta1 + arc.dtheta * t);
}

function onArc(arc: CenterArc, point: Pt): boolean {
  const unit = toUnit(point.x, point.y, arc);
  if (Math.abs(unit.x * unit.x + unit.y * unit.y - 1) > 2e-3) return false;
  return offsetAlong(Math.atan2(unit.y, unit.x), arc.theta1, arc.dtheta) != null;
}

/** Punto medio paramétrico del arco. No es el centro de la cuerda. */
export function arcMidpoint(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  rx: number,
  ry: number,
  angle: number,
  large: number,
  sweep: number,
): Pt | null {
  const arc = endpointToCenter(x1, y1, x2, y2, large, sweep, rx, ry, angle);
  if (!arc || Math.abs(arc.dtheta) < 1e-9) return null;
  return arcAt(arc, 0.5);
}

export function lineMidpoint(ax: number, ay: number, bx: number, by: number): Pt {
  return { x: (ax + bx) / 2, y: (ay + by) / 2 };
}

export function cubicMidpoint(p0: Pt, p1: Pt, p2: Pt, p3: Pt): Pt {
  return bezier(p0, p1, p2, p3, 0.5);
}

function placeArc(
  start: Pt,
  end: Pt,
  rx: number,
  ry: number,
  angle: number,
  large: number,
  sweep: number,
  matrix: Affine,
): CenterArc | null {
  if (isIdentity(matrix)) return endpointToCenter(start.x, start.y, end.x, end.y, large, sweep, rx, ry, angle);
  const local = endpointToCenter(start.x, start.y, end.x, end.y, large, sweep, rx, ry, angle);
  if (!local || Math.abs(local.dtheta) < 1e-9) return null;
  const center = mapPoint(local.cx, local.cy, matrix);
  const cosP = Math.cos(local.phi);
  const sinP = Math.sin(local.phi);
  const u = mapVector(local.rx * cosP, local.rx * sinP, matrix);
  const v = mapVector(-local.ry * sinP, local.ry * cosP, matrix);
  const m00 = u.x * u.x + v.x * v.x;
  const m11 = u.y * u.y + v.y * v.y;
  const m01 = u.x * v.x + u.y * v.y;
  const sum = m00 + m11;
  const delta = hypot(m00 - m11, 2 * m01);
  const nrx = Math.sqrt(Math.max(0, (sum + delta) / 2));
  const nry = Math.sqrt(Math.max(0, (sum - delta) / 2));
  if (!(nrx > 1e-8) || !(nry > 1e-8)) return null;
  const nphi = 0.5 * Math.atan2(2 * m01, m00 - m11);
  const midTheta = local.theta1 + local.dtheta / 2;
  const midLocal = arcPoint(local, midTheta);
  const mid = mapPoint(midLocal.x, midLocal.y, matrix);
  const nextStart = mapPoint(start.x, start.y, matrix);
  const nextEnd = mapPoint(end.x, end.y, matrix);
  const angleOf = (px: number, py: number): number => {
    const dx = px - center.x;
    const dy = py - center.y;
    const c = Math.cos(nphi);
    const s = Math.sin(nphi);
    return Math.atan2((-s * dx + c * dy) / nry, (c * dx + s * dy) / nrx);
  };
  const startAngle = angleOf(nextStart.x, nextStart.y);
  const endAngle = angleOf(nextEnd.x, nextEnd.y);
  const midAngle = angleOf(mid.x, mid.y);
  const wrap = (value: number): number => {
    const turned = value % TAU;
    return turned < 0 ? turned + TAU : turned;
  };
  let ccw = endAngle - startAngle;
  while (ccw <= 1e-9) ccw += TAU;
  while (ccw > TAU) ccw -= TAU;
  const onCcw = wrap(midAngle - startAngle) <= ccw + 1e-4;
  const signed = onCcw ? ccw : ccw - TAU;
  const nextSweep = onCcw ? 1 : 0;
  const nextLarge = Math.abs(signed) > Math.PI + 1e-4 ? 1 : 0;
  return endpointToCenter(
    nextStart.x,
    nextStart.y,
    nextEnd.x,
    nextEnd.y,
    nextLarge,
    nextSweep,
    nrx,
    nry,
    (nphi * 180) / Math.PI,
  );
}

function boundsOf(points: Pt[], pad = 0): Pick<GeomSegment, 'minX' | 'minY' | 'maxX' | 'maxY'> {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const point of points) {
    minX = Math.min(minX, point.x);
    minY = Math.min(minY, point.y);
    maxX = Math.max(maxX, point.x);
    maxY = Math.max(maxY, point.y);
  }
  return { minX: minX - pad, minY: minY - pad, maxX: maxX + pad, maxY: maxY + pad };
}

function overlaps(
  a: Pick<GeomSegment, 'minX' | 'minY' | 'maxX' | 'maxY'>,
  b: Pick<GeomSegment, 'minX' | 'minY' | 'maxX' | 'maxY'>,
): boolean {
  return a.minX <= b.maxX && b.minX <= a.maxX && a.minY <= b.maxY && b.minY <= a.maxY;
}

function pushPoint(into: GeomPoint[], point: GeomPoint, seen: Set<string>): void {
  const key = `${point.kind}:${point.x.toFixed(4)}:${point.y.toFixed(4)}:${point.sourceId}`;
  if (seen.has(key)) return;
  seen.add(key);
  into.push(point);
}

function segmentFrom(
  pathId: string,
  subIndex: number,
  cmdIndex: number,
  kind: 'L' | 'C' | 'A',
  start: Pt,
  end: Pt,
  extra: Partial<GeomSegment>,
  samples: Pt[],
): GeomSegment {
  return {
    key: `${pathId}:${subIndex}:${cmdIndex}`,
    pathId,
    kind,
    start,
    end,
    ...extra,
    ...boundsOf(samples),
  };
}

function addSubpath(
  pathId: string,
  subIndex: number,
  sub: SubpathModel,
  matrix: Affine,
  segments: GeomSegment[],
  points: GeomPoint[],
  seen: Set<string>,
): void {
  const start = mapPoint(sub.start.x, sub.start.y, matrix);
  pushPoint(points, {
    id: `endpoint:${pathId}:${subIndex}:start`,
    sourceId: pathId,
    kind: 'endpoint',
    x: start.x,
    y: start.y,
  }, seen);
  let prev = { x: sub.start.x, y: sub.start.y };
  let lastQuadControl: Pt | null = null; // Para comandos T (smooth quadratic)
  const markEnd = (cmdIndex: number, point: Pt) => {
    pushPoint(points, {
      id: `endpoint:${pathId}:${subIndex}:${cmdIndex}`,
      sourceId: pathId,
      kind: 'endpoint',
      x: point.x,
      y: point.y,
    }, seen);
  };
  sub.commands.forEach((cmd, cmdIndex) => {
    if (cmd.op === 'M') {
      prev = { x: cmd.x, y: cmd.y };
      lastQuadControl = null;
      return;
    }
    if (cmd.op === 'Z') {
      const end = { x: sub.start.x, y: sub.start.y };
      if (dist2(prev, end) > 1e-12) {
        const a = mapPoint(prev.x, prev.y, matrix);
        const b = mapPoint(end.x, end.y, matrix);
        segments.push(segmentFrom(pathId, subIndex, cmdIndex, 'L', a, b, {}, [a, b]));
        points.push(midpointPoint(pathId, subIndex, cmdIndex, lineMidpoint(a.x, a.y, b.x, b.y)));
      }
      prev = end;
      lastQuadControl = null;
      return;
    }
    const end = { x: cmd.x, y: cmd.y };
    const a = mapPoint(prev.x, prev.y, matrix);
    const b = mapPoint(end.x, end.y, matrix);
    if (cmd.op === 'L' || cmd.op === 'H' || cmd.op === 'V') {
      segments.push(segmentFrom(pathId, subIndex, cmdIndex, 'L', a, b, {}, [a, b]));
      points.push(midpointPoint(pathId, subIndex, cmdIndex, lineMidpoint(a.x, a.y, b.x, b.y)));
      markEnd(cmdIndex, b);
      lastQuadControl = null;
    } else if ((cmd.op === 'C' || cmd.op === 'S') && Number.isFinite(cmd.x1)) {
      const c1 = mapPoint(cmd.x1, cmd.y1, matrix);
      const c2 = mapPoint(cmd.x2, cmd.y2, matrix);
      segments.push(segmentFrom(pathId, subIndex, cmdIndex, 'C', a, b, { c1, c2 }, [a, c1, c2, b]));
      points.push(midpointPoint(pathId, subIndex, cmdIndex, cubicMidpoint(a, c1, c2, b)));
      markEnd(cmdIndex, b);
      lastQuadControl = null;
    } else if (cmd.op === 'Q' && Number.isFinite(cmd.x1)) {
      // Quadratic bezier: Q x1 y1 x y
      const control = { x: cmd.x1, y: cmd.y1 };
      const c1 = mapPoint(control.x, control.y, matrix);
      // Convertir a cúbica para consistencia
      // Quadratic (0,0) -> (c1) -> (end) se convierte a cúbica:
      // Control 1 = (2/3)*c1 + (1/3)*start
      // Control 2 = (2/3)*c1 + (1/3)*end
      const cubicC1 = {
        x: (2 / 3) * c1.x + (1 / 3) * a.x,
        y: (2 / 3) * c1.y + (1 / 3) * a.y,
      };
      const cubicC2 = {
        x: (2 / 3) * c1.x + (1 / 3) * b.x,
        y: (2 / 3) * c1.y + (1 / 3) * b.y,
      };
      segments.push(segmentFrom(pathId, subIndex, cmdIndex, 'C', a, b, { c1: cubicC1, c2: cubicC2 }, [a, cubicC1, cubicC2, b]));
      points.push(midpointPoint(pathId, subIndex, cmdIndex, cubicMidpoint(a, cubicC1, cubicC2, b)));
      markEnd(cmdIndex, b);
      lastQuadControl = control;
    } else if (cmd.op === 'T') {
      // Smooth quadratic: T x y
      // Si el comando anterior fue Q o T, el punto de control es reflexión del anterior
      // Si no, es una línea recta
      let control: Pt;
      if (lastQuadControl) {
        // Reflexión del punto de control anterior respecto al punto actual
        control = {
          x: 2 * prev.x - lastQuadControl.x,
          y: 2 * prev.y - lastQuadControl.y,
        };
      } else {
        // Sin control anterior, es una línea recta
        control = prev;
      }
      const c1 = mapPoint(control.x, control.y, matrix);
      const cubicC1 = {
        x: (2 / 3) * c1.x + (1 / 3) * a.x,
        y: (2 / 3) * c1.y + (1 / 3) * a.y,
      };
      const cubicC2 = {
        x: (2 / 3) * c1.x + (1 / 3) * b.x,
        y: (2 / 3) * c1.y + (1 / 3) * b.y,
      };
      if (dist2(control, prev) > 1e-12) {
        segments.push(segmentFrom(pathId, subIndex, cmdIndex, 'C', a, b, { c1: cubicC1, c2: cubicC2 }, [a, cubicC1, cubicC2, b]));
        points.push(midpointPoint(pathId, subIndex, cmdIndex, cubicMidpoint(a, cubicC1, cubicC2, b)));
      } else {
        segments.push(segmentFrom(pathId, subIndex, cmdIndex, 'L', a, b, {}, [a, b]));
        points.push(midpointPoint(pathId, subIndex, cmdIndex, lineMidpoint(a.x, a.y, b.x, b.y)));
      }
      markEnd(cmdIndex, b);
      lastQuadControl = control;
    } else if (cmd.op === 'A') {
      const arc = placeArc(prev, end, cmd.rx, cmd.ry, cmd.angle, cmd.large, cmd.sweep, matrix);
      if (arc) {
        const samples = [a, b];
        for (let i = 1; i < 16; i += 1) samples.push(arcAt(arc, i / 16));
        segments.push(segmentFrom(pathId, subIndex, cmdIndex, 'A', a, b, { arc }, samples));
        const mid = arcAt(arc, 0.5);
        points.push(midpointPoint(pathId, subIndex, cmdIndex, mid));
      } else if (dist2(a, b) > 1e-12) {
        segments.push(segmentFrom(pathId, subIndex, cmdIndex, 'L', a, b, {}, [a, b]));
        points.push(midpointPoint(pathId, subIndex, cmdIndex, lineMidpoint(a.x, a.y, b.x, b.y)));
      }
      markEnd(cmdIndex, b);
      lastQuadControl = null;
    }
    prev = end;
  });
}

function midpointPoint(pathId: string, subIndex: number, cmdIndex: number, point: Pt): GeomPoint {
  return {
    id: `midpoint:${pathId}:${subIndex}:${cmdIndex}`,
    sourceId: pathId,
    kind: 'midpoint',
    x: point.x,
    y: point.y,
  };
}

function dedupePoints(points: Pt[]): Pt[] {
  const out: Pt[] = [];
  for (const point of points) {
    if (out.some((item) => dist2(item, point) < 1e-6)) continue;
    out.push(point);
  }
  return out;
}

function closestLine(a: Pt, b: Pt, q: Pt): Pt {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len2 = dx * dx + dy * dy;
  if (len2 < 1e-18) return a;
  const u = Math.min(1, Math.max(0, ((q.x - a.x) * dx + (q.y - a.y) * dy) / len2));
  return { x: a.x + u * dx, y: a.y + u * dy };
}

function closestCubic(p0: Pt, p1: Pt, p2: Pt, p3: Pt, q: Pt): Pt {
  let best = p0;
  let bestD = dist2(p0, q);
  const consider = (t: number) => {
    const clamped = Math.min(1, Math.max(0, t));
    const point = bezier(p0, p1, p2, p3, clamped);
    const d = dist2(point, q);
    if (d < bestD) {
      best = point;
      bestD = d;
    }
  };
  consider(0);
  consider(1);
  for (let i = 1; i < 8; i += 1) {
    let t = i / 8;
    for (let step = 0; step < 8; step += 1) {
      const b = bezier(p0, p1, p2, p3, t);
      const d1 = bezierDeriv(p0, p1, p2, p3, t);
      const d2 = bezierSecond(p0, p1, p2, p3, t);
      const num = (b.x - q.x) * d1.x + (b.y - q.y) * d1.y;
      const den = d1.x * d1.x + d1.y * d1.y + (b.x - q.x) * d2.x + (b.y - q.y) * d2.y;
      if (Math.abs(den) < 1e-14) break;
      const next = t - num / den;
      if (next < 0 || next > 1) break;
      t = next;
    }
    consider(t);
  }
  return best;
}

function closestArc(arc: CenterArc, q: Pt): Pt {
  let best = arcAt(arc, 0);
  let bestD = dist2(best, q);
  const steps = 24;
  for (let i = 0; i <= steps; i += 1) {
    let theta = arc.theta1 + arc.dtheta * (i / steps);
    for (let step = 0; step < 6; step += 1) {
      const c = Math.cos(theta);
      const s = Math.sin(theta);
      const point = fromUnit(c, s, arc);
      const deriv = fromUnit(-s, c, arc);
      deriv.x -= arc.cx;
      deriv.y -= arc.cy;
      const second = fromUnit(-c, -s, arc);
      second.x -= arc.cx;
      second.y -= arc.cy;
      const num = (point.x - q.x) * deriv.x + (point.y - q.y) * deriv.y;
      const den = deriv.x * deriv.x + deriv.y * deriv.y + (point.x - q.x) * second.x + (point.y - q.y) * second.y;
      if (Math.abs(den) < 1e-14) break;
      const step = num / den;
      if (!Number.isFinite(step) || Math.abs(step) > Math.PI) break;
      theta -= step;
    }
    const along = offsetAlong(theta, arc.theta1, arc.dtheta);
    const point = along == null ? arcAt(arc, i / steps) : arcPoint(arc, theta);
    const d = dist2(point, q);
    if (d < bestD) {
      best = point;
      bestD = d;
    }
  }
  return best;
}

export function closestOnSegment(segment: GeomSegment, query: Pt): Pt {
  if (segment.kind === 'C' && segment.c1 && segment.c2) return closestCubic(segment.start, segment.c1, segment.c2, segment.end, query);
  if (segment.kind === 'A' && segment.arc) return closestArc(segment.arc, query);
  return closestLine(segment.start, segment.end, query);
}

function intersectLines(a: Pt, b: Pt, c: Pt, d: Pt): Pt | null {
  const rx = b.x - a.x;
  const ry = b.y - a.y;
  const sx = d.x - c.x;
  const sy = d.y - c.y;
  const den = cross(rx, ry, sx, sy);
  const scale = hypot(rx, ry) * hypot(sx, sy);
  if (Math.abs(den) <= 1e-9 * Math.max(scale, 1)) return null;
  const qpx = c.x - a.x;
  const qpy = c.y - a.y;
  const t = cross(qpx, qpy, sx, sy) / den;
  const u = cross(qpx, qpy, rx, ry) / den;
  if (t < -1e-7 || t > 1 + 1e-7 || u < -1e-7 || u > 1 + 1e-7) return null;
  return { x: a.x + t * rx, y: a.y + t * ry };
}

function onSegment(point: Pt, a: Pt, b: Pt): boolean {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len2 = dx * dx + dy * dy;
  if (len2 < 1e-18) return dist2(point, a) < 1e-8;
  const u = ((point.x - a.x) * dx + (point.y - a.y) * dy) / len2;
  if (u < -1e-6 || u > 1 + 1e-6) return false;
  const px = a.x + u * dx;
  const py = a.y + u * dy;
  return dist2(point, { x: px, y: py }) <= 1e-6;
}

function intersectLineCubic(a: Pt, b: Pt, p0: Pt, p1: Pt, p2: Pt, p3: Pt): Pt[] {
  const dir = { x: b.x - a.x, y: b.y - a.y };
  const side = (p: Pt) => cross(dir.x, dir.y, p.x - a.x, p.y - a.y);
  const c1 = { x: 3 * (p1.x - p0.x), y: 3 * (p1.y - p0.y) };
  const c2 = { x: 3 * (p0.x - 2 * p1.x + p2.x), y: 3 * (p0.y - 2 * p1.y + p2.y) };
  const c3 = { x: p3.x - p0.x + 3 * (p1.x - p2.x), y: p3.y - p0.y + 3 * (p1.y - p2.y) };
  const coeff = (p: Pt) => cross(dir.x, dir.y, p.x, p.y);
  const roots = solveCubic(coeff(c3), coeff(c2), coeff(c1), side(p0));
  const hits: Pt[] = [];
  for (const root of roots) {
    if (!Number.isFinite(root) || root < -1e-6 || root > 1 + 1e-6) continue;
    const t = Math.min(1, Math.max(0, root));
    const at = bezier(p0, p1, p2, p3, t);
    if (onSegment(at, a, b)) hits.push(at);
  }
  return dedupePoints(hits);
}

function intersectLineArc(a: Pt, b: Pt, arc: CenterArc): Pt[] {
  const p = toUnit(a.x, a.y, arc);
  const q = toUnit(b.x, b.y, arc);
  const dx = q.x - p.x;
  const dy = q.y - p.y;
  const aa = dx * dx + dy * dy;
  if (aa < 1e-18) return [];
  const bb = 2 * (p.x * dx + p.y * dy);
  const cc = p.x * p.x + p.y * p.y - 1;
  const disc = bb * bb - 4 * aa * cc;
  if (disc < -1e-8) return [];
  const root = Math.sqrt(Math.max(0, disc));
  const hits: Pt[] = [];
  for (const t of [(-bb - root) / (2 * aa), (-bb + root) / (2 * aa)]) {
    if (!Number.isFinite(t) || t < -1e-6 || t > 1 + 1e-6) continue;
    const at = fromUnit(p.x + t * dx, p.y + t * dy, arc);
    if (onArc(arc, at)) hits.push(at);
  }
  return dedupePoints(hits);
}

function splitBezier(p0: Pt, p1: Pt, p2: Pt, p3: Pt): { left: [Pt, Pt, Pt, Pt]; right: [Pt, Pt, Pt, Pt] } {
  const mid = (u: Pt, v: Pt): Pt => ({ x: (u.x + v.x) / 2, y: (u.y + v.y) / 2 });
  const p01 = mid(p0, p1);
  const p12 = mid(p1, p2);
  const p23 = mid(p2, p3);
  const p012 = mid(p01, p12);
  const p123 = mid(p12, p23);
  const p0123 = mid(p012, p123);
  return { left: [p0, p01, p012, p0123], right: [p0123, p123, p23, p3] };
}

function chordError(p0: Pt, p1: Pt, p2: Pt, p3: Pt): number {
  const dx = p3.x - p0.x;
  const dy = p3.y - p0.y;
  const len = hypot(dx, dy);
  const dist = (p: Pt) => {
    if (len < 1e-9) return hypot(p.x - p0.x, p.y - p0.y);
    return Math.abs(cross(dx, dy, p.x - p0.x, p.y - p0.y)) / len;
  };
  return Math.max(dist(p1), dist(p2));
}

function intersectCubics(a0: Pt, a1: Pt, a2: Pt, a3: Pt, b0: Pt, b1: Pt, b2: Pt, b3: Pt, into: Pt[]): void {
  type Curve = [Pt, Pt, Pt, Pt];
  const stack: { a: Curve; b: Curve; depth: number }[] = [{ a: [a0, a1, a2, a3], b: [b0, b1, b2, b3], depth: 0 }];
  let guard = 0;
  while (stack.length && guard < 4000) {
    guard += 1;
    const item = stack.pop();
    if (!item) break;
    if (!overlaps(boundsOf(item.a), boundsOf(item.b))) continue;
    const errA = chordError(...item.a);
    const errB = chordError(...item.b);
    if (item.depth > 12 || (errA < 0.02 && errB < 0.02)) {
      const hit = intersectLines(item.a[0], item.a[3], item.b[0], item.b[3]);
      if (hit) into.push(hit);
      continue;
    }
    if (errA >= errB) {
      const parts = splitBezier(...item.a);
      stack.push({ a: parts.left, b: item.b, depth: item.depth + 1 });
      stack.push({ a: parts.right, b: item.b, depth: item.depth + 1 });
    } else {
      const parts = splitBezier(...item.b);
      stack.push({ a: item.a, b: parts.left, depth: item.depth + 1 });
      stack.push({ a: item.a, b: parts.right, depth: item.depth + 1 });
    }
  }
}

function intersectCubicArc(p0: Pt, p1: Pt, p2: Pt, p3: Pt, arc: CenterArc, into: Pt[]): void {
  type Curve = [Pt, Pt, Pt, Pt];
  const stack: { curve: Curve; depth: number }[] = [{ curve: [p0, p1, p2, p3], depth: 0 }];
  const arcBox = boundsOf([arcAt(arc, 0), arcAt(arc, 0.25), arcAt(arc, 0.5), arcAt(arc, 0.75), arcAt(arc, 1)]);
  let guard = 0;
  while (stack.length && guard < 2000) {
    guard += 1;
    const item = stack.pop();
    if (!item) break;
    if (!overlaps(boundsOf(item.curve), arcBox)) continue;
    if (item.depth > 12 || chordError(...item.curve) < 0.02) {
      into.push(...intersectLineArc(item.curve[0], item.curve[3], arc));
      continue;
    }
    const parts = splitBezier(...item.curve);
    stack.push({ curve: parts.left, depth: item.depth + 1 });
    stack.push({ curve: parts.right, depth: item.depth + 1 });
  }
}

function intersectArcArc(a: CenterArc, b: CenterArc): Pt[] {
  const hits: Pt[] = [];
  const steps = 72;
  if (Math.abs(a.dtheta) < 1e-9) return hits;
  const value = (theta: number) => {
    const point = arcPoint(a, theta);
    const unit = toUnit(point.x, point.y, b);
    return unit.x * unit.x + unit.y * unit.y - 1;
  };
  let prevT = a.theta1;
  let prevF = value(prevT);
  for (let i = 1; i <= steps; i += 1) {
    const t = a.theta1 + a.dtheta * (i / steps);
    const f = value(t);
    if (prevF === 0 || prevF * f < 0) {
      let lo = prevT;
      let hi = t;
      let flo = prevF;
      for (let k = 0; k < 28; k += 1) {
        const mid = (lo + hi) / 2;
        const fm = value(mid);
        if (flo * fm <= 0) hi = mid;
        else {
          lo = mid;
          flo = fm;
        }
      }
      const point = arcPoint(a, (lo + hi) / 2);
      if (onArc(b, point)) hits.push(point);
    }
    prevT = t;
    prevF = f;
  }
  return dedupePoints(hits);
}

function pairHits(left: GeomSegment, right: GeomSegment): Pt[] {
  if (left.kind === 'L' && right.kind === 'L') {
    const hit = intersectLines(left.start, left.end, right.start, right.end);
    return hit ? [hit] : [];
  }
  if (left.kind === 'L' && right.kind === 'C' && right.c1 && right.c2) {
    return intersectLineCubic(left.start, left.end, right.start, right.c1, right.c2, right.end);
  }
  if (left.kind === 'C' && right.kind === 'L' && left.c1 && left.c2) {
    return intersectLineCubic(right.start, right.end, left.start, left.c1, left.c2, left.end);
  }
  if (left.kind === 'L' && right.kind === 'A' && right.arc) return intersectLineArc(left.start, left.end, right.arc);
  if (left.kind === 'A' && right.kind === 'L' && left.arc) return intersectLineArc(right.start, right.end, left.arc);
  if (left.kind === 'C' && right.kind === 'C' && left.c1 && left.c2 && right.c1 && right.c2) {
    const into: Pt[] = [];
    intersectCubics(left.start, left.c1, left.c2, left.end, right.start, right.c1, right.c2, right.end, into);
    return dedupePoints(into);
  }
  if (left.kind === 'C' && right.kind === 'A' && left.c1 && left.c2 && right.arc) {
    const into: Pt[] = [];
    intersectCubicArc(left.start, left.c1, left.c2, left.end, right.arc, into);
    return dedupePoints(into);
  }
  if (left.kind === 'A' && right.kind === 'C' && left.arc && right.c1 && right.c2) {
    const into: Pt[] = [];
    intersectCubicArc(right.start, right.c1, right.c2, right.end, left.arc, into);
    return dedupePoints(into);
  }
  if (left.kind === 'A' && right.kind === 'A' && left.arc && right.arc) return intersectArcArc(left.arc, right.arc);
  return [];
}

function adjacent(a: GeomSegment, b: GeomSegment): boolean {
  if (a.pathId !== b.pathId) return false;
  return dist2(a.end, b.start) < 1e-8 || dist2(b.end, a.start) < 1e-8 || dist2(a.start, b.start) < 1e-8 || dist2(a.end, b.end) < 1e-8;
}

export function indexGeometry(paths: PathEntry[]): GeomIndex {
  const segments: GeomSegment[] = [];
  const points: GeomPoint[] = [];
  const seen = new Set<string>();
  for (const path of paths) {
    const model = parsePathModel(path.d);
    if (!model) continue;
    const matrix = path.matrix?.length === 6 ? path.matrix : IDENTITY;
    model.subpaths.forEach((sub, subIndex) => addSubpath(path.id, subIndex, sub, matrix, segments, points, seen));
  }
  for (let i = 0; i < segments.length; i += 1) {
    for (let j = i + 1; j < segments.length; j += 1) {
      const left = segments[i];
      const right = segments[j];
      if (!overlaps(left, right)) continue;
      if (adjacent(left, right)) continue;
      const hits = dedupePoints(pairHits(left, right)).sort((a, b) => a.x - b.x || a.y - b.y);
      const [first, second] = left.key < right.key ? [left, right] : [right, left];
      hits.forEach((hit, index) => {
        points.push({
          id: `intersection:${first.key}:${second.key}:${index}`,
          sourceId: first.pathId,
          kind: 'intersection',
          x: hit.x,
          y: hit.y,
        });
      });
    }
  }
  return { segments, points };
}

function cssDist(dx: number, dy: number, scale: ScreenScale): number {
  return hypot(dx * scale.x, dy * scale.y);
}

function padOf(scale: ScreenScale, thresholdCss: number): number {
  const sx = Math.abs(scale.x) > 1e-9 ? Math.abs(scale.x) : 1;
  const sy = Math.abs(scale.y) > 1e-9 ? Math.abs(scale.y) : 1;
  return thresholdCss / Math.min(sx, sy) + 1e-3;
}

function boxGap(point: Pt, box: SnapBox): { dx: number; dy: number } {
  const dx = Math.max(box.x - point.x, 0, point.x - (box.x + box.width));
  const dy = Math.max(box.y - point.y, 0, point.y - (box.y + box.height));
  return { dx, dy };
}

function nearBox(point: Pt, box: SnapBox, scale: ScreenScale, thresholdCss: number): boolean {
  const gap = boxGap(point, box);
  return cssDist(gap.dx, gap.dy, scale) <= thresholdCss + 1e-6;
}

function queriesOf(box: SnapBox): Pt[] {
  const right = box.x + box.width;
  const bottom = box.y + box.height;
  const cx = box.x + box.width / 2;
  const cy = box.y + box.height / 2;
  return [
    { x: box.x, y: box.y },
    { x: right, y: box.y },
    { x: box.x, y: bottom },
    { x: right, y: bottom },
    { x: cx, y: box.y },
    { x: cx, y: bottom },
    { x: box.x, y: cy },
    { x: right, y: cy },
    { x: cx, y: cy },
  ];
}

export function staticPointsNear(index: GeomIndex, box: SnapBox, scale: ScreenScale, thresholdCss: number): GeomPoint[] {
  return index.points.filter((point) => nearBox(point, box, scale, thresholdCss));
}

export function feetNearPoint(index: GeomIndex, query: Pt, scale: ScreenScale, thresholdCss: number): GeomPoint[] {
  const pad = padOf(scale, thresholdCss);
  const probe = { minX: query.x - pad, minY: query.y - pad, maxX: query.x + pad, maxY: query.y + pad };
  const out: GeomPoint[] = [];
  for (const segment of index.segments) {
    if (!overlaps(segment, probe)) continue;
    const foot = closestOnSegment(segment, query);
    if (cssDist(foot.x - query.x, foot.y - query.y, scale) > thresholdCss + 1e-6) continue;
    out.push({
      id: `segment:${segment.key}`,
      sourceId: segment.pathId,
      kind: 'segment',
      x: foot.x,
      y: foot.y,
    });
  }
  return out;
}

export function feetNearBox(index: GeomIndex, box: SnapBox, scale: ScreenScale, thresholdCss: number): GeomPoint[] {
  const pad = padOf(scale, thresholdCss);
  const probe = {
    minX: box.x - pad,
    minY: box.y - pad,
    maxX: box.x + box.width + pad,
    maxY: box.y + box.height + pad,
  };
  const queries = queriesOf(box);
  const out: GeomPoint[] = [];
  for (const segment of index.segments) {
    if (!overlaps(segment, probe)) continue;
    let best: Pt | null = null;
    let bestCss = Infinity;
    for (const query of queries) {
      const foot = closestOnSegment(segment, query);
      const css = cssDist(foot.x - query.x, foot.y - query.y, scale);
      if (css < bestCss) {
        best = foot;
        bestCss = css;
      }
    }
    if (!best || bestCss > thresholdCss + 1e-6) continue;
    out.push({
      id: `segment:${segment.key}`,
      sourceId: segment.pathId,
      kind: 'segment',
      x: best.x,
      y: best.y,
    });
  }
  return out;
}

const X_READS: { kind: string; read: (box: SnapBox) => number }[] = [
  { kind: 'left', read: (box) => box.x },
  { kind: 'centerX', read: (box) => box.x + box.width / 2 },
  { kind: 'right', read: (box) => box.x + box.width },
];

const Y_READS: { kind: string; read: (box: SnapBox) => number }[] = [
  { kind: 'top', read: (box) => box.y },
  { kind: 'centerY', read: (box) => box.y + box.height / 2 },
  { kind: 'bottom', read: (box) => box.y + box.height },
];

export function geometryAxisCandidates(box: SnapBox, points: GeomPoint[]): AxisCandidate[] {
  const out: AxisCandidate[] = [];
  for (const point of points) {
    for (const anchor of X_READS) {
      out.push({
        id: `${point.id}:x:${anchor.kind}`,
        system: 'object',
        axis: 'x',
        kind: point.kind,
        sourceId: point.sourceId,
        target: point.x,
        subject: anchor.read(box),
        markerX: point.x,
        markerY: point.y,
      });
    }
    for (const anchor of Y_READS) {
      out.push({
        id: `${point.id}:y:${anchor.kind}`,
        system: 'object',
        axis: 'y',
        kind: point.kind,
        sourceId: point.sourceId,
        target: point.y,
        subject: anchor.read(box),
        markerX: point.x,
        markerY: point.y,
      });
    }
  }
  return out;
}

export function geometryPointCandidates(points: GeomPoint[]): PointCandidate[] {
  return points.map((point) => ({
    id: point.id,
    sourceId: point.sourceId,
    kind: point.kind,
    x: point.x,
    y: point.y,
  }));
}
