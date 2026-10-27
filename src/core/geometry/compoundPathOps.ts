/**
 * Compound Path y Break Apart — F4.4-A
 *
 * No usa paper-core ni TransientGeometryEngine.
 * No llama a unite, subtract, intersect, exclude ni divide.
 *
 * Break Apart corta el `d` en los subpaths que empiezan por M/m.
 * El texto de cada subpath se conserva: comandos, coordenadas y cierre.
 *
 * Compound Path concatena esos textos de atrás hacia delante.
 * Si el path no tiene transform, el `d` original no se reescribe.
 * Si lo tiene, la matriz se hornea en comandos absolutos del mismo tipo
 * (C sigue siendo C, A sigue siendo A). No se aproximan curvas a líneas.
 */

export type SvgMatrixTuple = [number, number, number, number, number, number];

const TOKEN = /[MmLlHhVvCcSsQqTtAaZz]|[-+]?(?:\d*\.\d+|\d+)(?:[eE][-+]?\d+)?/g;

interface Token {
  value: string;
  index: number;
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

/** Subpaths reales, en el orden del `d`. null si el path no es legible. */
export function splitSubpaths(d: string): string[] | null {
  const parsed = tokenize(d);
  if (!parsed) return null;
  const starts = parsed.tokens.filter((token) => /^[Mm]$/.test(token.value));
  if (starts.length === 0) return null;
  const parts = starts.map((token, index) => {
    const from = token.index;
    const to = index + 1 < starts.length ? starts[index + 1].index : parsed.raw.length;
    return parsed.raw.slice(from, to).trim();
  });
  if (parts.some((part) => !/^[Mm]/.test(part) || !/\d/.test(part))) return null;
  return parts;
}

function fmt(value: number): string {
  if (!Number.isFinite(value)) return '0';
  const rounded = Math.round(value * 1e6) / 1e6;
  return Object.is(rounded, -0) ? '0' : String(rounded);
}

function mapPoint(x: number, y: number, matrix: SvgMatrixTuple): [number, number] {
  return [
    matrix[0] * x + matrix[2] * y + matrix[4],
    matrix[1] * x + matrix[3] * y + matrix[5],
  ];
}

function mapVector(x: number, y: number, matrix: SvgMatrixTuple): [number, number] {
  return [matrix[0] * x + matrix[2] * y, matrix[1] * x + matrix[3] * y];
}

function pair(x: number, y: number, matrix: SvgMatrixTuple): string {
  const [nx, ny] = mapPoint(x, y, matrix);
  return `${fmt(nx)},${fmt(ny)}`;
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
    const len = Math.hypot(ux, uy) * Math.hypot(vx, vy);
    if (!(len > 0)) return 0;
    let angle = Math.acos(Math.min(1, Math.max(-1, dot / len)));
    if (ux * vy - uy * vx < 0) angle = -angle;
    return angle;
  };
  const theta1 = angleBetween(1, 0, (x1p - cxp) / rxAbs, (y1p - cyp) / ryAbs);
  let dtheta = angleBetween((x1p - cxp) / rxAbs, (y1p - cyp) / ryAbs, (-x1p - cxp) / rxAbs, (-y1p - cyp) / ryAbs);
  if (sweep === 0 && dtheta > 0) dtheta -= Math.PI * 2;
  if (sweep === 1 && dtheta < 0) dtheta += Math.PI * 2;
  return { cx, cy, rx: rxAbs, ry: ryAbs, phi, theta1, dtheta };
}

