import React, { useState } from 'react';
import { useDocumentStore } from '../../store/documentStore';
import { svgBridge } from '../../core/svgEngine/svgCanvasBridge';
import {
    File, AlignLeft,
    Type, Filter,
    Save, FolderOpen, Image, Download, Undo, Redo,
    Copy, Scissors, Clipboard, Trash2,
    Grid, Compass, Cpu, ZoomIn, ZoomOut, Maximize2,
    Eye, EyeOff, AlignCenter, AlignRight, AlignStartVertical, AlignEndVertical, AlignCenterVertical,
    Layers, Group, Ungroup, Combine, SquareMinus, BoxSelect, Diff, SquareSplitHorizontal, Spline, Link2,
    FoldHorizontal, Waves, Slice, Eraser,
    Code2, Shapes, MonitorPlay, Sparkles, Wand2
} from 'lucide-react';

interface MenuOption {
    label: string;
    icon?: React.ReactNode;
    shortcut?: string;
    action?: (store: any) => void;
    submenu?: MenuOption[];
}

interface MenuData {
    id: string;
    label: string;
    options: MenuOption[];
}

export interface TopMenuBarProps {
    onOpenShapesModal?: () => void;
    onOpenSvgSourceModal?: () => void;
    onToggleSvgEditSuite?: () => void;
    isSvgEditSuiteActive?: boolean;
}

