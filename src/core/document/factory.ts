import type { VectorNode, NodeType } from './types';
import { v4 as uuidv4 } from 'uuid';

export const createNode = (type: NodeType, attributes: any = {}): VectorNode => ({
    id: uuidv4(),
    type,
    parentId: null,
    childIds: [],
    attributes,
    style: {
        fill: type === 'text' ? 'none' : '#3b82f6',
        stroke: '#1e3a8a',
        strokeWidth: 2,
        opacity: 1
    },
    transform: '',
    isVisible: true,
    isLocked: false
});

export const createRect = (x: number, y: number, width: number, height: number): VectorNode =>
    createNode('rect', { x, y, width, height });

export const createCircle = (cx: number, cy: number, r: number): VectorNode =>
    createNode('circle', { cx, cy, r });

export const createPath = (segments: any[] = []): VectorNode => {
    const node = createNode('path');
    node.pathData = segments;
    return node;
};

export const createGroup = (childIds: string[]): VectorNode => {
    const node = createNode('group');
    node.childIds = childIds;
    return node;
};

export const createText = (x: number, y: number, text: string): VectorNode => {
    const node = createNode('text', { x, y, text });
    node.style.fill = '#000000';
    node.style.strokeWidth = 0;
    node.style.fontSize = 24;
    node.style.fontFamily = 'Inter, sans-serif';
    return node;
};
