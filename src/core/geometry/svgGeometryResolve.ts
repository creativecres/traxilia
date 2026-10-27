/**
 * Resuelve elementos SVG vivos a operandos de geometría (pathData + matriz).
 * Solo lee el DOM. Paper.js no participa aquí.
 *
 * La matriz lleva la geometría local al espacio del padre de inserción,
 * incluyendo translate, scale, rotate, matrix() y transforms de grupos ancestros.
 * Leer solo el atributo `d` no basta: el dibujo visual está en la CTM.
 */
import type { GeometryOperand, SvgMatrixTuple } from './TransientGeometryEngine.ts';

const GEOMETRY_TAGS = new Set(['path', 'rect', 'circle', 'ellipse', 'polygon', 'polyline', 'line']);
const SKIP_TAGS = new Set(['title', 'desc', 'defs', 'metadata', 'clippath', 'mask']);

/** Atributos de presentación que la unión copia del operando primario. */
export const BOOLEAN_PRESENTATION_ATTRIBUTES = [
  'fill',
  'fill-opacity',
  'stroke',
  'stroke-width',
  'stroke-opacity',
  'stroke-dasharray',
  'stroke-linecap',
  'stroke-linejoin',
  'stroke-miterlimit',
  'opacity',
  'display',
  'visibility',
] as const;

const IDENTITY: SvgMatrixTuple = [1, 0, 0, 1, 0, 0];

function num(el: Element, name: string, fallback = 0): number {
  const raw = el.getAttribute(name);
  if (raw == null || raw === '') return fallback;
  const value = Number.parseFloat(raw);
  return Number.isFinite(value) ? value : fallback;
}

function fmt(value: number): string {
  const rounded = Math.round(value * 1000) / 1000;
  return String(rounded);
}

/** Aproximación cúbica usada por svg-edit (factor 1.81) para círculo y elipse. */
export function ellipseToPathData(cx: number, cy: number, rx: number, ry: number): string {
  if (!(rx > 0) || !(ry > 0)) return '';
  const k = 1.81;
  const c1x = cx - rx;
  const c1y = cy;
  return [
    `M${fmt(c1x)} ${fmt(c1y)}`,
    `C${fmt(c1x)} ${fmt(cy - ry / k)} ${fmt(cx - rx / k)} ${fmt(cy - ry)} ${fmt(cx)} ${fmt(cy - ry)}`,
    `C${fmt(cx + rx / k)} ${fmt(cy - ry)} ${fmt(cx + rx)} ${fmt(cy - ry / k)} ${fmt(cx + rx)} ${fmt(cy)}`,
    `C${fmt(cx + rx)} ${fmt(cy + ry / k)} ${fmt(cx + rx / k)} ${fmt(cy + ry)} ${fmt(cx)} ${fmt(cy + ry)}`,
    `C${fmt(cx - rx / k)} ${fmt(cy + ry)} ${fmt(c1x)} ${fmt(cy + ry / k)} ${fmt(c1x)} ${fmt(c1y)}`,
    'Z',
  ].join('');
}

export function rectToPathData(
  x: number,
  y: number,
  w: number,
  h: number,
  rx = 0,
  ry = 0
): string {
  if (!(w > 0) || !(h > 0)) return '';
  const radiusX = Math.max(0, rx);
  const radiusY = Math.max(0, ry);
  if (!radiusX && !radiusY) {
    return `M${fmt(x)} ${fmt(y)}L${fmt(x + w)} ${fmt(y)}L${fmt(x + w)} ${fmt(y + h)}L${fmt(x)} ${fmt(y + h)}Z`;
  }
  const rrX = Math.min(radiusX, w / 2);
  const rrY = Math.min(radiusY || radiusX, h / 2);
  const k = 4 - 1.81;
  return [
    `M${fmt(x)} ${fmt(y + rrY)}`,
    `C${fmt(x)} ${fmt(y + rrY / k)} ${fmt(x + rrX / k)} ${fmt(y)} ${fmt(x + rrX)} ${fmt(y)}`,
    `L${fmt(x + w - rrX)} ${fmt(y)}`,
    `C${fmt(x + w - rrX / k)} ${fmt(y)} ${fmt(x + w)} ${fmt(y + rrY / k)} ${fmt(x + w)} ${fmt(y + rrY)}`,
    `L${fmt(x + w)} ${fmt(y + h - rrY)}`,
    `C${fmt(x + w)} ${fmt(y + h - rrY / k)} ${fmt(x + w - rrX / k)} ${fmt(y + h)} ${fmt(x + w - rrX)} ${fmt(y + h)}`,
    `L${fmt(x + rrX)} ${fmt(y + h)}`,
    `C${fmt(x + rrX / k)} ${fmt(y + h)} ${fmt(x)} ${fmt(y + h - rrY / k)} ${fmt(x)} ${fmt(y + h - rrY)}`,
    'Z',
  ].join('');
}

