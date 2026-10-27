import type { PathSegment } from '../document/types';

export const pathDataToSVG = (segments: PathSegment[]): string => {
    return segments.map(seg => {
        const coords = seg.points.map(p => `${p.x},${p.y}`).join(' ');
        return `${seg.type}${coords}`;
    }).join(' ');
};

export const snapToGrid = (value: number, gridSize: number, enabled: boolean): number => {
    if (!enabled) return value;
    return Math.round(value / gridSize) * gridSize;
};

export const nodeToPathData = (node: any): PathSegment[] => {
    if (node.type === 'path' && node.pathData) return node.pathData;

    const attrs = node.attributes;
    if (node.type === 'rect') {
        const { x, y, width: w, height: h } = attrs;
        return [
            { type: 'M', points: [{ x, y }] },
            { type: 'L', points: [{ x: x + w, y }] },
            { type: 'L', points: [{ x: x + w, y: y + h }] },
            { type: 'L', points: [{ x, y: y + h }] },
            { type: 'Z', points: [] }
        ];
    }

    if (node.type === 'circle') {
        const { cx, cy, r } = attrs;
        const K = 0.552284749831;
        const kr = r * K;
        return [
            { type: 'M', points: [{ x: cx, y: cy - r }] },
            { type: 'C', points: [{ x: cx + kr, y: cy - r }, { x: cx + r, y: cy - kr }, { x: cx + r, y: cy }] },
            { type: 'C', points: [{ x: cx + r, y: cy + kr }, { x: cx + kr, y: cy + r }, { x: cx, y: cy + r }] },
            { type: 'C', points: [{ x: cx - kr, y: cy + r }, { x: cx - r, y: cy + kr }, { x: cx - r, y: cy }] },
            { type: 'C', points: [{ x: cx - r, y: cy - kr }, { x: cx - kr, y: cy - r }, { x: cx, y: cy - r }] },
            { type: 'Z', points: [] }
        ];
    }

    return [];
};
