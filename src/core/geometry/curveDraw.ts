import { centripetalControls } from './pathSmoothOps.ts';

export interface Vec {
  x: number;
  y: number;
}

export type CurveKind = 'freehand' | 'line2' | 'bezier' | 'pen' | 'bspline' | 'polyline' | 'curve3';

export interface CurveFrame {
  d: string;
  guides: string;
  done: boolean;
  closed: boolean;
  closing: boolean;
}

interface Anchor {
  at: Vec;
  inn: Vec;
  out: Vec;
  inSmooth: boolean;
  outSmooth: boolean;
  explicit: boolean;
}

const DRAG = 4;

function fmt(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  return Object.is(rounded, -0) ? '0' : String(rounded);
}

function xy(point: Vec): string {
  return `${fmt(point.x)} ${fmt(point.y)}`;
}

function dist(a: Vec, b: Vec): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function clone(point: Vec): Vec {
  return { x: point.x, y: point.y };
}

function reflect(handle: Vec, origin: Vec): Vec {
  return { x: origin.x * 2 - handle.x, y: origin.y * 2 - handle.y };
}

function constrain(from: Vec, to: Vec): Vec {
  const angle = Math.atan2(to.y - from.y, to.x - from.x);
  const step = Math.PI / 12;
  const snapped = Math.round(angle / step) * step;
  const length = Math.hypot(to.x - from.x, to.y - from.y);
  return { x: from.x + Math.cos(snapped) * length, y: from.y + Math.sin(snapped) * length };
}

function aim(from: Vec, to: Vec, lock: boolean): Vec {
  return lock ? constrain(from, to) : to;
}

function corner(at: Vec): Anchor {
  return { at: clone(at), inn: clone(at), out: clone(at), inSmooth: false, outSmooth: false, explicit: false };
}

function rdp(points: Vec[], epsilon: number): Vec[] {
  if (points.length < 3) return points.map(clone);
  const start = points[0];
  const end = points[points.length - 1];
  const span = dist(start, end) || 1;
  let max = 0;
  let index = 0;
  for (let i = 1; i < points.length - 1; i += 1) {
    const area = Math.abs((end.x - start.x) * (start.y - points[i].y) - (start.x - points[i].x) * (end.y - start.y));
    const deviation = area / span;
    if (deviation > max) {
      max = deviation;
      index = i;
    }
  }
  if (max > epsilon && index > 0) {
    const left = rdp(points.slice(0, index + 1), epsilon);
    const right = rdp(points.slice(index), epsilon);
    return left.slice(0, -1).concat(right);
  }
  return [clone(start), clone(end)];
}

export function smoothOpen(points: Vec[]): string {
  const spaced = points.filter((point, index) => index === 0 || dist(point, points[index - 1]) > 0.4);
  const clean = rdp(spaced, 2.2);
  if (clean.length < 2) return '';
  if (clean.length === 2) return `M ${xy(clean[0])} L ${xy(clean[1])}`;
  let path = `M ${xy(clean[0])}`;
  for (let index = 0; index < clean.length - 1; index += 1) {
    const p1 = clean[index];
    const p2 = clean[index + 1];
    const p0 = index === 0 ? { x: p1.x * 2 - p2.x, y: p1.y * 2 - p2.y } : clean[index - 1];
    const p3 = index + 2 < clean.length ? clean[index + 2] : { x: p2.x * 2 - p1.x, y: p2.y * 2 - p1.y };
    const controls = centripetalControls(p0, p1, p2, p3);
    path += ` C ${xy(controls.c1)} ${xy(controls.c2)} ${xy(p2)}`;
  }
  return path;
}

function smoothTail(points: Vec[]): string {
  const full = smoothOpen(points);
  return full.replace(/^M\s+[-+\d.]+\s+[-+\d.]+\s*/, '');
}