function pointsToPathData(points: string, close: boolean): string {
  const nums = points
    .trim()
    .split(/[\s,]+/)
    .map((part) => Number.parseFloat(part))
    .filter((n) => Number.isFinite(n));
  if (nums.length < 4) return '';
  let d = `M${fmt(nums[0])} ${fmt(nums[1])}`;
  for (let i = 2; i + 1 < nums.length; i += 2) {
    d += `L${fmt(nums[i])} ${fmt(nums[i + 1])}`;
  }
  if (close) d += 'Z';
  return d;
}

/**
 * paper-core emite comandos relativos (c, h, v, l).
 * El editor de nodos solo conoce segmentos absolutos.
 * Esta función reescribe el pathData a M/L/C/Q/A/Z absolutos, sin cambiar la geometría.
 */
export function toAbsolutePathData(d: string): string {
  const tokens = d.match(/[achlmqstvz]|[-+]?(?:\d*\.\d+|\d+)(?:e[-+]?\d+)?/gi);
  if (!tokens || tokens.length === 0) return d;

  let index = 0;
  let cx = 0;
  let cy = 0;
  let sx = 0;
  let sy = 0;
  let lastCx = 0;
  let lastCy = 0;
  let prevCubic = false;
  let prevQuad = false;
  let command = '';
  const out: string[] = [];

  const fmt = (value: number): string => String(Math.round(value * 1000) / 1000);
  const pair = (x: number, y: number): string => `${fmt(x)},${fmt(y)}`;
  const isCommand = (token: string | undefined): boolean => !!token && /[achlmqstvz]/i.test(token);
  const read = (): number => {
    const value = Number(tokens[index]);
    index += 1;
    return Number.isFinite(value) ? value : 0;
  };
  const hasNumber = (): boolean => index < tokens.length && !isCommand(tokens[index]);

  while (index < tokens.length) {
    if (isCommand(tokens[index])) command = tokens[index++] || '';
    if (!command) break;
    const op = command.toLowerCase();
    const relative = command === op;

    if (op === 'z') {
      out.push('Z');
      cx = sx;
      cy = sy;
      prevCubic = false;
      prevQuad = false;
      command = '';
      continue;
    }

    let firstPair = true;
    while (hasNumber()) {
      if (op === 'm') {
        let x = read();
        let y = read();
        if (relative) { x += cx; y += cy; }
        out.push(`${firstPair ? 'M' : 'L'}${pair(x, y)}`);
        cx = x;
        cy = y;
        if (firstPair) { sx = x; sy = y; }
        prevCubic = false;
        prevQuad = false;
      } else if (op === 'l') {
        let x = read();
        let y = read();
        if (relative) { x += cx; y += cy; }
        out.push(`L${pair(x, y)}`);
        cx = x;
        cy = y;
        prevCubic = false;
        prevQuad = false;
      } else if (op === 'h') {
        let x = read();
        if (relative) x += cx;
        out.push(`L${pair(x, cy)}`);
        cx = x;
        prevCubic = false;
        prevQuad = false;
      } else if (op === 'v') {
        let y = read();
        if (relative) y += cy;
        out.push(`L${pair(cx, y)}`);
        cy = y;
        prevCubic = false;
        prevQuad = false;
      } else if (op === 'c') {
        let x1 = read();
        let y1 = read();
        let x2 = read();
        let y2 = read();
        let x = read();
        let y = read();
        if (relative) {
          x1 += cx; y1 += cy; x2 += cx; y2 += cy; x += cx; y += cy;
        }
        out.push(`C${pair(x1, y1)} ${pair(x2, y2)} ${pair(x, y)}`);
        lastCx = x2;
        lastCy = y2;
        cx = x;
        cy = y;
        prevCubic = true;
        prevQuad = false;
      } else if (op === 's') {
        let x2 = read();
        let y2 = read();
        let x = read();
        let y = read();
        if (relative) { x2 += cx; y2 += cy; x += cx; y += cy; }
        const x1 = prevCubic ? 2 * cx - lastCx : cx;
        const y1 = prevCubic ? 2 * cy - lastCy : cy;
        out.push(`C${pair(x1, y1)} ${pair(x2, y2)} ${pair(x, y)}`);
        lastCx = x2;
        lastCy = y2;
        cx = x;
        cy = y;
        prevCubic = true;
        prevQuad = false;
      } else if (op === 'q') {
        let x1 = read();
        let y1 = read();
        let x = read();
        let y = read();
        if (relative) { x1 += cx; y1 += cy; x += cx; y += cy; }
        out.push(`Q${pair(x1, y1)} ${pair(x, y)}`);
        lastCx = x1;
        lastCy = y1;
        cx = x;
        cy = y;
        prevCubic = false;
        prevQuad = true;
      } else if (op === 't') {
        let x = read();
        let y = read();
        if (relative) { x += cx; y += cy; }
        const x1 = prevQuad ? 2 * cx - lastCx : cx;
        const y1 = prevQuad ? 2 * cy - lastCy : cy;
        out.push(`Q${pair(x1, y1)} ${pair(x, y)}`);
        lastCx = x1;
        lastCy = y1;
        cx = x;
        cy = y;
        prevCubic = false;
        prevQuad = true;
      } else if (op === 'a') {
        const rx = read();
        const ry = read();
        const angle = read();
        const large = read();
        const sweep = read();
        let x = read();
        let y = read();
        if (relative) { x += cx; y += cy; }
        out.push(`A${fmt(rx)},${fmt(ry)} ${fmt(angle)} ${large} ${sweep} ${pair(x, y)}`);
        cx = x;
        cy = y;
        prevCubic = false;
        prevQuad = false;
      } else {
        break;
      }
      firstPair = false;
    }
  }

  return out.join('');
}

