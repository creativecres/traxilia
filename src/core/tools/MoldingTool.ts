import type { Tool, ToolContext } from './types';
import { useDocumentStore } from '../../store/documentStore';

export const MoldingTool: Tool = {
    name: 'tweak',
    onMouseDown: (ctx: ToolContext) => {
        const store = useDocumentStore.getState();
        if (ctx.targetId) {
            store.setSelection([ctx.targetId]);
            store.setInteractionMode('moving');
        }
    },
    onMouseMove: (ctx: ToolContext) => {
        const store = useDocumentStore.getState();
        if (store.interactionMode !== 'moving' || store.selection.length === 0) return;

        const nodeId = store.selection[0];
        const node = store.nodes[nodeId];
        if (!node || !node.pathData) return;

        const pathData = [...node.pathData];
        const { x, y } = ctx.mousePos;
        const radius = store.toolSettings['tweak']?.radius || 50;

        // Deformar puntos cercanos al ratón como si fuera plastilina
        const newPathData = pathData.map(seg => ({
            ...seg,
            points: seg.points.map(p => {
                const dx = x - p.x;
                const dy = y - p.y;
                const dist = Math.sqrt(dx * dx + dy * dy);
                if (dist < radius) {
                    // Efecto manta/succión: el punto es atraído por el ratón con un peso basado en la distancia
                    return {
                        x: p.x + (ctx.mousePos.x - ctx.lastPos.x) * (1 - dist / radius),
                        y: p.y + (ctx.mousePos.y - ctx.lastPos.y) * (1 - dist / radius)
                    };
                }
                return p;
            })
        }));

        store.updateNode(nodeId, { pathData: newPathData });
    },
    onMouseUp: () => {
        useDocumentStore.getState().setInteractionMode('none');
    }
};
