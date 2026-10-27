/**
 * SVG → modelo CMX. Conversión DOM-free: `elementToXmlNode` adapta el DOM del
 * navegador a un árbol simple que el conversor procesa sin dependencias.
 *
 * Alcance v1:
 *   - Formas: path, rect, circle, ellipse, line, polyline, polygon, use, g.
 *   - Texto: debe venir ya convertido a curvas (outlineTextsInSvg).
 *   - Relleno uniforme RGB y contorno (color, ancho, cap/join).
 *   - Capas = <g class="layer">; otros <g> = grupos CMX.
 *
 * Limitaciones documentadas: degradados se aproximan al primer color de stop;
 * opacidades se mezclan sobre blanco; guiones de trazo se vuelven sólidos;
 * se ignoran filtros, máscaras, clip-path, imágenes y regla evenodd.
 */

import { parsePathModel, type PathCommand } from '../geometry/joinSplitOps';
import { transformPathData, type SvgMatrixTuple } from '../geometry/compoundPathOps';
import { CMX_NODE, type CmxCurve, type CmxFile, type CmxItem, type CmxLayer, type CmxPt } from './cmxWriter';

export interface XmlNode {
  tag: string;
  attrs: Record<string, string>;
  children: XmlNode[];
}

export interface CmxConvertResult {
  file: CmxFile;
  warnings: string[];
}

// --- Utilidades -------------------------------------------------------------

const IDENTITY: SvgMatrixTuple = [1, 0, 0, 1, 0, 0];

function multiply(m1: SvgMatrixTuple, m2: SvgMatrixTuple): SvgMatrixTuple {
  return [
    m1[0] * m2[0] + m1[2] * m2[1],
    m1[1] * m2[0] + m1[3] * m2[1],
    m1[0] * m2[2] + m1[2] * m2[3],
    m1[1] * m2[2] + m1[3] * m2[3],
    m1[0] * m2[4] + m1[2] * m2[5] + m1[4],
    m1[1] * m2[4] + m1[3] * m2[5] + m1[5],
  ];
}

function parseNum(v: string | undefined, fallback = 0): number {
  if (v == null) return fallback;
  const n = parseFloat(v);
  return Number.isFinite(n) ? n : fallback;
}

/** Parsea `transform="…"` a matriz afín [a,b,c,d,e,f]. */
function parseTransformList(s: string | undefined): SvgMatrixTuple {
  if (!s) return IDENTITY;
  let m: SvgMatrixTuple = IDENTITY;
  const re = /(matrix|translate|scale|rotate|skewX|skewY)\s*\(([^)]*)\)/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(s)) !== null) {
    const args = match[2].split(/[\s,]+/).filter(Boolean).map(Number);
    const [a0, a1, a2 = 0, a3 = 0, a4 = 0, a5 = 0] = args;
    let t: SvgMatrixTuple = IDENTITY;
    switch (match[1]) {
      case 'matrix': t = [a0, a1, a2, a3, a4, a5]; break;
      case 'translate': t = [1, 0, 0, 1, a0, a1]; break;
      case 'scale': t = [a0, 0, 0, args.length > 1 ? a1 : a0, 0, 0]; break;
      case 'rotate': {
        const rad = (a0 * Math.PI) / 180;
        const cos = Math.cos(rad);
        const sin = Math.sin(rad);
        t = [cos, sin, -sin, cos, 0, 0];
        if (args.length > 2) {
          t = multiply([1, 0, 0, 1, a1, a2], multiply(t, [1, 0, 0, 1, -a1, -a2]));
        }
        break;
      }
      case 'skewX': t = [1, 0, Math.tan((a0 * Math.PI) / 180), 1, 0, 0]; break;
      case 'skewY': t = [1, Math.tan((a0 * Math.PI) / 180), 0, 1, 0, 0]; break;
      default: break;
    }
    m = multiply(m, t);
  }
  return m;
}

/** Escala uniforme aproximada de la matriz (para grosor de trazo). */
function matrixScale(m: SvgMatrixTuple): number {
  const sx = Math.hypot(m[0], m[1]);
  const sy = Math.hypot(m[2], m[3]);
  return (sx + sy) / 2 || 1;
}

// --- Colores -----------------------------------------------------------------

