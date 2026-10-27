/**
 * Join y Split — F4.4-B.2
 *
 * No usa paper-core ni TransientGeometryEngine.
 * Join conecta extremos. Split corta en un nodo que ya existe.
 * No es Compound Path ni Break Apart.
 *
 * La tolerancia es 0.001 unidades de usuario. No mueve la geometría
 * para hacer coincidir los extremos. Un arco sigue siendo A y una
 * cúbica sigue siendo C. Invertir un subpath no usa reversePath.
 */

import { transformPathData, type SvgMatrixTuple } from './compoundPathOps.ts';

export const JOIN_TOLERANCE = 0.001;

const TOKEN = /[MmLlHhVvCcSsQqTtAaZz]|[-+]?(?:\d*\.\d+|\d+)(?:[eE][-+]?\d+)?/g;

interface Token {
  value: string;
  index: number;
}

export interface PathCommand {
  op: 'M' | 'L' | 'C' | 'A' | 'H' | 'V' | 'Q' | 'S' | 'T' | 'Z';
  x: number;
  y: number;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  rx: number;
  ry: number;
  angle: number;
  large: number;
  sweep: number;
  raw: string;
}

export interface SubpathModel {
  commands: PathCommand[];
  closed: boolean;
  raw: string;
  start: { x: number; y: number };
  end: { x: number; y: number };
}

export interface PathModel {
  subpaths: SubpathModel[];
  commands: PathCommand[];
}

export type VertexRole = 'start' | 'end' | 'interior' | 'closed-start' | 'invalid';

export interface SplitPieces {
  kind: 'cut' | 'open';
  head: string;
  tail: string | null;
}

function fmt(value: number): string {
  if (!Number.isFinite(value)) return '0';
  const rounded = Math.round(value * 1e6) / 1e6;
  return Object.is(rounded, -0) ? '0' : String(rounded);
}

function tokenize(d: string): { raw: string; tokens: Token[] } | null {
  const raw = d.trim();
  if (!raw || /NaN|Infinity/i.test(raw)) return null;
  const tokens: Token[] = [];
  for (const match of raw.matchAll(TOKEN)) {
    tokens.push({ value: match[0], index: match.index ?? 0 });
  }
  if (tokens.length === 0 || !/^[Mm]$/.test(tokens[0].value)) return null;
  const leftover = raw.replace(TOKEN, '').replace(/[\s,]+/g, '');
  if (leftover.length > 0) return null;
  return { raw, tokens };
}

function distance(a: { x: number; y: number }, b: { x: number; y: number }): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function commandFrom(op: PathCommand['op'], partial: Partial<PathCommand>, raw: string): PathCommand {
  return {
    op,
    x: partial.x ?? 0,
    y: partial.y ?? 0,
    x1: partial.x1 ?? 0,
    y1: partial.y1 ?? 0,
    x2: partial.x2 ?? 0,
    y2: partial.y2 ?? 0,
    rx: partial.rx ?? 0,
    ry: partial.ry ?? 0,
    angle: partial.angle ?? 0,
    large: partial.large ?? 0,
    sweep: partial.sweep ?? 0,
    raw,
  };
}

