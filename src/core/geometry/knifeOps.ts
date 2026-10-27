/**
 * Knife — F4.4-D.2
 *
 * Corta un path con un segmento recto, en el espacio local del d.
 * No usa paper-core ni TransientGeometryEngine.
 * Un arco no degenerado sigue siendo A. Una cúbica se parte con De Casteljau.
 * Una línea sigue siendo línea. No se inserta un puente a lo largo del corte.
 */

import { parsePathModel, type PathCommand, type SubpathModel } from './joinSplitOps.ts';

const NODE_EPS = 0.001;
const TAU = Math.PI * 2;

interface Pt {
  x: number;
  y: number;
}

interface Hit {
  seg: number;
  t: number;
  at: Pt;
}

interface Edge {
  start: Pt;
  end: Pt;
  text: string;
  cutStart: boolean;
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

function distToLine(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  const len = hypot(bx - ax, by - ay);
  if (len < 1e-12) return hypot(px - ax, py - ay);
  return Math.abs(cross(bx - ax, by - ay, ax - px, ay - py)) / len;
}

function overlapLength(ax: number, ay: number, bx: number, by: number, x0: number, y0: number, x1: number, y1: number): number {
  const dx = bx - ax;
  const dy = by - ay;
  const len = hypot(dx, dy);
  if (len < 1e-12) return 0;
  const proj = (x: number, y: number) => ((x - ax) * dx + (y - ay) * dy) / len;
  const lo = Math.max(0, Math.min(proj(x0, y0), proj(x1, y1)));
  const hi = Math.min(len, Math.max(proj(x0, y0), proj(x1, y1)));
  return Math.max(0, hi - lo);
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

function bezier(p0: Pt, p1: Pt, p2: Pt, p3: Pt, t: number): Pt {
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

function deCasteljau(p0: Pt, p1: Pt, p2: Pt, p3: Pt, t: number): { left: [Pt, Pt, Pt, Pt]; right: [Pt, Pt, Pt, Pt] } {
  const lerp = (a: Pt, b: Pt): Pt => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
  const p01 = lerp(p0, p1);
  const p12 = lerp(p1, p2);
  const p23 = lerp(p2, p3);
  const p012 = lerp(p01, p12);
  const p123 = lerp(p12, p23);
  const mid = lerp(p012, p123);
  return {
    left: [p0, p01, p012, mid],
    right: [mid, p123, p23, p3],
  };
}

function onCutter(at: Pt, ax: number, ay: number, bx: number, by: number): boolean {
  const dx = bx - ax;
  const dy = by - ay;
  const len2 = dx * dx + dy * dy;
  if (len2 < 1e-18) return false;
  const u = ((at.x - ax) * dx + (at.y - ay) * dy) / len2;
  if (u < -1e-8 || u > 1 + 1e-8) return false;
  return distToLine(at.x, at.y, ax, ay, bx, by) <= 1e-4;
}

function interiorPoint(at: Pt, start: Pt, end: Pt): boolean {
  return dist(at, start) > NODE_EPS && dist(at, end) > NODE_EPS;
}

type Scan = { hits: Hit[]; collinear: boolean; unsupported: boolean };

function lineHits(
  seg: number,
  start: Pt,
  end: Pt,
  ax: number,
  ay: number,
  bx: number,
  by: number,
  into: Scan,
): void {
  const sx = end.x - start.x;
  const sy = end.y - start.y;
  const rx = bx - ax;
  const ry = by - ay;
  const den = cross(rx, ry, sx, sy);
  const scale = hypot(rx, ry) * hypot(sx, sy);
  if (Math.abs(den) <= 1e-9 * Math.max(scale, 1)) {
    const near = distToLine(start.x, start.y, ax, ay, bx, by) <= 1e-6
      && distToLine(end.x, end.y, ax, ay, bx, by) <= 1e-6;
    if (near && overlapLength(ax, ay, bx, by, start.x, start.y, end.x, end.y) > NODE_EPS) into.collinear = true;
    return;
  }
  const qpx = start.x - ax;
  const qpy = start.y - ay;
  const t = cross(qpx, qpy, sx, sy) / den;
  const u = cross(qpx, qpy, rx, ry) / den;
  if (t < -1e-8 || t > 1 + 1e-8 || u <= 1e-10 || u >= 1 - 1e-10) return;
  const at = { x: start.x + u * sx, y: start.y + u * sy };
  if (!interiorPoint(at, start, end)) return;
  into.hits.push({ seg, t: u, at });
}

function curveHits(
  seg: number,
  p0: Pt,
  p1: Pt,
  p2: Pt,
  p3: Pt,
  ax: number,
  ay: number,
  bx: number,
  by: number,
  into: Scan,
): void {
  const dir = { x: bx - ax, y: by - ay };
  const side = (p: Pt) => cross(dir.x, dir.y, p.x - ax, p.y - ay);
  const c0 = p0;
  const c1 = { x: 3 * (p1.x - p0.x), y: 3 * (p1.y - p0.y) };
  const c2 = { x: 3 * (p0.x - 2 * p1.x + p2.x), y: 3 * (p0.y - 2 * p1.y + p2.y) };
  const c3 = { x: p3.x - p0.x + 3 * (p1.x - p2.x), y: p3.y - p0.y + 3 * (p1.y - p2.y) };
  const coeff = (p: Pt) => cross(dir.x, dir.y, p.x, p.y);
  const roots = solveCubic(coeff(c3), coeff(c2), coeff(c1), side(c0));
  for (const root of roots) {
    if (!Number.isFinite(root) || root <= 1e-8 || root >= 1 - 1e-8) continue;
    let t = root;
    const derivAt = (value: number) => side({
      x: bezierDeriv(p0, p1, p2, p3, value).x,
      y: bezierDeriv(p0, p1, p2, p3, value).y,
    }) + 0 * 0;
    const f = (value: number) => side(bezier(p0, p1, p2, p3, value));
    const slope = (value: number) => {
      const d = bezierDeriv(p0, p1, p2, p3, value);
      return cross(dir.x, dir.y, d.x, d.y);
    };
    for (let step = 0; step < 4; step += 1) {
      const fp = slope(t);
      if (Math.abs(fp) < 1e-12) break;
      t -= f(t) / fp;
    }
    if (t <= 1e-8 || t >= 1 - 1e-8) continue;
    const at = bezier(p0, p1, p2, p3, t);
    if (!onCutter(at, ax, ay, bx, by) || !interiorPoint(at, p0, p3)) continue;
    const sample = 1e-3;
    const left = f(Math.max(0, t - sample));
    const right = f(Math.min(1, t + sample));
    if (left * right > 0) continue;
    if (Math.abs(slope(t)) <= 1e-6 * Math.max(hypot(dir.x, dir.y), 1) * Math.max(hypot(derivAt(t), 0), 1)) continue;
    into.hits.push({ seg, t, at });
  }
}

function quadHits(
  seg: number,
  p0: Pt,
  p1: Pt,
  p2: Pt,
  ax: number,
  ay: number,
  bx: number,
  by: number,
  into: Scan,
): void {
  const c1 = { x: (p0.x + 2 * p1.x) / 3, y: (p0.y + 2 * p1.y) / 3 };
  const c2 = { x: (p2.x + 2 * p1.x) / 3, y: (p2.y + 2 * p1.y) / 3 };
  const before = into.hits.length;
  curveHits(seg, p0, c1, c2, p2, ax, ay, bx, by, into);
  if (into.hits.length > before) into.unsupported = true;
  into.hits.length = before;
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

function arcHits(
  seg: number,
  start: Pt,
  cmd: PathCommand,
  ax: number,
  ay: number,
  bx: number,
  by: number,
  into: Scan,
): void {
  if (Math.abs(cmd.rx) < 1e-12 || Math.abs(cmd.ry) < 1e-12) {
    const before = into.collinear;
    const unsupportedBefore = into.unsupported;
    lineHits(seg, start, { x: cmd.x, y: cmd.y }, ax, ay, bx, by, into);
    if (into.hits.some((hit) => hit.seg === seg) || into.collinear !== before) into.unsupported = true;
    into.hits = into.hits.filter((hit) => hit.seg !== seg);
    if (unsupportedBefore) into.unsupported = true;
    return;
  }
  const lambda = arcLambda(start.x, start.y, cmd.x, cmd.y, cmd.rx, cmd.ry, cmd.angle);
  const center = endpointToCenter(start.x, start.y, cmd.x, cmd.y, cmd.large, cmd.sweep, cmd.rx, cmd.ry, cmd.angle);
  if (!center || Math.abs(center.dtheta) < 1e-9) {
    into.unsupported = true;
    return;
  }
  const p = toUnit(ax, ay, center);
  const q = toUnit(bx, by, center);
  const dx = q.x - p.x;
  const dy = q.y - p.y;
  const aa = dx * dx + dy * dy;
  if (aa < 1e-18) return;
  const bb = 2 * (p.x * dx + p.y * dy);
  const cc = p.x * p.x + p.y * p.y - 1;
  const disc = bb * bb - 4 * aa * cc;
  if (disc <= 1e-10) return;
  const root = Math.sqrt(disc);
  for (const t of [(-bb - root) / (2 * aa), (-bb + root) / (2 * aa)]) {
    if (!Number.isFinite(t) || t < -1e-8 || t > 1 + 1e-8) continue;
    const ux = p.x + t * dx;
    const uy = p.y + t * dy;
    const at = fromUnit(ux, uy, center);
    const along = offsetAlong(Math.atan2(uy, ux), center.theta1, center.dtheta);
    if (along == null || !interiorPoint(at, start, { x: cmd.x, y: cmd.y })) continue;
    if (lambda > 1 + 1e-6) {
      into.unsupported = true;
      return;
    }
    into.hits.push({ seg, t: along / center.dtheta, at });
  }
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

function scanSubpath(subpath: SubpathModel, ax: number, ay: number, bx: number, by: number): Scan | null {
  const into: Scan = { hits: [], collinear: false, unsupported: false };
  const segs = drawingSegments(subpath);
  segs.forEach((seg, segIndex) => {
    if (seg.kind === 'L' || seg.kind === 'H' || seg.kind === 'V' || seg.kind === 'Z') {
      lineHits(segIndex, seg.start, seg.end, ax, ay, bx, by, into);
      return;
    }
    if (seg.kind === 'C' && seg.cmd) {
      curveHits(
        segIndex,
        seg.start,
        { x: seg.cmd.x1, y: seg.cmd.y1 },
        { x: seg.cmd.x2, y: seg.cmd.y2 },
        seg.end,
        ax, ay, bx, by,
        into,
      );
      return;
    }
    if ((seg.kind === 'Q' || seg.kind === 'T') && seg.cmd) {
      quadHits(segIndex, seg.start, { x: seg.cmd.x1, y: seg.cmd.y1 }, seg.end, ax, ay, bx, by, into);
      return;
    }
    if (seg.kind === 'S' && seg.cmd) {
      const before = into.hits.length;
      curveHits(
        segIndex,
        seg.start,
        { x: seg.cmd.x1, y: seg.cmd.y1 },
        { x: seg.cmd.x2, y: seg.cmd.y2 },
        seg.end,
        ax, ay, bx, by,
        into,
      );
      if (into.hits.length > before) into.unsupported = true;
      into.hits = into.hits.filter((hit) => hit.seg !== segIndex);
      return;
    }
    if (seg.kind === 'A' && seg.cmd) {
      arcHits(segIndex, seg.start, seg.cmd, ax, ay, bx, by, into);
    }
  });
  if (into.collinear || into.unsupported) return null;
  const kept: Hit[] = [];
  into.hits
    .sort((a, b) => a.seg - b.seg || a.t - b.t)
    .forEach((hit) => {
      const prev = kept[kept.length - 1];
      if (prev && dist(prev.at, hit.at) <= NODE_EPS) return;
      kept.push(hit);
    });
  into.hits = kept;
  return into;
}

function edgesFor(subpath: SubpathModel, hits: Hit[]): Edge[] | null {
  const segs = drawingSegments(subpath);
  const edges: Edge[] = [];
  for (let index = 0; index < segs.length; index += 1) {
    const seg = segs[index];
    const cuts = hits.filter((hit) => hit.seg === index).sort((a, b) => a.t - b.t);
    if (seg.kind === 'C' && seg.cmd) {
      const parts = splitCubic(seg, cuts);
      if (!parts) return null;
      edges.push(...parts);
      continue;
    }
    if (seg.kind === 'A' && seg.cmd) {
      const parts = splitArc(seg, cuts);
      if (!parts) return null;
      edges.push(...parts);
      continue;
    }
    const points = [seg.start, ...cuts.map((hit) => hit.at), seg.end];
    for (let i = 0; i < points.length - 1; i += 1) {
      const start = points[i];
      const end = points[i + 1];
      const whole = cuts.length === 0;
      edges.push({
        start,
        end,
        cutStart: i > 0,
        text: whole && seg.cmd ? seg.cmd.raw.trim() : lineCommand(start, end),
      });
    }
  }
  return edges;
}

function splitCubic(seg: DrawSeg, cuts: Hit[]): Edge[] | null {
  if (!seg.cmd) return null;
  if (cuts.length === 0) {
    return [{ start: seg.start, end: seg.end, cutStart: false, text: seg.cmd.raw.trim() }];
  }
  let bez: [Pt, Pt, Pt, Pt] = [
    seg.start,
    { x: seg.cmd.x1, y: seg.cmd.y1 },
    { x: seg.cmd.x2, y: seg.cmd.y2 },
    seg.end,
  ];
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
    });
    bez = split.right;
    t0 = cut.t;
  }
  edges.push({
    start: bez[0],
    end: bez[3],
    cutStart: edges.length > 0,
    text: cubicCommand(bez[1], bez[2], bez[3]),
  });
  return edges;
}

function splitArc(seg: DrawSeg, cuts: Hit[]): Edge[] | null {
  if (!seg.cmd) return null;
  if (cuts.length === 0) {
    return [{ start: seg.start, end: seg.end, cutStart: false, text: seg.cmd.raw.trim() }];
  }
  const marks = [seg.start, ...cuts.map((hit) => hit.at), seg.end];
  const edges: Edge[] = [];
  const center = endpointToCenter(seg.start.x, seg.start.y, seg.end.x, seg.end.y, seg.cmd.large, seg.cmd.sweep, seg.cmd.rx, seg.cmd.ry, seg.cmd.angle);
  if (!center) return null;
  const alongOf = (point: Pt, fallback: number | null): number | null => {
    if (dist(point, seg.start) <= 1e-6) return 0;
    if (dist(point, seg.end) <= 1e-6) return center.dtheta;
    const unit = toUnit(point.x, point.y, center);
    return offsetAlong(Math.atan2(unit.y, unit.x), center.theta1, center.dtheta) ?? fallback;
  };
  for (let i = 0; i < marks.length - 1; i += 1) {
    const start = marks[i];
    const end = i === marks.length - 2 ? seg.end : marks[i + 1];
    const a = alongOf(start, null);
    const b = alongOf(end, null);
    if (a == null || b == null) return null;
    const delta = b - a;
    const large = Math.abs(delta) > Math.PI + 1e-8 ? 1 : 0;
    if (!pieceFitsArc(start, end, seg.cmd, large)) return null;
    edges.push({
      start,
      end,
      cutStart: i > 0,
      text: arcCommand(seg.cmd.rx, seg.cmd.ry, seg.cmd.angle, large, seg.cmd.sweep, end),
    });
  }
  return edges;
}

function emitChain(edges: Edge[], startRaw: string | null): string {
  const head = startRaw ?? `M${fmt(edges[0].start.x)},${fmt(edges[0].start.y)}`;
  return [head.trim(), ...edges.map((edge) => edge.text.trim()).filter(Boolean)].join(' ');
}

function chainsOf(subpath: SubpathModel, edges: Edge[]): string[] {
  const cutAt = edges.map((edge, index) => (edge.cutStart ? index : -1)).filter((index) => index >= 0);
  if (cutAt.length === 0) return [subpath.raw.trim()];
  const startRaw = subpath.commands[0]?.op === 'M' ? subpath.commands[0].raw.trim() : null;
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
    return groups.map((group, index) => emitChain(group, index === 0 ? startRaw : null));
  }
  if (cutAt.length === 1) {
    const index = cutAt[0];
    return [emitChain(edges.slice(index).concat(edges.slice(0, index)), null)];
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
  return groups.map((group) => emitChain(group, null));
}

/**
 * Parte el d local con el segmento (x1,y1)-(x2,y2), ya en el espacio del d.
 * Devuelve un d por objeto, o null si el corte no se aplica.
 */
export function knifePathData(d: string, x1: number, y1: number, x2: number, y2: number): string[] | null {
  if (![x1, y1, x2, y2].every(Number.isFinite)) return null;
  if (hypot(x2 - x1, y2 - y1) <= 1e-12) return null;
  const model = parsePathModel(d);
  if (!model) return null;
  const atoms: { d: string; chain: boolean }[] = [];
  for (const subpath of model.subpaths) {
    const scan = scanSubpath(subpath, x1, y1, x2, y2);
    if (!scan) return null;
    if (scan.hits.length === 0) {
      atoms.push({ d: subpath.raw.trim(), chain: false });
      continue;
    }
    const edges = edgesFor(subpath, scan.hits);
    if (!edges) return null;
    const chains = chainsOf(subpath, edges);
    if (chains.some((chain) => !parsePathModel(chain))) return null;
    chains.forEach((chain) => atoms.push({ d: chain, chain: true }));
  }
  if (!atoms.some((atom) => atom.chain)) return null;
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
  const pieces = objects.map((parts) => parts.join(' '));
  if (pieces.length === 0 || pieces.some((piece) => !parsePathModel(piece))) return null;
  return pieces;
}