const NAMED: Record<string, string> = {
  black: '#000000', white: '#ffffff', red: '#ff0000', green: '#008000',
  blue: '#0000ff', yellow: '#ffff00', orange: '#ffa500', purple: '#800080',
  gray: '#808080', grey: '#808080', silver: '#c0c0c0', maroon: '#800000',
  navy: '#000080', teal: '#008080', aqua: '#00ffff', cyan: '#00ffff',
  magenta: '#ff00ff', fuchsia: '#ff00ff', lime: '#00ff00', olive: '#808000',
  pink: '#ffc0cb', brown: '#a52a2a', gold: '#ffd700', indigo: '#4b0082',
  violet: '#ee82ee', coral: '#ff7f50', salmon: '#fa8072', khaki: '#f0e68c',
  crimson: '#dc143c', tomato: '#ff6347', orchid: '#da70d6', plum: '#dda0dd',
};

function parseColor(value: string | undefined, current?: [number, number, number]): [number, number, number] | 'none' | 'url' | null {
  if (value == null) return current ?? null;
  const v = value.trim().toLowerCase();
  if (!v || v === 'inherit') return current ?? null;
  if (v === 'none' || v === 'transparent') return 'none';
  if (v.startsWith('url(')) return 'url';
  if (v === 'currentcolor') return current ?? [0, 0, 0];
  if (NAMED[v]) return hex(NAMED[v]);
  if (v.startsWith('#')) return hex(v);
  const rgb = v.match(/rgba?\(([^)]*)\)/);
  if (rgb) {
    const parts = rgb[1].split(/[\s,\/]+/).filter(Boolean);
    const chan = (s: string) => (s.endsWith('%') ? Math.round(parseFloat(s) * 2.55) : Math.round(parseFloat(s)));
    if (parts.length >= 3) return [clamp255(chan(parts[0])), clamp255(chan(parts[1])), clamp255(chan(parts[2]))];
  }
  return current ?? null;
}

function clamp255(n: number): number {
  return Number.isFinite(n) ? Math.max(0, Math.min(255, n)) : 0;
}

function hex(h: string): [number, number, number] {
  const s = h.replace('#', '');
  if (s.length === 3) {
    return [parseInt(s[0] + s[0], 16), parseInt(s[1] + s[1], 16), parseInt(s[2] + s[2], 16)];
  }
  if (s.length >= 6) {
    return [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16)];
  }
  return [0, 0, 0];
}

/** Mezcla el color sobre blanco para hornear la opacidad. */
function blendOverWhite(c: [number, number, number], alpha: number): [number, number, number] {
  const a = Math.max(0, Math.min(1, alpha));
  return [
    Math.round(c[0] * a + 255 * (1 - a)),
    Math.round(c[1] * a + 255 * (1 - a)),
    Math.round(c[2] * a + 255 * (1 - a)),
  ];
}

// --- Estilos ------------------------------------------------------------------

interface Style {
  fill: string | undefined;
  fillOpacity: number;
  stroke: string | undefined;
  strokeOpacity: number;
  strokeWidth: number;
  strokeLinecap: string;
  strokeLinejoin: string;
  strokeDasharray: string;
  opacity: number;
  display: boolean;
  visibility: boolean;
  color: [number, number, number] | null;
}

const INHERITED_DEFAULT: Style = {
  fill: '#000000',
  fillOpacity: 1,
  stroke: 'none',
  strokeOpacity: 1,
  strokeWidth: 1,
  strokeLinecap: 'butt',
  strokeLinejoin: 'miter',
  strokeDasharray: 'none',
  opacity: 1,
  display: true,
  visibility: true,
  color: null,
};

const STYLE_PROPS: Array<[string, keyof Style]> = [
  ['fill', 'fill'],
  ['fill-opacity', 'fillOpacity'],
  ['stroke', 'stroke'],
  ['stroke-opacity', 'strokeOpacity'],
  ['stroke-width', 'strokeWidth'],
  ['stroke-linecap', 'strokeLinecap'],
  ['stroke-linejoin', 'strokeLinejoin'],
  ['stroke-dasharray', 'strokeDasharray'],
  ['opacity', 'opacity'],
  ['display', 'display'],
  ['visibility', 'visibility'],
  ['color', 'color'],
];

