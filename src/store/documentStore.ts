import { create } from 'zustand';
import { nodeToPathData } from '../core/math/pathUtils';
import { getNodeBBox } from '../core/math/bbox';
import { svgBridge } from '../core/svgEngine/svgCanvasBridge';
import type { DocumentState, VectorNode, GradientDefinition } from '../core/document/types';
import type { Command } from '../core/commands/types';
/**
 * @deprecated
 * ARCHITECTURAL DEPRECATION NOTICE:
 *
 * This store represents the legacy in-memory node graph (VectorNode / DocumentState)
 * from the custom canvas prototype.
 *
 * In Logo Creator Studio PRO, the SINGLE SOURCE OF TRUTH for document structure,
 * vector nodes, attributes, and undo/redo history is the LIVE SVG DOM (#svgcontent)
 * managed via ISvgEngineAdapter (svgBridge / svgAdapter) and UndoMgr.
 *
 * Do NOT use `useDocumentStore` for node mutations or parallel vector trees.
 * Active components only use `showGoldenGrid` / `setShowGoldenGrid` until isolated
 * into a lightweight studioUiStore.
 */

export type InteractionMode = 'none' | 'drawing' | 'moving' | 'resizing' | 'editing-nodes';

/**
 * @deprecated Use ISvgEngineAdapter (svgBridge) instead.
 */
export interface DocumentStore extends DocumentState {
    // UI State
    activeTool: string;
    interactionMode: InteractionMode;
    history: Command[];
    future: Command[];

    // Actions
    setActiveTool: (tool: string) => void;
    setInteractionMode: (mode: InteractionMode) => void;
    setSnapToGrid: (enabled: boolean) => void;
    setShowGoldenGrid: (enabled: boolean) => void;
    showClearSpace: boolean;
    setShowClearSpace: (enabled: boolean) => void;
    setGuides: (guides: { x: number[], y: number[] }) => void;
    setSpacingGuides: (guides: { x: number, y: number, width: number, height: number, label?: string }[]) => void;

    // Node Operations
    addNode: (node: VectorNode) => void;
    updateNode: (id: string, updates: Partial<VectorNode>) => void;
    updatePathPoint: (nodeId: string, segmentIndex: number, pointIndex: number, x: number, y: number) => void;
    deletePathPoint: (nodeId: string, segmentIndex: number) => void;
    togglePathPointType: (nodeId: string, segmentIndex: number) => void;
    deleteNodes: (ids: string[]) => void;
    setSelection: (ids: string[]) => void;
    convertToPath: (id: string) => void;
    applyBoolean: (operation: 'union' | 'subtract' | 'intersect' | 'exclude' | 'divide') => void;
    duplicateNodes: (ids: string[]) => void;
    bringToFront: (id: string) => void;
    sendToBack: (id: string) => void;

    // History
    pushCommand: (command: Command) => void;
    undo: () => void;
    redo: () => void;

    // Move & Transform
    moveNode: (id: string, dx: number, dy: number) => void;
    resizeNode: (id: string, dx: number, dy: number, handle: string) => void;
    rotateNode: (id: string, angle: number) => void;
    flipNode: (id: string, axis: 'h' | 'v') => void;

    // Viewport
    panCanvas: (dx: number, dy: number) => void;
    setZoom: (zoom: number, centerX?: number, centerY?: number) => void;

    // Gradients
    addGradient: (gradient: GradientDefinition) => void;
    updateGradient: (id: string, updates: Partial<GradientDefinition>) => void;

    // Clipboard
    clipboard: VectorNode[];
    copySelection: () => void;
    pasteSelection: () => void;
    cutSelection: () => void;

    // Layer Mass Actions
    toggleAllVisibility: (visible: boolean) => void;
    toggleAllLock: (locked: boolean) => void;

    // Project Persistence
    exportProject: () => void;
    importProject: (jsonData: string) => void;

    // Grouping
    groupSelection: () => void;
    ungroupSelection: () => void;