export function bsplineToPath(points: Vec[], closed = false): string {
  if (points.length < 2) return '';
  if (points.length === 2 && !closed) return `M ${xy(points[0])} L ${xy(points[1])}`;
  const source = closed
    ? points
    : [points[0], points[0], ...points, points[points.length - 1], points[points.length - 1]];
  const count = closed ? points.length : source.length - 3;
  let path = '';
  for (let index = 0; index < count; index += 1) {
    const a = source[index % source.length];
    const b = source[(index + 1) % source.length];
    const c = source[(index + 2) % source.length];
    const e = source[(index + 3) % source.length];
    const b0 = { x: (a.x + 4 * b.x + c.x) / 6, y: (a.y + 4 * b.y + c.y) / 6 };
    const b1 = { x: (2 * b.x + c.x) / 3, y: (2 * b.y + c.y) / 3 };
    const b2 = { x: (b.x + 2 * c.x) / 3, y: (b.y + 2 * c.y) / 3 };
    const b3 = { x: (b.x + 4 * c.x + e.x) / 6, y: (b.y + 4 * c.y + e.y) / 6 };
    path += index === 0 ? `M ${xy(b0)}` : '';
    path += ` C ${xy(b1)} ${xy(b2)} ${xy(b3)}`;
  }
  return closed ? `${path} Z` : path;
}

export function curveThroughThree(start: Vec, mid: Vec, end: Vec): string {
  const control = {
    x: 2 * mid.x - 0.5 * start.x - 0.5 * end.x,
    y: 2 * mid.y - 0.5 * start.y - 0.5 * end.y,
  };
  const c1 = { x: start.x + (2 / 3) * (control.x - start.x), y: start.y + (2 / 3) * (control.y - start.y) };
  const c2 = { x: end.x + (2 / 3) * (control.x - end.x), y: end.y + (2 / 3) * (control.y - end.y) };
  return `M ${xy(start)} C ${xy(c1)} ${xy(c2)} ${xy(end)}`;
}

function segment(from: Anchor, to: Anchor): string {
  const out = from.outSmooth ? from.out : from.at;
  const inn = to.inSmooth ? to.inn : to.at;
  if (!from.outSmooth && !to.inSmooth) return ` L ${xy(to.at)}`;
  return ` C ${xy(out)} ${xy(inn)} ${xy(to.at)}`;
}

function anchorsToPath(nodes: Anchor[], closed: boolean, rubber: Anchor | null): string {
  const list = rubber ? [...nodes, rubber] : nodes;
  if (list.length === 0) return '';
  let path = `M ${xy(list[0].at)}`;
  for (let index = 1; index < list.length; index += 1) path += segment(list[index - 1], list[index]);
  if (closed && nodes.length > 2) {
    path += segment(nodes[nodes.length - 1], nodes[0]);
    path += ' Z';
  }
  return path;
}

function guideLine(points: Vec[]): string {
  if (points.length < 2) return '';
  return `M ${xy(points[0])} ${points.slice(1).map((point) => `L ${xy(point)}`).join(' ')}`;
}

function empty(done = false, closed = false): CurveFrame {
  return { d: '', guides: '', done, closed, closing: false };
}

export class CurveSession {
  private nodes: Anchor[] = [];
  private controls: Vec[] = [];
  private phase = 0;
  private start: Vec | null = null;
  private end: Vec | null = null;
  private cursor: Vec | null = null;
  private dragging = false;
  private moved = false;
  private down: Vec | null = null;
  private stroke: Vec[] = [];
  private chain = false;
  private body = '';
  private last: Vec | null = null;
  private draft: Anchor | null = null;
  private done = false;
  private closed = false;
  private willClose = false;
  private radius = 22;
  private settled = false;
  readonly kind: CurveKind;

  constructor(kind: CurveKind) {
    this.kind = kind;
  }