function applyProp(style: Style, key: keyof Style, raw: string): void {
  const v = raw.trim();
  switch (key) {
    case 'fillOpacity':
    case 'strokeOpacity':
    case 'opacity':
      (style[key] as number) = Math.max(0, Math.min(1, parseNum(v, 1)));
      break;
    case 'strokeWidth': style.strokeWidth = Math.max(0, parseNum(v, 1)); break;
    case 'display': style.display = v !== 'none'; break;
    case 'visibility': style.visibility = v !== 'hidden' && v !== 'collapse'; break;
    case 'color': style.color = parseColor(v, style.color ?? undefined) as [number, number, number] | null; break;
    default: (style[key] as string) = v;
  }
}

function mergeStyle(base: Style, node: XmlNode): Style {
  const out: Style = { ...base };
  for (const [attr, key] of STYLE_PROPS) {
    if (node.attrs[attr] != null) applyProp(out, key, node.attrs[attr]);
  }
  const inline = node.attrs.style;
  if (inline) {
    for (const decl of inline.split(';')) {
      const idx = decl.indexOf(':');
      if (idx < 0) continue;
      const prop = decl.slice(0, idx).trim();
      const val = decl.slice(idx + 1);
      const found = STYLE_PROPS.find(([a]) => a === prop);
      if (found) applyProp(out, found[1], val);
    }
  }
  return out;
}

// --- Geometría -----------------------------------------------------------------

function rectToD(node: XmlNode): string | null {
  const x = parseNum(node.attrs.x);
  const y = parseNum(node.attrs.y);
  const w = parseNum(node.attrs.width);
  const h = parseNum(node.attrs.height);
  if (w <= 0 || h <= 0) return null;
  let rx = Math.min(parseNum(node.attrs.rx, parseNum(node.attrs.ry)), w / 2);
  let ry = Math.min(parseNum(node.attrs.ry, parseNum(node.attrs.rx)), h / 2);
  if (!rx || !ry) { rx = 0; ry = 0; }
  if (!rx && !ry) return `M${x} ${y}H${x + w}V${y + h}H${x}Z`;
  return [
    `M${x + rx} ${y}`,
    `H${x + w - rx}`, `A${rx} ${ry} 0 0 1 ${x + w} ${y + ry}`,
    `V${y + h - ry}`, `A${rx} ${ry} 0 0 1 ${x + w - rx} ${y + h}`,
    `H${x + rx}`, `A${rx} ${ry} 0 0 1 ${x} ${y + h - ry}`,
    `V${y + ry}`, `A${rx} ${ry} 0 0 1 ${x + rx} ${y}`,
    'Z',
  ].join(' ');
}

function ellipseToD(cx: number, cy: number, rx: number, ry: number): string | null {
  if (rx <= 0 || ry <= 0) return null;
  return `M${cx - rx} ${cy}A${rx} ${ry} 0 1 0 ${cx + rx} ${cy}A${rx} ${ry} 0 1 0 ${cx - rx} ${cy}Z`;
}

function pointsToD(points: string | undefined, close: boolean): string | null {
  const nums = (points ?? '').trim().split(/[\s,]+/).map(Number).filter(Number.isFinite);
  if (nums.length < 4) return null;
  let d = `M${nums[0]} ${nums[1]}`;
  for (let i = 2; i < nums.length - 1; i += 2) d += `L${nums[i]} ${nums[i + 1]}`;
  return d + (close ? 'Z' : '');
}

function shapeToD(node: XmlNode): string | null {
  switch (node.tag) {
    case 'path': return node.attrs.d ?? null;
    case 'rect': return rectToD(node);
    case 'circle': return ellipseToD(parseNum(node.attrs.cx), parseNum(node.attrs.cy), parseNum(node.attrs.r), parseNum(node.attrs.r));
    case 'ellipse': return ellipseToD(parseNum(node.attrs.cx), parseNum(node.attrs.cy), parseNum(node.attrs.rx), parseNum(node.attrs.ry));
    case 'line': return `M${parseNum(node.attrs.x1)} ${parseNum(node.attrs.y1)}L${parseNum(node.attrs.x2)} ${parseNum(node.attrs.y2)}`;
    case 'polyline': return pointsToD(node.attrs.points, false);
    case 'polygon': return pointsToD(node.attrs.points, true);
    default: return null;
  }
}