/** Lee el d en comandos absolutos. El índice de cada comando es el de pathSegList. */
export function parsePathModel(d: string): PathModel | null {
  const parsed = tokenize(d);
  if (!parsed) return null;
  const source = parsed.raw;
  const tokens = parsed.tokens;
  const values = tokens.map((token) => token.value);
  const cursor = { i: 0 };
  const commands: PathCommand[] = [];
  let cx = 0;
  let cy = 0;
  let sx = 0;
  let sy = 0;
  let ctrlX = 0;
  let ctrlY = 0;
  let prevCubic = false;
  let prevQuad = false;

  const hasNumber = (): boolean => {
    const token = values[cursor.i];
    return token != null && !/[A-Za-z]/.test(token);
  };
  const read = (): number | null => {
    const token = values[cursor.i];
    if (token == null || /[A-Za-z]/.test(token)) return null;
    cursor.i += 1;
    const value = Number(token);
    return Number.isFinite(value) ? value : null;
  };
  const sliceRaw = (from: number, toExclusive: number): string => {
    const start = tokens[from]?.index ?? 0;
    const end = toExclusive < tokens.length ? tokens[toExclusive].index : source.length;
    return source.slice(start, end);
  };
  const pairRaw = (letterIndex: number, pairStart: number): string => {
    const from = pairStart === letterIndex + 1 ? letterIndex : pairStart;
    return sliceRaw(from, cursor.i);
  };

  while (cursor.i < values.length) {
    const letter = values[cursor.i];
    const start = cursor.i;
    cursor.i += 1;
    if (!letter || !/[A-Za-z]/.test(letter)) return null;
    const rel = letter === letter.toLowerCase();
    const kind = letter.toUpperCase() as PathCommand['op'];

    if (kind === 'Z') {
      commands.push(commandFrom('Z', { x: sx, y: sy }, sliceRaw(start, cursor.i)));
      cx = sx;
      cy = sy;
      prevCubic = false;
      prevQuad = false;
      continue;
    }
    if (!hasNumber()) return null;

    if (kind === 'M') {
      let first = true;
      while (hasNumber()) {
        const pairStart = cursor.i;
        const rawX = read();
        const rawY = read();
        if (rawX == null || rawY == null) return null;
        const x = rel ? cx + rawX : rawX;
        const y = rel ? cy + rawY : rawY;
        const op: PathCommand['op'] = first ? 'M' : 'L';
        const raw = first ? sliceRaw(start, cursor.i) : sliceRaw(pairStart, cursor.i);
        commands.push(commandFrom(op, { x, y }, raw));
        cx = x;
        cy = y;
        if (first) {
          sx = x;
          sy = y;
          first = false;
        }
        prevCubic = false;
        prevQuad = false;
      }
      continue;
    }

    if (kind === 'L') {
      while (hasNumber()) {
        const pairStart = cursor.i;
        const rawX = read();
        const rawY = read();
        if (rawX == null || rawY == null) return null;
        const x = rel ? cx + rawX : rawX;
        const y = rel ? cy + rawY : rawY;
        commands.push(commandFrom('L', { x, y }, pairRaw(start, pairStart)));
        cx = x;
        cy = y;
        prevCubic = false;
        prevQuad = false;
      }
      continue;
    }

    if (kind === 'H') {
      while (hasNumber()) {
        const pairStart = cursor.i;
        const rawX = read();
        if (rawX == null) return null;
        const x = rel ? cx + rawX : rawX;
        commands.push(commandFrom('H', { x, y: cy }, pairRaw(start, pairStart)));
        cx = x;
        prevCubic = false;
        prevQuad = false;
      }
      continue;
    }

    if (kind === 'V') {
      while (hasNumber()) {
        const pairStart = cursor.i;
        const rawY = read();
        if (rawY == null) return null;
        const y = rel ? cy + rawY : rawY;
        commands.push(commandFrom('V', { x: cx, y }, pairRaw(start, pairStart)));
        cy = y;
        prevCubic = false;
        prevQuad = false;
      }
      continue;
    }

    if (kind === 'C') {
      while (hasNumber()) {
        const pairStart = cursor.i;
        const nums = [read(), read(), read(), read(), read(), read()];
        if (nums.some((value) => value == null)) return null;
        const [x1, y1, x2, y2, x, y] = nums as number[];
        const ax1 = rel ? cx + x1 : x1;
        const ay1 = rel ? cy + y1 : y1;
        const ax2 = rel ? cx + x2 : x2;
        const ay2 = rel ? cy + y2 : y2;
        const ax = rel ? cx + x : x;
        const ay = rel ? cy + y : y;
        commands.push(commandFrom('C', {
          x: ax,
          y: ay,
          x1: ax1,
          y1: ay1,
          x2: ax2,
          y2: ay2,
        }, pairRaw(start, pairStart)));
        ctrlX = ax2;
        ctrlY = ay2;
        cx = ax;
        cy = ay;
        prevCubic = true;
        prevQuad = false;
      }
      continue;
    }

    if (kind === 'S') {
      while (hasNumber()) {
        const pairStart = cursor.i;
        const nums = [read(), read(), read(), read()];
        if (nums.some((value) => value == null)) return null;
        const [x2, y2, x, y] = nums as number[];
        const ax2 = rel ? cx + x2 : x2;
        const ay2 = rel ? cy + y2 : y2;
        const ax = rel ? cx + x : x;
        const ay = rel ? cy + y : y;
        const ix = prevCubic ? 2 * cx - ctrlX : cx;
        const iy = prevCubic ? 2 * cy - ctrlY : cy;
        commands.push(commandFrom('S', {
          x: ax,
          y: ay,
          x1: ix,
          y1: iy,
          x2: ax2,
          y2: ay2,
        }, pairRaw(start, pairStart)));
        ctrlX = ax2;
        ctrlY = ay2;
        cx = ax;
        cy = ay;
        prevCubic = true;
        prevQuad = false;
      }
      continue;
    }

    if (kind === 'Q') {
      while (hasNumber()) {
        const pairStart = cursor.i;
        const nums = [read(), read(), read(), read()];
        if (nums.some((value) => value == null)) return null;
        const [x1, y1, x, y] = nums as number[];
        const ax1 = rel ? cx + x1 : x1;
        const ay1 = rel ? cy + y1 : y1;
        const ax = rel ? cx + x : x;
        const ay = rel ? cy + y : y;
        commands.push(commandFrom('Q', {
          x: ax,
          y: ay,
          x1: ax1,
          y1: ay1,
        }, pairRaw(start, pairStart)));
        ctrlX = ax1;
        ctrlY = ay1;
        cx = ax;
        cy = ay;
        prevCubic = false;
        prevQuad = true;
      }
      continue;
    }

    if (kind === 'T') {
      while (hasNumber()) {
        const pairStart = cursor.i;
        const rawX = read();
        const rawY = read();
        if (rawX == null || rawY == null) return null;
        const x = rel ? cx + rawX : rawX;
        const y = rel ? cy + rawY : rawY;
        const ix = prevQuad ? 2 * cx - ctrlX : cx;
        const iy = prevQuad ? 2 * cy - ctrlY : cy;
        commands.push(commandFrom('T', {
          x,
          y,
          x1: ix,
          y1: iy,
        }, pairRaw(start, pairStart)));
        ctrlX = ix;
        ctrlY = iy;
        cx = x;
        cy = y;
        prevCubic = false;
        prevQuad = true;
      }
      continue;
    }

    if (kind === 'A') {
      while (hasNumber()) {
        const pairStart = cursor.i;
        const nums = [read(), read(), read(), read(), read(), read(), read()];
        if (nums.some((value) => value == null)) return null;
        const [rx, ry, angle, largeFlag, sweepFlag, rawX, rawY] = nums as number[];
        const x = rel ? cx + rawX : rawX;
        const y = rel ? cy + rawY : rawY;
        commands.push(commandFrom('A', {
          x,
          y,
          rx,
          ry,
          angle,
          large: largeFlag === 0 ? 0 : 1,
          sweep: sweepFlag === 0 ? 0 : 1,
        }, pairRaw(start, pairStart)));
        cx = x;
        cy = y;
        prevCubic = false;
        prevQuad = false;
      }
      continue;
    }

    return null;
  }

  if (commands.length === 0 || commands[0].op !== 'M') return null;
  const subpaths: SubpathModel[] = [];
  let current: PathCommand[] = [];
  const flush = () => {
    if (current.length === 0) return;
    const closed = current[current.length - 1].op === 'Z';
    const body = closed ? current.slice(0, -1) : current;
    const start = body[0];
    const end = body[body.length - 1];
    if (!start || !end) return;
    subpaths.push({
      commands: current,
      closed,
      raw: current.map((command) => command.raw).join(''),
      start: { x: start.x, y: start.y },
      end: { x: end.x, y: end.y },
    });
    current = [];
  };
  for (const command of commands) {
    if (command.op === 'M' && current.length > 0) flush();
    current.push(command);
  }
  flush();
  if (subpaths.length === 0) return null;
  return { subpaths, commands };
}