export const TopMenuBar: React.FC<TopMenuBarProps> = ({
    onOpenShapesModal,
    onOpenSvgSourceModal,
    onToggleSvgEditSuite,
    isSvgEditSuiteActive = false,
}) => {
    const [activeMenu, setActiveMenu] = useState<string | null>(null);
    const [activeSubmenu, setActiveSubmenu] = useState<number | null>(null);
    const store = useDocumentStore();

    const handleImportProject = () => {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.json,.svg';
        input.onchange = (e: any) => {
            const file = e.target.files[0];
            const reader = new FileReader();
            reader.readAsText(file);
            reader.onload = (event) => {
                const content = event.target?.result as string;
                if (file.name.endsWith('.svg')) {
                    svgBridge.setSvgString(content);
                } else {
                    store.importProject(content);
                }
            };
        };
        input.click();
    };

    const menus: MenuData[] = [
        {
            id: 'archivo',
            label: 'Archivo',
            options: [
                { label: 'Mis Proyectos...', icon: <FolderOpen size={14} />, shortcut: 'Ctrl+P', action: () => window.dispatchEvent(new CustomEvent('open-projects-modal')) },
                { label: 'Nuevo Lienzo', icon: <File size={14} />, shortcut: 'Ctrl+N', action: () => { svgBridge.canvas?.clear(); svgBridge.updateLayers(); svgBridge.notify('changed'); } },
                { label: 'Guardar Proyecto (.logopro)', icon: <Save size={14} />, shortcut: 'Ctrl+S', action: () => { void import('../../core/storage/projectDb').then(m => m.exportLogoProFile()); } },
                { label: 'Generar Brand Identity Kit...', icon: <Sparkles size={14} />, action: () => window.dispatchEvent(new CustomEvent('open-brand-kit-modal')) },
                { label: 'Importar Archivo...', icon: <FolderOpen size={14} />, shortcut: 'Ctrl+O', action: handleImportProject },
                { label: 'Importar Imagen Raster...', icon: <Image size={14} />, shortcut: 'Ctrl+I', action: () => document.getElementById('image-import')?.click() },
                { label: 'Vectorizar Imagen (Auto-Trace)...', icon: <Wand2 size={14} />, action: () => window.dispatchEvent(new CustomEvent('open-auto-trace-modal')) },
                { label: 'Ver/Editar Código SVG', icon: <Code2 size={14} />, action: () => onOpenSvgSourceModal?.() },
                { label: 'Exportar SVG Vectorial', icon: <Download size={14} />, shortcut: 'Ctrl+E', action: () => svgBridge.exportSVG() },
                { label: 'Exportar PNG (Ultra-HD)', icon: <Download size={14} />, action: () => svgBridge.exportPNG(2) },
                { label: 'Exportar PDF Imprenta', icon: <Download size={14} />, action: () => svgBridge.exportPDF() },
                { label: 'Exportar para CorelDRAW (curvas)', icon: <Download size={14} />, action: () => { void svgBridge.exportForCorelDRAW(); } },
                { label: 'Exportar CMX (CorelDRAW)', icon: <Download size={14} />, action: () => { void svgBridge.exportCMX(); } },
            ]
        },
        {
            id: 'edicion',
            label: 'Edición',
            options: [
                { label: 'Deshacer', icon: <Undo size={14} />, shortcut: 'Ctrl+Z', action: () => svgBridge.undo() },
                { label: 'Rehacer', icon: <Redo size={14} />, shortcut: 'Ctrl+Y', action: () => svgBridge.redo() },
                { label: 'Duplicar Selección', icon: <Copy size={14} />, shortcut: 'Ctrl+D', action: () => svgBridge.duplicateSelection() },
                { label: 'Cortar', icon: <Scissors size={14} />, shortcut: 'Ctrl+X', action: () => svgBridge.cut() },
                { label: 'Copiar', icon: <Copy size={14} />, shortcut: 'Ctrl+C', action: () => svgBridge.copy() },
                { label: 'Pegar', icon: <Clipboard size={14} />, shortcut: 'Ctrl+V', action: () => svgBridge.paste() },
                { label: 'Eliminar', icon: <Trash2 size={14} />, shortcut: 'Del', action: () => svgBridge.deleteSelection() },
            ]
        },
        {
            id: 'ver',
            label: 'Ver',
            options: [
                { label: 'Zoom Acercar', icon: <ZoomIn size={14} />, shortcut: 'Ctrl++', action: () => svgBridge.zoomIn() },
                { label: 'Zoom Alejar', icon: <ZoomOut size={14} />, shortcut: 'Ctrl+-', action: () => svgBridge.zoomOut() },
                { label: 'Ajustar a Pantalla', icon: <Maximize2 size={14} />, shortcut: 'Ctrl+0', action: () => svgBridge.resetZoom() },
                { label: 'Ver Código Fuente SVG', icon: <Code2 size={14} />, action: () => onOpenSvgSourceModal?.() },
                { label: 'Mostrar Rejilla', icon: <Grid size={14} />, shortcut: '#', action: (s) => s.setSnapToGrid(!s.snapToGrid) },
                { label: 'Guías Áureas', icon: <Compass size={14} />, action: (s) => s.setShowGoldenGrid(!s.showGoldenGrid) },
            ]
        },
        {
            id: 'capa',
            label: 'Capa',
            options: [
                { label: 'Nueva Capa', icon: <Layers size={14} />, action: () => svgBridge.createLayer() },
                { label: 'Mostrar Todo', icon: <Eye size={14} />, action: (s) => s.toggleAllVisibility(true) },
                { label: 'Ocultar Todo', icon: <EyeOff size={14} />, action: (s) => s.toggleAllVisibility(false) },
            ]
        },
        {
            id: 'objeto',
            label: 'Objeto',
            options: [
                { label: 'Agrupar', icon: <Group size={14} />, shortcut: 'Ctrl+G', action: () => svgBridge.groupSelection() },
                { label: 'Desagrupar', icon: <Ungroup size={14} />, shortcut: 'Ctrl+U', action: () => svgBridge.ungroupSelection() },
                { label: 'Convertir a Trazado Bézier', icon: <Scissors size={14} />, action: () => svgBridge.convertToPath() },
                { label: '---', label2: 'separator' } as any,
                {
                    label: 'Alinear...', icon: <AlignLeft size={14} />,
                    submenu: [
                        { label: 'A la Izquierda', icon: <AlignLeft size={12} />, action: () => svgBridge.align('left') },
                        { label: 'Al Centro (H)', icon: <AlignCenter size={12} />, action: () => svgBridge.align('center') },
                        { label: 'A la Derecha', icon: <AlignRight size={12} />, action: () => svgBridge.align('right') },
                        { label: 'Arriba', icon: <AlignStartVertical size={12} />, action: () => svgBridge.align('top') },
                        { label: 'Al Centro (V)', icon: <AlignCenterVertical size={12} />, action: () => svgBridge.align('middle') },
                        { label: 'Abajo', icon: <AlignEndVertical size={12} />, action: () => svgBridge.align('bottom') },
                    ]
                },
                { label: 'Traer al Frente', icon: <AlignStartVertical size={14} />, shortcut: 'Home', action: () => svgBridge.bringToFront() },
                { label: 'Enviar al Fondo', icon: <AlignEndVertical size={14} />, shortcut: 'End', action: () => svgBridge.sendToBack() },
                { label: 'Mover Arriba', action: () => svgBridge.moveUp() },
                { label: 'Mover Abajo', action: () => svgBridge.moveDown() },
            ]
        },
        {
            id: 'trayecto',
            label: 'Trayecto',
            options: [
                { label: 'Objeto a Trayecto', icon: <Scissors size={14} />, shortcut: 'Ctrl+Shift+C', action: (s) => s.selection.forEach((id: string) => s.convertToPath(id)) },
                { label: '---', label2: 'separator' } as any,
                { label: 'Unión', icon: <Combine size={14} />, shortcut: 'Ctrl++', action: () => { void svgBridge.applyBoolean('union'); } },
                { label: 'Diferencia', icon: <SquareMinus size={14} />, shortcut: 'Ctrl+-', action: () => { void svgBridge.applyBoolean('subtract'); } },
                { label: 'Intersección', icon: <BoxSelect size={14} />, shortcut: 'Ctrl+*', action: () => { void svgBridge.applyBoolean('intersect'); } },
                { label: 'Exclusión', icon: <Diff size={14} />, action: () => { void svgBridge.applyBoolean('exclude'); } },
                { label: 'Dividir', icon: <SquareSplitHorizontal size={14} />, action: () => { void svgBridge.applyBoolean('divide'); } },
                { label: '---', label2: 'separator' } as any,
                { label: 'Trazado compuesto', icon: <Spline size={14} />, action: () => { void svgBridge.compoundPath(); } },
                { label: 'Separar trazado', icon: <Ungroup size={14} />, action: () => { void svgBridge.breakApart(); } },
                { label: 'Unir extremos', icon: <Link2 size={14} />, action: () => { void svgBridge.joinPaths(); } },
                { label: 'Dividir en nodo', icon: <Scissors size={14} />, action: () => { void svgBridge.splitPath(); } },
                { label: 'Reducir nodos', icon: <FoldHorizontal size={14} />, action: () => { void svgBridge.reduceNodes(25); } },
                { label: 'Suavizar trazado', icon: <Waves size={14} />, action: () => { void svgBridge.smoothPath(); } },
                { label: 'Recortar', icon: <Slice size={14} />, action: (s) => s.setActiveTool('crop') },
                { label: 'Cuchillo', icon: <Slice size={14} />, action: (s) => s.setActiveTool('knife') },
                { label: 'Eliminar segmento virtual', icon: <Scissors size={14} />, action: (s) => s.setActiveTool('virtual-segment') },
                { label: 'Borrador', icon: <Eraser size={14} />, shortcut: 'X', action: (s) => s.setActiveTool('eraser') },
            ]
        },
        {
            id: 'texto',
            label: 'Texto',
            options: [
                { label: 'Insertar Texto', icon: <Type size={14} />, action: (s) => s.setActiveTool('text') },
                { label: 'Convertir a Trazos', shortcut: 'Ctrl+Shift+T', action: (s) => s.selection.forEach((id: string) => s.convertToPath(id)) },
            ]
        },
        {
            id: 'filtro',
            label: 'Filtro',
            options: [
                { label: 'Desenfoque Gaussiano', icon: <Filter size={14} />, action: (s) => s.selection.forEach((id: string) => s.updateNode(id, { style: { ...s.nodes[id].style, blur: 5 } })) },
                { label: 'Sombra Proyectada', action: (s) => s.selection.forEach((id: string) => s.updateNode(id, { style: { ...s.nodes[id].style, shadow: { x: 4, y: 4, blur: 4, color: '#00000066' } } })) },
                { label: 'Eliminar Filtros', action: (s) => s.selection.forEach((id: string) => s.updateNode(id, { style: { ...s.nodes[id].style, blur: 0, shadow: undefined } })) },
            ]
        },
        {
            id: 'extensiones',
            label: 'Extensiones',
            options: [
                { label: 'Limpiar Canvas', icon: <Trash2 size={14} />, action: (s) => s.importProject('{"nodes":{},"rootIds":[],"gradients":{}}') },
                {
                    label: 'Generar Suite de 54 Logos (Galería Maestra)',
                    icon: <Layers size={14} />,
                    action: (s) => {
                        const newNodes: any = {};
                        const newRootIds: string[] = [];
                        const gap = 240; // Máximo espacio para evitar solapamientos
                        const startX = 200;
                        const startY = 200;
                        const ink = '#1a1a1b';

                        const addLogo = (index: number, local: any[]) => {
                            const logoId = `m-logo-${index}`;
                            const childIds = local.map(n => n.id);
                            local.forEach(n => { newNodes[n.id] = { ...n, parentId: logoId }; });
                            newNodes[logoId] = {
                                id: logoId, type: 'group', parentId: null, childIds: childIds,
                                attributes: {}, style: {}, isVisible: true, isLocked: false, transform: ""
                            };
                            newRootIds.push(logoId);
                        };

                        for (let i = 0; i < 54; i++) {
                            const row = Math.floor(i / 9);
                            const col = i % 9;
                            const lx = startX + (col * gap);
                            const ly = startY + (row * gap);
                            const nid = `l-${i}`;
                            const nodes: any[] = [];

                            // Algoritmos de Precisión 2.3 - Réplica Exacta de Imagen de Referencia
                            switch (i % 18) {
                                case 0: // Logo 1: Círculo 3 sectores líneas paralelas (Calculado)
                                    [0, 120, 240].forEach(angle => {
                                        for (let j = -5; j <= 5; j++) {
                                            const offset = j * 8;
                                            const h = Math.sqrt(Math.max(0, 50 * 50 - offset * offset));
                                            if (h < 5) continue;
                                            const x1 = offset, y1 = -h, x2 = offset, y2 = h;
                                            const rad = angle * Math.PI / 180;
                                            const cos = Math.cos(rad), sin = Math.sin(rad);
                                            nodes.push({
                                                id: `${nid}-s${angle}-l${j}`, type: 'path', attributes: {},
                                                style: { fill: 'none', stroke: ink, strokeWidth: 5, strokeLinecap: 'round' },
                                                pathData: [
                                                    { type: 'M', points: [{ x: lx + (x1 * cos - y1 * sin), y: ly + (x1 * sin + y1 * cos) }] },
                                                    { type: 'L', points: [{ x: lx + (x2 * cos - y2 * sin), y: ly + (x2 * sin + y2 * cos) }] }
                                                ], isVisible: true, isLocked: false, transform: ""
                                            });
                                        }
                                    });
                                    const mask0 = `${nid}-m0`;
                                    nodes.push({ id: mask0, type: 'circle', attributes: { cx: lx, cy: ly, r: 50 }, style: { fill: 'none' }, isVisible: false, isLocked: false, transform: "" });
                                    nodes.forEach(n => { if (n.id !== mask0) n.clipPathId = mask0; });
                                    break;
                                case 1: // Flor (Logo 2)
                                    for (let j = 0; j < 12; j++) {
                                        const rad = (j * 30) * Math.PI / 180;
                                        nodes.push({
                                            id: `${nid}-p-${j}`, type: 'path', attributes: {}, style: { fill: ink }, pathData: [
                                                { type: 'M', points: [{ x: lx, y: ly }] },
                                                { type: 'Q', points: [{ x: lx + Math.cos(rad - 0.2) * 55, y: ly + Math.sin(rad - 0.2) * 55 }, { x: lx + Math.cos(rad) * 60, y: ly + Math.sin(rad) * 60 }] },
                                                { type: 'Q', points: [{ x: lx + Math.cos(rad + 0.2) * 55, y: ly + Math.sin(rad + 0.2) * 55 }, { x: lx, y: ly }] },
                                                { type: 'Z', points: [] }
                                            ], isVisible: true, isLocked: false, transform: ""
                                        });
                                    }
                                    break;
                                case 2: // Cuadrado IBM (Logo 3)
                                    for (let j = 0; j < 4; j++) {
                                        const ox = (j % 2 === 0 ? -1 : 1) * 22;
                                        const oy = (j < 2 ? -1 : 1) * 22;
                                        for (let k = -2; k <= 2; k++) {
                                            const koff = k * 8;
                                            const isVert = j % 2 === 0;
                                            nodes.push({
                                                id: `${nid}-q${j}-l${k}`, type: 'rect', attributes: {
                                                    x: isVert ? lx + ox + koff - 2 : lx + ox - 20,
                                                    y: isVert ? ly + oy - 20 : ly + oy + koff - 2,
                                                    width: isVert ? 4 : 40,
                                                    height: isVert ? 40 : 4,
                                                    rx: 2
                                                }, style: { fill: ink }, isVisible: true, isLocked: false, transform: ""
                                            });
                                        }
                                    }
                                    break;
                                case 3: // Trifolio (Logo 4)
                                    [0, 120, 240].forEach(a => nodes.push({ id: `${nid}-c-${a}`, type: 'circle', attributes: { cx: lx + Math.cos(a * Math.PI / 180) * 25, cy: ly + Math.sin(a * Math.PI / 180) * 25, r: 32 }, style: { fill: ink }, isVisible: true, isLocked: false, transform: "" }));
                                    break;
                                case 4: // Isometric Ribbon (Logo 5)
                                    nodes.push({
                                        id: `${nid}-iso`, type: 'path', attributes: {}, style: { fill: ink }, pathData: [
                                            { type: 'M', points: [{ x: lx, y: ly - 50 }] }, { type: 'L', points: [{ x: lx + 45, y: ly - 25 }] }, { type: 'L', points: [{ x: lx + 45, y: ly + 25 }] }, { type: 'L', points: [{ x: lx, y: ly + 50 }] }, { type: 'L', points: [{ x: lx - 45, y: ly + 25 }] }, { type: 'L', points: [{ x: lx - 45, y: ly - 25 }] }, { type: 'Z', points: [] },
                                            { type: 'M', points: [{ x: lx, y: ly - 15 }] }, { type: 'L', points: [{ x: lx + 45, y: ly - 40 }] }, { type: 'L', points: [{ x: lx + 45, y: ly + 10 }] }, { type: 'L', points: [{ x: lx, y: ly + 35 }] }, { type: 'Z', points: [] }
                                        ], isVisible: true, isLocked: false, transform: ""
                                    });
                                    break;
                                case 5: // Halftone sphere (Logo 6)
                                    nodes.push({ id: `${nid}-bg`, type: 'circle', attributes: { cx: lx, cy: ly, r: 50 }, style: { fill: ink }, isVisible: true, isLocked: false, transform: "" });
                                    for (let ix = -4; ix <= 4; ix++) {
                                        for (let iy = -4; iy <= 4; iy++) {
                                            const px = lx + ix * 12;
                                            const py = ly + iy * 12;
                                            const dist = Math.sqrt((px - lx) ** 2 + (py - ly) ** 2);
                                            if (dist < 48) {
                                                const r = (1.1 - dist / 50) * 6;
                                                nodes.push({ id: `${nid}-dot-${ix}-${iy}`, type: 'circle', attributes: { cx: px, cy: py, r: Math.max(1, r) }, style: { fill: '#ffffff' }, isVisible: true, isLocked: false, transform: "" });
                                            }
                                        }
                                    }
                                    break;
                                case 6: // Pipes flow (Logo 7)
                                    for (let j = -2; j <= 2; j++) {
                                        const ox = j * 12;
                                        nodes.push({ id: `${nid}-p-${j}`, type: 'path', attributes: {}, style: { fill: 'none', stroke: ink, strokeWidth: 8, strokeLinecap: 'round' }, pathData: [{ type: 'M', points: [{ x: lx + ox, y: ly + 50 }] }, { type: 'L', points: [{ x: lx + ox, y: ly - 10 }] }, { type: 'Q', points: [{ x: lx + ox, y: ly - 40 }, { x: lx + ox + 40, y: ly - 40 }] }], isVisible: true, isLocked: false, transform: "" });
                                    }
                                    break;
                                case 7: // Interlocking (Logo 8)
                                    for (let j = 0; j < 3; j++) {
                                        const oy = (j - 1) * 24;
                                        nodes.push({ id: `${nid}-s-${j}`, type: 'path', attributes: {}, style: { fill: 'none', stroke: ink, strokeWidth: 10, strokeLinecap: 'round' }, pathData: [{ type: 'M', points: [{ x: lx - 45, y: ly + oy - 10 }] }, { type: 'Q', points: [{ x: lx, y: ly + oy - 10 }, { x: lx, y: ly + oy + 10 }] }, { type: 'Q', points: [{ x: lx, y: ly + oy + 30 }, { x: lx + 45, y: ly + oy + 30 }] }], isVisible: true, isLocked: false, transform: "" });
                                    }
                                    break;
                                case 8: // Dots Orbit Gradient (Logo 9)
                                    for (let j = 0; j < 12; j++) {
                                        const rad = (j * 30) * Math.PI / 180;
                                        nodes.push({ id: `${nid}-dot-${j}`, type: 'circle', attributes: { cx: lx + Math.cos(rad) * 42, cy: ly + Math.sin(rad) * 42, r: 4 + (j / 2) }, style: { fill: ink }, isVisible: true, isLocked: false, transform: "" });
                                    }
                                    break;
                                case 9: // Helix / blades (Logo 10)
                                    nodes.push({ id: `${nid}-bg`, type: 'circle', attributes: { cx: lx, cy: ly, r: 50 }, style: { fill: ink }, isVisible: true, isLocked: false, transform: "" });
                                    for (let j = 0; j < 6; j++) {
                                        const rad = (j * 60) * Math.PI / 180;
                                        nodes.push({
                                            id: `${nid}-blade-${j}`, type: 'path', attributes: {}, style: { fill: '#ffffff' }, pathData: [
                                                { type: 'M', points: [{ x: lx, y: ly }] },
                                                { type: 'L', points: [{ x: lx + Math.cos(rad) * 52, y: ly + Math.sin(rad) * 52 }] },
                                                { type: 'Q', points: [{ x: lx + Math.cos(rad + 0.5) * 40, y: ly + Math.sin(rad + 0.5) * 40 }, { x: lx, y: ly }] },
                                                { type: 'Z', points: [] }
                                            ], isVisible: true, isLocked: false, transform: ""
                                        });
                                    }
                                    break;
                                case 10: // Pillars (Logo 11)
                                    const widths = [60, 100, 100, 100, 60];
                                    for (let j = 0; j < 5; j++) nodes.push({ id: `${nid}-bar-${j}`, type: 'rect', attributes: { x: lx - widths[j] / 2, y: ly - 40 + j * 20, width: widths[j], height: 12, rx: 6 }, style: { fill: ink }, isVisible: true, isLocked: false, transform: "" });
                                    break;
                                case 11: // Circle with Bars (Logo 12)
                                    nodes.push({ id: `${nid}-bg`, type: 'circle', attributes: { cx: lx, cy: ly, r: 50 }, style: { fill: ink }, isVisible: true, isLocked: false, transform: "" });
                                    for (let j = -2; j <= 2; j++) nodes.push({ id: `${nid}-vbar-${j}`, type: 'rect', attributes: { x: lx + j * 16 - 4, y: ly - 45, width: 8, height: 90 }, style: { fill: '#ffffff' }, isVisible: true, isLocked: false, transform: "" });
                                    break;
                                case 12: // Link Loop (Logo 13)
                                    nodes.push({
                                        id: `${nid}-link`, type: 'path', attributes: {}, style: { fill: 'none', stroke: ink, strokeWidth: 15, strokeLinecap: 'round' }, pathData: [
                                            { type: 'M', points: [{ x: lx - 35, y: ly + 35 }] }, { type: 'L', points: [{ x: lx - 35, y: ly - 10 }] }, { type: 'Q', points: [{ x: lx - 35, y: ly - 40 }, { x: lx, y: ly - 40 }] }, { type: 'Q', points: [{ x: lx + 35, y: ly - 40 }, { x: lx + 35, y: ly - 10 }] }, { type: 'L', points: [{ x: lx + 35, y: ly + 35 }] }
                                        ], isVisible: true, isLocked: false, transform: ""
                                    });
                                    break;
                                case 13: // Molecular (Logo 14)
                                    const mpts = [{ x: -28, y: -28 }, { x: 28, y: -28 }, { x: 28, y: 28 }, { x: -28, y: 28 }];
                                    mpts.forEach((pt, idx) => {
                                        nodes.push({ id: `${nid}-node-${idx}`, type: 'circle', attributes: { cx: lx + pt.x, cy: ly + pt.y, r: 12 }, style: { fill: ink }, isVisible: true, isLocked: false, transform: "" });
                                        const next = mpts[(idx + 1) % 4];
                                        nodes.push({ id: `${nid}-conn-${idx}`, type: 'path', attributes: {}, style: { fill: 'none', stroke: ink, strokeWidth: 6 }, pathData: [{ type: 'M', points: [{ x: lx + pt.x, y: ly + pt.y }] }, { type: 'Q', points: [{ x: lx, y: ly }, { x: lx + next.x, y: ly + next.y }] }], isVisible: true, isLocked: false, transform: "" });
                                    });
                                    break;
                                case 14: // Compass Star (Logo 15)
                                    nodes.push({
                                        id: `${nid}-star`, type: 'path', attributes: {}, style: { fill: ink }, pathData: [
                                            { type: 'M', points: [{ x: lx, y: ly - 55 }] }, { type: 'Q', points: [{ x: lx + 12, y: ly - 12 }, { x: lx + 55, y: ly }] }, { type: 'Q', points: [{ x: lx + 12, y: ly + 12 }, { x: lx, y: ly + 55 }] }, { type: 'Q', points: [{ x: lx - 12, y: ly + 12 }, { x: lx - 55, y: ly }] }, { type: 'Q', points: [{ x: lx - 12, y: ly - 12 }, { x: lx, y: ly - 55 }] }, { type: 'Z', points: [] }
                                        ], isVisible: true, isLocked: false, transform: ""
                                    });
                                    break;
                                case 15: // Droplets (Logo 16)
                                    [0, 180].forEach(a => {
                                        const rad = a * Math.PI / 180;
                                        nodes.push({
                                            id: `${nid}-drop-${a}`, type: 'path', attributes: {}, style: { fill: ink }, pathData: [
                                                { type: 'M', points: [{ x: lx, y: ly }] }, { type: 'Q', points: [{ x: lx + Math.cos(rad - 0.5) * 60, y: ly + Math.sin(rad - 0.5) * 60 }, { x: lx + Math.cos(rad) * 70, y: ly + Math.sin(rad) * 70 }] }, { type: 'Q', points: [{ x: lx + Math.cos(rad + 0.5) * 60, y: ly + Math.sin(rad + 0.5) * 60 }, { x: lx, y: ly }] }, { type: 'Z', points: [] }
                                            ], isVisible: true, isLocked: false, transform: ""
                                        });
                                    });
                                    break;
                                case 16: // Radiant Perspective (Logo 17)
                                    for (let j = 0; j < 12; j++) {
                                        const rad = (j * 30) * Math.PI / 180;
                                        nodes.push({ id: `${nid}-ray-${j}`, type: 'path', attributes: {}, style: { fill: 'none', stroke: ink, strokeWidth: 4, strokeLinecap: 'round' }, pathData: [{ type: 'M', points: [{ x: lx, y: ly }] }, { type: 'L', points: [{ x: lx + Math.cos(rad) * 55, y: ly + Math.sin(rad) * 55 }] }], isVisible: true, isLocked: false, transform: "" });
                                    }
                                    break;
                                case 17: // Fisheye Grid (Logo 18)
                                    nodes.push({ id: `${nid}-box`, type: 'rect', attributes: { x: lx - 45, y: ly - 45, width: 90, height: 90, rx: 12 }, style: { fill: ink }, isVisible: true, isLocked: false, transform: "" });
                                    for (let j = -3; j <= 3; j++) {
                                        const off = j * 12, cv = 15, fact = off / 45;
                                        nodes.push({ id: `${nid}-gv-${j}`, type: 'path', attributes: {}, style: { fill: 'none', stroke: '#ffffff', strokeWidth: 2 }, pathData: [{ type: 'M', points: [{ x: lx + off, y: ly - 38 }] }, { type: 'Q', points: [{ x: lx + off + cv * fact, y: ly }, { x: lx + off, y: ly + 38 }] }], isVisible: true, isLocked: false, transform: "" });
                                        nodes.push({ id: `${nid}-gh-${j}`, type: 'path', attributes: {}, style: { fill: 'none', stroke: '#ffffff', strokeWidth: 2 }, pathData: [{ type: 'M', points: [{ x: lx - 38, y: ly + off }] }, { type: 'Q', points: [{ x: lx, y: ly + off + cv * fact }, { x: lx + 38, y: ly + off }] }], isVisible: true, isLocked: false, transform: "" });
                                    }
                                    break;
                            }

                            addLogo(i, nodes);
                        }

                        s.importProject(JSON.stringify({
                            version: "1.0",
                            nodes: newNodes,
                            rootIds: newRootIds,
                            viewBox: { x: 0, y: 0, width: 2600, height: 2000, zoom: 0.4 }
                        }));
                        setTimeout(() => s.setSelection([]), 100);
                    }
                },
                {
                    label: 'Generar Halftone Gráfico',
                    icon: <Cpu size={14} />,
                    action: (s) => {
                        const newNodes: any = {};
                        const rootId = `halftone-${crypto.randomUUID().slice(0, 8)}`;
                        const childIds: string[] = [];
                        const cx = 500, cy = 500;
                        const gridSize = 12;

                        for (let x = -10; x <= 10; x++) {
                            for (let y = -10; y <= 10; y++) {
                                const px = cx + x * gridSize;
                                const py = cy + y * gridSize;
                                const dist = Math.sqrt((px - cx) ** 2 + (py - cy) ** 2);
                                // Gradiente de radio basado en la distancia al centro
                                const r = Math.max(0, (1 - dist / 150) * 6);
                                if (r < 0.5) continue;

                                const id = `h-${crypto.randomUUID().slice(0, 8)}`;
                                newNodes[id] = {
                                    id, type: 'circle', parentId: rootId, childIds: [],
                                    attributes: { cx: px, cy: py, r },
                                    style: { fill: '#1a1a1b' }, isVisible: true, isLocked: false, transform: ""
                                };
                                childIds.push(id);
                            }
                        }

                        newNodes[rootId] = {
                            id: rootId, type: 'group', parentId: null, childIds,
                            attributes: {}, style: {}, isVisible: true, isLocked: false, transform: ""
                        };

                        s.importProject(JSON.stringify({
                            version: "1.0",
                            nodes: { ...s.nodes, ...newNodes },
                            rootIds: [...s.rootIds, rootId],
                            viewBox: s.viewBox
                        }));
                    }
                },
            ]
        },
        {
            id: 'ayuda',
            label: 'Ayuda',
            options: [
                { label: 'Atajos de Teclado', shortcut: 'F1', action: () => alert('Atajos: V, N, B, R, E, K, S, X, T, F, I, W, M, Delete, Home, End, Ctrl+D/C/V/X/Z/Y/G/U/O/S/E/N/I') },
                { label: 'Acerca de Studio PRO', action: () => alert('Logo Creator Studio PRO\nVersión 1.0 Alquimia Digital\nPor CreativeCR.es') },
            ]
        }
    ];

    return (
        <div className="h-7 bg-studio-header border-b border-studio-line-subtle flex items-center px-2 z-[100] select-none">
            {menus.map(menu => (
                <div
                    key={menu.id}
                    className="relative"
                    onMouseEnter={() => {
                        if (activeMenu) {
                            setActiveMenu(menu.id);
                            setActiveSubmenu(null);
                        }
                    }}
                >
                    <button
                        className={`px-3 py-1 text-[10px] font-medium transition-colors rounded ${activeMenu === menu.id ? 'bg-primary text-white' : 'text-studio-muted hover:bg-studio-card-hover hover:text-studio-text'}`}
                        onClick={() => {
                            setActiveMenu(activeMenu === menu.id ? null : menu.id);
                            setActiveSubmenu(null);
                        }}
                    >
                        {menu.label}
                    </button>

                    {activeMenu === menu.id && (
                        <>
                            <div className="fixed inset-0 z-[-1]" onClick={() => { setActiveMenu(null); setActiveSubmenu(null); }} />
                            <div className="absolute top-full left-0 mt-0.5 w-64 bg-studio-surface border border-studio-line rounded-lg shadow-2xl p-1.5 flex flex-col backdrop-blur-3xl animate-in fade-in slide-in-from-top-1 duration-200">
                                {menu.options.map((opt, i) => (
                                    <div key={i} className="relative group/opt" onMouseEnter={() => opt.submenu ? setActiveSubmenu(i) : setActiveSubmenu(null)}>
                                        <button
                                            className="w-full flex items-center justify-between px-3 py-1.5 rounded-md text-[11px] text-studio-muted hover:bg-primary/20 hover:text-studio-text transition-all group"
                                            onClick={() => {
                                                if (opt.action) {
                                                    opt.action(store);
                                                    setActiveMenu(null);
                                                }
                                            }}
                                        >
                                            <div className="flex items-center gap-2.5">
                                                <span className="opacity-50 group-hover:opacity-100 group-hover:scale-110 transition-transform">{opt.icon || <div className="w-3.5" />}</span>
                                                <span>{opt.label}</span>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                {opt.shortcut && <span className="text-[9px] text-studio-faint font-mono tracking-tighter opacity-70 group-hover:text-studio-muted">{opt.shortcut}</span>}
                                                {opt.submenu && <span className="text-[10px] text-studio-faint">▶</span>}
                                            </div>
                                        </button>

                                        {activeSubmenu === i && opt.submenu && (
                                            <div className="absolute top-0 left-full ml-1 w-48 bg-studio-surface border border-studio-line rounded-lg shadow-2xl p-1.5 flex flex-col backdrop-blur-3xl">
                                                {opt.submenu.map((sub, j) => (
                                                    <button
                                                        key={j}
                                                        className="flex items-center gap-2.5 px-3 py-1.5 rounded-md text-[11px] text-studio-muted hover:bg-primary/20 hover:text-studio-text transition-all"
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            sub.action?.(store);
                                                            setActiveMenu(null);
                                                            setActiveSubmenu(null);
                                                        }}
                                                    >
                                                        <span className="opacity-50">{sub.icon || <div className="w-3" />}</span>
                                                        <span>{sub.label}</span>
                                                    </button>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </>
                    )}
                </div>
            ))}

            <div className="flex-1" />

            <div className="flex items-center gap-2 pr-4">
                <button
                    onClick={onOpenShapesModal}
                    className="flex items-center gap-1.5 px-2.5 py-1 bg-studio-card hover:bg-studio-card-hover text-studio-muted hover:text-studio-text rounded-md text-[11px] font-medium border border-studio-line-subtle transition-all"
                    title="Abrir Biblioteca de Formas Vectoriales (ext-shapes)"
                >
                    <Shapes size={13} className="text-cyan-400" />
                    <span>Formas</span>
                </button>

                <button
                    onClick={onOpenSvgSourceModal}
                    className="flex items-center gap-1.5 px-2.5 py-1 bg-studio-card hover:bg-studio-card-hover text-studio-muted hover:text-studio-text rounded-md text-[11px] font-medium border border-studio-line-subtle transition-all"
                    title="Editor de Código Fuente SVG"
                >
                    <Code2 size={13} className="text-primary" />
                    <span>Código SVG</span>
                </button>

                <button
                    onClick={onToggleSvgEditSuite}
                    className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-[11px] font-semibold transition-all border ${isSvgEditSuiteActive
                        ? 'bg-amber-500/20 border-amber-500/50 text-amber-300 shadow-md shadow-amber-500/10'
                        : 'bg-primary/20 border-primary/40 text-primary hover:bg-primary/30 hover:text-studio-text'
                        }`}
                    title="Alternar entre Logo Creator Studio PRO y la Suite SVG-Edit Completa"
                >
                    <MonitorPlay size={13} />
                    <span>{isSvgEditSuiteActive ? 'Volver a Logo Studio' : 'Modo Suite SVG-Edit'}</span>
                </button>

                <div className="h-4 w-[1px] bg-studio-card-hover mx-1" />

                <div className="flex items-center gap-2 opacity-50 hover:opacity-100 transition-opacity cursor-pointer" onClick={() => window.location.href = 'https://creativecr.es/recursos-gratuitos.html'}>
                    <span className="text-[9px] font-black text-white italic tracking-tighter uppercase px-2 py-0.5 bg-primary rounded border border-studio-line shadow-lg shadow-primary/20">CREATIVECR.ES</span>
                </div>
            </div>
        </div>
    );
};
