/**
 * Smooth Path.
 *
 * En un nodo suave las dos manillas quedan en la misma recta y con largo
 * proporcional al tramo, para que el trazo no se quiebre ni se note el nodo.
 * Una esquina clara (más de 64°) se conserva. Un arco no se toca.
 * Los anclas se quedan en su sitio.
 */

import { parsePathModel, type PathCommand, type PathModel } from './joinSplitOps.ts';
import { countAnchors } from './pathSimplifyOps.ts';

const CORNER_DEGREES = 64;

interface Pt {
  x: number;
  y: number;
}

/** Devuelve el d con las manillas reorientadas, o null si no hay nada que cambiar. */
export function smoothPathData(d: string): string | null {
  const model = parsePathModel(d);
  if (!model || model.subpaths.length === 0) return null;
  const before = countAnchors(model);
  let changed = false;
  const parts: string[] = [];
  for (const subpath of model.subpaths) {
    const smoothed = smoothCommands(subpath.commands);
    if (smoothed == null) parts.push(subpath.raw);
    else {
      parts.push(smoothed);
      changed = true;
    }
  }
  if (!changed) return null;
  const next = joinParts(parts);
  const parsed = parsePathModel(next);
  if (!parsed || countAnchors(parsed) !== before) return null;
  if (!sameAnchors(model, parsed)) return null;
  if (!sameProtected(model, parsed)) return null;
  return next;
}

/** Manillas de una cúbica que pasa por p1 y p2 y sigue de forma continua. */
export function centripetalControls(p0: Pt, p1: Pt, p2: Pt, p3: Pt): { c1: Pt; c2: Pt } {
  const alpha = 0.5;
  const gap = (a: Pt, b: Pt) => Math.max(Math.hypot(b.x - a.x, b.y - a.y), 1e-4);
  const t0 = 0;
  const t1 = t0 + gap(p0, p1) ** alpha;
  const t2 = t1 + gap(p1, p2) ** alpha;
  const t3 = t2 + gap(p2, p3) ** alpha;
  const dt10 = t1 - t0 || 1e-4;
  const dt21 = t2 - t1 || 1e-4;
  const dt20 = t2 - t0 || 1e-4;
  const dt32 = t3 - t2 || 1e-4;
  const dt31 = t3 - t1 || 1e-4;
  const m1x = dt21 * ((p1.x - p0.x) / dt10 - (p2.x - p0.x) / dt20 + (p2.x - p1.x) / dt21);
  const m1y = dt21 * ((p1.y - p0.y) / dt10 - (p2.y - p0.y) / dt20 + (p2.y - p1.y) / dt21);
  const m2x = dt21 * ((p2.x - p1.x) / dt21 - (p3.x - p1.x) / dt31 + (p3.x - p2.x) / dt32);
  const m2y = dt21 * ((p2.y - p1.y) / dt21 - (p3.y - p1.y) / dt31 + (p3.y - p2.y) / dt32);
  return {
    c1: { x: p1.x + m1x / 3, y: p1.y + m1y / 3 },
    c2: { x: p2.x - m2x / 3, y: p2.y - m2y / 3 },
  };
}

export function deflectionDegrees(prev: Pt, point: Pt, next: Pt): number {
  const incoming = { x: point.x - prev.x, y: point.y - prev.y };
  const outgoing = { x: next.x - point.x, y: next.y - point.y };
  const left = Math.hypot(incoming.x, incoming.y);
  const right = Math.hypot(outgoing.x, outgoing.y);
  if (left < 1e-4 || right < 1e-4) return 0;
  const dot = (incoming.x * outgoing.x + incoming.y * outgoing.y) / (left * right);
  return (Math.acos(Math.min(1, Math.max(-1, dot))) * 180) / Math.PI;
}

function smoothCommands(commands: PathCommand[]): string | null {
  const last = commands.length - 1;
  const closed = commands[last]?.op === 'Z';
  const limit = closed ? last - 1 : last;
  if (limit < 1) return null;
  let changed = false;
  const parts = commands.map((command, index) => {
    if (index === 0 || command.op === 'Z' || locked(command)) return command.raw;
    const start = index - 1;
    if (locked(commands[start]) || sharp(commands, start, closed, limit) || sharp(commands, index, closed, limit)) {
      return command.raw;
    }
    const p1 = at(commands[start]);
    const p2 = at(command);
    const before = neighbor(start, -1, closed, limit);
    const after = neighbor(index, 1, closed, limit);
    const p0 = before == null ? mirror(p1, p2) : at(commands[before]);
    const p3 = after == null ? mirror(p2, p1) : at(commands[after]);
    const controls = centripetalControls(p0, p1, p2, p3);
    if (sameCurve(command, controls.c1, controls.c2, p2)) return command.raw;
    changed = true;
    return `C${fmt(controls.c1.x)},${fmt(controls.c1.y)} ${fmt(controls.c2.x)},${fmt(controls.c2.y)} ${fmt(p2.x)},${fmt(p2.y)}`;
  });
  return changed ? joinParts(parts) : null;
}

function locked(command: PathCommand | undefined): boolean {
  return command?.op === 'A' || command?.op === 'Q' || command?.op === 'S' || command?.op === 'T';
}

function sharp(commands: PathCommand[], index: number, closed: boolean, limit: number): boolean {
  const prev = neighbor(index, -1, closed, limit);
  const next = neighbor(index, 1, closed, limit);
  if (prev == null || next == null) return false;
  if (locked(commands[prev]) || locked(commands[index]) || locked(commands[next])) return true;
  return deflectionDegrees(at(commands[prev]), at(commands[index]), at(commands[next])) >= CORNER_DEGREES;
}

function neighbor(index: number, dir: number, closed: boolean, limit: number): number | null {
  const next = index + dir;
  if (next >= 0 && next <= limit) return next;
  if (!closed) return null;
  if (next < 0) return limit;
  return 0;
}

function at(command: PathCommand): Pt {
  return { x: command.x, y: command.y };
}

function mirror(origin: Pt, other: Pt): Pt {
  return { x: origin.x * 2 - other.x, y: origin.y * 2 - other.y };
}

function sameCurve(command: PathCommand, c1: Pt, c2: Pt, end: Pt): boolean {
  if (command.op !== 'C') return false;
  return near(command.x1, c1.x) && near(command.y1, c1.y)
    && near(command.x2, c2.x) && near(command.y2, c2.y)
    && near(command.x, end.x) && near(command.y, end.y);
}

function near(a: number, b: number): boolean {
  return Math.abs(a - b) <= 0.35;
}

function sameAnchors(before: PathModel, after: PathModel): boolean {
  const left = anchors(before);
  const right = anchors(after);
  if (left.length !== right.length) return false;
  return left.every((point, index) => (
    Math.abs(point.x - right[index].x) <= 0.001 && Math.abs(point.y - right[index].y) <= 0.001
  ));
}

function anchors(model: PathModel): Pt[] {
  return model.commands.filter((command) => command.op !== 'Z').map((command) => ({ x: command.x, y: command.y }));
}

function sameProtected(before: PathModel, after: PathModel): boolean {
  const keep = (op: PathCommand['op']) => op === 'A' || op === 'Q' || op === 'S' || op === 'T';
  const raws = (model: PathModel) => model.commands
    .filter((command) => keep(command.op))
    .map((command) => command.raw.trim());
  const left = raws(before);
  const right = raws(after);
  if (left.length !== right.length) return false;
  return left.every((raw, index) => raw === right[index]);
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