function transformArc(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  rx: number,
  ry: number,
  phiDeg: number,
  large: number,
  sweep: number,
  matrix: SvgMatrixTuple,
): string | null {
  const center = endpointToCenter(x1, y1, x2, y2, large, sweep, rx, ry, phiDeg);
  if (!center) return null;
  const [ncx, ncy] = mapPoint(center.cx, center.cy, matrix);
  const cosP = Math.cos(center.phi);
  const sinP = Math.sin(center.phi);
  const [ux, uy] = mapVector(center.rx * cosP, center.rx * sinP, matrix);
  const [vx, vy] = mapVector(-center.ry * sinP, center.ry * cosP, matrix);
  const m00 = ux * ux + vx * vx;
  const m11 = uy * uy + vy * vy;
  const m01 = ux * vx + uy * vy;
  const sum = m00 + m11;
  const delta = Math.hypot(m00 - m11, 2 * m01);
  const nrx = Math.sqrt(Math.max(0, (sum + delta) / 2));
  const nry = Math.sqrt(Math.max(0, (sum - delta) / 2));
  if (!(nrx > 1e-8) || !(nry > 1e-8)) return null;
  const nphi = 0.5 * Math.atan2(2 * m01, m00 - m11);
  const mid = center.theta1 + center.dtheta / 2;
  const midPoint = mapPoint(
    center.cx + center.rx * cosP * Math.cos(mid) - center.ry * sinP * Math.sin(mid),
    center.cy + center.rx * sinP * Math.cos(mid) + center.ry * cosP * Math.sin(mid),
    matrix,
  );
  const [ex, ey] = mapPoint(x2, y2, matrix);
  const [sx, sy] = mapPoint(x1, y1, matrix);
  const angleOf = (px: number, py: number): number => {
    const dx = px - ncx;
    const dy = py - ncy;
    const c = Math.cos(nphi);
    const s = Math.sin(nphi);
    return Math.atan2((-s * dx + c * dy) / nry, (c * dx + s * dy) / nrx);
  };
  const startAngle = angleOf(sx, sy);
  const endAngle = angleOf(ex, ey);
  const midAngle = angleOf(midPoint[0], midPoint[1]);
  const tau = Math.PI * 2;
  const wrap = (value: number): number => {
    const turned = value % tau;
    return turned < 0 ? turned + tau : turned;
  };
  let ccw = endAngle - startAngle;
  while (ccw <= 1e-9) ccw += tau;
  while (ccw > tau) ccw -= tau;
  const onCcw = wrap(midAngle - startAngle) <= ccw + 1e-4;
  const signed = onCcw ? ccw : ccw - tau;
  const nextSweep = onCcw ? 1 : 0;
  const nextLarge = Math.abs(signed) > Math.PI + 1e-4 ? 1 : 0;
  return `A${fmt(nrx)},${fmt(nry)} ${fmt((nphi * 180) / Math.PI)} ${nextLarge} ${nextSweep} ${fmt(ex)},${fmt(ey)}`;
}

/**
 * Hornea una matriz afín en el pathData.
 * Identidad no debe llamarse: el compuesto conserva el texto original.
 * H y V se mantienen si la matriz no gira ni sesga; si no, pasan a L.
 */
