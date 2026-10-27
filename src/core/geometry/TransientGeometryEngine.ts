/**
 * TransientGeometryEngine — F4.3-A
 *
 * paper-core se carga con import() y se usa solo como calculadora en memoria.
 * paper-core no tiene PaperScope, canvas, ni modelo de documento: cada operación
 * crea Path/CompoundPath locales, lee el pathData y los destruye antes de volver.
 *
 * Este módulo no importa ni toca el DOM de la aplicación.
 * La única mutación del SVG vive en ISvgEngineAdapter + UndoMgr.
 *
 * Política de estilos (la aplica el adaptador, no Paper.js):
 * - El objeto al frente (último en orden de documento) es el operando primario.
 * - El resultado conserva su id, data-*, class y <title>.
 * - fill, stroke, stroke-width, opacity y el resto de presentación se copian
 *   del operando primario (si es un grupo, de su hoja geométrica más al frente).
 * - fill-rule del resultado es "nonzero": paper-core reorienta los contornos
 *   (el hueco de una resta queda con giro opuesto). No se copia evenodd.
 * - transform no se copia: la matriz visual se hornea en el pathData.
 */

export type SvgMatrixTuple = [number, number, number, number, number, number];

export interface GeometryOperand {
  pathData: string;
  /** Matriz afín del espacio local del path al espacio de la operación. */
  matrix?: SvgMatrixTuple | null;
  fillRule?: 'nonzero' | 'evenodd';
}

export interface BooleanGeometryResult {
  pathData: string;
  fillRule: 'nonzero';
}

/** Pieza de Divide. El orden del arreglo es de atrás hacia delante. */
export interface BooleanPiece {
  pathData: string;
  /** `clip` = solo B, `overlap` = A ∩ B, `subject` = solo A. */
  role: 'clip' | 'overlap' | 'subject';
}

type PaperCore = typeof import('paper-core');

interface Clearable {
  clear?: () => void;
}

interface TransientContext {
  track<T extends Clearable>(item: T): T;
  destroy(): void;
}

const IDENTITY: SvgMatrixTuple = [1, 0, 0, 1, 0, 0];

function createTransientContext(): TransientContext {
  const items: Clearable[] = [];
  return {
    track<T extends Clearable>(item: T): T {
      items.push(item);
      return item;
    },
    destroy(): void {
      for (let i = items.length - 1; i >= 0; i -= 1) {
        try {
          items[i]?.clear?.();
        } catch {
          // El contexto es desechable: un clear fallido no conserva escena.
        }
      }
      items.length = 0;
    },
  };
}

function isFiniteMatrix(matrix: SvgMatrixTuple): boolean {
  return matrix.length === 6 && matrix.every((n) => Number.isFinite(n));
}

function isIdentity(matrix: SvgMatrixTuple): boolean {
  return matrix.every((n, i) => Math.abs(n - IDENTITY[i]) < 1e-9);
}

function hasPaintedArea(item: { isEmpty(recursively?: boolean): boolean; getArea(): number }): boolean {
  if (item.isEmpty(true)) return false;
  const area = item.getArea();
  return Number.isFinite(area) && Math.abs(area) >= 0.01;
}

function hasAnyPaintedArea(item: {
  children?: { isEmpty(recursively?: boolean): boolean; getArea(): number }[] | null;
  isEmpty(recursively?: boolean): boolean;
  getArea(): number;
}): boolean {
  const kids = item.children;
  if (kids && kids.length > 0) return kids.some((kid) => hasPaintedArea(kid));
  return hasPaintedArea(item);
}

function isValidPathData(pathData: string): boolean {
  if (!pathData || pathData.length < 2) return false;
  if (/NaN|Infinity/i.test(pathData)) return false;
  return /[Mm]/.test(pathData);
}

export class TransientGeometryEngine {
  /**
   * Unión booleana de dos geometrías ya expresadas como pathData.
   * No lee elementos DOM, no escribe en el SVG y no conserva los Path.
   */
  public async booleanUnion(
    first: GeometryOperand,
    second: GeometryOperand
  ): Promise<BooleanGeometryResult> {
    if (!first?.pathData || !second?.pathData) {
      throw new Error('booleanUnion requiere dos pathData válidos');
    }

    const paper: PaperCore = await import('paper-core');
    const ctx = createTransientContext();

    try {
      const left = ctx.track(this.materialize(paper, first));
      const right = ctx.track(this.materialize(paper, second));
      const united = ctx.track(left.unite(right));
      const pathData = united.getPathData(null, 3);

      if (!isValidPathData(pathData)) {
        throw new Error('La unión no produjo pathData SVG válido');
      }

      return { pathData, fillRule: 'nonzero' };
    } finally {
      ctx.destroy();
    }
  }

  /**
   * Resta booleana: subject − clip.
   * El adaptador pasa como subject el objeto al frente (A) y como clip el posterior (B).
   * Devuelve null si el área pintada queda vacía. No escribe en el DOM.
   */
  public async booleanSubtract(
    subject: GeometryOperand,
    clip: GeometryOperand
  ): Promise<BooleanGeometryResult | null> {
    return this.booleanBinary('subtract', subject, clip);
  }

