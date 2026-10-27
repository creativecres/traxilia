import type { Tool, ToolContext } from './types';
import { useDocumentStore } from '../../store/documentStore';

interface NodeEditState {
    selectedPoint: { segmentIndex: number; pointIndex: number } | null;
}

const state: NodeEditState = {
    selectedPoint: null
};

export const NodeEditTool: Tool = {
    name: 'node-edit',
    onMouseDown: (ctx: ToolContext) => {
        const store = useDocumentStore.getState();

        const segmentIdx = ctx.segmentIdx;
        const pointIdx = ctx.pointIdx;

        if (segmentIdx !== null && pointIdx !== null && segmentIdx !== undefined && pointIdx !== undefined) {
            const sIdx = parseInt(segmentIdx);
            const pIdx = parseInt(pointIdx);
            state.selectedPoint = { segmentIndex: sIdx, pointIndex: pIdx };
            store.setSelectedPathPoint({ nodeId: store.selection[0], segmentIndex: sIdx, pointIndex: pIdx });
            store.setInteractionMode('moving');
        } else if (ctx.targetId) {
            store.setSelection([ctx.targetId]);
            store.setSelectedPathPoint(null);
            state.selectedPoint = null;
        } else {
            store.setSelection([]);
            store.setSelectedPathPoint(null);
            state.selectedPoint = null;
        }
    },
    onMouseMove: (ctx: ToolContext) => {
        const store = useDocumentStore.getState();
        if (store.interactionMode === 'moving' && state.selectedPoint && store.selection.length > 0) {
            const nodeId = store.selection[0];
            store.updatePathPoint(
                nodeId,
                state.selectedPoint.segmentIndex,
                state.selectedPoint.pointIndex,
                ctx.mousePos.x,
                ctx.mousePos.y
            );
        }
    },
    onMouseUp: () => {
        const store = useDocumentStore.getState();
        store.setInteractionMode('none');
        state.selectedPoint = null;
    },
    onDoubleClick: (ctx: ToolContext) => {
        const store = useDocumentStore.getState();
        const segmentIdx = ctx.segmentIdx;
        if (segmentIdx !== null && segmentIdx !== undefined && store.selection.length > 0) {
            store.togglePathPointType(store.selection[0], parseInt(segmentIdx));
        }
    }
};