export function locateVertex(model: PathModel, commandIndex: number): { subpathIndex: number; role: VertexRole } | null {
  let cursor = 0;
  for (let subpathIndex = 0; subpathIndex < model.subpaths.length; subpathIndex += 1) {
    const subpath = model.subpaths[subpathIndex];
    const next = cursor + subpath.commands.length;
    if (commandIndex >= cursor && commandIndex < next) {
      const local = commandIndex - cursor;
      const command = subpath.commands[local];
      if (!command || command.op === 'Z') return { subpathIndex, role: 'invalid' };
      if (subpath.closed) {
        return { subpathIndex, role: local === 0 ? 'closed-start' : 'interior' };
      }
      const last = subpath.commands.length - 1;
      if (local === 0) return { subpathIndex, role: 'start' };
      if (local === last) return { subpathIndex, role: 'end' };
      return { subpathIndex, role: 'interior' };
    }
    cursor = next;
  }
  return null;
}

export function openSubpathIndexes(model: PathModel): number[] {
  return model.subpaths.map((subpath, index) => (subpath.closed ? -1 : index)).filter((index) => index >= 0);
}

function serializeCommand(command: PathCommand): string {
  if (command.op === 'Z') return 'Z';
  if (command.op === 'M' || command.op === 'L') return `${command.op}${fmt(command.x)},${fmt(command.y)}`;
  if (command.op === 'H') return `H${fmt(command.x)}`;
  if (command.op === 'V') return `V${fmt(command.y)}`;
  if (command.op === 'C') {
    return `C${fmt(command.x1)},${fmt(command.y1)} ${fmt(command.x2)},${fmt(command.y2)} ${fmt(command.x)},${fmt(command.y)}`;
  }
  if (command.op === 'S') {
    return `S${fmt(command.x2)},${fmt(command.y2)} ${fmt(command.x)},${fmt(command.y)}`;
  }
  if (command.op === 'Q') return `Q${fmt(command.x1)},${fmt(command.y1)} ${fmt(command.x)},${fmt(command.y)}`;
  if (command.op === 'T') return `T${fmt(command.x)},${fmt(command.y)}`;
  return `A${fmt(command.rx)},${fmt(command.ry)} ${fmt(command.angle)} ${command.large} ${command.sweep} ${fmt(command.x)},${fmt(command.y)}`;
}

