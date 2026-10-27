export const BRUSHES = [
  { id: 'pen', label: 'Pluma' },
  { id: 'pencil', label: 'Lápiz' },
  { id: 'marker', label: 'Rotulador' },
  { id: 'ink', label: 'Tinta' },
  { id: 'rainbow', label: 'Arcoíris' },
  { id: 'double', label: 'Doble línea' },
  { id: 'dots', label: 'Puntos' },
  { id: 'calligraphy', label: 'Caligrafía' },
  { id: 'spray', label: 'Spray' },
] as const;

export const BRUSH_PRESETS = [
  { id: 'caligrafia', label: 'Caligrafía', brush: 'calligraphy', weight: 18, angle: 40 },
  { id: 'spray', label: 'Spray', brush: 'spray', weight: 22, angle: 0 },
  { id: 'pincel', label: 'Pincel ancho', brush: 'marker', weight: 28, angle: 0 },
  { id: 'fina', label: 'Pluma fina', brush: 'pen', weight: 4, angle: 0 },
] as const;

export type BrushId = (typeof BRUSHES)[number]['id'];

export interface ScreenSample {
  x: number;
  y: number;
  pressure: number;
  realPressure: boolean;
  time: number;
}

export interface InkPoint {
  x: number;
  y: number;
  w: number;
}

export interface BrushPath {
  d: string;
  fill: string;
  stroke: string;
  strokeWidth: number;
  opacity: number;
}

export interface BrushDrawing {
  paths: BrushPath[];
  gradient: { x1: number; y1: number; x2: number; y2: number } | null;
}

const RAINBOW = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#06b6d4', '#3b82f6', '#a855f7'];

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function lerp(value: number, a: number, b: number, outA: number, outB: number): number {
  if (b === a) return outA;
  const t = clamp((value - a) / (b - a), 0, 1);
  return outA + (outB - outA) * t;
}

function fmt(value: number): string {
  if (!Number.isFinite(value)) return '0';
  const rounded = Math.round(value * 100) / 100;
  return Object.is(rounded, -0) ? '0' : String(rounded);
}

function pressureFactor(pressure: number, low: number, high: number): number {
  const p = clamp(pressure, 0, 1);
  if (p < 0.5) return lerp(p, 0, 0.5, low, 1);
  return lerp(p, 0.5, 1, 1, high);
}

/** Grosor en las mismas unidades que `weight`. Sin presión real, el grosor sigue la velocidad. */
export function widthsFor(samples: ScreenSample[], weight: number, brush: BrushId, angle = 40): number[] {
  const base = Math.max(0.5, weight);
  if (samples.length === 0) return [];
  if (brush === 'calligraphy') {
    const nib = (angle * Math.PI) / 180;
    return samples.map((_sample, index) => {
      const prev = samples[Math.max(0, index - 1)];
      const next = samples[Math.min(samples.length - 1, index + 1)];
      const dir = Math.atan2(next.y - prev.y, next.x - prev.x);
      const thick = Math.abs(Math.sin(dir - nib));
      return base * (0.16 + thick * 1.2);
    });
  }
  if (brush === 'spray') return samples.map(() => base);
  if (brush === 'marker') return samples.map(() => base * 2.2);

  const real = samples.some((sample) => sample.realPressure);
  if (!real) {
    const widths = new Array<number>(samples.length).fill(base);
    let width = base;
    for (let i = 1; i < samples.length; i += 1) {
      const prev = samples[i - 1];
      const dist = Math.hypot(samples[i].x - prev.x, samples[i].y - prev.y);
      const dt = Math.max(8, samples[i].time - prev.time);
      const speed = dist / dt;
      const target = base * clamp(1.5 - speed * 16, brush === 'ink' ? 0.12 : 0.28, brush === 'pencil' ? 1.2 : 1.7);
      const step = Math.min(Math.abs(target - width), base * 0.18);
      width += Math.sign(target - width) * step;
      widths[i] = width;
    }
    return widths;
  }

  const low = brush === 'ink' ? 0.08 : brush === 'pencil' ? 0.35 : 0.18;
  const high = brush === 'ink' ? 2.5 : brush === 'pencil' ? 1.15 : 1.7;
  return samples.map((sample) => Math.max(0.4, base * pressureFactor(sample.pressure, low, high)));
}

function grain(index: number): number {
  const n = Math.sin(index * 12.9898) * 43758.5453;
  return (n - Math.floor(n)) * 2 - 1;
}

function circlePath(cx: number, cy: number, radius: number): string {
  const r = Math.max(0.35, radius);
  return `M ${fmt(cx - r)} ${fmt(cy)} A ${fmt(r)} ${fmt(r)} 0 1 0 ${fmt(cx + r)} ${fmt(cy)} A ${fmt(r)} ${fmt(r)} 0 1 0 ${fmt(cx - r)} ${fmt(cy)} Z`;
}

function ribbon(points: InkPoint[]): string {
  const kept: InkPoint[] = [];
  points.forEach((point) => {
    const prev = kept[kept.length - 1];
    if (!prev || Math.hypot(point.x - prev.x, point.y - prev.y) > 0.3) kept.push(point);
  });
  if (kept.length === 0) return '';
  if (kept.length === 1) return circlePath(kept[0].x, kept[0].y, kept[0].w / 2);
  const left: { x: number; y: number }[] = [];
  const right: { x: number; y: number }[] = [];
  for (let i = 0; i < kept.length; i += 1) {
    const a = kept[Math.max(0, i - 1)];
    const b = kept[Math.min(kept.length - 1, i + 1)];
    let dx = b.x - a.x;
    let dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    dx /= len;
    dy /= len;
    const half = Math.max(0.3, kept[i].w / 2);
    left.push({ x: kept[i].x - dy * half, y: kept[i].y + dx * half });
    right.push({ x: kept[i].x + dy * half, y: kept[i].y - dx * half });
  }
  let d = `M ${fmt(left[0].x)} ${fmt(left[0].y)}`;
  for (let i = 1; i < left.length; i += 1) d += ` L ${fmt(left[i].x)} ${fmt(left[i].y)}`;
  for (let i = right.length - 1; i >= 0; i -= 1) d += ` L ${fmt(right[i].x)} ${fmt(right[i].y)}`;
  return `${d} Z`;
}