/** Arco elíptico SVG (endpoint) → lista de cúbicas. */
function arcToCubics(
  x1: number, y1: number, rx: number, ry: number, phiDeg: number,
  large: number, sweep: number, x2: number, y2: number,
): Array<[number, number, number, number, number, number]> {
  if (x1 === x2 && y1 === y2) return [];
  if (rx === 0 || ry === 0) return [[x1, y1, x2, y2, x2, y2]];
  rx = Math.abs(rx); ry = Math.abs(ry);
  const phi = (phiDeg * Math.PI) / 180;
  const cosPhi = Math.cos(phi);
  const sinPhi = Math.sin(phi);
  const dx = (x1 - x2) / 2;
  const dy = (y1 - y2) / 2;
  const x1p = cosPhi * dx + sinPhi * dy;
  const y1p = -sinPhi * dx + cosPhi * dy;
  let lambda = (x1p * x1p) / (rx * rx) + (y1p * y1p) / (ry * ry);
  if (lambda > 1) { const s = Math.sqrt(lambda); rx *= s; ry *= s; }
  const num = rx * rx * ry * ry - rx * rx * y1p * y1p - ry * ry * x1p * x1p;
  const den = rx * rx * y1p * y1p + ry * ry * x1p * x1p;
  const coef = Math.sqrt(Math.max(0, num / den)) * (large === sweep ? -1 : 1);
  const cxp = (coef * rx * y1p) / ry;
  const cyp = (-coef * ry * x1p) / rx;
  const cx = cosPhi * cxp - sinPhi * cyp + (x1 + x2) / 2;
  const cy = sinPhi * cxp + cosPhi * cyp + (y1 + y2) / 2;
  const ang = (ux: number, uy: number, vx: number, vy: number) => {
    const d = Math.hypot(ux, uy) * Math.hypot(vx, vy) || 1;
    let a = Math.acos(Math.max(-1, Math.min(1, (ux * vx + uy * vy) / d)));
    if (ux * vy - uy * vx < 0) a = -a;
    return a;
  };
  const th1 = ang(1, 0, (x1p - cxp) / rx, (y1p - cyp) / ry);
  let dth = ang((x1p - cxp) / rx, (y1p - cyp) / ry, (-x1p - cxp) / rx, (-y1p - cyp) / ry);
  if (!sweep && dth > 0) dth -= 2 * Math.PI;
  if (sweep && dth < 0) dth += 2 * Math.PI;
  const segs = Math.max(1, Math.ceil(Math.abs(dth) / (Math.PI / 2)));
  const delta = dth / segs;
  const out: Array<[number, number, number, number, number, number]> = [];
  for (let i = 0; i < segs; i += 1) {
    const t1 = th1 + i * delta;
    const t2 = t1 + delta;
    const alpha = (4 / 3) * Math.tan((t2 - t1) / 4);
    const p = (t: number): [number, number] => [
      cx + rx * cosPhi * Math.cos(t) - ry * sinPhi * Math.sin(t),
      cy + rx * sinPhi * Math.cos(t) + ry * cosPhi * Math.sin(t),
    ];
    const dpt = (t: number): [number, number] => [
      -rx * cosPhi * Math.sin(t) - ry * sinPhi * Math.cos(t),
      -rx * sinPhi * Math.sin(t) + ry * cosPhi * Math.cos(t),
    ];
    const [sx, sy] = p(t1);
    const [ex, ey] = p(t2);
    const [d1x, d1y] = dpt(t1);
    const [d2x, d2y] = dpt(t2);
    out.push([sx + alpha * d1x, sy + alpha * d1y, ex - alpha * d2x, ey - alpha * d2y, ex, ey]);
  }
  return out;
}

// --- Curvas --------------------------------------------------------------------

interface SubpathEmit {
  points: CmxPt[];
  nodes: number[];
  closed: boolean;
}

