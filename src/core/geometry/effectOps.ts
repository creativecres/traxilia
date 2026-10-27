/**
 * Distorsión y envoltura sobre un path ya horneado al espacio del padre.
 * No toca el DOM. El puente inserta el resultado y registra un deshacer.
 */
import { parsePathModel } from './joinSplitOps.ts';

export interface EffectBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

type PointMap = (x: number, y: number) => { x: number; y: number };

function fmt(value: number): string {
  if (!Number.isFinite(value)) return '0';
  const rounded = Math.round(value * 1000) / 1000;
  return Object.is(rounded, -0) ? '0' : String(rounded);
}

export function effectNumber(value: number): string {
  return fmt(value);
}

export function pathBounds(d: string): EffectBox | null {
  const model = parsePathModel(d);
  if (!model) return null;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  const take = (x: number, y: number) => {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    minX = Math.min(minX, x);
    minY = Math.min(minY, y);
    maxX = Math.max(maxX, x);
    maxY = Math.max(maxY, y);
  };
  for (const cmd of model.commands) {
    take(cmd.x, cmd.y);
    if (cmd.op === 'C' || cmd.op === 'S' || cmd.op === 'Q') take(cmd.x1, cmd.y1);
    if (cmd.op === 'C') take(cmd.x2, cmd.y2);
  }
  if (!Number.isFinite(minX) || maxX - minX < 0.5 || maxY - minY < 0.5) return null;
  return { x: minX, y: minY, w: maxX - minX, h: maxY - minY };
}

export function mapPathData(d: string, map: PointMap): string | null {
  const model = parsePathModel(d);
  if (!model) return null;
  const parts: string[] = [];
  for (const cmd of model.commands) {
    if (cmd.op === 'Z') {
      parts.push('Z');
      continue;
    }
    const end = map(cmd.x, cmd.y);
    if (cmd.op === 'M') parts.push(`M${fmt(end.x)} ${fmt(end.y)}`);
    else if (cmd.op === 'L' || cmd.op === 'H' || cmd.op === 'V' || cmd.op === 'T') parts.push(`L${fmt(end.x)} ${fmt(end.y)}`);
    else if (cmd.op === 'C') {
      const c1 = map(cmd.x1, cmd.y1);
      const c2 = map(cmd.x2, cmd.y2);
      parts.push(`C${fmt(c1.x)} ${fmt(c1.y)} ${fmt(c2.x)} ${fmt(c2.y)} ${fmt(end.x)} ${fmt(end.y)}`);
    } else if (cmd.op === 'S' || cmd.op === 'Q') {
      const c1 = map(cmd.x1, cmd.y1);
      parts.push(`Q${fmt(c1.x)} ${fmt(c1.y)} ${fmt(end.x)} ${fmt(end.y)}`);
    } else if (cmd.op === 'A') {
      parts.push(`A${fmt(cmd.rx)} ${fmt(cmd.ry)} ${fmt(cmd.angle)} ${cmd.large} ${cmd.sweep} ${fmt(end.x)} ${fmt(end.y)}`);
    }
  }
  return parts.length > 0 ? parts.join('') : null;
}

/**
 * Parte cada lado recto. Si no, un rectángulo solo tiene esquinas y la
 * distorsión, que vale cero en los extremos, no se ve.
 */