function serializeCommands(commands: PathCommand[]): string {
  return commands.map((command) => serializeCommand(command)).join('');
}

/** Recorre el subpath al revés. C sigue C, A sigue A, el sweep se invierte. */
export function reverseOpenSubpath(subpath: SubpathModel): SubpathModel | null {
  if (subpath.closed) return null;
  const body = subpath.commands.filter((command) => command.op !== 'Z');
  if (body.length < 2 || body[0].op !== 'M') return null;
  const last = body[body.length - 1];
  const reversed: PathCommand[] = [commandFrom('M', { x: last.x, y: last.y }, '')];
  for (let index = body.length - 1; index >= 1; index -= 1) {
    const command = body[index];
    const target = body[index - 1];
    if (command.op === 'C' || command.op === 'S') {
      reversed.push(commandFrom('C', {
        x: target.x,
        y: target.y,
        x1: command.x2,
        y1: command.y2,
        x2: command.x1,
        y2: command.y1,
      }, ''));
    } else if (command.op === 'A') {
      reversed.push(commandFrom('A', {
        x: target.x,
        y: target.y,
        rx: command.rx,
        ry: command.ry,
        angle: command.angle,
        large: command.large,
        sweep: command.sweep === 0 ? 1 : 0,
      }, ''));
    } else if (command.op === 'Q' || command.op === 'T') {
      reversed.push(commandFrom('Q', {
        x: target.x,
        y: target.y,
        x1: command.x1,
        y1: command.y1,
      }, ''));
    } else if (command.op === 'H') {
      reversed.push(commandFrom('H', { x: target.x, y: target.y }, ''));
    } else if (command.op === 'V') {
      reversed.push(commandFrom('V', { x: target.x, y: target.y }, ''));
    } else {
      reversed.push(commandFrom('L', { x: target.x, y: target.y }, ''));
    }
  }
  const serialized = reversed.map((command) => serializeCommand(command));
  reversed.forEach((command, index) => {
    command.raw = serialized[index] ?? '';
  });
  const end = reversed[reversed.length - 1];
  return {
    commands: reversed,
    closed: false,
    raw: serialized.join(''),
    start: { x: reversed[0].x, y: reversed[0].y },
    end: { x: end.x, y: end.y },
  };
}

function tailText(commands: PathCommand[]): string {
  const raw = commands.map((command) => command.raw).join('');
  const trimmed = raw.trimStart();
  if (trimmed.length === 0) return '';
  if (/^[MmLlHhVvCcSsQqTtAaZz]/.test(trimmed)) return raw;
  return serializeCommands(commands);
}

function chain(anchor: SubpathModel, other: SubpathModel): { raw: string; distance: number } | null {
  if (anchor.closed || other.closed) return null;
  const gap = distance(anchor.end, other.start);
  const anchorBody = anchor.commands.filter((command) => command.op !== 'Z');
  const otherBody = other.commands.filter((command) => command.op !== 'Z').slice(1);
  const bridge = gap <= JOIN_TOLERANCE ? '' : `L${fmt(other.start.x)},${fmt(other.start.y)}`;
  const anchorRaw = anchor.raw.endsWith('Z') ? anchor.raw.slice(0, -1) : anchor.raw;
  const otherRaw = tailText(otherBody);
  const head = anchorRaw.length > 0 ? anchorRaw : serializeCommands(anchorBody);
  return { raw: `${head}${bridge}${otherRaw}`, distance: gap };
}

