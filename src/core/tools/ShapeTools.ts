import type { Tool, ToolContext } from './types';
import { useDocumentStore } from '../../store/documentStore';
import { createCircle, createRect } from '../document/factory';

export const CircleTool: Tool = {
    name: 'circle',
    onMouseDown: (ctx: ToolContext) => {
        const store = useDocumentStore.getState();
        const node = createCircle(ctx.mousePos.x, ctx.mousePos.y, 0);
        store.addNode(node);
        store.setInteractionMode('drawing');
        store.setSelection([node.id]);
    },
    onMouseMove: (ctx: ToolContext) => {
        const store = useDocumentStore.getState();
        if (store.interactionMode !== 'drawing' || !ctx.dragStart) return;

        const id = store.selection[0];
        const dx = ctx.mousePos.x - ctx.dragStart.x;
        const dy = ctx.mousePos.y - ctx.dragStart.y;

        store.updateNode(id, {
            attributes: { r: Math.sqrt(dx * dx + dy * dy) }
        });
    },
    onMouseUp: () => {
        useDocumentStore.getState().setInteractionMode('none');
    }
};

export const RectTool: Tool = {
    name: 'rect',
    onMouseDown: (ctx: ToolContext) => {
        const store = useDocumentStore.getState();
        const node = createRect(ctx.mousePos.x, ctx.mousePos.y, 0, 0);
        store.addNode(node);
        store.setInteractionMode('drawing');
        store.setSelection([node.id]);
    },
    onMouseMove: (ctx: ToolContext) => {
        const store = useDocumentStore.getState();
        if (store.interactionMode !== 'drawing' || !ctx.dragStart) return;
        const id = store.selection[0];
        const dx = ctx.mousePos.x - ctx.dragStart.x;
        const dy = ctx.mousePos.y - ctx.dragStart.y;
        store.updateNode(id, {
            attributes: {
                x: dx > 0 ? ctx.dragStart.x : ctx.mousePos.x,
                y: dy > 0 ? ctx.dragStart.y : ctx.mousePos.y,
                width: Math.abs(dx),
                height: Math.abs(dy)
            }
        });
    },
    onMouseUp: () => {
        useDocumentStore.getState().setInteractionMode('none');
    }
};