  /**
   * Intersección: subject ∩ clip.
   * El mismo contrato de orden que la resta. Un área vacía devuelve null
   * para que el adaptador no inserte un path ni registre historial.
   */
  public async booleanIntersect(
    subject: GeometryOperand,
    clip: GeometryOperand
  ): Promise<BooleanGeometryResult | null> {
    return this.booleanBinary('intersect', subject, clip);
  }

  private async booleanBinary(
    operation: 'subtract' | 'intersect',
    subject: GeometryOperand,
    clip: GeometryOperand
  ): Promise<BooleanGeometryResult | null> {
    if (!subject?.pathData || !clip?.pathData) {
      throw new Error(`${operation} requiere dos pathData válidos`);
    }

    const paper: PaperCore = await import('paper-core');
    const ctx = createTransientContext();

    try {
      const left = ctx.track(this.materialize(paper, subject));
      const right = ctx.track(this.materialize(paper, clip));
      const raw = operation === 'subtract' ? left.subtract(right) : left.intersect(right);
      const result = ctx.track(raw);

      if (!hasPaintedArea(result)) return null;

      const pathData = result.getPathData(null, 3);
      if (!isValidPathData(pathData)) return null;

      return { pathData, fillRule: 'nonzero' };
    } finally {
      ctx.destroy();
    }
  }

  /**
   * Exclude / XOR: regiones de A o de B, nunca de ambas.
   * Un compuesto con áreas de signo opuesto sigue siendo válido: el área
   * firmada total puede cancelarse. Solo se rechaza si ninguna pieza pinta.
   */
  public async booleanExclude(
    subject: GeometryOperand,
    clip: GeometryOperand
  ): Promise<BooleanGeometryResult | null> {
    if (!subject?.pathData || !clip?.pathData) {
      throw new Error('exclude requiere dos pathData válidos');
    }

    const paper: PaperCore = await import('paper-core');
    const ctx = createTransientContext();

    try {
      const left = ctx.track(this.materialize(paper, subject));
      const right = ctx.track(this.materialize(paper, clip));
      if (!hasAnyPaintedArea(left) || !hasAnyPaintedArea(right)) return null;
      const result = ctx.track(left.exclude(right));
      if (!hasAnyPaintedArea(result)) return null;
      const pathData = result.getPathData(null, 3);
      if (!isValidPathData(pathData)) return null;
      return { pathData, fillRule: 'nonzero' };
    } finally {
      ctx.destroy();
    }
  }

  /**
   * Divide: piezas separadas, de atrás hacia delante.
   * 1. solo B (B − A), 2. solape (A ∩ B), 3. solo A (A − B).
   * Si el solape no tiene área, no hay corte: devuelve null.
   * Las piezas vacías no se incluyen.
   */
  public async booleanDivide(
    subject: GeometryOperand,
    clip: GeometryOperand
  ): Promise<BooleanPiece[] | null> {
    if (!subject?.pathData || !clip?.pathData) {
      throw new Error('divide requiere dos pathData válidos');
    }

    const paper: PaperCore = await import('paper-core');
    const ctx = createTransientContext();

    try {
      const left = ctx.track(this.materialize(paper, subject));
      const right = ctx.track(this.materialize(paper, clip));
      if (!hasAnyPaintedArea(left) || !hasAnyPaintedArea(right)) return null;
      const overlap = ctx.track(left.clone().intersect(right));
      if (!hasAnyPaintedArea(overlap)) return null;

      const onlyClip = ctx.track(right.clone().subtract(left));
      const onlySubject = ctx.track(left.clone().subtract(right));
      const pieces: BooleanPiece[] = [];
      const push = (item: InstanceType<PaperCore['PathItem']>, role: BooleanPiece['role']) => {
        if (!hasAnyPaintedArea(item)) return;
        const pathData = item.getPathData(null, 3);
        if (!isValidPathData(pathData)) return;
        pieces.push({ pathData, role });
      };
      push(onlyClip, 'clip');
      push(overlap, 'overlap');
      push(onlySubject, 'subject');
      return pieces.length > 0 ? pieces : null;
    } finally {
      ctx.destroy();
    }
  }

  private materialize(paper: PaperCore, operand: GeometryOperand): InstanceType<PaperCore['PathItem']> {
    const item = paper.PathItem.create(operand.pathData);
    if (!item.getSegments().length && !item.getCurves().length) {
      throw new Error('pathData sin geometría');
    }

    if (operand.fillRule) {
      item.fillRule = operand.fillRule;
    }

    const matrix = operand.matrix;
    if (matrix && isFiniteMatrix(matrix) && !isIdentity(matrix)) {
      item.transform(new paper.Matrix(matrix[0], matrix[1], matrix[2], matrix[3], matrix[4], matrix[5]));
    }

    return item;
  }
}
