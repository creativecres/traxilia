import { SelectTool } from './SelectTool';
import { RectTool, CircleTool } from './ShapeTools';
import { PathTool } from './PathTool';
import { TextTool } from './TextTool';
import { NodeEditTool } from './NodeEditTool';
import type { Tool } from './types';
import { MoldingTool } from './MoldingTool';

import {
    StarTool, SpiralTool, EyedropperTool, PaintBucketTool, GenericInteractiveTool
} from './AdvancedTools';

export const ToolRegistry: Record<string, Tool> = {
    'select': SelectTool,
    'node-edit': NodeEditTool,
    'rect': RectTool,
    'circle': CircleTool,
    'star': StarTool,
    'spiral': SpiralTool,
    '3d-box': GenericInteractiveTool('3d-box'),
    'path': PathTool,
    'text': TextTool,
    'eyedropper': EyedropperTool,
    'paint-bucket': PaintBucketTool,
    'tweak': MoldingTool,
    'shape-builder': GenericInteractiveTool('shape-builder')
};

export const getTool = (name: string): Tool => {
    return ToolRegistry[name] || SelectTool;
};
