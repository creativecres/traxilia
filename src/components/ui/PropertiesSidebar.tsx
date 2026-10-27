import React, { useState, useEffect } from 'react';
import { svgBridge, type SelectedElementState, type PathState } from '../../core/svgEngine/svgCanvasBridge';
import { useDocumentStore } from '../../store/documentStore';
import { PrecisionNumericInput } from './PrecisionNumericInput';
import { PrecisionTextInput } from './PrecisionTextInput';
import { LayersTreePanel } from './LayersTreePanel';
import { GradientColorPicker } from './GradientColorPicker';
import {
  Settings, AlignLeft, AlignCenter, AlignRight,
  Maximize2, ArrowUp, ArrowDown, ChevronsUp, ChevronsDown,
  Group, Ungroup, Scissors, Sparkles, Layers, X,
  ChevronDown, ChevronRight, Lock, Unlock, Copy, Trash2,
  FlipHorizontal, FlipVertical, Spline,
  AlignStartVertical, AlignEndVertical, AlignVerticalJustifyCenter,
  AlignStartHorizontal, AlignEndHorizontal, AlignHorizontalJustifyCenter,
  AlignHorizontalDistributeCenter, AlignVerticalDistributeCenter,
  Target, Layout, Plus, Combine, SquareMinus, BoxSelect, Diff, SquareSplitHorizontal, Link2,
  FoldHorizontal, Waves, Slice, Eraser, Italic, Stamp, PanelRightClose, PanelRightOpen,
} from 'lucide-react';
import { LOGO_FONT_REGISTRY } from '../../core/typography/textEngine';

interface PropertiesSidebarProps {
  onClose?: () => void;
  initialMode?: 'properties' | 'layers' | 'brand';
}

