export type NodeType = 'path' | 'rect' | 'circle' | 'text' | 'group' | 'image';

export interface PathSegment {
    type: 'M' | 'L' | 'C' | 'Q' | 'Z';
    points: { x: number; y: number }[];
}

export interface GradientStop {
    offset: number;
    color: string;
}

export interface GradientDefinition {
    id: string;
    type: 'linear' | 'radial';
    stops: GradientStop[];
    angle?: number; // Para lineal
    radius?: number; // Para radial
}

export interface VectorNode {
    id: string;
    type: NodeType;
    parentId: string | null;
    childIds: string[]; // Para grupos
    attributes: Record<string, any>;
    style: {
        fill?: string | { gradientId: string };
        stroke?: string;
        strokeWidth?: number;
        opacity?: number;
        blur?: number;
        shadow?: {
            x: number;
            y: number;
            blur: number;
            color: string;
        };
        [key: string]: any;
    };
    transform: string;
    isVisible: boolean;
    isLocked: boolean;
    pathData?: PathSegment[];
    clipPathId?: string;
}

export interface DocumentState {
    version: string;
    nodes: Record<string, VectorNode>; // Estado plano para O(1)
    rootIds: string[]; // Orden de las capas en la raíz
    gradients: Record<string, GradientDefinition>; // Registro de degradados
    selection: string[];
    viewBox: {
        x: number;
        y: number;
        width: number;
        height: number;
        zoom: number;
    };
    gridSize: number;
    snapToGrid: boolean;
    showGoldenGrid: boolean;
    guides: { x: number[], y: number[] };
    spacingGuides: { x: number, y: number, width: number, height: number, label?: string }[];
}