export function joinOrientedSubpaths(
  anchorModel: PathModel,
  anchorIndex: number,
  anchorUseStart: boolean,
  otherModel: PathModel,
  otherIndex: number,
  otherUseStart: boolean,
): { d: string; distance: number } | null {
  const anchorSource = anchorModel.subpaths[anchorIndex];
  const otherSource = otherModel.subpaths[otherIndex];
  if (!anchorSource || !otherSource) return null;
  const anchor = anchorUseStart ? reverseOpenSubpath(anchorSource) : anchorSource;
  const other = otherUseStart ? otherSource : reverseOpenSubpath(otherSource);
  if (!anchor || !other) return null;
  const joined = chain(anchor, other);
  if (!joined) return null;
  if (anchorModel === otherModel) {
    const d = anchorModel.subpaths.map((subpath, index) => {
      if (index === anchorIndex) return joined.raw;
      if (index === otherIndex) return '';
      return subpath.raw;
    }).join('');
    return { d, distance: joined.distance };
  }
  const parts: string[] = [];
  anchorModel.subpaths.forEach((subpath, index) => {
    parts.push(index === anchorIndex ? joined.raw : subpath.raw);
  });
  otherModel.subpaths.forEach((subpath, index) => {
    if (index !== otherIndex) parts.push(subpath.raw);
  });
  return { d: parts.join(''), distance: joined.distance };
}

export function closeOpenSubpath(model: PathModel, subpathIndex: number): { d: string; distance: number } | null {
  const subpath = model.subpaths[subpathIndex];
  if (!subpath || subpath.closed) return null;
  const gap = distance(subpath.start, subpath.end);
  const body = subpath.raw.endsWith('Z') ? subpath.raw.slice(0, -1) : subpath.raw;
  const bridge = gap <= JOIN_TOLERANCE ? '' : `L${fmt(subpath.start.x)},${fmt(subpath.start.y)}`;
  const closed = `${body}${bridge}Z`;
  const parts = model.subpaths.map((item, index) => (index === subpathIndex ? closed : item.raw));
  return { d: parts.join(''), distance: gap };
}

function openedClosedSubpath(subpath: SubpathModel, localIndex: number): string | null {
  if (!subpath.closed || localIndex <= 0) return null;
  const body = subpath.commands.filter((command) => command.op !== 'Z');
  if (localIndex >= body.length) return null;
  const cut = body[localIndex];
  const after = body.slice(localIndex + 1);
  const before = body.slice(1, localIndex + 1);
  const last = after.length > 0 ? after[after.length - 1] : cut;
  const needsCloseEdge = distance(last, subpath.start) > JOIN_TOLERANCE;
  const closeEdge = needsCloseEdge ? `L${fmt(subpath.start.x)},${fmt(subpath.start.y)}` : '';
  return `M${fmt(cut.x)},${fmt(cut.y)}${tailText(after)}${closeEdge}${tailText(before)}`;
}

export function splitAtCommand(model: PathModel, commandIndex: number): SplitPieces | null {
  const located = locateVertex(model, commandIndex);
  if (!located || located.role === 'invalid' || located.role === 'closed-start' || located.role === 'start' || located.role === 'end') {
    return null;
  }
  const subpath = model.subpaths[located.subpathIndex];
  let cursor = 0;
  for (let index = 0; index < located.subpathIndex; index += 1) cursor += model.subpaths[index].commands.length;
  const local = commandIndex - cursor;
  if (subpath.closed) {
    const opened = openedClosedSubpath(subpath, local);
    if (!opened) return null;
    const d = model.subpaths.map((item, index) => (index === located.subpathIndex ? opened : item.raw)).join('');
    return { kind: 'open', head: d, tail: null };
  }
  const headCommands = subpath.commands.slice(0, local + 1);
  const tailCommands = subpath.commands.slice(local + 1);
  if (headCommands.length < 2 || tailCommands.length < 1) return null;
  const cut = headCommands[headCommands.length - 1];
  const headCore = headCommands.map((command) => command.raw).join('');
  const tailCore = `M${fmt(cut.x)},${fmt(cut.y)}${tailText(tailCommands)}`;
  const headParts: string[] = [];
  const tailParts: string[] = [];
  model.subpaths.forEach((item, index) => {
    if (index < located.subpathIndex) headParts.push(item.raw);
    else if (index === located.subpathIndex) {
      headParts.push(headCore);
      tailParts.push(tailCore);
    } else tailParts.push(item.raw);
  });
  return { kind: 'cut', head: headParts.join(''), tail: tailParts.join('') };
}

export function modelInParentSpace(d: string, matrix: SvgMatrixTuple | null): PathModel | null {
  if (!matrix) return parsePathModel(d);
  const baked = transformPathData(d, matrix);
  if (!baked) return null;
  return parsePathModel(baked);
}
