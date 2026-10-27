/**
 * Recortar y Eliminar segmento virtual.
 * paper-core solo calcula en memoria. No toca el SVG.
 */

import type { GeometryOperand, SvgMatrixTuple } from './TransientGeometryEngine.ts';

type PaperCore = typeof import('paper-core');

interface PaperPathLike {
  className?: string;
  children?: PaperPathLike[];
  length: number;
  closed: boolean;
  clone(): PaperPathLike;
  splitAt(offset: number): PaperPathLike | null;
  remove(): void;
  getNearestLocation(point: unknown): { point: { getDistance(other: unknown): number } | null; offset: number } | null;
  getIntersections(other: PaperPathLike): { offset: number }[] | null;
  getPathData(matrix: null, precision: number): string;
  isEmpty(recursive?: boolean): boolean;
  getCurves?: () => unknown[];
  intersect(other: PaperPathLike): PaperPathLike;
  transform(matrix: unknown): void;
}

const IDENTITY: SvgMatrixTuple = [1, 0, 0, 1, 0, 0];

function dispose(item: { remove?: () => void; clear?: () => void } | null | undefined): void {
  if (!item) return;
  if (typeof item.remove === 'function') item.remove();
  else item.clear?.();
}

function materialize(paper: PaperCore, operand: GeometryOperand): PaperPathLike {
  const item = paper.PathItem.create(operand.pathData) as unknown as PaperPathLike;
  const matrix = operand.matrix;
  if (matrix && matrix.length === 6 && matrix.some((value, index) => Math.abs(value - IDENTITY[index]) > 1e-9)) {
    item.transform(new paper.Matrix(matrix[0], matrix[1], matrix[2], matrix[3], matrix[4], matrix[5]));
  }
  return item;
}

function hasCurves(item: { isEmpty(recursively?: boolean): boolean; children?: { isEmpty(recursively?: boolean): boolean; getCurves?: () => unknown[] }[] | null; getCurves?: () => unknown[] } | null): boolean {
  if (!item || item.isEmpty(true)) return false;
  if (item.children && item.children.length > 0) return item.children.some((child) => hasCurves(child));
  const curves = item.getCurves?.() || [];
  return curves.length > 0;
}

function pathsOf(item: PaperPathLike): PaperPathLike[] {
  if (!item.children || item.children.length === 0) return [item];
  if (item.className === 'Path') return [item];
  return item.children.flatMap((child) => pathsOf(child));
}

function pathDataOf(item: { getPathData(matrix: null, precision: number): string; remove?: () => void } | null): string | null {
  if (!item) return null;
  const pathData = item.getPathData(null, 3);
  if (!pathData || !/[Mm]/.test(pathData) || /NaN|Infinity/i.test(pathData)) return null;
  return pathData;
}

/** Parte el trazado con el marco. Vacío si no queda geometría dentro. */
export async function clipPathData(subject: GeometryOperand, clipD: string): Promise<string | null> {
  if (!subject?.pathData || !clipD) return null;
  const paper: PaperCore = await import('paper-core');
  const left = materialize(paper, subject);
  const right = paper.PathItem.create(clipD) as unknown as PaperPathLike;
  let result: PaperPathLike | null = null;
  try {
    result = left.intersect(right);
    if (!hasCurves(result)) return null;
    return pathDataOf(result);
  } finally {
    dispose(result);
    dispose(left);
    dispose(right);
  }
}

function uniqueOffsets(offsets: number[], length: number): number[] {
  const sorted = offsets.filter((offset) => offset > 0.4 && offset < length - 0.4).sort((a, b) => a - b);
  const unique: number[] = [];
  for (const offset of sorted) {
    if (unique.length === 0 || offset - unique[unique.length - 1] > 0.4) unique.push(offset);
  }
  return unique;
}

function keepPiece(path: PaperPathLike | null): string | null {
  if (!path || path.length < 0.4) {
    dispose(path);
    return null;
  }
  const pathData = pathDataOf(path);
  dispose(path);
  return pathData;
}

/** Quita el tramo abierto (from, to). Devuelve los pedazos que se quedan. */
function cutOpen(source: PaperPathLike, from: number, to: number): string[] {
  const path = source.clone();
  const end = Math.min(to, path.length);
  const after = end < path.length - 0.2 ? path.splitAt(end) : null;
  if (from <= 0.2) {
    const kept = keepPiece(after);
    dispose(path);
    return kept ? [kept] : [];
  }
  const middle = path.splitAt(from);
  dispose(middle);
  const head = keepPiece(path);
  const tail = keepPiece(after);
  return [head, tail].filter((piece): piece is string => Boolean(piece));
}

/** Quita el arco del cerrado que contiene el clic, entre las dos intersecciones. */
function cutClosed(source: PaperPathLike, prev: number, next: number): string[] {
  const length = source.length;
  const keepLength = prev < next ? (length - next) + prev : prev - next;
  if (keepLength < 0.4) return [];
  if (keepLength > length - 0.4) {
    const kept = keepPiece(source.clone());
    return kept ? [kept] : [];
  }
  const opened = source.clone().splitAt(next);
  if (!opened) return [];
  const dropped = opened.splitAt(Math.min(keepLength, opened.length - 0.2));
  dispose(dropped);
  const kept = keepPiece(opened);
  return kept ? [kept] : [];
}

/**
 * Borra el tramo entre cruces que pasa por (x, y).
 * null: el clic no cayó en el trazado.
 * []: no había un cruce que acotara el tramo, se quita el objeto entero.
 */
export async function virtualSegmentPieces(
  target: GeometryOperand,
  others: GeometryOperand[],
  x: number,
  y: number,
  tolerance: number,
): Promise<string[] | null> {
  if (!target?.pathData || !Number.isFinite(x) || !Number.isFinite(y)) return null;
  const paper: PaperCore = await import('paper-core');
  const subject = materialize(paper, target);
  const extra = others.filter((item) => item?.pathData).map((item) => materialize(paper, item));
  try {
    const point = new paper.Point(x, y);
    let bestPath: PaperPathLike | null = null;
    let bestOffset = 0;
    let bestDistance = Infinity;
    for (const path of pathsOf(subject)) {
      const location = path.getNearestLocation(point);
      if (!location?.point) continue;
      const distance = location.point.getDistance(point);
      if (distance < bestDistance) {
        bestDistance = distance;
        bestPath = path;
        bestOffset = location.offset;
      }
    }
    if (!bestPath || bestDistance > tolerance) return null;
    const offsets: number[] = [];
    const push = (hits: { offset: number }[] | null) => {
      for (const hit of hits || []) {
        if (Number.isFinite(hit.offset)) offsets.push(hit.offset);
      }
    };
    push(bestPath.getIntersections(bestPath));
    for (const other of extra) {
      for (const path of pathsOf(other)) push(bestPath.getIntersections(path));
    }
    const marks = uniqueOffsets(offsets, bestPath.length);
    const prev = [...marks].reverse().find((offset) => offset < bestOffset - 0.2) ?? null;
    const next = marks.find((offset) => offset > bestOffset + 0.2) ?? null;
    if (bestPath.closed) {
      if (prev == null || next == null) return [];
      return cutClosed(bestPath, prev, next);
    }
    if (prev == null && next == null) return [];
    return cutOpen(bestPath, prev ?? 0, next ?? bestPath.length);
  } finally {
    dispose(subject);
    extra.forEach((item) => dispose(item));
  }
}
