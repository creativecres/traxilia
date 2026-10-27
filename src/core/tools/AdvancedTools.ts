import type { Tool, ToolContext } from './types';
import { useDocumentStore } from '../../store/documentStore';
import { createPath } from '../document/factory';

// Helper para crear estrellas y polígonos
const createStarPath = (cx: number, cy: number, points: number, outerRadius: number, innerRadius: number) => {
    const segments = [];
    const angleStep = (Math.PI * 2) / (points * 2);

    for (let i = 0; i <= points * 2; i++) {
        const r = i % 2 === 0 ? outerRadius : innerRadius;
        const a = i * angleStep - Math.PI / 2;
        const x = cx + r * Math.cos(a);
        const y = cy + r * Math.sin(a);

        if (i === 0) segments.push({ type: 'M' as const, points: [{ x, y }] });
        else segments.push({ type: 'L' as const, points: [{ x, y }] });
    }
    segments.push({ type: 'Z' as const, points: [] });
    return segments;
};

export const StarTool: Tool = {
    name: 'star',
    onMouseDown: (ctx: ToolContext) => {
        const store = useDocumentStore.getState();
        const settings = store.toolSettings['star'];
        const nodes = createStarPath(ctx.mousePos.x, ctx.mousePos.y, settings.points, 50, 50 * settings.innerRadius);
        const newNode = createPath(nodes);
        store.addNode(newNode);
        store.setSelection([newNode.id]);
        store.setInteractionMode('drawing');
    },
    onMouseMove: (ctx: ToolContext) => {
        const store = useDocumentStore.getState();
        if (store.interactionMode !== 'drawing') return;

        const selection = store.selection;
        const nodeId = selection[0];
        const dragStart = ctx.dragStart;
        if (!dragStart || !nodeId) return;

        const dx = ctx.mousePos.x - dragStart.x;
        const dy = ctx.mousePos.y - dragStart.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        const settings = store.toolSettings['star'];
        const nodes = createStarPath(dragStart.x, dragStart.y, settings.points, dist, dist * settings.innerRadius);
        store.updateNode(nodeId, { pathData: nodes });
    },
    onMouseUp: () => {
        useDocumentStore.getState().setInteractionMode('none');
    }
};

export const SpiralTool: Tool = {
    name: 'spiral',
    onMouseDown: (ctx: ToolContext) => {
        const store = useDocumentStore.getState();
        const settings = store.toolSettings['spiral'] || { turns: 3, expansion: 1 };

        // Crear espiral logarítmica básica
        const segments = [];
        const cx = ctx.mousePos.x, cy = ctx.mousePos.y;
        let lastPt = { x: cx, y: cy };
        segments.push({ type: 'M' as const, points: [lastPt] });

        const steps = 50;
        const totalAngle = settings.turns * Math.PI * 2;

        for (let i = 1; i <= steps; i++) {
            const t = i / steps;
            const angle = t * totalAngle;
            const r = t * 50 * settings.expansion;
            const x = cx + r * Math.cos(angle);
            const y = cy + r * Math.sin(angle);
            segments.push({ type: 'L' as const, points: [{ x, y }] });
        }

        const newNode = createPath(segments);
        newNode.style.fill = 'none';
        newNode.style.stroke = '#3b82f6';
        store.addNode(newNode);
        store.setSelection([newNode.id]);
        store.setInteractionMode('drawing');
    },
    onMouseMove: (ctx: ToolContext) => {
        const store = useDocumentStore.getState();
        if (store.interactionMode !== 'drawing' || !ctx.dragStart) return;

        const id = store.selection[0];
        const settings = store.toolSettings['spiral'];
        const dx = ctx.mousePos.x - ctx.dragStart.x;
        const dy = ctx.mousePos.y - ctx.dragStart.y;
        const size = Math.sqrt(dx * dx + dy * dy);

        const segments = [];
        const cx = ctx.dragStart.x, cy = ctx.dragStart.y;
        segments.push({ type: 'M' as const, points: [{ x: cx, y: cy }] });

        const steps = 60;
        for (let i = 1; i <= steps; i++) {
            const t = i / steps;
            const angle = t * settings.turns * Math.PI * 2;
            const r = t * size * settings.expansion;
            const x = cx + r * Math.cos(angle);
            const y = cy + r * Math.sin(angle);
            segments.push({ type: 'L' as const, points: [{ x, y }] });
        }
        store.updateNode(id, { pathData: segments });
    },
    onMouseUp: () => {
        useDocumentStore.getState().setInteractionMode('none');
    }
};

export const EyedropperTool: Tool = {
    name: 'eyedropper',
    onMouseDown: (ctx: ToolContext) => {
        const store = useDocumentStore.getState();
        if (ctx.targetId) {
            const target = store.nodes[ctx.targetId];
            if (target && target.style.fill) {
                // Almacenamos el color capturado en un setting global ficticio o lo aplicamos a la selección si existe
                const color = typeof target.style.fill === 'string' ? target.style.fill : '#3b82f6';
                if (store.selection.length > 0) {
                    store.selection.forEach(id => store.updateNode(id, { style: { fill: color } }));
                }
                // También podríamos actualizar un color activo global en el store
            }
        }
    },
    onMouseMove: () => { },
    onMouseUp: () => { }
};

export const PaintBucketTool: Tool = {
    name: 'paint-bucket',
    onMouseDown: (ctx: ToolContext) => {
        const store = useDocumentStore.getState();
        if (ctx.targetId) {
            // Aplicar el color del primer objeto seleccionado o un azul por defecto
            const activeColor = '#3b82f6';
            store.updateNode(ctx.targetId, { style: { fill: activeColor } });
        }
    },
    onMouseMove: () => { },
    onMouseUp: () => { }
};

// Placeholder para herramientas faltantes
export const GenericInteractiveTool = (name: string): Tool => ({
    name,
    onMouseDown: () => console.log(`${name} Tool Active`),
    onMouseMove: () => { },
    onMouseUp: () => { }
});