  pointerDown(point: Vec, lock: boolean, alt: boolean, closeRadius: number): CurveFrame {
    if (this.done) return this.frame();
    this.radius = closeRadius;
    if (this.dragging) {
      this.dragging = false;
      return this.pointerUp(point, lock);
    }
    this.settled = false;
    this.consider(point);
    if (this.kind === 'line2') return this.downLine(point, lock);
    if (this.kind === 'curve3') return this.downCurve3(point);
    if (this.kind === 'bspline') return this.downSpline(point, closeRadius);
    if (this.kind === 'freehand' || this.kind === 'polyline') return this.downStroke(point, closeRadius);
    return this.downAnchor(point, alt, closeRadius);
  }

  pointerMove(point: Vec, lock: boolean, alt: boolean, closeRadius: number): CurveFrame {
    if (this.done) return this.frame();
    this.radius = closeRadius;
    if (this.kind === 'line2' && this.phase === 1 && this.start) {
      this.cursor = aim(this.start, point, lock);
      if (this.dragging && this.down && dist(this.down, point) > DRAG) this.moved = true;
      return this.frame();
    }
    if (this.kind === 'curve3') {
      this.cursor = point;
      return this.frame();
    }
    if (this.kind === 'bspline') {
      this.cursor = point;
      this.consider(point);
      return this.frame();
    }
    if ((this.kind === 'freehand' || this.kind === 'polyline') && this.dragging) {
      this.stroke.push(point);
      if (this.down && dist(this.down, point) > DRAG) this.moved = true;
      return this.frame();
    }
    if ((this.kind === 'freehand' || this.kind === 'polyline') && this.chain && this.last) {
      this.cursor = aim(this.last, point, lock);
      this.consider(point);
      return this.frame();
    }
    if ((this.kind === 'bezier' || this.kind === 'pen') && this.dragging && this.draft && this.down) {
      const handle = aim(this.draft.at, point, lock);
      if (dist(this.down, point) > DRAG) {
        this.moved = true;
        this.draft.out = handle;
        this.draft.outSmooth = true;
        this.draft.explicit = true;
        if (alt) {
          this.draft.inSmooth = false;
          this.draft.inn = clone(this.draft.at);
        } else {
          this.draft.inSmooth = true;
          this.draft.inn = reflect(handle, this.draft.at);
        }
      }
      return this.frame();
    }
    if ((this.kind === 'pen' || this.kind === 'bezier') && !this.dragging && this.nodes.length > 0) {
      const origin = this.nodes[this.nodes.length - 1].at;
      this.cursor = aim(origin, point, lock);
      this.consider(point);
      return this.frame();
    }
    this.willClose = false;
    return this.frame();
  }

  pointerUp(point: Vec, lock: boolean): CurveFrame {
    if (this.done || this.settled) return this.frame();
    this.settled = true;
    if (this.kind === 'line2') return this.upLine(point, lock);
    if (this.kind === 'freehand' || this.kind === 'polyline') return this.upStroke(point);
    if (this.kind === 'bezier' || this.kind === 'pen') return this.upAnchor();
    this.dragging = false;
    return this.frame();
  }

  hasDrawing(): boolean {
    return this.nodes.length > 0 || this.controls.length > 0 || this.body.length > 0 || this.phase > 0 || this.dragging;
  }

  doubleClick(): CurveFrame {
    if (this.kind === 'line2' || this.kind === 'curve3') return this.frame();
    this.dropDuplicate();
    if (this.kind === 'freehand' || this.kind === 'polyline') {
      if (this.body && this.last) this.done = true;
      return this.frame();
    }
    if (this.kind === 'bspline') {
      if (this.controls.length >= 2) this.done = true;
      return this.frame();
    }
    if (this.nodes.length >= 2) this.done = true;
    return this.frame();
  }

  private downLine(point: Vec, lock: boolean): CurveFrame {
    if (this.phase === 0) {
      this.start = clone(point);
      this.cursor = clone(point);
      this.phase = 1;
      this.dragging = true;
      this.moved = false;
      this.down = clone(point);
      return this.frame();
    }
    if (this.start) {
      this.end = aim(this.start, point, lock);
      this.done = dist(this.start, this.end) > 0.5;
    }
    return this.frame();
  }