function commandsToPoints(commands: PathCommand[], closed: boolean): SubpathEmit {
  const points: CmxPt[] = [];
  const nodes: number[] = [];
  const st = { cx: 0, cy: 0, prevC2: null as CmxPt | null, prevQ: null as CmxPt | null };

  const push = (x: number, y: number, node: number) => {
    points.push({ x, y });
    nodes.push(node);
  };
  const cubicSeg = (c1x: number, c1y: number, c2x: number, c2y: number, ex: number, ey: number) => {
    push(c1x, c1y, CMX_NODE.ARC);
    push(c2x, c2y, CMX_NODE.ARC);
    push(ex, ey, CMX_NODE.CURVE | CMX_NODE.USER);
    st.prevC2 = { x: c2x, y: c2y };
    st.prevQ = null;
    st.cx = ex; st.cy = ey;
  };

  for (const cmd of commands) {
    switch (cmd.op) {
      case 'M':
        push(cmd.x, cmd.y, CMX_NODE.MOVE | CMX_NODE.USER | (closed ? CMX_NODE.CLOSED : 0));
        st.cx = cmd.x; st.cy = cmd.y;
        st.prevC2 = null; st.prevQ = null;
        break;
      case 'L':
        push(cmd.x, cmd.y, CMX_NODE.LINE | CMX_NODE.USER);
        st.cx = cmd.x; st.cy = cmd.y;
        st.prevC2 = null; st.prevQ = null;
        break;
      case 'H':
        push(cmd.x, st.cy, CMX_NODE.LINE | CMX_NODE.USER);
        st.cx = cmd.x;
        st.prevC2 = null; st.prevQ = null;
        break;
      case 'V':
        push(st.cx, cmd.y, CMX_NODE.LINE | CMX_NODE.USER);
        st.cy = cmd.y;
        st.prevC2 = null; st.prevQ = null;
        break;
      case 'C':
        cubicSeg(cmd.x1, cmd.y1, cmd.x2, cmd.y2, cmd.x, cmd.y);
        break;
      case 'S': {
        const c1x = st.prevC2 ? 2 * st.cx - st.prevC2.x : st.cx;
        const c1y = st.prevC2 ? 2 * st.cy - st.prevC2.y : st.cy;
        cubicSeg(c1x, c1y, cmd.x2, cmd.y2, cmd.x, cmd.y);
        break;
      }
      case 'Q': {
        const c1x = st.cx + (2 / 3) * (cmd.x1 - st.cx);
        const c1y = st.cy + (2 / 3) * (cmd.y1 - st.cy);
        const c2x = cmd.x + (2 / 3) * (cmd.x1 - cmd.x);
        const c2y = cmd.y + (2 / 3) * (cmd.y1 - cmd.y);
        cubicSeg(c1x, c1y, c2x, c2y, cmd.x, cmd.y);
        st.prevQ = { x: cmd.x1, y: cmd.y1 };
        break;
      }
      case 'T': {
        const qx: number = st.prevQ ? 2 * st.cx - st.prevQ.x : st.cx;
        const qy: number = st.prevQ ? 2 * st.cy - st.prevQ.y : st.cy;
        const c1x = st.cx + (2 / 3) * (qx - st.cx);
        const c1y = st.cy + (2 / 3) * (qy - st.cy);
        const c2x = cmd.x + (2 / 3) * (qx - cmd.x);
        const c2y = cmd.y + (2 / 3) * (qy - cmd.y);
        cubicSeg(c1x, c1y, c2x, c2y, cmd.x, cmd.y);
        st.prevQ = { x: qx, y: qy };
        break;
      }
      case 'A': {
        const cubics = arcToCubics(st.cx, st.cy, cmd.rx, cmd.ry, cmd.angle, cmd.large, cmd.sweep, cmd.x, cmd.y);
        for (const seg of cubics) cubicSeg(seg[0], seg[1], seg[2], seg[3], seg[4], seg[5]);
        break;
      }
      case 'Z':
        break;
      default:
        break;
    }
  }
  if (closed && nodes.length > 0) nodes[nodes.length - 1] |= CMX_NODE.CLOSED;
  return { points, nodes, closed };
}

// --- Recorrido del árbol --------------------------------------------------------

interface Tables {
  colors: Array<[number, number, number]>;
  colorMap: Map<string, number>;
  lineStyles: Array<[number, number]>;
  lineStyleMap: Map<string, number>;
  pens: Array<[number, number]>;
  penMap: Map<string, number>;
  dashes: number[][];
  dashMap: Map<string, number>;
  arrowheads: Array<[number, number]>;
  outlines: Array<[number, number, number, number, number, number]>;
  outlineMap: Map<string, number>;
}

function makeTables(): Tables {
  const t: Tables = {
    colors: [], colorMap: new Map(),
    lineStyles: [], lineStyleMap: new Map(),
    pens: [], penMap: new Map(),
    dashes: [[]], dashMap: new Map([['', 1]]),
    arrowheads: [[0, 0]],
    outlines: [], outlineMap: new Map(),
  };
  return t;
}

function addColor(t: Tables, c: [number, number, number]): number {
  const key = c.join(',');
  const hit = t.colorMap.get(key);
  if (hit) return hit;
  t.colors.push(c);
  t.colorMap.set(key, t.colors.length);
  return t.colors.length;
}