function polyline(points: { x: number; y: number }[]): string {
  if (points.length === 0) return '';
  let d = `M ${fmt(points[0].x)} ${fmt(points[0].y)}`;
  for (let i = 1; i < points.length; i += 1) d += ` L ${fmt(points[i].x)} ${fmt(points[i].y)}`;
  return d;
}

function offsetLine(points: InkPoint[], distance: number): { x: number; y: number }[] {
  return points.map((point, index) => {
    const a = points[Math.max(0, index - 1)];
    const b = points[Math.min(points.length - 1, index + 1)];
    let dx = b.x - a.x;
    let dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    dx /= len;
    dy /= len;
    return { x: point.x - dy * distance, y: point.y + dx * distance };
  });
}

function walkDots(points: InkPoint[], spacing: number): InkPoint[] {
  if (points.length === 0) return [];
  const out: InkPoint[] = [points[0]];
  let remain = spacing;
  for (let i = 1; i < points.length; i += 1) {
    let ax = points[i - 1].x;
    let ay = points[i - 1].y;
    let aw = points[i - 1].w;
    const bx = points[i].x;
    const by = points[i].y;
    const bw = points[i].w;
    let dist = Math.hypot(bx - ax, by - ay);
    if (dist < 0.001) continue;
    while (dist >= remain) {
      const u = remain / dist;
      ax += (bx - ax) * u;
      ay += (by - ay) * u;
      aw += (bw - aw) * u;
      out.push({ x: ax, y: ay, w: aw });
      dist = Math.hypot(bx - ax, by - ay);
      remain = spacing;
    }
    remain -= dist;
  }
  return out;
}

export function buildBrush(brush: BrushId, points: InkPoint[], color: string, opacity: number): BrushDrawing {
  const alpha = clamp(opacity, 0.05, 1);
  const ink = points.length > 0 ? points : [];
  if (ink.length === 0) return { paths: [], gradient: null };

  if (brush === 'double') {
    const span = ink.length === 1
      ? [ink[0], { x: ink[0].x + Math.max(4, ink[0].w), y: ink[0].y, w: ink[0].w }]
      : ink;
    const gap = Math.max(1, span[0].w * 0.7);
    const strokeWidth = Math.max(0.6, span[0].w * 0.34);
    return {
      gradient: null,
      paths: [offsetLine(span, gap), offsetLine(span, -gap)].map((side) => ({
        d: polyline(side),
        fill: 'none',
        stroke: color,
        strokeWidth,
        opacity: alpha,
      })),
    };
  }

  if (brush === 'spray') {
    const specks: string[] = [];
    ink.forEach((point, index) => {
      for (let n = 0; n < 5; n += 1) {
        const jx = grain(index * 7 + n) * point.w * 1.35;
        const jy = grain(index * 3 + n * 5) * point.w * 1.35;
        const radius = Math.max(0.35, point.w * (0.07 + Math.abs(grain(index + n * 2)) * 0.1));
        specks.push(circlePath(point.x + jx, point.y + jy, radius));
      }
    });
    return {
      gradient: null,
      paths: [{ d: specks.join(' '), fill: color, stroke: 'none', strokeWidth: 0, opacity: Math.min(alpha, 0.9) }],
    };
  }

  if (brush === 'dots') {
    const spacing = Math.max(4, ink[0].w * 1.15);
    const dots = walkDots(ink, spacing);
    const d = dots.map((dot) => circlePath(dot.x, dot.y, Math.max(0.6, dot.w * 0.42))).join(' ');
    return {
      gradient: null,
      paths: [{ d, fill: color, stroke: 'none', strokeWidth: 0, opacity: alpha }],
    };
  }

  const shaped = brush === 'pencil'
    ? ink.map((point, index) => {
        const j = grain(index) * Math.max(0.4, point.w * 0.08);
        return { x: point.x + j, y: point.y - j * 0.55, w: point.w };
      })
    : ink;
  const drawing = ribbon(shaped);
  if (!drawing) return { paths: [], gradient: null };
  if (brush === 'rainbow') {
    const start = shaped[0];
    const end = shaped[shaped.length - 1];
    return {
      gradient: { x1: start.x, y1: start.y, x2: end.x, y2: end.y },
      paths: [{ d: drawing, fill: 'url(#illustration-live-rainbow)', stroke: 'none', strokeWidth: 0, opacity: alpha }],
    };
  }
  return {
    gradient: null,
    paths: [{
      d: drawing,
      fill: color,
      stroke: 'none',
      strokeWidth: 0,
      opacity: brush === 'marker' ? Math.min(alpha, 0.55) : brush === 'pencil' ? Math.min(alpha, 0.82) : alpha,
    }],
  };
}

export function rainbowStops(): { offset: string; color: string }[] {
  return RAINBOW.map((color, index) => ({
    offset: `${Math.round((index / (RAINBOW.length - 1)) * 100)}%`,
    color,
  }));
}
