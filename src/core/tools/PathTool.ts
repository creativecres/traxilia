import type { Tool, ToolContext } from './types';
import { useDocumentStore } from '../../store/documentStore';
import { createPath } from '../document/factory';

export const PathTool: Tool = {
    name: 'path',
    onMouseDown: (ctx: ToolContext) => {
        const store = useDocumentStore.getState();
        const selection = store.selection;
        const currentNodeId = selection[0];
        const node = store.nodes[currentNodeId];

        if (!node || node.type !== 'path' || store.interactionMode !== 'drawing') {
            // Iniciar nuevo trayecto profesional
            const newNode = createPath([{ type: 'M', points: [ctx.mousePos] }]);
            // El segundo punto es el "en el aire"
            newNode.pathData?.push({ type: 'L', points: [ctx.mousePos] });
            store.addNode(newNode);
            store.setSelection([newNode.id]);
            store.setInteractionMode('drawing');
        } else {
            // Consolidar el punto actual y preparar el siguiente "en el aire"
            const newPathData = [...(node.pathData || [])];
            // El último ya es el que seguía al mouse, lo dejamos ahí y añadimos uno nuevo que siga al mouse
            newPathData.push({ type: 'L', points: [{ ...ctx.mousePos }] });
            store.updateNode(currentNodeId, { pathData: newPathData });
        }
    },

    onMouseMove: (ctx: ToolContext) => {
        const store = useDocumentStore.getState();
        if (store.interactionMode !== 'drawing') return;

        const selection = store.selection;
        const currentNodeId = selection[0];
        const node = store.nodes[currentNodeId];
        if (!node || !node.pathData) return;

        const pathData = [...node.pathData];
        const lastIdx = pathData.length - 1;

        let targetPos = ctx.mousePos;

        // Atajo Shift para líneas rectas (45 grados)
        if (ctx.shiftKey && lastIdx > 0) {
            const prev = pathData[lastIdx - 1].points[pathData[lastIdx - 1].points.length - 1];
            const dx = targetPos.x - prev.x;
            const dy = targetPos.y - prev.y;
            if (Math.abs(dx) > Math.abs(dy)) targetPos.y = prev.y;
            else targetPos.x = prev.x;
        }

        // Si estamos arrastrando (click presionado), creamos curva en el PUNTO ANTERIOR al "en el aire"
        if (ctx.dragStart && pathData.length > 1) {
            const dragIdx = lastIdx - 1;
            const anchor = pathData[dragIdx].points[pathData[dragIdx].points.length - 1];
            const dx = ctx.mousePos.x - anchor.x;
            const dy = ctx.mousePos.y - anchor.y;

            if (Math.abs(dx) > 1 || Math.abs(dy) > 1) {
                const cpOut = { x: anchor.x + dx, y: anchor.y + dy };
                const cpIn = { x: anchor.x - dx, y: anchor.y - dy };

                const seg = pathData[dragIdx];
                if (seg.type === 'M' || seg.type === 'L') {
                    pathData[dragIdx] = {
                        type: seg.type === 'M' ? 'M' : 'C',
                        points: seg.type === 'M' ? [anchor] : [cpIn, anchor, anchor]
                    };
                    // El siguiente segmento (el "en el aire") debe ser C para que la curva continúe
                    pathData[lastIdx] = { type: 'C', points: [cpOut, targetPos, targetPos] };
                } else if (seg.type === 'C') {
                    pathData[dragIdx].points[1] = cpOut; // Manejador de salida
                    pathData[lastIdx].points[0] = cpOut; // Manejador de entrada del invisible
                    pathData[lastIdx].points[2] = targetPos;
                }
            }
        } else {
            // Solo mover el punto "en el aire"
            const current = pathData[lastIdx];
            current.points[current.points.length - 1] = targetPos;
            if (current.type === 'C') {
                current.points[1] = targetPos; // Actualizar final de curva si existe
            }
        }

        store.updateNode(currentNodeId, { pathData });
    },

    onMouseUp: () => {
        // En modo pluma profesional, el mouseUp no termina el dibujo
    },

    onDoubleClick: () => {
        const store = useDocumentStore.getState();
        const selection = store.selection;
        const node = store.nodes[selection[0]];
        if (node && node.pathData) {
            const pathData = [...node.pathData];
            // Quitar el punto "en el aire"
            pathData.pop();
            // Cerrar el trayecto si hay más de 2 puntos
            if (pathData.length > 2) {
                pathData.push({ type: 'Z', points: [] });
            }
            store.updateNode(node.id, { pathData });
        }
        store.setInteractionMode('none');
        store.setSelection([]);
    }
};