const CAP_MAP: Record<string, number> = { butt: 0, round: 1, square: 2 };
const JOIN_MAP: Record<string, number> = { miter: 0, round: 1, bevel: 2 };

function addOutline(t: Tables, color: [number, number, number], widthSrc: number, cap: string, join: string): number {
  const spec = 0x02; // solid outline
  const capJoin = ((JOIN_MAP[join] ?? 0) << 4) | (CAP_MAP[cap] ?? 0);
  const lsKey = `${spec},${capJoin}`;
  let lsRef = t.lineStyleMap.get(lsKey);
  if (!lsRef) {
    t.lineStyles.push([spec, capJoin]);
    lsRef = t.lineStyles.length;
    t.lineStyleMap.set(lsKey, lsRef);
  }
  const penKey = `${Math.round(widthSrc * 1000)}`;
  let penRef = t.penMap.get(penKey);
  if (!penRef) {
    t.pens.push([widthSrc, 100]);
    penRef = t.pens.length;
    t.penMap.set(penKey, penRef);
  }
  const colorRef = addColor(t, color);
  const key = `${lsRef},1,${colorRef},1,${penRef},1`;
  const hit = t.outlineMap.get(key);
  if (hit) return hit;
  t.outlines.push([lsRef, 1, colorRef, 1, penRef, 1]);
  t.outlineMap.set(key, t.outlines.length);
  return t.outlines.length;
}

interface Walker {
  tables: Tables;
  idMap: Map<string, XmlNode>;
  warnings: Set<string>;
}

/** Transformación viewport de un <svg>: x/y + mapeo viewBox→width/height. */
function svgViewportCtm(node: XmlNode): SvgMatrixTuple {
  const x = parseNum(node.attrs.x);
  const y = parseNum(node.attrs.y);
  const vw = parseNum(node.attrs.width, NaN);
  const vh = parseNum(node.attrs.height, NaN);
  const vb = node.attrs.viewBox?.trim().split(/[\s,]+/).map(Number);
  if (vb && vb.length === 4 && vb[2] > 0 && vb[3] > 0 && Number.isFinite(vw) && Number.isFinite(vh)) {
    const sc = Math.min(vw / vb[2], vh / vb[3]); // preserveAspectRatio="meet"
    const tx = x + (vw - vb[2] * sc) / 2 - vb[0] * sc;
    const ty = y + (vh - vb[3] * sc) / 2 - vb[1] * sc;
    return [sc, 0, 0, sc, tx, ty];
  }
  return x || y ? [1, 0, 0, 1, x, y] : IDENTITY;
}

function warn(w: Walker, msg: string): void {
  w.warnings.add(msg);
}

function collectIds(node: XmlNode, map: Map<string, XmlNode>): void {
  if (node.attrs.id) map.set(node.attrs.id, node);
  node.children.forEach((c) => collectIds(c, map));
}

/** Transform de un elemento incluyendo su atributo transform. */
function nodeCtm(node: XmlNode, parent: SvgMatrixTuple): SvgMatrixTuple {
  return multiply(parent, parseTransformList(node.attrs.transform));
}

