export interface ToolContext {
    mousePos: { x: number; y: number };
    dragStart: { x: number; y: number } | null;
    lastPos: { x: number; y: number };
    targetId?: string | null;
    handleId?: string | null;
    segmentIdx?: string | null;
    pointIdx?: string | null;
    shiftKey: boolean;
    ctrlKey: boolean;
}

export interface Tool {
    name: string;
    onMouseDown: (context: ToolContext) => void;
    onMouseMove: (context: ToolContext) => void;
    onMouseUp: (context: ToolContext) => void;
    onDoubleClick?: (context: ToolContext) => void;
}