    // Alignment
    alignSelection: (side: 'left' | 'right' | 'top' | 'bottom' | 'center-h' | 'center-v') => void;

    // Advanced Repetition & PowerClip
    radialRepeat: (count: number, centerX?: number, centerY?: number) => void;
    linearRepeat: (count: number, dx: number, dy: number) => void;
    clipSelection: () => void;
    lastTransformOffset: { dx: number, dy: number } | null;
    setLastTransformOffset: (offset: { dx: number, dy: number } | null) => void;

    // Tool Settings (Preferences)
    toolSettings: Record<string, any>;
    setToolSetting: (tool: string, key: string, value: any) => void;
    selectedPathPoint: { nodeId: string, segmentIndex: number, pointIndex: number } | null;
    setSelectedPathPoint: (point: { nodeId: string, segmentIndex: number, pointIndex: number } | null) => void;
}

export const useDocumentStore = create<DocumentStore>((set, get) => ({
    version: '1.0',
    nodes: {},
    rootIds: [],
    selection: [],
    viewBox: { x: 0, y: 0, width: 800, height: 600, zoom: 1 },
    activeTool: 'select',
    interactionMode: 'none',
    gridSize: 20,
    snapToGrid: true,
    showGoldenGrid: false,
    showClearSpace: false,
    selectedPathPoint: null,
    guides: { x: [], y: [] },
    spacingGuides: [],
    history: [],
    future: [],
    gradients: {},
    clipboard: [],
    lastTransformOffset: null,
    toolSettings: {
        'star': { points: 5, innerRadius: 0.5 },
        'spiral': { turns: 3, expansion: 1 },
        '3d-box': { perspective: 100 },
        'rect': { cornerRadius: 0 },
        'path': { mode: 'bezier' }
    },

    setActiveTool: (tool) => set({ activeTool: tool }),
    setToolSetting: (tool, key, value) => set((state) => ({
        toolSettings: {
            ...state.toolSettings,
            [tool]: { ...state.toolSettings[tool], [key]: value }
        }
    })),
    setInteractionMode: (mode) => set({ interactionMode: mode }),
    setSnapToGrid: (enabled) => set({ snapToGrid: enabled }),
    setShowGoldenGrid: (enabled) => set({ showGoldenGrid: enabled }),
    setShowClearSpace: (enabled) => set({ showClearSpace: enabled }),
    setSelectedPathPoint: (point) => set({ selectedPathPoint: point }),
    setGuides: (guides) => set({ guides }),
    setSpacingGuides: (guides) => set({ spacingGuides: guides }),

    setLastTransformOffset: (offset) => set({ lastTransformOffset: offset }),

    addGradient: (gradient) => set((state) => ({
        gradients: { ...state.gradients, [gradient.id]: gradient }
    })),

    updateGradient: (id, updates) => set((state) => ({
        gradients: {
            ...state.gradients,
            [id]: { ...state.gradients[id], ...updates }
        }
    })),

    addNode: (node) => set((state) => ({
        nodes: { ...state.nodes, [node.id]: node },
        rootIds: node.parentId ? state.rootIds : [...state.rootIds, node.id]
    })),

    updateNode: (id, updates) => set((state) => {
        const node = state.nodes[id];
        if (!node) return state;
        return {
            nodes: {
                ...state.nodes,
                [id]: {
                    ...node,
                    ...updates,
                    attributes: { ...node.attributes, ...(updates.attributes || {}) },
                    style: { ...node.style, ...(updates.style || {}) },
                    pathData: updates.pathData || node.pathData
                }
            }
        };
    }),

    updatePathPoint: (nodeId, segmentIndex, pointIndex, x, y) => set((state) => {
        const node = state.nodes[nodeId];
        if (!node || !node.pathData) return state;

        const newPathData = [...node.pathData];
        const seg = { ...newPathData[segmentIndex] };
        const oldPoint = seg.points[pointIndex];
        const dx = x - oldPoint.x;
        const dy = y - oldPoint.y;

        const isAnchor =
            seg.type === 'M' ||
            seg.type === 'L' ||
            (seg.type === 'C' && pointIndex === 2) ||
            (seg.type === 'Q' && pointIndex === 1);

        // Actualizar el punto principal
        seg.points = [...seg.points];
        seg.points[pointIndex] = { x, y };
        newPathData[segmentIndex] = seg;

        // Si es un ancla, mover sus manejadores asociados
        if (isAnchor) {
            // Manejador "atrás" (cp2 de este segmento si es C, o cp si es Q)
            if (seg.type === 'C') {
                seg.points[1] = { x: seg.points[1].x + dx, y: seg.points[1].y + dy };
            } else if (seg.type === 'Q') {
                seg.points[0] = { x: seg.points[0].x + dx, y: seg.points[0].y + dy };
            }

            // Manejador "adelante" (cp1 del siguiente segmento)
            const nextIdx = segmentIndex + 1;
            if (nextIdx < newPathData.length) {
                const nextSeg = { ...newPathData[nextIdx] };
                if (nextSeg.type === 'C' || nextSeg.type === 'Q') {
                    nextSeg.points = [...nextSeg.points];
                    nextSeg.points[0] = { x: nextSeg.points[0].x + dx, y: nextSeg.points[0].y + dy };
                    newPathData[nextIdx] = nextSeg;
                }
            }
        }

        return {
            nodes: {
                ...state.nodes,
                [nodeId]: { ...node, pathData: newPathData }
            }
        };
    }),

    deletePathPoint: (nodeId: string, segmentIndex: number) => set((state) => {
        const node = state.nodes[nodeId];
        if (!node || !node.pathData) return state;
        const newPathData = [...node.pathData];
        newPathData.splice(segmentIndex, 1);
        if (newPathData.length > 0 && newPathData[0].type !== 'M') {
            newPathData[0] = { ...newPathData[0], type: 'M' };
        }
        return { nodes: { ...state.nodes, [nodeId]: { ...node, pathData: newPathData } } };
    }),

    togglePathPointType: (nodeId: string, segmentIndex: number) => set((state) => {
        const node = state.nodes[nodeId];
        if (!node || !node.pathData) return state;
        const newPathData = [...node.pathData];
        const seg = newPathData[segmentIndex];

        if (seg.type === 'L') {
            const prev = segmentIndex > 0 ? newPathData[segmentIndex - 1].points.slice(-1)[0] : { x: 0, y: 0 };
            const current = seg.points[0];
            const dist = Math.sqrt(Math.pow(current.x - prev.x, 2) + Math.pow(current.y - prev.y, 2));
            const cp = { x: current.x - dist / 4, y: current.y };
            newPathData[segmentIndex] = { type: 'C', points: [cp, cp, current] };
        } else if (seg.type === 'C') {
            newPathData[segmentIndex] = { type: 'L', points: [seg.points[2]] };
        }

        return { nodes: { ...state.nodes, [nodeId]: { ...node, pathData: newPathData } } };
    }),

    deleteNodes: (ids) => set((state) => {
        const newNodes = { ...state.nodes };
        ids.forEach(id => delete newNodes[id]);
        return {
            nodes: newNodes,
            rootIds: state.rootIds.filter(id => !ids.includes(id)),
            selection: state.selection.filter(id => !ids.includes(id))
        };
    }),

    setSelection: (ids) => set({ selection: ids }),

    groupSelection: () => {
        const { selection, nodes, rootIds } = get();
        if (selection.length < 2) return;

        const groupId = `group-${crypto.randomUUID()}`;
        const newGroup: VectorNode = {
            id: groupId,
            type: 'group',
            childIds: selection,
            parentId: null,
            isVisible: true,
            isLocked: false,
            style: {},
            attributes: {},
            transform: '',
        };

        const newNodes = { ...nodes, [groupId]: newGroup };
        selection.forEach(id => {
            newNodes[id] = { ...newNodes[id], parentId: groupId };
        });

        set({
            nodes: newNodes,
            rootIds: [...rootIds.filter(id => !selection.includes(id)), groupId],
            selection: [groupId]
        });
    },

    ungroupSelection: () => {
        const { selection, nodes, rootIds } = get();
        if (selection.length !== 1) return;
        const group = nodes[selection[0]];
        if (!group || group.type !== 'group') return;

        const newNodes = { ...nodes };
        delete newNodes[group.id];

        group.childIds.forEach(id => {
            newNodes[id] = { ...newNodes[id], parentId: null };
        });

        set({
            nodes: newNodes,
            rootIds: [...rootIds.filter(id => id !== group.id), ...group.childIds],
            selection: group.childIds
        });
    },

    duplicateNodes: (ids) => set((state) => {
        const newNodes = { ...state.nodes };
        const newRootIds = [...state.rootIds];
        const newSelection: string[] = [];
        const offset = state.lastTransformOffset || { dx: 20, dy: 20 };

        ids.forEach(id => {
            const original = state.nodes[id];
            if (!original) return;

            const newId = `${original.type}-${crypto.randomUUID().slice(0, 8)}`;
            const newNode = {
                ...original,
                id: newId,
                attributes: {
                    ...original.attributes,
                    x: (original.attributes.x !== undefined) ? original.attributes.x + offset.dx : original.attributes.x,
                    y: (original.attributes.y !== undefined) ? original.attributes.y + offset.dy : original.attributes.y,
                    cx: (original.attributes.cx !== undefined) ? original.attributes.cx + offset.dx : original.attributes.cx,
                    cy: (original.attributes.cy !== undefined) ? original.attributes.cy + offset.dy : original.attributes.cy,
                }
            };

            // Para paths, desplazar todos los puntos
            if (original.type === 'path' && original.pathData) {
                newNode.pathData = original.pathData.map(seg => ({
                    ...seg,
                    points: seg.points.map(p => ({ x: p.x + offset.dx, y: p.y + offset.dy }))
                }));
            }

            newNodes[newId] = newNode;
            if (!original.parentId) newRootIds.push(newId);
            newSelection.push(newId);
        });

        return { nodes: newNodes, rootIds: newRootIds, selection: newSelection };
    }),

    radialRepeat: (count, centerX, centerY) => set((state) => {
        if (state.selection.length === 0) return state;
        const newNodes = { ...state.nodes };
        const newRootIds = [...state.rootIds];
        const newSelection: string[] = [...state.selection];
        const originalId = state.selection[0];
        const original = state.nodes[originalId];

        const angleStep = (360) / count;

        const bbox = getNodeBBox(original, state.nodes);
        const cx = centerX ?? (bbox.x + bbox.width / 2);
        const cy = centerY ?? (bbox.y + bbox.height / 2);

        for (let i = 1; i < count; i++) {
            const angle = angleStep * i;
            const newId = `${original.type}-radial-${crypto.randomUUID().slice(0, 8)}`;

            // Clonación profunda básica
            const newNode = JSON.parse(JSON.stringify(original));
            newNode.id = newId;

            // Calcular nueva posición orbital
            const radAngle = (angle * Math.PI) / 180;
            const originalCX = (original.attributes.cx ?? (original.attributes.x + (original.attributes.width || 0) / 2));
            const originalCY = (original.attributes.cy ?? (original.attributes.y + (original.attributes.height || 0) / 2));

            const relX = originalCX - cx;
            const relY = originalCY - cy;

            const rotatedX = relX * Math.cos(radAngle) - relY * Math.sin(radAngle);
            const rotatedY = relX * Math.sin(radAngle) + relY * Math.cos(radAngle);

            const newCX = cx + rotatedX;
            const newCY = cy + rotatedY;

            if (newNode.type === 'circle') {
                newNode.attributes.cx = newCX;
                newNode.attributes.cy = newCY;
            } else if (newNode.type === 'rect' || newNode.type === 'text' || newNode.type === 'image') {
                const hw = (original.attributes.width || 0) / 2;
                const hh = (original.attributes.height || 0) / 2;
                newNode.attributes.x = newCX - hw;
                newNode.attributes.y = newCY - hh;
            } else if (newNode.type === 'path' && newNode.pathData) {
                const dx = newCX - originalCX;
                const dy = newCY - originalCY;
                newNode.pathData = newNode.pathData.map((seg: any) => ({
                    ...seg,
                    points: seg.points.map((p: any) => ({ x: p.x + dx, y: p.y + dy }))
                }));
            }

            newNode.attributes.rotation = (original.attributes.rotation || 0) + angle;

            newNodes[newId] = newNode;
            if (!newNode.parentId) newRootIds.push(newId);
            newSelection.push(newId);
        }

        return { nodes: newNodes, rootIds: newRootIds, selection: newSelection };
    }),

    linearRepeat: (count, dx, dy) => set((state) => {
        if (state.selection.length === 0) return state;
        const newNodes = { ...state.nodes };
        const newRootIds = [...state.rootIds];
        const newSelection: string[] = [...state.selection];
        const originalId = state.selection[state.selection.length - 1];
        const original = state.nodes[originalId];

        for (let i = 1; i < count; i++) {
            const newId = `${original.type}-linear-${crypto.randomUUID().slice(0, 8)}`;
            const newNode = JSON.parse(JSON.stringify(original));
            newNode.id = newId;

            if (newNode.type === 'rect' || newNode.type === 'text' || newNode.type === 'image') {
                newNode.attributes.x = (newNode.attributes.x || 0) + dx * i;
                newNode.attributes.y = (newNode.attributes.y || 0) + dy * i;
            } else if (newNode.type === 'circle') {
                newNode.attributes.cx = (newNode.attributes.cx || 0) + dx * i;
                newNode.attributes.cy = (newNode.attributes.cy || 0) + dy * i;
            } else if (newNode.type === 'path' && newNode.pathData) {
                newNode.pathData = newNode.pathData.map((seg: any) => ({
                    ...seg,
                    points: seg.points.map((p: any) => ({ x: p.x + dx * i, y: p.y + dy * i }))
                }));
            }

            newNodes[newId] = newNode;
            if (!newNode.parentId) newRootIds.push(newId);
            newSelection.push(newId);
        }

        return { nodes: newNodes, rootIds: newRootIds, selection: newSelection };
    }),

    clipSelection: () => set((state) => {
        if (state.selection.length < 2) return state;
        const contentIds = state.selection.slice(0, -1);
        const containerId = state.selection[state.selection.length - 1];

        const newNodes = { ...state.nodes };
        contentIds.forEach(id => {
            newNodes[id] = { ...newNodes[id], clipPathId: containerId };
            // Aseguramos que el contenedor sea invisible como objeto independiente si es mascará (opcional)
            // newNodes[containerId] = { ...newNodes[containerId], isVisible: false };
        });

        return { nodes: newNodes };
    }),

    bringToFront: (id) => set((state) => ({
        rootIds: [...state.rootIds.filter(idx => idx !== id), id]
    })),

    sendToBack: (id) => set((state) => ({
        rootIds: [id, ...state.rootIds.filter(idx => idx !== id)]
    })),

    convertToPath: (id: string) => set((state) => {
        const node = state.nodes[id];
        if (!node || node.type === 'path' || node.type === 'group') return state;

        const pathData = nodeToPathData(node);

        return {
            nodes: {
                ...state.nodes,
                [id]: {
                    ...node,
                    type: 'path',
                    pathData,
                    attributes: {} // Limpiamos attrs específicos de forma
                }
            }
        };
    }),

    /**
     * @deprecated No muta este store. La booleana vive en svgBridge.applyBoolean.
     * Se conserva para que una llamada antigua llegue al adaptador y a UndoMgr.
     */
    applyBoolean: (operation: 'union' | 'subtract' | 'intersect' | 'exclude' | 'divide') => {
        void svgBridge.applyBoolean(operation);
    },

    pushCommand: (command) => {
        command.execute();
        set((state) => ({
            history: [...state.history, command],
            future: []
        }));
    },

    undo: () => set((state) => {
        if (state.history.length === 0) return state;
        const command = state.history[state.history.length - 1];
        command.undo();
        return {
            history: state.history.slice(0, -1),
            future: [command, ...state.future]
        };
    }),

    redo: () => set((state) => {
        if (state.future.length === 0) return state;
        const command = state.future[0];
        command.execute();
        return {
            history: [...state.history, command],
            future: state.future.slice(1)
        };
    }),

    moveNode: (id, dx, dy) => {
        const node = get().nodes[id];
        if (!node) return;

        const attrs = { ...node.attributes };
        if (node.type === 'rect' || node.type === 'text') {
            attrs.x = (attrs.x || 0) + dx;
            attrs.y = (attrs.y || 0) + dy;
        } else if (node.type === 'circle') {
            attrs.cx = (attrs.cx || 0) + dx;
            attrs.cy = (attrs.cy || 0) + dy;
        } else if (node.type === 'path' && node.pathData) {
            const newPathData = node.pathData.map(seg => ({
                ...seg,
                points: seg.points.map(p => ({ x: p.x + dx, y: p.y + dy }))
            }));
            return get().updateNode(id, { pathData: newPathData });
        }

        get().setLastTransformOffset({ dx, dy });
        get().updateNode(id, { attributes: attrs });

        if (node.childIds.length > 0) {
            node.childIds.forEach(childId => get().moveNode(childId, dx, dy));
        }
    },

    resizeNode: (id, dx, dy, handle) => set((state) => {
        const node = state.nodes[id];
        if (!node) return state;

        const attrs = { ...node.attributes };
        const newNodes = { ...state.nodes };
        const bbox = getNodeBBox(node, state.nodes);

        switch (node.type) {
            case 'rect':
            case 'image':
                if (handle.includes('e')) attrs.width = Math.max(5, (attrs.width || 0) + dx);
                if (handle.includes('s')) attrs.height = Math.max(5, (attrs.height || 0) + dy);
                if (handle.includes('w')) {
                    const oldW = attrs.width || 0;
                    attrs.width = Math.max(5, oldW - dx);
                    attrs.x = (attrs.x || 0) + (oldW - attrs.width);
                }
                if (handle.includes('n')) {
                    const oldH = attrs.height || 0;
                    attrs.height = Math.max(5, oldH - dy);
                    attrs.y = (attrs.y || 0) + (oldH - attrs.height);
                }
                break;
            case 'circle':
                const growth = (handle.includes('e') || handle.includes('s')) ? Math.max(dx, dy) : -Math.min(dx, dy);
                attrs.r = Math.max(2, (attrs.r || 0) + growth / 2);
                break;
            case 'text':
                const oldSize = attrs.fontSize || 20;
                attrs.fontSize = Math.max(4, oldSize + dy);
                break;
            case 'path':
            case 'group':
                // Redimensionar por escala
                const currentW = bbox.width;
                const currentH = bbox.height;
                if (handle.includes('e') || handle.includes('w')) {
                    const factorX = (currentW + (handle.includes('e') ? dx : -dx)) / currentW;
                    attrs.scaleX = (attrs.scaleX || 1) * factorX;
                }
                if (handle.includes('s') || handle.includes('n')) {
                    const factorY = (currentH + (handle.includes('s') ? dy : -dy)) / currentH;
                    attrs.scaleY = (attrs.scaleY || 1) * factorY;
                }
                break;
        }

        newNodes[id] = { ...node, attributes: attrs };
        return { nodes: newNodes };
    }),

    rotateNode: (id, angle) => set((state) => {
        const node = state.nodes[id];
        if (!node) return state;
        const currentRotation = node.attributes.rotation || 0;
        return {
            nodes: {
                ...state.nodes,
                [id]: {
                    ...node,
                    attributes: { ...node.attributes, rotation: currentRotation + angle }
                }
            }
        };
    }),

    flipNode: (id, axis) => set((state) => {
        const node = state.nodes[id];
        if (!node) return state;
        const scaleX = node.attributes.scaleX || 1;
        const scaleY = node.attributes.scaleY || 1;
        return {
            nodes: {
                ...state.nodes,
                [id]: {
                    ...node,
                    attributes: {
                        ...node.attributes,
                        scaleX: axis === 'h' ? scaleX * -1 : scaleX,
                        scaleY: axis === 'v' ? scaleY * -1 : scaleY
                    }
                }
            }
        };
    }),

    panCanvas: (dx, dy) => set((state) => ({
        viewBox: {
            ...state.viewBox,
            x: state.viewBox.x - dx,
            y: state.viewBox.y - dy
        }
    })),

    setZoom: (zoom, centerX, centerY) => set((state) => {
        const oldZoom = state.viewBox.zoom;
        const newZoom = Math.max(0.05, Math.min(20, zoom));

        // Si no se especifica centro, usamos el centro actual del viewBox
        const cx = centerX ?? (state.viewBox.x + state.viewBox.width / 2);
        const cy = centerY ?? (state.viewBox.y + state.viewBox.height / 2);

        // Ajustar x, y para que el zoom sea centrado
        const newX = cx - (cx - state.viewBox.x) * (oldZoom / newZoom);
        const newY = cy - (cy - state.viewBox.y) * (oldZoom / newZoom);

        return {
            viewBox: {
                ...state.viewBox,
                zoom: newZoom,
                x: newX,
                y: newY
            }
        };
    }),

    copySelection: () => {
        const { selection, nodes } = get();
        const nodesToCopy = selection.map(id => nodes[id]).filter(Boolean);
        set({ clipboard: JSON.parse(JSON.stringify(nodesToCopy)) });
    },

    pasteSelection: () => {
        const { clipboard, nodes, rootIds } = get();
        if (clipboard.length === 0) return;

        const newNodes = { ...nodes };
        const newRootIds = [...rootIds];
        const newSelection: string[] = [];
        const offset = 20;

        const cloneNode = (node: VectorNode, parentId: string | null = null): string => {
            const newId = `${node.type}-${crypto.randomUUID().slice(0, 8)}`;
            const cloned = JSON.parse(JSON.stringify(node));
            cloned.id = newId;
            cloned.parentId = parentId;

            if (cloned.type === 'rect' || cloned.type === 'text' || cloned.type === 'image') {
                cloned.attributes.x = (cloned.attributes.x || 0) + offset;
                cloned.attributes.y = (cloned.attributes.y || 0) + offset;
            } else if (cloned.type === 'circle') {
                cloned.attributes.cx = (cloned.attributes.cx || 0) + offset;
                cloned.attributes.cy = (cloned.attributes.cy || 0) + offset;
            } else if (cloned.type === 'path' && cloned.pathData) {
                cloned.pathData = cloned.pathData.map((seg: any) => ({
                    ...seg,
                    points: seg.points.map((p: any) => ({ x: p.x + offset, y: p.y + offset }))
                }));
            }

            if (cloned.type === 'group' && cloned.childIds) {
                cloned.childIds = cloned.childIds.map((cid: string) => {
                    const child = nodes[cid];
                    return child ? cloneNode(child, newId) : cid;
                });
            }

            newNodes[newId] = cloned;
            return newId;
        };

        clipboard.forEach(node => {
            const newId = cloneNode(node);
            newRootIds.push(newId);
            newSelection.push(newId);
        });

        set({ nodes: newNodes, rootIds: newRootIds, selection: newSelection });
    },

    cutSelection: () => {
        get().copySelection();
        get().deleteNodes(get().selection);
    },

    toggleAllVisibility: (visible) => set((state) => {
        const newNodes = { ...state.nodes };
        Object.keys(newNodes).forEach(id => {
            newNodes[id] = { ...newNodes[id], isVisible: visible };
        });
        return { nodes: newNodes };
    }),

    toggleAllLock: (locked) => set((state) => {
        const newNodes = { ...state.nodes };
        Object.keys(newNodes).forEach(id => {
            newNodes[id] = { ...newNodes[id], isLocked: locked };
        });
        return { nodes: newNodes };
    }),

    exportProject: () => {
        const { nodes, rootIds, gradients, viewBox, version } = get();
        const projectData = { version, nodes, rootIds, gradients, viewBox };
        const blob = new Blob([JSON.stringify(projectData, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `proyecto-studio-pro-${new Date().getTime()}.json`;
        link.click();
    },

    importProject: (jsonData) => {
        try {
            const data = JSON.parse(jsonData);
            set({
                nodes: data.nodes || {},
                rootIds: data.rootIds || [],
                gradients: data.gradients || {},
                viewBox: data.viewBox || get().viewBox,
                selection: data.rootIds || []
            });
        } catch (e) {
            console.error('Error al importar proyecto:', e);
        }
    },

    alignSelection: (side) => set((state) => {
        const { selection, nodes } = state;
        if (selection.length < 2) return state;

        const referenceNode = nodes[selection[0]];
        if (!referenceNode) return state;
        const refBBox = getNodeBBox(referenceNode, nodes);

        const newNodes = { ...nodes };
        selection.slice(1).forEach(id => {
            const node = nodes[id];
            if (!node) return;
            const nodeBBox = getNodeBBox(node, nodes);
            let dx = 0, dy = 0;

            switch (side) {
                case 'left':
                    dx = refBBox.x - nodeBBox.x;
                    break;
                case 'right':
                    dx = (refBBox.x + refBBox.width) - (nodeBBox.x + nodeBBox.width);
                    break;
                case 'top':
                    dy = refBBox.y - nodeBBox.y;
                    break;
                case 'bottom':
                    dy = (refBBox.y + refBBox.height) - (nodeBBox.y + nodeBBox.height);
                    break;
                case 'center-h':
                    dx = (refBBox.x + refBBox.width / 2) - (nodeBBox.x + nodeBBox.width / 2);
                    break;
                case 'center-v':
                    dy = (refBBox.y + refBBox.height / 2) - (nodeBBox.y + nodeBBox.height / 2);
                    break;
            }

            // Usamos la lógica de moveNode pero aplicada directamente a newNodes para evitar múltiples renders
            const applyMove = (nodeId: string, mdx: number, mdy: number) => {
                const target = newNodes[nodeId];
                if (!target) return;

                const attrs = { ...target.attributes };
                if (target.type === 'rect' || target.type === 'text' || target.type === 'image') {
                    attrs.x = (attrs.x || 0) + mdx;
                    attrs.y = (attrs.y || 0) + mdy;
                } else if (target.type === 'circle') {
                    attrs.cx = (attrs.cx || 0) + mdx;
                    attrs.cy = (attrs.cy || 0) + mdy;
                } else if (target.type === 'path' && target.pathData) {
                    target.pathData = target.pathData.map(seg => ({
                        ...seg,
                        points: seg.points.map(p => ({ x: p.x + mdx, y: p.y + mdy }))
                    }));
                }

                newNodes[nodeId] = { ...target, attributes: attrs };
                if (target.childIds.length > 0) {
                    target.childIds.forEach(cid => applyMove(cid, mdx, mdy));
                }
            };

            if (dx !== 0 || dy !== 0) {
                applyMove(id, dx, dy);
            }
        });

        return { nodes: newNodes };
    }),
}));