function subdivideLines(d: string, parts = 8): string | null {
  const model = parsePathModel(d);
  if (!model) return null;
  const out: string[] = [];
  let cx = 0;
  let cy = 0;
  let sx = 0;
  let sy = 0;
  const line = (x1: number, y1: number) => {
    for (let step = 1; step <= parts; step += 1) {
      const t = step / parts;
      out.push(`L${fmt(cx + (x1 - cx) * t)} ${fmt(cy + (y1 - cy) * t)}`);
    }
    cx = x1;
    cy = y1;
  };
  for (const cmd of model.commands) {
    if (cmd.op === 'M') {
      out.push(`M${fmt(cmd.x)} ${fmt(cmd.y)}`);
      cx = sx = cmd.x;
      cy = sy = cmd.y;
    } else if (cmd.op === 'Z') {
      line(sx, sy);
      out.push('Z');
      cx = sx;
      cy = sy;
    } else if (cmd.op === 'L' || cmd.op === 'H' || cmd.op === 'V' || cmd.op === 'T') {
      line(cmd.x, cmd.y);
    } else if (cmd.op === 'C') {
      out.push(`C${fmt(cmd.x1)} ${fmt(cmd.y1)} ${fmt(cmd.x2)} ${fmt(cmd.y2)} ${fmt(cmd.x)} ${fmt(cmd.y)}`);
      cx = cmd.x;
      cy = cmd.y;
    } else if (cmd.op === 'Q' || cmd.op === 'S') {
      out.push(`Q${fmt(cmd.x1)} ${fmt(cmd.y1)} ${fmt(cmd.x)} ${fmt(cmd.y)}`);
      cx = cmd.x;
      cy = cmd.y;
    } else if (cmd.op === 'A') {
      out.push(`A${fmt(cmd.rx)} ${fmt(cmd.ry)} ${fmt(cmd.angle)} ${cmd.large} ${cmd.sweep} ${fmt(cmd.x)} ${fmt(cmd.y)}`);
      cx = cmd.x;
      cy = cmd.y;
    }
  }
  return out.length > 0 ? out.join('') : null;
}

/** Hincha el contorno hacia afuera. El centro se queda y los lados se curvan. */
export function distortPathData(d: string): string | null {
  const subdivided = subdivideLines(d);
  const box = subdivided ? pathBounds(subdivided) : null;
  if (!subdivided || !box) return null;
  const cx = box.x + box.w / 2;
  const cy = box.y + box.h / 2;
  const rx = box.w / 2 || 1;
  const ry = box.h / 2 || 1;
  const amp = Math.min(box.w, box.h) * 0.16;
  return mapPathData(subdivided, (x, y) => {
    const dx = x - cx;
    const dy = y - cy;
    const reach = Math.min(1, Math.hypot(dx / rx, dy / ry));
    const push = Math.sin(reach * Math.PI / 2) * amp;
    const len = Math.hypot(dx, dy) || 1;
    return { x: x + (dx / len) * push, y: y + (dy / len) * push };
  });
}

/** Envoltura en trapecio: el lado de arriba se estrecha y la base se queda. */
export function envelopePathData(d: string): string | null {
  const box = pathBounds(d);
  if (!box) return null;
  const inset = box.w * 0.3;
  const topLeft = { x: box.x + inset, y: box.y };
  const topRight = { x: box.x + box.w - inset, y: box.y };
  const bottomRight = { x: box.x + box.w, y: box.y + box.h };
  const bottomLeft = { x: box.x, y: box.y + box.h };
  return mapPathData(d, (x, y) => {
    const u = Math.min(1, Math.max(0, (x - box.x) / box.w));
    const v = Math.min(1, Math.max(0, (y - box.y) / box.h));
    const topX = topLeft.x + (topRight.x - topLeft.x) * u;
    const topY = topLeft.y + (topRight.y - topLeft.y) * u;
    const bottomX = bottomLeft.x + (bottomRight.x - bottomLeft.x) * u;
    const bottomY = bottomLeft.y + (bottomRight.y - bottomLeft.y) * u;
    return { x: topX + (bottomX - topX) * v, y: topY + (bottomY - topY) * v };
  });
}

export function lerpHex(from: string, to: string, t: number): string {
  const a = hexChannels(from);
  const b = hexChannels(to);
  if (!a || !b) return from;
  const mix = (left: number, right: number) => Math.round(left + (right - left) * t);
  return `#${[mix(a[0], b[0]), mix(a[1], b[1]), mix(a[2], b[2])].map((n) => n.toString(16).padStart(2, '0')).join('')}`;
}

function hexChannels(color: string): [number, number, number] | null {
  const raw = color.trim();
  const short = /^#([0-9a-fA-F]{3})$/.exec(raw);
  const full = short ? `#${short[1].split('').map((ch) => ch + ch).join('')}` : raw;
  const match = /^#([0-9a-fA-F]{6})$/.exec(full);
  if (!match) return null;
  return [
    Number.parseInt(match[1].slice(0, 2), 16),
    Number.parseInt(match[1].slice(2, 4), 16),
    Number.parseInt(match[1].slice(4, 6), 16),
  ];
}
