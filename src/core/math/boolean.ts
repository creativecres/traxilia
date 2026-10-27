import type { PathSegment, VectorNode } from '../document/types';

/**
 * @deprecated Este módulo ya no es un motor booleano.
 * La única entrada es svgBridge.applyBoolean → TransientGeometryEngine → UndoMgr.
 * Unión, resta e intersección viven en ese adaptador.
 */
export const applyBooleanOp = (
    _nodes: VectorNode[],
    _operation: 'union' | 'subtract' | 'intersect'
): PathSegment[] => {
    throw new Error('applyBooleanOp ya no calcula geometría. Usa svgBridge.applyBoolean.');
};