  private upLine(point: Vec, lock: boolean): CurveFrame {
    if (this.phase === 1 && this.moved && this.start) {
      this.end = aim(this.start, point, lock);
      this.done = dist(this.start, this.end) > 0.5;
    }
    this.dragging = false;
    return this.frame();
  }

  private downCurve3(point: Vec): CurveFrame {
    if (this.phase === 0) {
      this.start = clone(point);
      this.cursor = clone(point);
      this.phase = 1;
      return this.frame();
    }
    if (this.phase === 1 && this.start && dist(this.start, point) > DRAG) {
      this.end = clone(point);
      this.cursor = clone(point);
      this.phase = 2;
      return this.frame();
    }
    if (this.phase === 2 && this.start && this.end) {
      this.cursor = clone(point);
      this.done = true;
    }
    return this.frame();
  }

  private downSpline(point: Vec, closeRadius: number): CurveFrame {
    if (this.willClose || (this.controls.length >= 2 && dist(point, this.controls[0]) <= closeRadius)) {
      this.closed = true;
      this.done = true;
      this.willClose = false;
      this.cursor = null;
      return this.frame();
    }
    this.controls.push(clone(point));
    this.cursor = clone(point);
    return this.frame();
  }

  private downStroke(point: Vec, closeRadius: number): CurveFrame {
    const start = this.origin();
    if (this.canClose() && start && (this.willClose || dist(point, start) <= closeRadius)) {
      this.closed = true;
      this.done = true;
      this.willClose = false;
      this.cursor = null;
      return this.frame();
    }
    this.dragging = true;
    this.moved = false;
    this.down = clone(point);
    this.stroke = [clone(point)];
    return this.frame();
  }

  private upStroke(point: Vec): CurveFrame {
    this.dragging = false;
    if (this.moved && this.stroke.length > 1) {
      const from = this.last ? [this.last, ...this.stroke] : this.stroke;
      if (!this.body) this.body = smoothOpen(from);
      else this.body += ` ${smoothTail(from)}`;
      this.last = clone(from[from.length - 1]);
      this.chain = true;
      const start = this.origin();
      if (start && this.last && dist(this.last, start) <= this.radius && this.canClose()) {
        this.closed = true;
        this.done = true;
      }
    } else if (this.down) {
      const at = clone(point);
      if (!this.last) {
        this.last = at;
        this.body = `M ${xy(at)}`;
        this.chain = true;
      } else if (dist(this.last, at) > 0.5) {
        this.body += ` L ${xy(at)}`;
        this.last = at;
        this.chain = true;
      }
    }
    this.stroke = [];
    this.moved = false;
    return this.frame();
  }

  private downAnchor(point: Vec, alt: boolean, closeRadius: number): CurveFrame {
    if (this.nodes.length >= 2 && (this.willClose || dist(point, this.nodes[0].at) <= closeRadius)) {
      this.closed = true;
      this.done = true;
      this.willClose = false;
      this.cursor = null;
      this.draft = null;
      return this.frame();
    }
    this.draft = corner(point);
    this.down = clone(point);
    this.dragging = true;
    this.moved = false;
    if (alt) this.draft.inSmooth = false;
    return this.frame();
  }

  private upAnchor(): CurveFrame {
    if (this.draft) this.nodes.push(this.draft);
    this.draft = null;
    this.dragging = false;
    this.cursor = null;
    return this.frame();
  }

  private dropDuplicate(): void {
    if (this.nodes.length > 1) {
      const last = this.nodes[this.nodes.length - 1];
      const prev = this.nodes[this.nodes.length - 2];
      if (dist(last.at, prev.at) <= 8) this.nodes.pop();
    }
    if (this.controls.length > 1 && dist(this.controls[this.controls.length - 1], this.controls[this.controls.length - 2]) <= DRAG) {
      this.controls.pop();
    }
  }

