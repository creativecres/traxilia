import type { Tool, ToolContext } from './types';
import { useDocumentStore } from '../../store/documentStore';
import { getNodeBBox } from '../math/bbox';

let activeHandle: string | null = null;

export const SelectTool: Tool = {
    name: 'select',
    onMouseDown: (ctx: ToolContext) => {
        const store = useDocumentStore.getState();

        if (ctx.handleId) {
            activeHandle = ctx.handleId;
            store.setInteractionMode('resizing');
            return;
        }

        if (ctx.targetId) {
            const node = store.nodes[ctx.targetId];
            if (node?.isLocked) return;

            store.setSelection([ctx.targetId]);
            store.setInteractionMode('moving');
        } else {
            store.setSelection([]);
        }
    },
    onMouseMove: (ctx: ToolContext) => {
        const store = useDocumentStore.getState();
        if (!ctx.dragStart || store.selection.length === 0) return;

        if (store.interactionMode === 'resizing' && activeHandle) {
            const dx = ctx.mousePos.x - ctx.lastPos.x;
            const dy = ctx.mousePos.y - ctx.lastPos.y;

            store.selection.forEach(id => store.resizeNode(id, dx, dy, activeHandle!));
            return;
        }

        if (store.interactionMode !== 'moving') return;

        let dx = ctx.mousePos.x - ctx.lastPos.x;
        let dy = ctx.mousePos.y - ctx.lastPos.y;

        const selectedId = store.selection[0];
        const selectedNode = store.nodes[selectedId];
        if (!selectedNode) return;

        const otherNodes = Object.values(store.nodes).filter(n => n.id !== selectedId && n.isVisible);
        const selectedBBox = getNodeBBox(selectedNode, store.nodes);

        const newGuides = { x: [] as number[], y: [] as number[] };
        const newSpacingGuides: any[] = [];
        const snapThreshold = 5;

        // Snapping en X y Distribución
        for (const other of otherNodes) {
            const otherBBox = getNodeBBox(other, store.nodes);
            const otherEdges = [otherBBox.x, otherBBox.x + otherBBox.width / 2, otherBBox.x + otherBBox.width];
            const myX = selectedBBox.x + dx;
            const myEdges = [myX, myX + selectedBBox.width / 2, myX + selectedBBox.width];

            for (const otherEx of otherEdges) {
                for (const myEx of myEdges) {
                    if (Math.abs(myEx - otherEx) < snapThreshold) {
                        dx -= (myEx - otherEx);
                        newGuides.x.push(otherEx);
                    }
                }
            }
        }

        // Distribución inteligente X (3 objetos)
        if (otherNodes.length >= 2) {
            for (let i = 0; i < otherNodes.length; i++) {
                for (let j = i + 1; j < otherNodes.length; j++) {
                    const boxA = getNodeBBox(otherNodes[i]);
                    const boxB = getNodeBBox(otherNodes[j]);
                    const myX = selectedBBox.x + dx;
                    const myY = selectedBBox.y + dy;
                    const myW = selectedBBox.width;
                    const myH = selectedBBox.height;

                    const sorted = [boxA, boxB, { x: myX, y: myY, width: myW, height: myH }].sort((a, b) => a.x - b.x);
                    const gap1 = sorted[1].x - (sorted[0].x + sorted[0].width);
                    const gap2 = sorted[2].x - (sorted[1].x + sorted[1].width);

                    if (Math.abs(gap1 - gap2) < snapThreshold && gap1 > 0) {
                        const shift = gap2 - gap1;
                        dx -= shift;
                        newSpacingGuides.push({
                            x: sorted[0].x + sorted[0].width,
                            y: sorted[0].y + sorted[0].height / 2,
                            width: gap1,
                            height: 2,
                            label: `${Math.round(gap1)}px`
                        });
                        newSpacingGuides.push({
                            x: sorted[1].x + sorted[1].width,
                            y: sorted[1].y + sorted[1].height / 2,
                            width: gap1,
                            height: 2,
                            label: `${Math.round(gap1)}px`
                        });
                    }
                }
            }
        }

        // Snapping en Y y Distribución
        for (const other of otherNodes) {
            const otherBBox = getNodeBBox(other, store.nodes);
            const otherEdges = [otherBBox.y, otherBBox.y + otherBBox.height / 2, otherBBox.y + otherBBox.height];
            const myY = selectedBBox.y + dy;
            const myEdges = [myY, myY + selectedBBox.height / 2, myY + selectedBBox.height];

            for (const otherEy of otherEdges) {
                for (const myEy of myEdges) {
                    if (Math.abs(myEy - otherEy) < snapThreshold) {
                        dy -= (myEy - otherEy);
                        newGuides.y.push(otherEy);
                    }
                }
            }
        }

        if (dx !== 0 || dy !== 0) {
            store.selection.forEach(id => store.moveNode(id, dx, dy));
        }
        store.setGuides(newGuides);
        store.setSpacingGuides(newSpacingGuides);
    },
    onMouseUp: () => {
        const store = useDocumentStore.getState();
        store.setInteractionMode('none');
        store.setGuides({ x: [], y: [] });
        store.setSpacingGuides([]);
    }
};