export const PropertiesSidebar: React.FC<PropertiesSidebarProps> = ({ onClose, initialMode }) => {
  const [selectedState, setSelectedState] = useState<SelectedElementState | null>(svgBridge.currentSelectedState);
  const [selectedElements, setSelectedElements] = useState<Element[]>(svgBridge.selectedElements);
  const [isMulti, setIsMulti] = useState<boolean>(svgBridge.isMultiSelection());
  const [multiCount, setMultiCount] = useState<number>(svgBridge.getSelectedElementsCount());
  const [multiBBox, setMultiBBox] = useState<{ x: number; y: number; width: number; height: number } | null>(svgBridge.getMultiSelectionBBox());
  const [sidebarMode, setSidebarMode] = useState<'properties' | 'layers' | 'brand'>(initialMode || 'properties');
  const [collapsed, setCollapsed] = useState(false);
  const [lockAspectRatio, setLockAspectRatio] = useState(false);
  const [alignReference, setAlignReference] = useState<'selected' | 'page' | 'keyObject'>('selected');
  const [keyObjectId, setKeyObjectId] = useState<string | null>(svgBridge.getKeyObjectId());
  const [isPathEdit, setIsPathEdit] = useState<boolean>(svgBridge.isPathEditMode());
  const [pathState, setPathState] = useState<PathState>(svgBridge.getPathState());

  useEffect(() => {
    if (initialMode) {
      setSidebarMode(initialMode);
    }
  }, [initialMode]);

  // Accordion open/close state
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    node: true,
    multiAlign: true,
    singleAlign: true,
    geometry: true,
    transform: true,
    fill: true,
    stroke: true,
    typography: true,
    radius: true,
    path: true,
  });

  const toggleSection = (key: string) => {
    setOpenSections(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const syncState = () => {
    setSelectedState(svgBridge.currentSelectedState);
    const multi = svgBridge.isMultiSelection();
    setIsMulti(multi);
    setMultiCount(svgBridge.getSelectedElementsCount());
    setSelectedElements([...svgBridge.selectedElements]);

    const inEdit = svgBridge.isPathEditMode();
    setIsPathEdit(inEdit);
    if (inEdit) {
      setPathState(svgBridge.getPathState());
    }

    if (multi) {
      setMultiBBox(svgBridge.getMultiSelectionBBox());
      const curKey = svgBridge.getKeyObjectId();
      if (!curKey || !svgBridge.selectedElements.some(el => el && el.id === curKey)) {
        const fallback = svgBridge.selectedElements[0]?.id || null;
        svgBridge.setKeyObjectId(fallback);
        setKeyObjectId(fallback);
      } else {
        setKeyObjectId(curKey);
      }
    } else {
      setMultiBBox(null);
    }
  };

  useEffect(() => {
    syncState();

    const unsubscribe = svgBridge.subscribe((event: string) => {
      if (
        event === 'selected' ||
        event === 'changed' ||
        event === 'cleared' ||
        event === 'layers-tree-changed' ||
        event === 'path-edit-mode' ||
        event === 'path-state-changed' ||
        event === 'path-node-selected'
      ) {
        syncState();
        if (event === 'path-edit-mode' || event === 'path-state-changed') {
          setIsPathEdit(svgBridge.isPathEditMode());
          setPathState(svgBridge.getPathState());
          setSidebarMode('properties');
        }
        if (event === 'selected' && (svgBridge.currentSelectedState || svgBridge.isMultiSelection())) {
          setSidebarMode('properties');
        }
      }
    });
    return unsubscribe;
  }, []);

  const handleWidthChange = (val: number) => {
    if (lockAspectRatio && selectedState && selectedState.width > 0) {
      const ratio = selectedState.height / selectedState.width;
      svgBridge.setWidth(val);
      svgBridge.setHeight(Math.round(val * ratio));
    } else {
      svgBridge.setWidth(val);
    }
  };

  const handleHeightChange = (val: number) => {
    if (lockAspectRatio && selectedState && selectedState.height > 0) {
      const ratio = selectedState.width / selectedState.height;
      svgBridge.setHeight(val);
      svgBridge.setWidth(Math.round(val * ratio));
    } else {
      svgBridge.setHeight(val);
    }
  };

  return (
    <aside className={`${collapsed ? 'w-full min-[1024px]:w-12' : 'w-full min-[1024px]:w-80'} border-t min-[1024px]:border-t-0 min-[1024px]:border-l border-[var(--color-border-main)] flex flex-col select-none h-full max-h-full min-h-0 bg-[var(--color-bg-surface)] text-[var(--color-text-primary)] backdrop-blur-xl overflow-hidden shadow-2xl transition-colors duration-200`}>
      {/* Mobile Drag Handle */}
      <div
        className="min-[1024px]:hidden flex justify-center py-3 bg-[var(--color-bg-panel-header)] shrink-0 cursor-pointer touch-manipulation"
        onClick={onClose}
        title="Deslizar o tocar para cerrar"
      >
        <div className="w-12 h-1.5 bg-[var(--color-text-muted)] opacity-40 rounded-full" />
      </div>

      {/* Top Header: Mode Switcher & Close button */}
      <div className={`flex border-b border-[var(--color-border-subtle)] bg-[var(--color-bg-panel-header)] px-2 shrink-0 ${collapsed ? 'min-[1024px]:h-auto min-[1024px]:flex-col min-[1024px]:items-center min-[1024px]:gap-1 min-[1024px]:py-2' : 'h-10 items-center justify-between'}`}>
        <div className={`flex flex-1 ${collapsed ? 'min-[1024px]:flex-col min-[1024px]:items-center' : 'items-center'}`}>
          <button
            id="tab-properties-btn"
            onClick={() => { setCollapsed(false); setSidebarMode('properties'); }}
            className={`py-2.5 px-3 text-xs font-semibold flex items-center justify-center gap-1.5 transition-all border-b-2 cursor-pointer ${
              sidebarMode === 'properties'
                ? 'border-cyan-400 text-cyan-400 bg-[var(--color-bg-card)]'
                : 'border-transparent text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
            }`}
          >
            <Settings size={13} className={sidebarMode === 'properties' ? 'text-cyan-400' : 'text-[var(--color-text-muted)]'} />
            <span className={collapsed ? 'min-[1024px]:hidden' : ''}>Propiedades</span>
          </button>
          <button
            id="tab-layers-btn"
            onClick={() => { setCollapsed(false); setSidebarMode('layers'); }}
            className={`py-2.5 px-3 text-xs font-semibold flex items-center justify-center gap-1.5 transition-all border-b-2 cursor-pointer ${
              sidebarMode === 'layers'
                ? 'border-cyan-400 text-cyan-400 bg-[var(--color-bg-card)]'
                : 'border-transparent text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
            }`}
          >
            <Layers size={13} className={sidebarMode === 'layers' ? 'text-cyan-400' : 'text-[var(--color-text-muted)]'} />
            <span className={collapsed ? 'min-[1024px]:hidden' : ''}>Capas</span>
          </button>
          <button
            id="tab-brand-btn"
            onClick={() => { setCollapsed(false); setSidebarMode('brand'); }}
            className={`py-2.5 px-3 text-xs font-semibold flex items-center justify-center gap-1.5 transition-all border-b-2 cursor-pointer ${
              sidebarMode === 'brand'
                ? 'border-cyan-400 text-cyan-400 bg-[var(--color-bg-card)]'
                : 'border-transparent text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
            }`}
          >
            <Stamp size={13} className={sidebarMode === 'brand' ? 'text-cyan-400' : 'text-[var(--color-text-muted)]'} />
            <span className={collapsed ? 'min-[1024px]:hidden' : ''}>Marca</span>
          </button>
        </div>
        <button
          id="btn-dock-collapse"
          type="button"
          onClick={() => setCollapsed((open) => !open)}
          className="hidden min-[1024px]:flex p-1.5 rounded-lg text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-bg-card-hover)]"
          title={collapsed ? 'Abrir panel' : 'Contraer panel'}
        >
          {collapsed ? <PanelRightOpen size={15} /> : <PanelRightClose size={15} />}
        </button>

        {onClose && (
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-bg-card-hover)] transition-colors cursor-pointer"
            title="Cerrar Panel"
          >
            <X size={15} />
          </button>
        )}
      </div>

      {collapsed ? null : sidebarMode === 'layers' ? (
        <LayersTreePanel className="w-full flex-1 flex flex-col overflow-hidden" />
      ) : sidebarMode === 'brand' ? (
        <div id="dock-brand" className="flex flex-1 flex-col gap-2 overflow-y-auto p-3">
          <p className="text-xs text-[var(--color-text-secondary)]">El naranja, la tinta y el nombre de CreativeCR viven en el kit. Desde aquí se abre sin salir del dibujo.</p>
          <button type="button" id="btn-dock-brand-kit" onClick={() => window.dispatchEvent(new CustomEvent('open-brand-kit-modal'))} className="rounded-lg border border-[var(--color-border-main)] bg-[var(--color-bg-card)] px-3 py-2 text-left text-xs font-semibold">Abrir kit de marca</button>
          <button type="button" id="btn-dock-brand-proposal" onClick={() => window.dispatchEvent(new Event('open-brand-proposal'))} className="rounded-lg border border-[var(--color-border-main)] bg-[var(--color-bg-card)] px-3 py-2 text-left text-xs font-semibold">Proponer una marca</button>
        </div>
      ) : isPathEdit ? (
        /* ========================================================================= */
        /* PATH EDIT / NODE TOOL MODE VIEW (F4.2 Professional Vector UX)            */
        /* ========================================================================= */
        <div className="flex-1 min-h-0 overflow-y-auto p-3 flex flex-col gap-3 custom-scrollbar">
          {/* Path Edit Mode Top Banner */}
          <div className="flex items-center justify-between pb-2 border-b border-studio-line shrink-0">
            <div className="flex items-center gap-1.5">
              <span className="px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-300 font-mono text-[10px] uppercase font-bold border border-cyan-500/30 flex items-center gap-1">
                <Spline size={12} />
                <span>MODO NODOS</span>
              </span>
              <span className="text-[11px] text-studio-muted font-mono truncate max-w-[110px]" title={pathState.elementId || ''}>
                {pathState.elementId || 'path'}
              </span>
            </div>
            <button
              id="btn-exit-path-edit"
              onClick={() => svgBridge.exitPathEditMode()}
              className="px-2.5 py-1 rounded-lg bg-studio-card-hover hover:bg-studio-card-hover text-studio-muted hover:text-studio-text text-xs font-semibold flex items-center gap-1 transition-all cursor-pointer"
              title="Salir de edición de nodos (Escape)"
            >
              <X size={13} />
              <span>Salir</span>
            </button>
          </div>

          {/* NODE Section */}
          <AccordionItem
            title="NODE - Edición de Nodos Bézier"
            isOpen={openSections.node ?? true}
            onToggle={() => toggleSection('node')}
          >
            <div className="flex flex-col gap-3">
              {/* Contextual Path Actions */}
              <div className="flex flex-col gap-1.5">
                <span className="text-[9px] text-studio-muted uppercase font-bold tracking-wider">Acciones del Trazo</span>
                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    id="btn-path-add-node"
                    onClick={() => svgBridge.addPathNode()}
                    className="py-2 px-2 rounded-lg bg-studio-card hover:bg-studio-card-hover border border-studio-line text-[11px] text-studio-text hover:text-studio-text flex flex-col items-center justify-center gap-1 transition-all cursor-pointer"
                    title="Añadir nodo en el segmento seleccionado"
                  >
                    <Plus size={14} className="text-cyan-400" />
                    <span>Añadir Nodo</span>
                  </button>
                  <button
                    id="btn-path-open-close"
                    onClick={() => svgBridge.toggleOpenClosePath()}
                    className="py-2 px-2 rounded-lg bg-studio-card hover:bg-studio-card-hover border border-studio-line text-[11px] text-studio-text hover:text-studio-text flex flex-col items-center justify-center gap-1 transition-all cursor-pointer"
                    title={pathState.isClosed ? 'Abrir sub-trazado' : 'Cerrar sub-trazado'}
                  >
                    <Scissors size={14} className="text-amber-400" />
                    <span>{pathState.isClosed ? 'Abrir' : 'Cerrar'}</span>
                  </button>
                  <button
                    id="btn-path-reverse"
                    onClick={() => svgBridge.reversePath()}
                    className="py-2 px-2 rounded-lg bg-studio-card hover:bg-studio-card-hover border border-studio-line text-[11px] text-studio-text hover:text-studio-text flex flex-col items-center justify-center gap-1 transition-all cursor-pointer"
                    title="Invertir dirección del trazado Bézier"
                  >
                    <FlipHorizontal size={14} className="text-purple-400" />
                    <span>Invertir</span>
                  </button>
                </div>
                <button
                  id="btn-join-path"
                  type="button"
                  onClick={() => { void svgBridge.joinPaths(); }}
                  title="Unir los dos extremos seleccionados, o cerrar el único subpath abierto"
                  className="py-2 px-3 rounded-lg bg-studio-card hover:bg-studio-card-hover border border-studio-line text-xs font-semibold text-studio-text flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <Link2 size={14} />
                  <span>Unir extremos</span>
                </button>
                <button
                  id="btn-split-path"
                  type="button"
                  onClick={() => { void svgBridge.splitPath(); }}
                  title="Dividir en el nodo interior seleccionado. No inserta nodos ni corta el segmento"
                  className="py-2 px-3 rounded-lg bg-studio-card hover:bg-studio-card-hover border border-studio-line text-xs font-semibold text-studio-text flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <Scissors size={14} />
                  <span>Dividir en nodo</span>
                </button>
                <button
                  id="btn-simplify-path"
                  type="button"
                  onClick={() => { void svgBridge.reduceNodes(25); }}
                  title="Quita nodos según el tamaño del trazado y deja la curva más suave"
                  className="py-2 px-3 rounded-lg bg-studio-card hover:bg-studio-card-hover border border-studio-line text-xs font-semibold text-studio-text flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <FoldHorizontal size={14} />
                  <span>Reducir nodos</span>
                </button>
                <button
                  id="btn-smooth-path"
                  type="button"
                  onClick={() => { void svgBridge.smoothPath(); }}
                  title="Alinear manillas donde una cúbica entra y otra sale. No convierte líneas ni arcos"
                  className="py-2 px-3 rounded-lg bg-studio-card hover:bg-studio-card-hover border border-studio-line text-xs font-semibold text-studio-text flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <Waves size={14} />
                  <span>Suavizar trazado</span>
                </button>
                <button
                  id="btn-knife"
                  type="button"
                  onClick={() => { useDocumentStore.getState().setActiveTool('knife'); }}
                  title="Cortar con un segmento recto. Arrastra sobre el path. No es Dividir en nodo"
                  className="py-2 px-3 rounded-lg bg-studio-card hover:bg-studio-card-hover border border-studio-line text-xs font-semibold text-studio-text flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <Slice size={14} />
                  <span>Cuchillo</span>
                </button>
                <button
                  id="btn-eraser"
                  type="button"
                  onClick={() => { useDocumentStore.getState().setActiveTool('eraser'); }}
                  title="Borrar la zona del trazo. El borde no entra en el path. No es Diferencia"
                  className="py-2 px-3 rounded-lg bg-studio-card hover:bg-studio-card-hover border border-studio-line text-xs font-semibold text-studio-text flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <Eraser size={14} />
                  <span>Borrador</span>
                </button>
              </div>

              {/* Node Details */}
              {pathState.selectedPoints.length > 0 && pathState.currentNode ? (
                <div className="flex flex-col gap-3 pt-2 border-t border-studio-line-subtle">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-cyan-400 font-bold uppercase tracking-wider">
                      Nodo #{pathState.currentNode.index}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-cyan-500/10 text-[9px] font-mono text-cyan-300 border border-cyan-500/20 font-semibold">
                      {pathState.currentNode.type.toUpperCase()}
                    </span>
                  </div>

                  {/* Node Coordinates (X, Y) */}
                  <div className="grid grid-cols-2 gap-2">
                    <PrecisionNumericInput
                      id="input-node-x"
                      label="X"
                      value={pathState.currentNode.x}
                      onApply={(val) => svgBridge.setPathNodePosition(val, pathState.currentNode!.y)}
                      unit="px"
                    />
                    <PrecisionNumericInput
                      id="input-node-y"
                      label="Y"
                      value={pathState.currentNode.y}
                      onApply={(val) => svgBridge.setPathNodePosition(pathState.currentNode!.x, val)}
                      unit="px"
                    />
                  </div>

                  {/* Node Type Switcher (Corner / Smooth / Symmetric) */}
                  <div className="flex flex-col gap-1.5">
                    <span className="text-[9px] text-studio-muted uppercase font-bold tracking-wider">Tipo de Nodo</span>
                    <div className="grid grid-cols-3 gap-1 bg-studio-card p-1 rounded-xl border border-studio-line-subtle">
                      <button
                        id="btn-node-type-corner"
                        onClick={() => svgBridge.setNodeType('corner')}
                        className={`py-1.5 px-1 rounded-lg text-[10px] font-semibold flex items-center justify-center gap-1 transition-all cursor-pointer ${
                          pathState.currentNode.type === 'corner'
                            ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-400/40 shadow-sm'
                            : 'text-studio-muted hover:text-studio-text hover:bg-studio-card-hover border border-transparent'
                        }`}
                        title="Vértice / Esquina (Manillas independientes)"
                      >
                        <span>Corner</span>
                      </button>
                      <button
                        id="btn-node-type-smooth"
                        onClick={() => svgBridge.setNodeType('smooth')}
                        className={`py-1.5 px-1 rounded-lg text-[10px] font-semibold flex items-center justify-center gap-1 transition-all cursor-pointer ${
                          pathState.currentNode.type === 'smooth'
                            ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-400/40 shadow-sm'
                            : 'text-studio-muted hover:text-studio-text hover:bg-studio-card-hover border border-transparent'
                        }`}
                        title="Suave (Manillas alineadas 180°, longitudes independientes)"
                      >
                        <span>Smooth</span>
                      </button>
                      <button
                        id="btn-node-type-symmetric"
                        onClick={() => svgBridge.setNodeType('symmetric')}
                        className={`py-1.5 px-1 rounded-lg text-[10px] font-semibold flex items-center justify-center gap-1 transition-all cursor-pointer ${
                          pathState.currentNode.type === 'symmetric'
                            ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-400/40 shadow-sm'
                            : 'text-studio-muted hover:text-studio-text hover:bg-studio-card-hover border border-transparent'
                        }`}
                        title="Simétrico (Manillas alineadas y de igual longitud)"
                      >
                        <span>Symmetric</span>
                      </button>
                    </div>
                  </div>

                  {/* Bézier Handles Coordinates */}
                  {(pathState.currentNode.handleIn || pathState.currentNode.handleOut) && (
                    <div className="flex flex-col gap-2 pt-1">
                      <span className="text-[9px] text-studio-muted uppercase font-bold tracking-wider">Manillas Bézier</span>
                      {pathState.currentNode.handleIn && (
                        <div className="flex flex-col gap-1 bg-studio-card p-2 rounded-lg border border-studio-line-subtle">
                          <span className="text-[9px] text-pink-400 font-mono font-medium">Handle In (Entrada)</span>
                          <div className="grid grid-cols-2 gap-2">
                            <PrecisionNumericInput
                              id="input-handle-in-x"
                              label="In X"
                              value={pathState.currentNode.handleIn.x}
                              onApply={(val) => svgBridge.setHandlePosition('in', val, pathState.currentNode!.handleIn!.y)}
                              unit="px"
                            />
                            <PrecisionNumericInput
                              id="input-handle-in-y"
                              label="In Y"
                              value={pathState.currentNode.handleIn.y}
                              onApply={(val) => svgBridge.setHandlePosition('in', pathState.currentNode!.handleIn!.x, val)}
                              unit="px"
                            />
                          </div>
                        </div>
                      )}
                      {pathState.currentNode.handleOut && (
                        <div className="flex flex-col gap-1 bg-studio-card p-2 rounded-lg border border-studio-line-subtle">
                          <span className="text-[9px] text-pink-400 font-mono font-medium">Handle Out (Salida)</span>
                          <div className="grid grid-cols-2 gap-2">
                            <PrecisionNumericInput
                              id="input-handle-out-x"
                              label="Out X"
                              value={pathState.currentNode.handleOut.x}
                              onApply={(val) => svgBridge.setHandlePosition('out', val, pathState.currentNode!.handleOut!.y)}
                              unit="px"
                            />
                            <PrecisionNumericInput
                              id="input-handle-out-y"
                              label="Out Y"
                              value={pathState.currentNode.handleOut.y}
                              onApply={(val) => svgBridge.setHandlePosition('out', pathState.currentNode!.handleOut!.x, val)}
                              unit="px"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Delete Node Button */}
                  <button
                    id="btn-path-delete-node"
                    onClick={() => svgBridge.deletePathNode()}
                    className="mt-1 w-full py-2 px-3 rounded-lg bg-red-500/15 hover:bg-red-500/25 border border-red-500/30 text-red-300 text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-sm active:scale-95"
                    title="Eliminar nodo seleccionado (Delete / Backspace)"
                  >
                    <Trash2 size={13} />
                    <span>Eliminar Nodo</span>
                  </button>
                </div>
              ) : pathState.selectedPoints.length > 1 ? (
                <div className="flex flex-col gap-3 pt-2 border-t border-studio-line-subtle">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-purple-400 font-bold uppercase tracking-wider">
                      {pathState.selectedPoints.length} Nodos Seleccionados
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-1 bg-studio-card p-1 rounded-xl border border-studio-line-subtle">
                    <button
                      id="btn-node-type-corner"
                      onClick={() => svgBridge.setNodeType('corner')}
                      className="py-1 px-1 rounded-lg text-[10px] font-semibold text-studio-muted hover:text-studio-text hover:bg-studio-card-hover cursor-pointer"
                    >
                      Corner
                    </button>
                    <button
                      id="btn-node-type-smooth"
                      onClick={() => svgBridge.setNodeType('smooth')}
                      className="py-1 px-1 rounded-lg text-[10px] font-semibold text-studio-muted hover:text-studio-text hover:bg-studio-card-hover cursor-pointer"
                    >
                      Smooth
                    </button>
                    <button
                      id="btn-node-type-symmetric"
                      onClick={() => svgBridge.setNodeType('symmetric')}
                      className="py-1 px-1 rounded-lg text-[10px] font-semibold text-studio-muted hover:text-studio-text hover:bg-studio-card-hover cursor-pointer"
                    >
                      Symmetric
                    </button>
                  </div>
                  <button
                    id="btn-path-delete-node"
                    onClick={() => svgBridge.deletePathNode()}
                    className="w-full py-2 px-3 rounded-lg bg-red-500/15 hover:bg-red-500/25 border border-red-500/30 text-red-300 text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-sm active:scale-95"
                  >
                    <Trash2 size={13} />
                    <span>Eliminar Nodos Seleccionados</span>
                  </button>
                </div>
              ) : (
                <div className="p-3 rounded-xl bg-studio-card border border-studio-line-subtle text-center flex flex-col gap-1.5 text-studio-muted">
                  <span className="text-xs text-studio-muted font-medium">Ningún nodo seleccionado</span>
                  <span className="text-[10px] text-studio-faint leading-relaxed">
                    Haz clic en cualquier nodo o manipulador del trazado sobre el lienzo para editar sus propiedades o pulsa "Añadir Nodo".
                  </span>
                </div>
              )}
            </div>
          </AccordionItem>
        </div>
      ) : !selectedState && !isMulti ? (
        /* Empty Selection Placeholder */
        <div className="flex-1 flex flex-col items-center justify-center p-8 bg-studio-card m-4 rounded-2xl border border-studio-line-subtle border-dashed gap-3">
          <div className="w-12 h-12 rounded-full bg-studio-card flex items-center justify-center text-cyan-400/60">
            <Sparkles size={24} />
          </div>
          <p className="text-xs text-center text-studio-muted font-medium">Selecciona un elemento en el lienzo</p>
          <span className="text-[10px] text-studio-faint text-center leading-relaxed">
            Haz clic en cualquier vector, forma o texto para inspeccionar y ajustar sus propiedades con precisión.
          </span>
          <button
            onClick={() => setSidebarMode('layers')}
            className="mt-2 px-3 py-1.5 rounded-lg bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-400 text-xs font-medium flex items-center gap-1.5 transition-colors border border-cyan-500/30"
          >
            <Layers size={13} />
            <span>Ver Árbol de Capas</span>
          </button>
        </div>
      ) : isMulti ? (
        /* ========================================================================= */
        /* MULTI-SELECTION VIEW: Align, Distribute, Transform, Group (No Single Props)*/
        /* ========================================================================= */
        <div className="flex-1 min-h-0 overflow-y-auto p-3 flex flex-col gap-3 custom-scrollbar">
          {/* Multi-selection Header */}
          <div className="flex items-center justify-between pb-2.5 border-b border-studio-line shrink-0">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded bg-purple-500/20 text-purple-300 font-mono text-[10px] uppercase font-bold border border-purple-500/30">
                MULTISELECCIÓN
              </span>
              <span className="text-xs text-studio-muted font-medium">
                {multiCount} elementos
              </span>
            </div>

            <div className="flex items-center gap-1">
              <button
                onClick={() => svgBridge.groupSelection()}
                title="Agrupar Selección (Ctrl+G)"
                className="px-2.5 py-1 bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/40 rounded-lg text-cyan-300 text-xs font-semibold flex items-center gap-1.5 transition-all shadow"
              >
                <Group size={13} />
                <span>Agrupar</span>
              </button>
              <button
                onClick={() => svgBridge.deleteSelection()}
                title="Eliminar Selección (Delete)"
                className="p-1 hover:bg-red-500/20 rounded-lg text-studio-muted hover:text-red-400 transition-colors"
              >
                <Trash2 size={14} />
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-1.5 bg-studio-card border border-studio-line rounded-xl p-2.5">
            <span className="text-[10px] uppercase font-bold text-studio-muted">Geometría booleana</span>
            <button
              id="btn-boolean-union"
              type="button"
              disabled={multiCount !== 2}
              onClick={() => { void svgBridge.applyBoolean('union'); }}
              title="Unión de los dos objetos seleccionados"
              className="py-1.5 px-3 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/40 text-xs font-semibold text-cyan-300 flex items-center justify-center gap-2 transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <Combine size={14} />
              <span>Unión</span>
            </button>
            <button
              id="btn-boolean-subtract"
              type="button"
              disabled={multiCount !== 2}
              onClick={() => { void svgBridge.applyBoolean('subtract'); }}
              title="Diferencia: el objeto de delante menos el de atrás"
              className="py-1.5 px-3 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/40 text-xs font-semibold text-cyan-300 flex items-center justify-center gap-2 transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <SquareMinus size={14} />
              <span>Diferencia</span>
            </button>
            <button
              id="btn-boolean-intersect"
              type="button"
              disabled={multiCount !== 2}
              onClick={() => { void svgBridge.applyBoolean('intersect'); }}
              title="Intersección de los dos objetos. El de delante aporta el estilo"
              className="py-1.5 px-3 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/40 text-xs font-semibold text-cyan-300 flex items-center justify-center gap-2 transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <BoxSelect size={14} />
              <span>Intersección</span>
            </button>
            <button
              id="btn-boolean-exclude"
              type="button"
              disabled={multiCount !== 2}
              onClick={() => { void svgBridge.applyBoolean('exclude'); }}
              title="Exclusión: lo que está en uno de los dos objetos, no en ambos"
              className="py-1.5 px-3 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/40 text-xs font-semibold text-cyan-300 flex items-center justify-center gap-2 transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <Diff size={14} />
              <span>Exclusión</span>
            </button>
            <button
              id="btn-boolean-divide"
              type="button"
              disabled={multiCount !== 2}
              onClick={() => { void svgBridge.applyBoolean('divide'); }}
              title="Dividir el solape en piezas editables"
              className="py-1.5 px-3 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/40 text-xs font-semibold text-cyan-300 flex items-center justify-center gap-2 transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <SquareSplitHorizontal size={14} />
              <span>Dividir</span>
            </button>
            <button
              id="btn-compound-path"
              type="button"
              disabled={multiCount < 2}
              onClick={() => { void svgBridge.compoundPath(); }}
              title="Trazado compuesto: varios subpaths en un solo objeto. El de delante aporta estilo y fill-rule"
              className="py-1.5 px-3 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/40 text-xs font-semibold text-cyan-300 flex items-center justify-center gap-2 transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <Spline size={14} />
              <span>Trazado compuesto</span>
            </button>
            <button
              id="btn-join-paths"
              type="button"
              disabled={multiCount !== 2}
              onClick={() => { void svgBridge.joinPaths(); }}
              title="Unir extremos: el final del path de atrás con el inicio del de delante. El de delante aporta el estilo"
              className="py-1.5 px-3 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/40 text-xs font-semibold text-cyan-300 flex items-center justify-center gap-2 transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <Link2 size={14} />
              <span>Unir extremos</span>
            </button>
          </div>

          {/* Accordion 1: Alignment & Distribution */}
          <AccordionItem
            title="Alineación y Distribución"
            isOpen={openSections.multiAlign}
            onToggle={() => toggleSection('multiAlign')}
          >
            <div className="flex flex-col gap-3">
              {/* Reference Selector */}
              <div className="flex flex-col gap-1.5">
                <span className="text-[10px] uppercase font-bold text-studio-muted">Referencia</span>
                <div className="grid grid-cols-3 gap-1 bg-studio-card p-1 rounded-xl border border-studio-line-subtle text-[11px]">
                  <button
                    id="btn-ref-selected"
                    onClick={() => setAlignReference('selected')}
                    className={`py-1 px-1.5 rounded-lg font-medium flex items-center justify-center gap-1 transition-all cursor-pointer ${
                      alignReference === 'selected'
                        ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-400/40 shadow-sm'
                        : 'text-studio-muted hover:text-studio-text hover:bg-studio-card-hover border border-transparent'
                    }`}
                    title="Alinear con relación a los límites de la selección"
                  >
                    <Maximize2 size={11} />
                    <span>Selección</span>
                  </button>
                  <button
                    id="btn-ref-page"
                    onClick={() => setAlignReference('page')}
                    className={`py-1 px-1.5 rounded-lg font-medium flex items-center justify-center gap-1 transition-all cursor-pointer ${
                      alignReference === 'page'
                        ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-400/40 shadow-sm'
                        : 'text-studio-muted hover:text-studio-text hover:bg-studio-card-hover border border-transparent'
                    }`}
                    title="Alinear con relación a las dimensiones del lienzo"
                  >
                    <Layout size={11} />
                    <span>Lienzo</span>
                  </button>
                  <button
                    id="btn-ref-key"
                    onClick={() => setAlignReference('keyObject')}
                    className={`py-1 px-1.5 rounded-lg font-medium flex items-center justify-center gap-1 transition-all cursor-pointer ${
                      alignReference === 'keyObject'
                        ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-400/40 shadow-sm'
                        : 'text-studio-muted hover:text-studio-text hover:bg-studio-card-hover border border-transparent'
                    }`}
                    title="Alinear respecto a un objeto clave que permanece fijo"
                  >
                    <Target size={11} />
                    <span>Objeto Clave</span>
                  </button>
                </div>
              </div>

              {/* Key Object Selector Dropdown when keyObject is active */}
              {alignReference === 'keyObject' && (
                <div className="flex items-center justify-between gap-2 bg-studio-card p-2 rounded-xl border border-cyan-500/20">
                  <span className="text-[10px] text-studio-muted uppercase font-bold flex items-center gap-1 shrink-0">
                    <Target size={12} className="text-cyan-400" />
                    <span>Fijo:</span>
                  </span>
                  <select
                    id="select-key-object"
                    value={keyObjectId || (selectedElements[0]?.id ?? '')}
                    onChange={(e) => {
                      setKeyObjectId(e.target.value);
                      svgBridge.setKeyObjectId(e.target.value);
                    }}
                    className="w-full bg-studio-input border border-studio-line rounded-lg px-2 py-1 text-xs text-cyan-300 focus:outline-none focus:border-cyan-400 truncate cursor-pointer"
                  >
                    {selectedElements.map((el) => (
                      <option key={el.id} value={el.id}>
                        {el.tagName} #{el.id}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Align Buttons Grid */}
              <div className="flex flex-col gap-1.5">
                <span className="text-[10px] uppercase font-bold text-studio-muted">Alinear Objetos</span>
                <div className="grid grid-cols-6 gap-1 bg-studio-card p-1 rounded-xl border border-studio-line-subtle">
                  <button
                    id="btn-multi-align-left"
                    onClick={() => svgBridge.align('left', alignReference, keyObjectId || undefined)}
                    title="Alinear a la izquierda"
                    className="p-2 hover:bg-studio-card-hover rounded flex items-center justify-center text-studio-muted hover:text-studio-text transition-colors cursor-pointer"
                  >
                    <AlignStartVertical size={14} />
                  </button>
                  <button
                    id="btn-multi-align-center"
                    onClick={() => svgBridge.align('center', alignReference, keyObjectId || undefined)}
                    title="Centrar horizontalmente"
                    className="p-2 hover:bg-studio-card-hover rounded flex items-center justify-center text-studio-muted hover:text-studio-text transition-colors cursor-pointer"
                  >
                    <AlignVerticalJustifyCenter size={14} />
                  </button>
                  <button
                    id="btn-multi-align-right"
                    onClick={() => svgBridge.align('right', alignReference, keyObjectId || undefined)}
                    title="Alinear a la derecha"
                    className="p-2 hover:bg-studio-card-hover rounded flex items-center justify-center text-studio-muted hover:text-studio-text transition-colors cursor-pointer"
                  >
                    <AlignEndVertical size={14} />
                  </button>
                  <button
                    id="btn-multi-align-top"
                    onClick={() => svgBridge.align('top', alignReference, keyObjectId || undefined)}
                    title="Alinear arriba"
                    className="p-2 hover:bg-studio-card-hover rounded flex items-center justify-center text-studio-muted hover:text-studio-text transition-colors cursor-pointer"
                  >
                    <AlignStartHorizontal size={14} />
                  </button>
                  <button
                    id="btn-multi-align-middle"
                    onClick={() => svgBridge.align('middle', alignReference, keyObjectId || undefined)}
                    title="Centrar verticalmente"
                    className="p-2 hover:bg-studio-card-hover rounded flex items-center justify-center text-studio-muted hover:text-studio-text transition-colors cursor-pointer"
                  >
                    <AlignHorizontalJustifyCenter size={14} />
                  </button>
                  <button
                    id="btn-multi-align-bottom"
                    onClick={() => svgBridge.align('bottom', alignReference, keyObjectId || undefined)}
                    title="Alinear abajo"
                    className="p-2 hover:bg-studio-card-hover rounded flex items-center justify-center text-studio-muted hover:text-studio-text transition-colors cursor-pointer"
                  >
                    <AlignEndHorizontal size={14} />
                  </button>
                </div>
              </div>

              {/* Distribution Grid */}
              <div className="flex flex-col gap-1.5">
                <span className="text-[10px] uppercase font-bold text-studio-muted">Distribuir Espacios</span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    id="btn-distribute-h"
                    onClick={() => svgBridge.distribute('h')}
                    className="py-1.5 px-3 bg-studio-card hover:bg-studio-card-hover border border-studio-line rounded-lg text-xs text-studio-muted hover:text-studio-text flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                    title="Distribuir horizontalmente con espaciado uniforme"
                  >
                    <AlignHorizontalDistributeCenter size={14} className="text-cyan-400" />
                    <span>Horizontal</span>
                  </button>
                  <button
                    id="btn-distribute-v"
                    onClick={() => svgBridge.distribute('v')}
                    className="py-1.5 px-3 bg-studio-card hover:bg-studio-card-hover border border-studio-line rounded-lg text-xs text-studio-muted hover:text-studio-text flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                    title="Distribuir verticalmente con espaciado uniforme"
                  >
                    <AlignVerticalDistributeCenter size={14} className="text-cyan-400" />
                    <span>Vertical</span>
                  </button>
                </div>
              </div>

              {/* Convert Primitives in Selection to Curves */}
              {selectedElements.some((el) => el && ['rect', 'circle', 'ellipse', 'line', 'polygon', 'polyline'].includes(el.tagName?.toLowerCase())) && (
                <div className="pt-2 border-t border-studio-line-subtle flex flex-col gap-1.5">
                  <span className="text-[10px] uppercase font-bold text-studio-muted">Figuras Primitivas en Selección</span>
                  <button
                    id="btn-multi-convert-to-path"
                    onClick={() => svgBridge.convertSelectionToPath()}
                    className="py-1.5 px-3 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/40 text-xs font-semibold text-cyan-300 flex items-center justify-center gap-2 transition-all shadow cursor-pointer"
                    title="Convertir todas las figuras básicas seleccionadas a trazados Bézier editables"
                  >
                    <Spline size={14} />
                    <span>Convertir Selección a Curvas</span>
                  </button>
                </div>
              )}
            </div>
          </AccordionItem>

          {/* Accordion 2: Combined Geometry */}
          {multiBBox && (
            <AccordionItem
              title="Geometría Combinada"
              isOpen={openSections.geometry}
              onToggle={() => toggleSection('geometry')}
            >
              <div className="grid grid-cols-2 gap-2">
                <div className="bg-studio-card p-2 rounded-lg border border-studio-line-subtle flex flex-col">
                  <span className="text-[9px] text-studio-muted uppercase font-bold">X Mínimo</span>
                  <span className="text-xs font-mono text-cyan-300">{multiBBox.x} px</span>
                </div>
                <div className="bg-studio-card p-2 rounded-lg border border-studio-line-subtle flex flex-col">
                  <span className="text-[9px] text-studio-muted uppercase font-bold">Y Mínimo</span>
                  <span className="text-xs font-mono text-cyan-300">{multiBBox.y} px</span>
                </div>
                <div className="bg-studio-card p-2 rounded-lg border border-studio-line-subtle flex flex-col">
                  <span className="text-[9px] text-studio-muted uppercase font-bold">Ancho Total</span>
                  <span className="text-xs font-mono text-cyan-300">{multiBBox.width} px</span>
                </div>
                <div className="bg-studio-card p-2 rounded-lg border border-studio-line-subtle flex flex-col">
                  <span className="text-[9px] text-studio-muted uppercase font-bold">Alto Total</span>
                  <span className="text-xs font-mono text-cyan-300">{multiBBox.height} px</span>
                </div>
              </div>
            </AccordionItem>
          )}

          {/* Accordion 3: Transform & Flip */}
          <AccordionItem
            title="Transformación Grupal"
            isOpen={openSections.transform}
            onToggle={() => toggleSection('transform')}
          >
            <div className="flex flex-col gap-3">
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => svgBridge.flipHorizontal()}
                  className="py-2 px-3 rounded-lg bg-studio-card hover:bg-studio-card-hover border border-studio-line text-xs text-studio-muted hover:text-studio-text flex items-center justify-center gap-1.5 transition-all"
                >
                  <FlipHorizontal size={14} className="text-cyan-400" />
                  <span>Voltear H</span>
                </button>
                <button
                  onClick={() => svgBridge.flipVertical()}
                  className="py-2 px-3 rounded-lg bg-studio-card hover:bg-studio-card-hover border border-studio-line text-xs text-studio-muted hover:text-studio-text flex items-center justify-center gap-1.5 transition-all"
                >
                  <FlipVertical size={14} className="text-cyan-400" />
                  <span>Voltear V</span>
                </button>
              </div>

              <div className="flex flex-col gap-1.5">
                <span className="text-[10px] text-studio-muted uppercase font-bold">Opacidad Colectiva</span>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  defaultValue="1"
                  onChange={(e) => svgBridge.setOpacity(parseFloat(e.target.value) || 0)}
                  className="w-full h-1 bg-studio-card-hover rounded-lg appearance-none cursor-pointer accent-cyan-400"
                />
              </div>
            </div>
          </AccordionItem>
        </div>
      ) : selectedState ? (
        /* ========================================================================= */
        /* SINGLE ELEMENT VIEW: Vertical Accordions (Geometry, Transform, Appearance,*/
        /* Contextual Typography / Corner Radius / Path Tools)                        */
        /* ========================================================================= */
        <div className="flex-1 min-h-0 overflow-y-auto p-3 flex flex-col gap-3 custom-scrollbar">
          {/* Element Header */}
          <div className="flex items-center justify-between pb-2 border-b border-studio-line shrink-0">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-400 font-mono text-[10px] uppercase font-bold border border-cyan-500/30">
                {selectedState.tagName}
              </span>
              <span className="text-[11px] font-mono text-studio-muted truncate max-w-[120px]" title={selectedState.id}>
                #{selectedState.id}
              </span>
            </div>

            <div className="flex items-center gap-1">
              <button
                onClick={() => svgBridge.duplicateSelection()}
                title="Duplicar (Ctrl+D)"
                className="p-1.5 hover:bg-studio-card-hover rounded text-studio-muted hover:text-studio-text transition-colors"
              >
                <Copy size={13} />
              </button>
              <button
                onClick={() => svgBridge.groupSelection()}
                title="Agrupar (Ctrl+G)"
                className="p-1.5 hover:bg-studio-card-hover rounded text-studio-muted hover:text-studio-text transition-colors"
              >
                <Group size={13} />
              </button>
              <button
                onClick={() => svgBridge.ungroupSelection()}
                title="Desagrupar (Ctrl+Shift+G)"
                className="p-1.5 hover:bg-studio-card-hover rounded text-studio-muted hover:text-studio-text transition-colors"
              >
                <Ungroup size={13} />
              </button>
              <button
                onClick={() => svgBridge.deleteSelection()}
                title="Eliminar (Delete)"
                className="p-1.5 hover:bg-red-500/20 rounded text-studio-muted hover:text-red-400 transition-colors"
              >
                <Trash2 size={13} />
              </button>
            </div>
          </div>

          {/* Contextual Action: Convert Primitive to Curves (Path) */}
          {['rect', 'circle', 'ellipse', 'line', 'polygon', 'polyline'].includes(selectedState.tagName.toLowerCase()) && (
            <div className="bg-gradient-to-r from-cyan-500/15 via-blue-500/10 to-transparent border border-cyan-500/30 p-2.5 rounded-xl flex items-center justify-between gap-2 shadow-sm shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-7 h-7 rounded-lg bg-cyan-500/20 flex items-center justify-center text-cyan-300 shrink-0">
                  <Spline size={14} />
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="text-xs font-semibold text-studio-text leading-tight truncate">Figura Básica ({selectedState.tagName})</span>
                  <span className="text-[10px] text-studio-muted truncate">Convertible a nodos editables</span>
                </div>
              </div>
              <button
                id="btn-convert-to-path"
                onClick={() => svgBridge.convertToPath()}
                className="px-2.5 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-black text-xs font-bold transition-all shadow flex items-center gap-1.5 shrink-0 cursor-pointer"
                title="Convertir esta figura a trazado Bézier independiente"
              >
                <span>A Curvas</span>
              </button>
            </div>
          )}

          {/* ACCORDION: Alineación al Lienzo (Single Element Alignment) */}
          <AccordionItem
            title="Alineación al Lienzo"
            isOpen={openSections.singleAlign}
            onToggle={() => toggleSection('singleAlign')}
          >
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between text-[10px] text-studio-muted">
                <span className="uppercase font-bold">Referencia:</span>
                <span className="text-cyan-400 font-medium flex items-center gap-1">
                  <Layout size={11} />
                  <span>Lienzo / Documento</span>
                </span>
              </div>
              <div className="grid grid-cols-6 gap-1 bg-studio-card p-1 rounded-xl border border-studio-line-subtle">
                <button
                  id="btn-single-align-left"
                  onClick={() => svgBridge.align('left', 'page')}
                  title="Alinear al borde izquierdo del lienzo"
                  className="p-2 hover:bg-studio-card-hover rounded flex items-center justify-center text-studio-muted hover:text-studio-text transition-colors cursor-pointer"
                >
                  <AlignStartVertical size={14} />
                </button>
                <button
                  id="btn-single-align-center"
                  onClick={() => svgBridge.align('center', 'page')}
                  title="Centrar horizontalmente en el lienzo"
                  className="p-2 hover:bg-studio-card-hover rounded flex items-center justify-center text-studio-muted hover:text-studio-text transition-colors cursor-pointer"
                >
                  <AlignVerticalJustifyCenter size={14} />
                </button>
                <button
                  id="btn-single-align-right"
                  onClick={() => svgBridge.align('right', 'page')}
                  title="Alinear al borde derecho del lienzo"
                  className="p-2 hover:bg-studio-card-hover rounded flex items-center justify-center text-studio-muted hover:text-studio-text transition-colors cursor-pointer"
                >
                  <AlignEndVertical size={14} />
                </button>
                <button
                  id="btn-single-align-top"
                  onClick={() => svgBridge.align('top', 'page')}
                  title="Alinear al borde superior del lienzo"
                  className="p-2 hover:bg-studio-card-hover rounded flex items-center justify-center text-studio-muted hover:text-studio-text transition-colors cursor-pointer"
                >
                  <AlignStartHorizontal size={14} />
                </button>
                <button
                  id="btn-single-align-middle"
                  onClick={() => svgBridge.align('middle', 'page')}
                  title="Centrar verticalmente en el lienzo"
                  className="p-2 hover:bg-studio-card-hover rounded flex items-center justify-center text-studio-muted hover:text-studio-text transition-colors cursor-pointer"
                >
                  <AlignHorizontalJustifyCenter size={14} />
                </button>
                <button
                  id="btn-single-align-bottom"
                  onClick={() => svgBridge.align('bottom', 'page')}
                  title="Alinear al borde inferior del lienzo"
                  className="p-2 hover:bg-studio-card-hover rounded flex items-center justify-center text-studio-muted hover:text-studio-text transition-colors cursor-pointer"
                >
                  <AlignEndHorizontal size={14} />
                </button>
              </div>
            </div>
          </AccordionItem>

          {/* ACCORDION 1: Geometría Precisa */}
          <AccordionItem
            title="Geometría"
            isOpen={openSections.geometry}
            onToggle={() => toggleSection('geometry')}
          >
            <div className="flex flex-col gap-3">
              <div className="grid grid-cols-2 gap-2">
                <PrecisionNumericInput
                  id="input-prop-x"
                  label="X"
                  value={selectedState.x}
                  onApply={(val) => svgBridge.setX(val)}
                  unit="px"
                />
                <PrecisionNumericInput
                  id="input-prop-y"
                  label="Y"
                  value={selectedState.y}
                  onApply={(val) => svgBridge.setY(val)}
                  unit="px"
                />
                <PrecisionNumericInput
                  id="input-prop-w"
                  label="W"
                  value={selectedState.width}
                  min={1}
                  onApply={handleWidthChange}
                  unit="px"
                />
                <PrecisionNumericInput
                  id="input-prop-h"
                  label="H"
                  value={selectedState.height}
                  min={1}
                  onApply={handleHeightChange}
                  unit="px"
                />
              </div>

              <div className="flex items-center justify-between pt-1">
                <button
                  onClick={() => setLockAspectRatio(!lockAspectRatio)}
                  className={`text-[10px] px-2 py-1 rounded flex items-center gap-1.5 transition-colors ${
                    lockAspectRatio
                      ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-400/40'
                      : 'bg-studio-card text-studio-muted hover:text-studio-text border border-studio-line-subtle'
                  }`}
                >
                  {lockAspectRatio ? <Lock size={11} /> : <Unlock size={11} />}
                  <span>Bloquear Proporción W:H</span>
                </button>
              </div>

              {/* Quick Artboard Alignment */}
              <div className="flex flex-col gap-1.5 pt-1 border-t border-studio-line-subtle">
                <span className="text-[9px] uppercase font-bold text-studio-muted">Alinear al Lienzo</span>
                <div className="grid grid-cols-6 gap-1 bg-studio-card p-1 rounded-xl border border-studio-line-subtle">
                  <button onClick={() => svgBridge.align('left', 'page')} title="Alinear a la izquierda del lienzo" className="p-1.5 hover:bg-studio-card-hover rounded flex items-center justify-center text-studio-muted hover:text-studio-text transition-colors"><AlignLeft size={13} /></button>
                  <button onClick={() => svgBridge.align('center', 'page')} title="Centrar horizontalmente en lienzo" className="p-1.5 hover:bg-studio-card-hover rounded flex items-center justify-center text-studio-muted hover:text-studio-text transition-colors"><AlignCenter size={13} /></button>
                  <button onClick={() => svgBridge.align('right', 'page')} title="Alinear a la derecha del lienzo" className="p-1.5 hover:bg-studio-card-hover rounded flex items-center justify-center text-studio-muted hover:text-studio-text transition-colors"><AlignRight size={13} /></button>
                  <button onClick={() => svgBridge.align('top', 'page')} title="Alinear arriba del lienzo" className="p-1.5 hover:bg-studio-card-hover rounded flex items-center justify-center text-studio-muted hover:text-studio-text transition-colors"><ArrowUp size={13} /></button>
                  <button onClick={() => svgBridge.align('middle', 'page')} title="Centrar verticalmente en lienzo" className="p-1.5 hover:bg-studio-card-hover rounded flex items-center justify-center text-studio-muted hover:text-studio-text transition-colors"><Maximize2 size={13} /></button>
                  <button onClick={() => svgBridge.align('bottom', 'page')} title="Alinear abajo del lienzo" className="p-1.5 hover:bg-studio-card-hover rounded flex items-center justify-center text-studio-muted hover:text-studio-text transition-colors"><ArrowDown size={13} /></button>
                </div>
              </div>
            </div>
          </AccordionItem>

          {/* ACCORDION 2: Transformación (Rotación, Opacidad, Flips, Z-Order) */}
          <AccordionItem
            title="Transformación"
            isOpen={openSections.transform}
            onToggle={() => toggleSection('transform')}
          >
            <div className="flex flex-col gap-3">
              {/* Rotation */}
              <div className="flex flex-col gap-1.5 bg-studio-card p-2.5 rounded-xl border border-studio-line-subtle">
                <div className="flex justify-between items-center text-[10px]">
                  <span className="text-studio-muted font-bold uppercase">Rotación</span>
                  <div className="w-24">
                    <PrecisionNumericInput
                      id="input-prop-rot"
                      label="°"
                      value={selectedState.rotation}
                      min={0}
                      max={360}
                      onApply={(val) => svgBridge.setRotation(val)}
                      unit="°"
                    />
                  </div>
                </div>
                <input
                  type="range"
                  min="0"
                  max="360"
                  value={selectedState.rotation}
                  onChange={(e) => svgBridge.setRotation(parseFloat(e.target.value) || 0)}
                  className="w-full h-1 bg-studio-card-hover rounded-lg appearance-none cursor-pointer accent-cyan-400"
                />
              </div>

              {/* Opacity */}
              <div className="flex flex-col gap-1.5 bg-studio-card p-2.5 rounded-xl border border-studio-line-subtle">
                <div className="flex justify-between items-center text-[10px]">
                  <span className="text-studio-muted font-bold uppercase">Opacidad</span>
                  <div className="w-24">
                    <PrecisionNumericInput
                      id="input-prop-opacity"
                      label="%"
                      value={Math.round(selectedState.opacity * 100)}
                      min={0}
                      max={100}
                      onApply={(val) => svgBridge.setOpacity(val / 100)}
                      unit="%"
                    />
                  </div>
                </div>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={selectedState.opacity}
                  onChange={(e) => svgBridge.setOpacity(parseFloat(e.target.value) || 0)}
                  className="w-full h-1 bg-studio-card-hover rounded-lg appearance-none cursor-pointer accent-cyan-400"
                />
              </div>

              {/* Flip Horizontal & Vertical */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => svgBridge.flipHorizontal()}
                  className="py-1.5 px-3 rounded-lg bg-studio-card hover:bg-studio-card-hover border border-studio-line text-xs text-studio-muted hover:text-studio-text flex items-center justify-center gap-1.5 transition-all"
                >
                  <FlipHorizontal size={13} className="text-cyan-400" />
                  <span>Voltear H</span>
                </button>
                <button
                  onClick={() => svgBridge.flipVertical()}
                  className="py-1.5 px-3 rounded-lg bg-studio-card hover:bg-studio-card-hover border border-studio-line text-xs text-studio-muted hover:text-studio-text flex items-center justify-center gap-1.5 transition-all"
                >
                  <FlipVertical size={13} className="text-cyan-400" />
                  <span>Voltear V</span>
                </button>
              </div>

              {/* Stacking Z-Order */}
              <div className="flex flex-col gap-1.5 pt-1 border-t border-studio-line-subtle">
                <span className="text-[9px] uppercase font-bold text-studio-muted">Organizar Capas (Z-Order)</span>
                <div className="grid grid-cols-4 gap-1">
                  <button onClick={() => svgBridge.bringToFront()} title="Al frente (Ctrl+Shift+])" className="p-1.5 bg-studio-card hover:bg-studio-card-hover rounded text-[10px] text-studio-muted hover:text-studio-text flex flex-col items-center gap-0.5"><ChevronsUp size={12} /><span>Frente</span></button>
                  <button onClick={() => svgBridge.moveUp()} title="Subir (Ctrl+])" className="p-1.5 bg-studio-card hover:bg-studio-card-hover rounded text-[10px] text-studio-muted hover:text-studio-text flex flex-col items-center gap-0.5"><ArrowUp size={12} /><span>Subir</span></button>
                  <button onClick={() => svgBridge.moveDown()} title="Bajar (Ctrl+[)" className="p-1.5 bg-studio-card hover:bg-studio-card-hover rounded text-[10px] text-studio-muted hover:text-studio-text flex flex-col items-center gap-0.5"><ArrowDown size={12} /><span>Bajar</span></button>
                  <button onClick={() => svgBridge.sendToBack()} title="Al fondo (Ctrl+Shift+[)" className="p-1.5 bg-studio-card hover:bg-studio-card-hover rounded text-[10px] text-studio-muted hover:text-studio-text flex flex-col items-center gap-0.5"><ChevronsDown size={12} /><span>Fondo</span></button>
                </div>
              </div>
            </div>
          </AccordionItem>

          {/* ACCORDION 3: Relleno (Fill) */}
          <AccordionItem
            title="Relleno"
            isOpen={openSections.fill}
            onToggle={() => toggleSection('fill')}
          >
            <GradientColorPicker
              target="fill"
              label="Relleno de Figura"
              currentColor={selectedState.fill}
              onChangeColor={(color) => svgBridge.setFill(color)}
            />
          </AccordionItem>

          {/* ACCORDION 4: Trazo (Stroke) */}
          <AccordionItem
            title="Trazo"
            isOpen={openSections.stroke}
            onToggle={() => toggleSection('stroke')}
          >
            <div className="flex flex-col gap-3">
              <GradientColorPicker
                target="stroke"
                label="Trazo y Contorno"
                currentColor={selectedState.stroke}
                onChangeColor={(color) => svgBridge.setStroke(color)}
              />

              {/* Stroke Width */}
              <div className="flex flex-col gap-1.5 bg-studio-card p-2.5 rounded-xl border border-studio-line-subtle">
                <div className="flex justify-between items-center text-[10px]">
                  <span className="text-studio-muted font-bold uppercase">Grosor</span>
                  <div className="w-24">
                    <PrecisionNumericInput
                      id="input-prop-stroke-width"
                      label="W"
                      value={selectedState.strokeWidth}
                      min={0}
                      step={0.5}
                      onApply={(val) => svgBridge.setStrokeWidth(val)}
                      unit="px"
                    />
                  </div>
                </div>
                <input
                  type="range"
                  min="0"
                  max="40"
                  step="0.5"
                  value={selectedState.strokeWidth}
                  onChange={(e) => svgBridge.setStrokeWidth(parseFloat(e.target.value) || 0)}
                  className="w-full h-1 bg-studio-card-hover rounded-lg appearance-none cursor-pointer accent-cyan-400"
                />
              </div>

              {/* Line Style (Solid, Dash, Dot) */}
              <div className="grid grid-cols-3 gap-1.5">
                <button
                  onClick={() => svgBridge.setStrokeDashArray('none')}
                  className={`py-1.5 px-2 rounded-lg border text-[10px] font-medium transition-all ${
                    selectedState.strokeDashArray === 'none'
                      ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-300'
                      : 'bg-studio-card hover:bg-studio-card-hover border-studio-line text-studio-text'
                  }`}
                >
                  Sólido
                </button>
                <button
                  onClick={() => svgBridge.setStrokeDashArray('6,6')}
                  className={`py-1.5 px-2 rounded-lg border text-[10px] font-medium transition-all ${
                    selectedState.strokeDashArray === '6,6'
                      ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-300'
                      : 'bg-studio-card hover:bg-studio-card-hover border-studio-line text-studio-text'
                  }`}
                >
                  Guiones
                </button>
                <button
                  onClick={() => svgBridge.setStrokeDashArray('2,4')}
                  className={`py-1.5 px-2 rounded-lg border text-[10px] font-medium transition-all ${
                    selectedState.strokeDashArray === '2,4'
                      ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-300'
                      : 'bg-studio-card hover:bg-studio-card-hover border-studio-line text-studio-text'
                  }`}
                >
                  Puntos
                </button>
              </div>

              {/* Linecap & Linejoin */}
              <div className="grid grid-cols-2 gap-2 pt-1 border-t border-studio-line-subtle text-[10px]">
                <div className="flex flex-col gap-1">
                  <span className="text-studio-muted font-bold uppercase text-[9px]">Remates</span>
                  <div className="grid grid-cols-3 gap-1">
                    {(['butt', 'round', 'square'] as const).map(cap => (
                      <button
                        key={cap}
                        onClick={() => svgBridge.setStrokeLinecap(cap)}
                        className={`py-1 px-1.5 rounded text-[9px] capitalize border ${
                          selectedState.strokeLinecap === cap
                            ? 'bg-cyan-500/20 border-cyan-400/40 text-cyan-300'
                            : 'bg-studio-card border-studio-line-subtle text-studio-muted hover:text-studio-text'
                        }`}
                      >
                        {cap === 'butt' ? 'Plano' : cap === 'round' ? 'Red' : 'Cuad'}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col gap-1">
                  <span className="text-studio-muted font-bold uppercase text-[9px]">Uniones</span>
                  <div className="grid grid-cols-3 gap-1">
                    {(['miter', 'round', 'bevel'] as const).map(join => (
                      <button
                        key={join}
                        onClick={() => svgBridge.setStrokeLinejoin(join)}
                        className={`py-1 px-1.5 rounded text-[9px] capitalize border ${
                          selectedState.strokeLinejoin === join
                            ? 'bg-cyan-500/20 border-cyan-400/40 text-cyan-300'
                            : 'bg-studio-card border-studio-line-subtle text-studio-muted hover:text-studio-text'
                        }`}
                      >
                        {join === 'miter' ? 'Inglete' : join === 'round' ? 'Red' : 'Bisel'}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </AccordionItem>

          {/* ACCORDION 5 (Strict Contextual): Typography ONLY for Text */}
          {selectedState.tagName === 'text' && (
            <AccordionItem
              title="Tipografía Vectorial & Logo"
              isOpen={openSections.typography}
              onToggle={() => toggleSection('typography')}
            >
              <div className="flex flex-col gap-3">
                {/* Text Content */}
                <div className="flex flex-col gap-1">
                  <span className="text-[9px] text-studio-muted font-bold uppercase tracking-wider">Texto del Logo</span>
                  <PrecisionTextInput
                    id="input-prop-text"
                    value={selectedState.textContent || ''}
                    onApply={(val) => svgBridge.setTextContent(val)}
                  />
                </div>

                {/* Font Family by Category */}
                <div className="flex flex-col gap-1">
                  <div className="flex justify-between items-center text-[9px] text-studio-muted font-bold uppercase">
                    <span>Familia Tipográfica</span>
                    <span className="text-cyan-400 font-normal">Google Fonts</span>
                  </div>
                  <select
                    value={selectedState.fontFamily || 'Inter'}
                    onChange={(e) => svgBridge.setFontFamily(e.target.value)}
                    className="w-full bg-studio-input border border-studio-line rounded-lg px-2.5 py-2 text-xs text-studio-text focus:outline-none focus:border-cyan-400 cursor-pointer"
                  >
                    {['Sans-Serif', 'Serif', 'Display', 'Futuristic', 'Script'].map(cat => (
                      <optgroup key={cat} label={`── ${cat} ──`} className="bg-studio-panel text-studio-muted font-semibold">
                        {LOGO_FONT_REGISTRY.filter(f => f.category === cat).map(f => (
                          <option key={f.id} value={f.googleFontFamily} className="bg-studio-input text-studio-text">
                            {f.name}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                </div>

                {/* Font Size & Weight Grid */}
                <div className="grid grid-cols-2 gap-2">
                  <div className="flex flex-col gap-1">
                    <span className="text-[9px] text-studio-muted font-bold uppercase">Tamaño</span>
                    <PrecisionNumericInput
                      id="input-prop-font-size"
                      label="Px"
                      value={selectedState.fontSize || 32}
                      min={6}
                      max={400}
                      onApply={(val) => svgBridge.setFontSize(val)}
                      unit="px"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="text-[9px] text-studio-muted font-bold uppercase">Grosor</span>
                    <select
                      value={selectedState.fontWeight || 'normal'}
                      onChange={(e) => svgBridge.setFontWeight(e.target.value)}
                      className="w-full bg-studio-input border border-studio-line rounded-lg px-2 py-1.5 text-xs text-studio-text focus:outline-none focus:border-cyan-400 cursor-pointer"
                    >
                      <option value="300">Light (300)</option>
                      <option value="normal">Normal (400)</option>
                      <option value="600">SemiBold (600)</option>
                      <option value="bold">Bold (700)</option>
                      <option value="900">Black (900)</option>
                    </select>
                  </div>
                </div>

                {/* Alignment & Style Bar */}
                <div className="flex items-center justify-between gap-1 pt-1 border-t border-studio-line-subtle">
                  <span className="text-[9px] text-studio-muted font-bold uppercase">Alineación</span>
                  <div className="flex items-center gap-1 bg-studio-card p-1 rounded-lg border border-studio-line-subtle">
                    <button
                      onClick={() => svgBridge.setTextAnchor('start')}
                      title="Alinear a la izquierda"
                      className={`p-1 rounded ${
                        selectedState.textAnchor === 'start' || !selectedState.textAnchor
                          ? 'bg-cyan-500/20 text-cyan-400'
                          : 'text-studio-muted hover:text-studio-text'
                      }`}
                    >
                      <AlignLeft size={13} />
                    </button>
                    <button
                      onClick={() => svgBridge.setTextAnchor('middle')}
                      title="Centrar texto"
                      className={`p-1 rounded ${
                        selectedState.textAnchor === 'middle'
                          ? 'bg-cyan-500/20 text-cyan-400'
                          : 'text-studio-muted hover:text-studio-text'
                      }`}
                    >
                      <AlignCenter size={13} />
                    </button>
                    <button
                      onClick={() => svgBridge.setTextAnchor('end')}
                      title="Alinear a la derecha"
                      className={`p-1 rounded ${
                        selectedState.textAnchor === 'end'
                          ? 'bg-cyan-500/20 text-cyan-400'
                          : 'text-studio-muted hover:text-studio-text'
                      }`}
                    >
                      <AlignRight size={13} />
                    </button>
                    <div className="w-[1px] h-3 bg-studio-card-hover mx-0.5" />
                    <button
                      onClick={() =>
                        svgBridge.setFontStyle(selectedState.fontStyle === 'italic' ? 'normal' : 'italic')
                      }
                      title="Cursiva / Italic"
                      className={`p-1 rounded ${
                        selectedState.fontStyle === 'italic'
                          ? 'bg-cyan-500/20 text-cyan-400'
                          : 'text-studio-muted hover:text-studio-text'
                      }`}
                    >
                      <Italic size={13} />
                    </button>
                  </div>
                </div>

                {/* Kerning / Letter Spacing */}
                <div className="flex flex-col gap-1.5 bg-studio-card p-2.5 rounded-xl border border-studio-line-subtle">
                  <div className="flex justify-between items-center text-[10px]">
                    <span className="text-studio-muted font-bold uppercase">Interletrado (Kerning)</span>
                    <div className="w-20">
                      <PrecisionNumericInput
                        id="input-prop-letter-spacing"
                        label="K"
                        value={selectedState.letterSpacing || 0}
                        min={-10}
                        max={100}
                        step={1}
                        onApply={(val) => svgBridge.setLetterSpacing(val)}
                        unit="px"
                      />
                    </div>
                  </div>
                  <input
                    type="range"
                    min="-5"
                    max="40"
                    step="0.5"
                    value={selectedState.letterSpacing || 0}
                    onChange={(e) => svgBridge.setLetterSpacing(parseFloat(e.target.value) || 0)}
                    className="w-full h-1 bg-studio-card-hover rounded-lg appearance-none cursor-pointer accent-cyan-400"
                  />
                </div>

                {/* Text on Path: Curved Badge Logo */}
                <div className="flex flex-col gap-1.5 pt-1 border-t border-studio-line-subtle">
                  <span className="text-[9px] text-studio-muted font-bold uppercase tracking-wider">
                    Curvatura de Emblema (Text-on-Path)
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      id="btn-curve-text-top"
                      onClick={() => svgBridge.curveTextOnArc('top')}
                      className="py-2 px-2 rounded-lg bg-studio-card hover:bg-studio-card-hover border border-studio-line text-[11px] font-semibold text-studio-text hover:text-studio-text flex flex-col items-center justify-center gap-1 transition-all cursor-pointer"
                      title="Curvar texto en arco superior tipo sello / medalla"
                    >
                      <Waves size={13} className="text-cyan-400" />
                      <span>Arco Superior</span>
                    </button>
                    <button
                      id="btn-curve-text-bottom"
                      onClick={() => svgBridge.curveTextOnArc('bottom')}
                      className="py-2 px-2 rounded-lg bg-studio-card hover:bg-studio-card-hover border border-studio-line text-[11px] font-semibold text-studio-text hover:text-studio-text flex flex-col items-center justify-center gap-1 transition-all cursor-pointer"
                      title="Curvar texto en arco inferior invertido"
                    >
                      <Waves size={13} className="text-amber-400 rotate-180" />
                      <span>Arco Inferior</span>
                    </button>
                  </div>
                  {selectedState.isTextOnPath && (
                    <button
                      id="btn-detach-text-curve"
                      onClick={() => svgBridge.detachTextFromPath()}
                      className="w-full py-1.5 px-2 rounded-lg bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 text-[11px] text-red-300 flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                    >
                      <X size={12} />
                      <span>Desvincular de la Curva</span>
                    </button>
                  )}
                </div>

                {/* Convert to Outlines (Create Outlines) */}
                <div className="pt-1 border-t border-studio-line-subtle">
                  <button
                    id="btn-convert-text-outlines"
                    onClick={() => { void svgBridge.convertTextToOutlines(); }}
                    className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-purple-600/30 via-indigo-600/30 to-cyan-600/30 hover:from-purple-600/50 hover:via-indigo-600/50 hover:to-cyan-600/50 border border-indigo-400/40 text-xs font-semibold text-studio-text flex items-center justify-center gap-2 shadow-lg shadow-indigo-950/40 transition-all cursor-pointer group"
                    title="Convierte el texto en trazados vectoriales Bézier puros (<path>), permitiendo editar cada nodo y garantizando impresión profesional sin requerir fuentes instaladas."
                  >
                    <Sparkles size={14} className="text-amber-400 group-hover:rotate-12 transition-transform" />
                    <span>Convertir a Curvas (Outlines)</span>
                  </button>
                </div>
              </div>
            </AccordionItem>
          )}

          {/* ACCORDION 6 (Strict Contextual): Corner Radius ONLY for Rect */}
          {selectedState.tagName === 'rect' && (
            <AccordionItem
              title="Bordes Redondeados"
              isOpen={openSections.radius}
              onToggle={() => toggleSection('radius')}
            >
              <div className="flex flex-col gap-2">
                <div className="flex justify-between items-center text-[10px]">
                  <span className="text-studio-muted font-bold uppercase">Radio de Esquina</span>
                  <div className="w-24">
                    <PrecisionNumericInput
                      id="input-prop-rx"
                      label="R"
                      value={selectedState.rx || 0}
                      min={0}
                      onApply={(val) => svgBridge.setCornerRadius(val)}
                      unit="px"
                    />
                  </div>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={selectedState.rx || 0}
                  onChange={(e) => svgBridge.setCornerRadius(parseFloat(e.target.value) || 0)}
                  className="w-full h-1 bg-studio-card-hover rounded-lg appearance-none cursor-pointer accent-cyan-400"
                />
              </div>
            </AccordionItem>
          )}

          {/* ACCORDION 7 (Strict Contextual): Path Actions for Path */}
          {selectedState.tagName === 'path' && (
            <AccordionItem
              title="Herramientas Bézier"
              isOpen={openSections.path}
              onToggle={() => toggleSection('path')}
            >
              <div className="flex flex-col gap-2">
                <button
                  id="btn-break-apart"
                  type="button"
                  onClick={() => { void svgBridge.breakApart(); }}
                  title="Separar cada subpath en un objeto. Conservan el estilo y el fill-rule del trazado"
                  className="py-2 px-3 rounded-lg bg-studio-card hover:bg-studio-card-hover border border-studio-line text-xs font-semibold text-studio-text flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <Ungroup size={14} />
                  <span>Separar trazado</span>
                </button>
                <button
                  id="btn-join-path"
                  type="button"
                  onClick={() => { void svgBridge.joinPaths(); }}
                  title="Unir los dos extremos seleccionados, o cerrar el único subpath abierto"
                  className="py-2 px-3 rounded-lg bg-studio-card hover:bg-studio-card-hover border border-studio-line text-xs font-semibold text-studio-text flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <Link2 size={14} />
                  <span>Unir extremos</span>
                </button>
                <button
                  id="btn-split-path"
                  type="button"
                  onClick={() => { void svgBridge.splitPath(); }}
                  title="Dividir en el nodo interior seleccionado. No inserta nodos ni corta el segmento"
                  className="py-2 px-3 rounded-lg bg-studio-card hover:bg-studio-card-hover border border-studio-line text-xs font-semibold text-studio-text flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <Scissors size={14} />
                  <span>Dividir en nodo</span>
                </button>
                <button
                  id="btn-simplify-path"
                  type="button"
                  onClick={() => { void svgBridge.reduceNodes(25); }}
                  title="Quita nodos según el tamaño del trazado y deja la curva más suave"
                  className="py-2 px-3 rounded-lg bg-studio-card hover:bg-studio-card-hover border border-studio-line text-xs font-semibold text-studio-text flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <FoldHorizontal size={14} />
                  <span>Reducir nodos</span>
                </button>
                <button
                  id="btn-smooth-path"
                  type="button"
                  onClick={() => { void svgBridge.smoothPath(); }}
                  title="Alinear manillas donde una cúbica entra y otra sale. No convierte líneas ni arcos"
                  className="py-2 px-3 rounded-lg bg-studio-card hover:bg-studio-card-hover border border-studio-line text-xs font-semibold text-studio-text flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <Waves size={14} />
                  <span>Suavizar trazado</span>
                </button>
                <button
                  id="btn-knife"
                  type="button"
                  onClick={() => { useDocumentStore.getState().setActiveTool('knife'); }}
                  title="Cortar con un segmento recto. Arrastra sobre el path. No es Dividir en nodo"
                  className="py-2 px-3 rounded-lg bg-studio-card hover:bg-studio-card-hover border border-studio-line text-xs font-semibold text-studio-text flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <Slice size={14} />
                  <span>Cuchillo</span>
                </button>
                <button
                  id="btn-eraser"
                  type="button"
                  onClick={() => { useDocumentStore.getState().setActiveTool('eraser'); }}
                  title="Borrar la zona del trazo. El borde no entra en el path. No es Diferencia"
                  className="py-2 px-3 rounded-lg bg-studio-card hover:bg-studio-card-hover border border-studio-line text-xs font-semibold text-studio-text flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <Eraser size={14} />
                  <span>Borrador</span>
                </button>
                <button
                  id="btn-enter-path-edit"
                  onClick={() => svgBridge.toPathEditMode()}
                  className="py-2 px-3 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/40 text-xs font-semibold text-cyan-300 flex items-center justify-center gap-2 transition-all shadow cursor-pointer"
                >
                  <Spline size={14} />
                  <span>Modo Edición de Nodos</span>
                </button>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => svgBridge.deletePathNode()}
                    className="py-1.5 px-2 rounded-lg bg-studio-card hover:bg-studio-card-hover border border-studio-line text-xs text-studio-muted hover:text-studio-text flex items-center justify-center gap-1.5 transition-all"
                  >
                    <span>Eliminar Nodo</span>
                  </button>
                  <button
                    onClick={() => svgBridge.toggleOpenClosePath()}
                    className="py-1.5 px-2 rounded-lg bg-studio-card hover:bg-studio-card-hover border border-studio-line text-xs text-studio-muted hover:text-studio-text flex items-center justify-center gap-1.5 transition-all"
                  >
                    <span>Cerrar/Abrir</span>
                  </button>
                </div>
              </div>
            </AccordionItem>
          )}

          {/* Convert to Path button for non-path shapes */}
          {selectedState.tagName !== 'path' && selectedState.tagName !== 'text' && (
            <div className="pt-1 shrink-0">
              <button
                onClick={() => svgBridge.convertToPath()}
                className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/30 text-studio-text text-xs font-semibold transition-all shadow active:scale-95"
              >
                <Scissors size={13} className="text-cyan-400" />
                <span>Convertir Forma a Curva Bézier</span>
              </button>
            </div>
          )}
        </div>
      ) : null}
    </aside>
  );
};

interface AccordionItemProps {
  title: string;
  isOpen: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}

const AccordionItem: React.FC<AccordionItemProps> = ({ title, isOpen, onToggle, children }) => (
  <div className="border border-[var(--color-border-subtle)] rounded-xl overflow-hidden bg-[var(--color-bg-card)] shrink-0 transition-colors">
    <button
      onClick={onToggle}
      className="w-full flex items-center justify-between px-3 py-2 bg-[var(--color-bg-card-hover)] hover:opacity-90 transition-colors text-left cursor-pointer"
    >
      <span className="text-[10px] uppercase font-bold text-[var(--color-text-secondary)] tracking-wider">
        {title}
      </span>
      <div className="text-[var(--color-text-muted)]">
        {isOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
      </div>
    </button>
    {isOpen && (
      <div className="p-3 border-t border-[var(--color-border-subtle)] text-[var(--color-text-primary)]">
        {children}
      </div>
    )}
  </div>
);