export function transformPathData(d: string, matrix: SvgMatrixTuple): string | null {
  const parsed = tokenize(d);
  if (!parsed) return null;
  if (!matrix || matrix.length !== 6 || matrix.some((value) => !Number.isFinite(value))) return null;
  const values = parsed.tokens.map((token) => token.value);
  const cursor = { i: 0 };
  const axisAligned = Math.abs(matrix[1]) < 1e-9 && Math.abs(matrix[2]) < 1e-9;
  const out: string[] = [];
  let cx = 0;
  let cy = 0;
  let sx = 0;
  let sy = 0;
  let ctrlX = 0;
  let ctrlY = 0;
  let prevQuad = false;

  const read = (): number | null => {
    const token = values[cursor.i];
    if (token == null || /[A-Za-z]/.test(token)) return null;
    cursor.i += 1;
    const value = Number(token);
    return Number.isFinite(value) ? value : null;
  };
  const hasNumber = (): boolean => {
    const token = values[cursor.i];
    return token != null && !/[A-Za-z]/.test(token);
  };

  while (cursor.i < values.length) {
    const op = values[cursor.i];
    cursor.i += 1;
    if (!op || !/[A-Za-z]/.test(op)) return null;
    const rel = op === op.toLowerCase();
    const kind = op.toUpperCase();

    if (kind === 'Z') {
      out.push('Z');
      cx = sx;
      cy = sy;
      prevQuad = false;
      continue;
    }

    if (!hasNumber()) return null;

    if (kind === 'M') {
      let first = true;
      while (hasNumber()) {
        const rawX = read();
        const rawY = read();
        if (rawX == null || rawY == null) return null;
        const x = rel ? cx + rawX : rawX;
        const y = rel ? cy + rawY : rawY;
        out.push(`${first ? 'M' : 'L'}${pair(x, y, matrix)}`);
        cx = x;
        cy = y;
        if (first) {
          sx = x;
          sy = y;
          first = false;
        }
        prevQuad = false;
      }
      continue;
    }

    if (kind === 'L') {
      while (hasNumber()) {
        const rawX = read();
        const rawY = read();
        if (rawX == null || rawY == null) return null;
        const x = rel ? cx + rawX : rawX;
        const y = rel ? cy + rawY : rawY;
        out.push(`L${pair(x, y, matrix)}`);
        cx = x;
        cy = y;
        prevQuad = false;
      }
      continue;
    }

    if (kind === 'H') {
      while (hasNumber()) {
        const rawX = read();
        if (rawX == null) return null;
        const x = rel ? cx + rawX : rawX;
        const mapped = pair(x, cy, matrix);
        out.push(axisAligned ? `H${mapped.slice(0, mapped.indexOf(','))}` : `L${mapped}`);
        cx = x;
        prevQuad = false;
      }
      continue;
    }

    if (kind === 'V') {
      while (hasNumber()) {
        const rawY = read();
        if (rawY == null) return null;
        const y = rel ? cy + rawY : rawY;
        const mapped = pair(cx, y, matrix);
        out.push(axisAligned ? `V${mapped.slice(mapped.indexOf(',') + 1)}` : `L${mapped}`);
        cy = y;
        prevQuad = false;
      }
      continue;
    }

    if (kind === 'C') {
      while (hasNumber()) {
        const nums = [read(), read(), read(), read(), read(), read()];
        if (nums.some((value) => value == null)) return null;
        const [x1, y1, x2, y2, x, y] = nums as number[];
        const ax1 = rel ? cx + x1 : x1;
        const ay1 = rel ? cy + y1 : y1;
        const ax2 = rel ? cx + x2 : x2;
        const ay2 = rel ? cy + y2 : y2;
        const ax = rel ? cx + x : x;
        const ay = rel ? cy + y : y;
        out.push(`C${pair(ax1, ay1, matrix)} ${pair(ax2, ay2, matrix)} ${pair(ax, ay, matrix)}`);
        ctrlX = ax2;
        ctrlY = ay2;
        cx = ax;
        cy = ay;
        prevQuad = false;
      }
      continue;
    }

    if (kind === 'S') {
      while (hasNumber()) {
        const nums = [read(), read(), read(), read()];
        if (nums.some((value) => value == null)) return null;
        const [x2, y2, x, y] = nums as number[];
        const ax2 = rel ? cx + x2 : x2;
        const ay2 = rel ? cy + y2 : y2;
        const ax = rel ? cx + x : x;
        const ay = rel ? cy + y : y;
        out.push(`S${pair(ax2, ay2, matrix)} ${pair(ax, ay, matrix)}`);
        ctrlX = ax2;
        ctrlY = ay2;
        cx = ax;
        cy = ay;
        prevQuad = false;
      }
      continue;
    }

    if (kind === 'Q') {
      while (hasNumber()) {
        const nums = [read(), read(), read(), read()];
        if (nums.some((value) => value == null)) return null;
        const [x1, y1, x, y] = nums as number[];
        const ax1 = rel ? cx + x1 : x1;
        const ay1 = rel ? cy + y1 : y1;
        const ax = rel ? cx + x : x;
        const ay = rel ? cy + y : y;
        out.push(`Q${pair(ax1, ay1, matrix)} ${pair(ax, ay, matrix)}`);
        ctrlX = ax1;
        ctrlY = ay1;
        cx = ax;
        cy = ay;
        prevQuad = true;
      }
      continue;
    }

    if (kind === 'T') {
      while (hasNumber()) {
        const rawX = read();
        const rawY = read();
        if (rawX == null || rawY == null) return null;
        const x = rel ? cx + rawX : rawX;
        const y = rel ? cy + rawY : rawY;
        const impliedX = prevQuad ? 2 * cx - ctrlX : cx;
        const impliedY = prevQuad ? 2 * cy - ctrlY : cy;
        out.push(`T${pair(x, y, matrix)}`);
        ctrlX = impliedX;
        ctrlY = impliedY;
        cx = x;
        cy = y;
        prevQuad = true;
      }
      continue;
    }

    if (kind === 'A') {
      while (hasNumber()) {
        const nums = [read(), read(), read(), read(), read(), read(), read()];
        if (nums.some((value) => value == null)) return null;
        const [rx, ry, angle, largeFlag, sweepFlag, rawX, rawY] = nums as number[];
        const x = rel ? cx + rawX : rawX;
        const y = rel ? cy + rawY : rawY;
        const arc = transformArc(cx, cy, x, y, rx, ry, angle, largeFlag === 0 ? 0 : 1, sweepFlag === 0 ? 0 : 1, matrix);
        if (!arc) return null;
        out.push(arc);
        cx = x;
        cy = y;
        prevQuad = false;
      }
      continue;
    }

    return null;
  }

  const pathData = out.join('');
  const before = splitSubpaths(d);
  const after = splitSubpaths(pathData);
  if (!before || !after || before.length !== after.length) return null;
  return pathData;
}