/** Path data en el espacio local del elemento, sin aplicar su transform. */
export function localPathData(elem: SVGElement): string | null {
  const tag = elem.tagName.toLowerCase();
  if (tag === 'path') {
    const d = elem.getAttribute('d');
    return d && d.trim() ? d : null;
  }
  if (tag === 'circle') {
    const d = ellipseToPathData(num(elem, 'cx'), num(elem, 'cy'), num(elem, 'r'), num(elem, 'r'));
    return d || null;
  }
  if (tag === 'ellipse') {
    const d = ellipseToPathData(num(elem, 'cx'), num(elem, 'cy'), num(elem, 'rx'), num(elem, 'ry'));
    return d || null;
  }
  if (tag === 'rect') {
    const rx = num(elem, 'rx');
    const ry = num(elem, 'ry', rx);
    const d = rectToPathData(num(elem, 'x'), num(elem, 'y'), num(elem, 'width'), num(elem, 'height'), rx, ry || rx);
    return d || null;
  }
  if (tag === 'line') {
    return `M${fmt(num(elem, 'x1'))} ${fmt(num(elem, 'y1'))}L${fmt(num(elem, 'x2'))} ${fmt(num(elem, 'y2'))}`;
  }
  if (tag === 'polygon' || tag === 'polyline') {
    const points = elem.getAttribute('points') || '';
    const d = pointsToPathData(points, tag === 'polygon');
    return d || null;
  }
  return null;
}

/** Un <use> (isotipo paramétrico) no es operando. No se expande. */
export function selectionIncludesUnexpandedUse(elements: Element[]): boolean {
  const visit = (el: Element): boolean => {
    if (!el || el.nodeType !== 1) return false;
    if (el.tagName.toLowerCase() === 'use') return true;
    const kids = el.children;
    if (!kids) return false;
    for (let i = 0; i < kids.length; i += 1) {
      if (visit(kids[i])) return true;
    }
    return false;
  };
  return elements.some(visit);
}

export function collectGeometryLeaves(root: Element): SVGGraphicsElement[] {
  const tag = root.tagName.toLowerCase();
  if (GEOMETRY_TAGS.has(tag)) return [root as SVGGraphicsElement];
  if (tag !== 'g' && tag !== 'a' && tag !== 'svg') return [];

  const leaves: SVGGraphicsElement[] = [];
  for (const child of Array.from(root.children)) {
    if (SKIP_TAGS.has(child.tagName.toLowerCase())) continue;
    leaves.push(...collectGeometryLeaves(child));
  }
  return leaves;
}

export function sortByDocumentOrder(elements: Element[]): Element[] {
  return [...elements].sort((a, b) => {
    if (a === b) return 0;
    const pos = a.compareDocumentPosition(b);
    if (pos & Node.DOCUMENT_POSITION_FOLLOWING) return -1;
    if (pos & Node.DOCUMENT_POSITION_PRECEDING) return 1;
    return 0;
  });
}

