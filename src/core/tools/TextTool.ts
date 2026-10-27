import { createText } from '../document/factory';
import { useDocumentStore } from '../../store/documentStore';
import type { Tool, ToolContext } from './types';

export const TextTool: Tool = {
    name: 'text',
    onMouseDown: (ctx: ToolContext) => {
        const textValue = prompt('Introduce el texto:', 'Nuevo Texto');
        if (textValue) {
            const newNode = createText(ctx.mousePos.x, ctx.mousePos.y, textValue);
            useDocumentStore.getState().addNode(newNode);
            useDocumentStore.getState().setSelection([newNode.id]);
        }
    },
    onMouseMove: () => { },
    onMouseUp: () => { }
};