  private origin(): Vec | null {
    if (this.kind === 'bspline') return this.controls[0] || null;
    if (this.body.startsWith('M ')) {
      const parts = this.body.split(/\s+/);
      const x = Number(parts[1]);
      const y = Number(parts[2]);
      if (Number.isFinite(x) && Number.isFinite(y)) return { x, y };
    }
    return this.nodes[0]?.at || null;
  }

  private canClose(): boolean {
    if (this.kind === 'line2' || this.kind === 'curve3') return false;
    if (this.kind === 'bspline') return this.controls.length >= 2;
    if (this.kind === 'bezier' || this.kind === 'pen') return this.nodes.length >= 2;
    return this.chain && /[LC]/i.test(this.body);
  }

  private consider(point: Vec): void {
    if (this.dragging) {
      this.willClose = false;
      return;
    }
    const start = this.kind === 'bspline' ? this.controls[0] : this.kind === 'bezier' || this.kind === 'pen' ? this.nodes[0]?.at : this.origin();
    this.willClose = Boolean(start && this.canClose() && dist(point, start) <= this.radius);
    if (this.willClose && start) this.cursor = clone(start);
  }

  frame(): CurveFrame {
    const closing = this.willClose && !this.done;
    const shut = this.closed || closing;
    if (this.kind === 'line2') {
      if (!this.start || !this.cursor) return empty(this.done, false);
      const tip = this.end || this.cursor;
      if (dist(this.start, tip) < 0.5) return empty(this.done, false);
      return { d: `M ${xy(this.start)} L ${xy(tip)}`, guides: '', done: this.done, closed: false, closing: false };
    }
    if (this.kind === 'curve3') {
      if (!this.start) return empty(false, false);
      if (this.phase < 2 || !this.end) {
        const tip = this.cursor || this.start;
        if (dist(this.start, tip) < 0.5) return empty(false, false);
        return { d: `M ${xy(this.start)} L ${xy(tip)}`, guides: '', done: false, closed: false, closing: false };
      }
      const mid = this.cursor || this.end;
      return { d: curveThroughThree(this.start, mid, this.end), guides: guideLine([this.start, mid, this.end]), done: this.done, closed: false, closing: false };
    }
    if (this.kind === 'bspline') {
      const last = this.controls[this.controls.length - 1];
      const live = !shut && !this.done && this.cursor && last && dist(this.cursor, last) > DRAG
        ? [...this.controls, this.cursor]
        : this.controls;
      return {
        d: bsplineToPath(live, shut),
        guides: guideLine(live),
        done: this.done,
        closed: this.closed,
        closing,
      };
    }
    if (this.kind === 'freehand' || this.kind === 'polyline') {
      let path = this.body;
      if (this.dragging && this.stroke.length > 1) {
        const from = this.last ? [this.last, ...this.stroke] : this.stroke;
        path = this.body ? `${this.body} ${smoothTail(from)}` : smoothOpen(this.stroke);
      } else if (!shut && this.chain && this.last && this.cursor && dist(this.last, this.cursor) > 0.5) {
        path = `${this.body} L ${xy(this.cursor)}`;
      }
      if (shut && path && !/[zZ]\s*$/.test(path)) path = `${path} Z`;
      return { d: path, guides: '', done: this.done, closed: this.closed, closing };
    }
    const rubber = !shut && (this.kind === 'pen' || this.kind === 'bezier') && !this.dragging && this.cursor && this.nodes.length > 0
      ? corner(this.cursor)
      : null;
    const guides = this.draft && this.moved
      ? guideLine([this.draft.inn, this.draft.at, this.draft.out])
      : '';
    const shown = this.draft && this.dragging ? [...this.nodes, this.draft] : this.nodes;
    return {
      d: anchorsToPath(shown, shut, rubber),
      guides,
      done: this.done,
      closed: this.closed,
      closing,
    };
  }
}