function tupleFromDomMatrix(matrix: DOMMatrix): SvgMatrixTuple | null {
  const tuple: SvgMatrixTuple = [matrix.a, matrix.b, matrix.c, matrix.d, matrix.e, matrix.f];
  if (!tuple.every((n) => Number.isFinite(n))) return null;
  return tuple;
}

function localTransformMatrix(elem: SVGGraphicsElement): SVGMatrix | null {
  const list = elem.transform?.baseVal;
  const svg = elem.ownerSVGElement;
  if (!list || list.numberOfItems === 0 || !svg) return null;
  let combined = svg.createSVGMatrix();
  for (let i = 0; i < list.numberOfItems; i += 1) {
    combined = combined.multiply(list.getItem(i).matrix);
  }
  return combined;
}

/**
 * Matriz que lleva un punto del espacio local de `elem` al espacio de `ancestor`.
 * Incluye el transform del propio elemento y el de los grupos intermedios.
 * No incluye el transform de `ancestor`.
 */
export function matrixToAncestor(elem: SVGGraphicsElement, ancestor: Element): SvgMatrixTuple {
  const elemCtm = elem.getScreenCTM?.();
  const ancestorCtm = (ancestor as SVGGraphicsElement).getScreenCTM?.();
  if (elemCtm && ancestorCtm) {
    const inverse = ancestorCtm.inverse();
    if (inverse) {
      const relative = inverse.multiply(elemCtm);
      const tuple = tupleFromDomMatrix(relative);
      if (tuple) return tuple;
    }
  }

  const svg = elem.ownerSVGElement;
  if (!svg) return IDENTITY;

  let combined = svg.createSVGMatrix();
  const chain: SVGGraphicsElement[] = [];
  let cursor: Element | null = elem;
  while (cursor && cursor !== ancestor) {
    chain.push(cursor as SVGGraphicsElement);
    cursor = cursor.parentElement;
  }

  for (const node of chain) {
    const local = localTransformMatrix(node);
    if (local) combined = local.multiply(combined);
  }
  return tupleFromDomMatrix(combined as unknown as DOMMatrix) ?? IDENTITY;
}

export function resolveOperands(elements: Element[], space: Element): GeometryOperand[] {
  const operands: GeometryOperand[] = [];
  for (const element of elements) {
    const leaves = collectGeometryLeaves(element);
    for (const leaf of leaves) {
      const pathData = localPathData(leaf);
      if (!pathData) continue;
      const fillRule = leaf.getAttribute('fill-rule') === 'evenodd' ? 'evenodd' : 'nonzero';
      operands.push({
        pathData,
        matrix: matrixToAncestor(leaf, space),
        fillRule,
      });
    }
  }
  return operands;
}

/** Hoja de la que se copia fill/stroke cuando el primario es un grupo. */
export function presentationSource(element: Element): Element {
  const leaves = collectGeometryLeaves(element);
  return leaves.length > 0 ? leaves[leaves.length - 1] : element;
}

function readPresentation(element: Element, name: string): string | null {
  const direct = element.getAttribute(name);
  if (direct != null && direct !== '') return direct;
  const styled = (element as SVGElement).style?.getPropertyValue?.(name);
  if (styled) return styled;
  return null;
}

/**
 * Copia presentación y metadata al path resultante.
 * No copia transform, geometría ni fill-rule (el motor fija nonzero).
 * El id lo asigna el adaptador después de retirar el operando primario.
 */
export function applyBooleanPresentation(
  identityElement: Element,
  styleElement: Element,
  path: SVGPathElement,
  fillRule: 'nonzero' | 'evenodd',
  includeTitle = true,
): void {
  for (const name of BOOLEAN_PRESENTATION_ATTRIBUTES) {
    const value = readPresentation(styleElement, name);
    if (value != null) path.setAttribute(name, value);
  }

  path.setAttribute('fill-rule', fillRule);

  for (const attr of Array.from(identityElement.attributes)) {
    if (!attr.name.startsWith('data-')) continue;
    if (attr.name === 'data-shape') continue;
    path.setAttribute(attr.name, attr.value);
  }

  const className = identityElement.getAttribute('class');
  if (className && !className.split(/\s+/).includes('layer')) {
    path.setAttribute('class', className);
  }

  const title = includeTitle ? identityElement.querySelector(':scope > title') : null;
  if (title?.textContent) {
    const doc = path.ownerDocument;
    const copy = doc.createElementNS('http://www.w3.org/2000/svg', 'title');
    copy.textContent = title.textContent;
    path.appendChild(copy);
  }
}