function emitShape(w: Walker, node: XmlNode, ctm: SvgMatrixTuple, style: Style, out: CmxItem[]): void {
  const rawD = shapeToD(node);
  if (!rawD) return;
  const transformed = transformPathData(rawD, ctm);
  const model = transformed ? parsePathModel(transformed) : parsePathModel(rawD);
  if (!model || model.subpaths.length === 0) return;

  const opacity = style.opacity;
  const fillParsed = parseColor(style.fill, style.color ?? undefined);
  const hasFill = fillParsed !== 'none' && fillParsed != null;
  const strokeParsed = parseColor(style.stroke, style.color ?? undefined);
  const hasStroke = strokeParsed !== 'none' && strokeParsed != null && style.strokeWidth > 0;

  const curve: CmxCurve = {
    kind: 'curve',
    points: [],
    nodes: [],
    hasFill,
    fillType: 0,
    fillColorRef: 0,
    outlineRef: 0,
  };

  if (hasFill) {
    if (fillParsed === 'url') {
      const ref = style.fill?.match(/url\(#([^)]*)\)/)?.[1];
      const grad = ref ? w.idMap.get(ref) : undefined;
      const stop = grad?.children.find((c) => c.tag === 'stop');
      const stopColor = parseColor(stop?.attrs['stop-color'] ?? undefined);
      curve.fillColorRef = addColor(w.tables, blendOverWhite(
        Array.isArray(stopColor) ? stopColor : [0, 0, 0],
        style.fillOpacity * opacity,
      ));
      warn(w, 'Degradados aproximados a color uniforme');
    } else if (Array.isArray(fillParsed)) {
      curve.fillColorRef = addColor(w.tables, blendOverWhite(fillParsed, style.fillOpacity * opacity));
    }
    curve.fillType = 1;
  }

  if (hasStroke) {
    const strokeColor = strokeParsed === 'url' ? [0, 0, 0] as [number, number, number] : strokeParsed;
    if (strokeParsed === 'url') warn(w, 'Contorno con degradado exportado negro');
    const baked = blendOverWhite(strokeColor as [number, number, number], style.strokeOpacity * opacity);
    const width = style.strokeWidth * matrixScale(ctm);
    if (style.strokeDasharray && style.strokeDasharray !== 'none') {
      warn(w, 'Trazos punteados exportados como línea sólida');
    }
    curve.outlineRef = addOutline(w.tables, baked, width, style.strokeLinecap, style.strokeLinejoin);
  }

  // int16 size de instrucción: ~5 bytes por punto + overhead. Máximo seguro.
  const MAX_POINTS = 6000;
  const emitSubs: SubpathEmit[] = [];
  for (const sub of model.subpaths) {
    const emit = commandsToPoints(sub.commands, sub.closed);
    // Relleno en subtrayectoria abierta: CMX v1 la fuerza a cerrada.
    if (curve.hasFill && !emit.closed && emit.nodes.length > 0) {
      emit.nodes[0] |= CMX_NODE.CLOSED;
      emit.nodes[emit.nodes.length - 1] |= CMX_NODE.CLOSED;
      emit.closed = true;
    }
    emitSubs.push(emit);
  }

  const totalPoints = emitSubs.reduce((n, s) => n + s.points.length, 0);
  if (totalPoints <= MAX_POINTS) {
    for (const s of emitSubs) {
      curve.points.push(...s.points);
      curve.nodes.push(...s.nodes);
    }
    if (curve.points.length > 1) out.push(curve);
    return;
  }

  // Subtrayectorias compuestas demasiado grandes: una curva por subtrayectoria
  // (los huecos de paths compuestos se rellenarán — limitación documentada).
  warn(w, 'Path muy grande dividido en varias curvas (los huecos pueden rellenarse)');
  for (const s of emitSubs) {
    if (s.points.length < 2) continue;
    out.push({ ...curve, points: s.points, nodes: s.nodes });
  }
}

function walk(
  w: Walker, node: XmlNode, ctm: SvgMatrixTuple, style: Style, out: CmxItem[], depth: number,
): void {
  if (depth > 32) return;
  const s = mergeStyle(style, node);
  if (!s.display || !s.visibility || s.opacity === 0) return;
  const tag = node.tag;
  const own = nodeCtm(node, ctm);

  switch (tag) {
    case 'svg': {
      const inner = multiply(own, svgViewportCtm(node));
      node.children.forEach((c) => walk(w, c, inner, s, out, depth + 1));
      return;
    }
    case 'g':
    case 'a':
    case 'switch':
    case 'symbol': {
      const items: CmxItem[] = [];
      node.children.forEach((c) => walk(w, c, own, s, items, depth + 1));
      if (items.length > 0) out.push({ kind: 'group', items });
      return;
    }
    case 'defs':
    case 'title':
    case 'desc':
    case 'metadata':
    case 'style':
      return;
    case 'use': {
      const href = node.attrs.href ?? node.attrs['xlink:href'] ?? '';
      const id = href.startsWith('#') ? href.slice(1) : '';
      const ref = id ? w.idMap.get(id) : undefined;
      if (!ref || ref === node) { warn(w, '<use> sin referencia válida omitido'); return; }
      const ux = parseNum(node.attrs.x);
      const uy = parseNum(node.attrs.y);
      const useCtm = multiply(own, [1, 0, 0, 1, ux, uy]);
      const items: CmxItem[] = [];
      walk(w, { ...ref, attrs: { ...ref.attrs, id: '' } }, useCtm, s, items, depth + 1);
      if (items.length > 0) out.push({ kind: 'group', items });
      return;
    }
    case 'text':
      warn(w, 'Texto sin convertir a curvas omitido');
      return;
    case 'image':
      warn(w, 'Imágenes raster omitidas del CMX');
      return;
    default:
      emitShape(w, node, own, s, out);
  }
}

// --- API ---------------------------------------------------------------------

/** Convierte el árbol XML de un <svg> en el documento lógico CMX. */
export function xmlToCmx(root: XmlNode, opts: { docHeight?: number; comment?: string } = {}): CmxConvertResult {
  const warnings: string[] = [];
  const w: Walker = {
    tables: makeTables(),
    idMap: new Map(),
    warnings: new Set(),
  };
  collectIds(root, w.idMap);

  const vb = root.attrs.viewBox?.trim().split(/[\s,]+/).map(Number);
  const heightAttr = root.attrs.height;
  const docH = opts.docHeight
    ?? (heightAttr && !heightAttr.includes('%') ? parseNum(heightAttr, NaN) : NaN)
    ?? (vb && vb.length === 4 ? vb[3] : 0)
    ?? 0;

  // Transformación viewport del <svg> raíz (viewBox → width/height).
  const baseCtm = svgViewportCtm(root);

  // Las capas de svgedit son <g class="layer"> hijos directos del root.
  const layerNodes = root.children.filter(
    (c) => c.tag === 'g' && (c.attrs.class ?? '').split(/\s+/).includes('layer'),
  );

  const layers: CmxLayer[] = [];
  const topLevel: CmxItem[] = [];
  const rootStyle = mergeStyle({ ...INHERITED_DEFAULT }, root);

  if (layerNodes.length > 0) {
    for (const node of root.children) {
      if (!layerNodes.includes(node)) {
        // Contenido fuera de capas: se dibuja en una capa superior extra.
        if (node.tag !== 'defs' && node.tag !== 'title' && node.tag !== 'desc' && node.tag !== 'metadata' && node.tag !== 'style') {
          walk(w, node, baseCtm, rootStyle, topLevel, 0);
        }
        continue;
      }
      const name = node.children.find((c) => c.tag === 'title')?.attrs.__text
        ?? node.attrs['data-name']
        ?? `Layer ${layers.length + 1}`;
      const items: CmxItem[] = [];
      const layerStyle = mergeStyle(rootStyle, node);
      const ctm = nodeCtm(node, baseCtm);
      node.children.forEach((c) => {
        if (c.tag === 'title') return;
        walk(w, c, ctm, layerStyle, items, 0);
      });
      if (items.length > 0) layers.push({ name, items });
    }
    if (topLevel.length > 0) layers.push({ name: 'Objects', items: topLevel });
  } else {
    const items: CmxItem[] = [];
    root.children.forEach((c) => walk(w, c, baseCtm, rootStyle, items, 0));
    layers.push({ name: 'Layer 1', items });
  }

  if (layers.every((l) => l.items.length === 0)) {
    warnings.push('El documento no contiene geometría exportable');
  }
  warnings.push(...w.warnings);

  const file: CmxFile = {
    docHeight: docH,
    pages: [{ layers }],
    colors: w.tables.colors,
    lineStyles: w.tables.lineStyles,
    pens: w.tables.pens,
    dashes: w.tables.dashes,
    arrowheads: w.tables.arrowheads,
    outlines: w.tables.outlines,
    comment: opts.comment,
  };
  return { file, warnings };
}

/** Adaptador: Element del DOM → XmlNode (conserva texto en __text). */
export function elementToXmlNode(el: Element): XmlNode {
  const attrs: Record<string, string> = {};
  for (const attr of Array.from(el.attributes)) attrs[attr.name] = attr.value;
  const children: XmlNode[] = [];
  for (const child of Array.from(el.childNodes)) {
    if (child.nodeType === 1) children.push(elementToXmlNode(child as Element));
    else if (child.nodeType === 3 && children.length === 0) attrs.__text = child.textContent ?? '';
  }
  return { tag: el.localName, attrs, children };
}

/** Punto de entrada del navegador: markup SVG → modelo CMX. */
export function svgMarkupToCmx(markup: string, opts: { docHeight?: number; comment?: string } = {}): CmxConvertResult {
  const doc = new DOMParser().parseFromString(markup, 'image/svg+xml');
  if (doc.querySelector('parsererror')) throw new Error('SVG inválido');
  return xmlToCmx(elementToXmlNode(doc.documentElement), opts);
}
