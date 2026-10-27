import React, { useState, useEffect, useRef } from 'react';
import {
  svgBridge,
  type SvgTreeNode,
} from '../../core/svgEngine/svgCanvasBridge';
import {
  Layers, Folder, Plus, Trash2, Eye, EyeOff,
  Lock, Unlock, ChevronRight, ChevronDown, Group, Ungroup,
  ArrowUp, ArrowDown, Star, Hexagon, Square, Circle,
  Spline, Type, Image as ImageIcon, Box
} from 'lucide-react';

const BLEND_MODES = [
  { id: 'normal', label: 'Normal' },
  { id: 'multiply', label: 'Multiplicar' },
  { id: 'screen', label: 'Tramar' },
  { id: 'overlay', label: 'Superponer' },
  { id: 'lighten', label: 'Aclarar' },
];

export interface LayersTreePanelProps {
  className?: string;
}

export const LayersTreePanel: React.FC<LayersTreePanelProps> = ({ className }) => {
  const [tree, setTree] = useState<SvgTreeNode[]>([]);
  const [expandedNodes, setExpandedNodes] = useState<Set<string>>(new Set());
  const [editingNodeId, setEditingNodeId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState<string>('');
  const [draggedNodeId, setDraggedNodeId] = useState<string | null>(null);
  const [dragOverNodeId, setDragOverNodeId] = useState<string | null>(null);
  const [dropPosition, setDropPosition] = useState<'before' | 'after' | 'inside'>('after');
  const inputRef = useRef<HTMLInputElement>(null);

  const refreshTree = () => {
    const currentTree = svgBridge.getLayerTree();
    setTree(currentTree);
    setExpandedNodes((prev) => {
      const next = new Set(prev);
      const collectLayers = (nodes: SvgTreeNode[]) => {
        for (const n of nodes) {
          if (n.type === 'layer') next.add(n.id);
          if (n.children?.length) collectLayers(n.children);
        }
      };
      collectLayers(currentTree);
      return next;
    });
  };

  useEffect(() => {
    refreshTree();

    // Default expand all layers and top groups on first load
    const initialTree = svgBridge.getLayerTree();
    const toExpand = new Set<string>();
    const collectExpandable = (nodes: SvgTreeNode[]) => {
      for (const n of nodes) {
        if (n.type === 'layer' || n.type === 'group') {
          toExpand.add(n.id);
          if (n.children?.length) collectExpandable(n.children);
        }
      }
    };
    collectExpandable(initialTree);
    setExpandedNodes(toExpand);

    const unsubscribe = svgBridge.subscribe((event: string) => {
      if (
        event === 'layers-tree-changed' ||
        event === 'selected' ||
        event === 'changed' ||
        event === 'cleared' ||
        event === 'ready' ||
        event === 'layers'
      ) {
        refreshTree();
      }
    });

    return unsubscribe;
  }, []);

  useEffect(() => {
    if (editingNodeId && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [editingNodeId]);

  const toggleExpand = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setExpandedNodes((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleSelectNode = (e: React.MouseEvent, node: SvgTreeNode) => {
    e.stopPropagation();
    if (node.isLocked) return; // Semantic lock: cannot select locked item

    const isMulti = e.ctrlKey || e.metaKey || e.shiftKey;
    svgBridge.selectNodes([node.id], isMulti);
  };

  const handleToggleVisibility = (e: React.MouseEvent, node: SvgTreeNode) => {
    e.stopPropagation();
    svgBridge.toggleNodeVisibility(node.id);
    refreshTree();
  };

  const handleToggleLock = (e: React.MouseEvent, node: SvgTreeNode) => {
    e.stopPropagation();
    svgBridge.toggleNodeLock(node.id);
    refreshTree();
  };

  const startRename = (e: React.MouseEvent, node: SvgTreeNode) => {
    e.stopPropagation();
    setEditingNodeId(node.id);
    setEditingName(node.name);
  };

  const commitRename = () => {
    if (editingNodeId && editingName.trim()) {
      svgBridge.renameNode(editingNodeId, editingName.trim());
    }
    setEditingNodeId(null);
    setEditingName('');
    refreshTree();
  };

  const cancelRename = () => {
    setEditingNodeId(null);
    setEditingName('');
  };

  const handleCreateLayer = () => {
    svgBridge.createLayer();
    refreshTree();
  };

  const handleDeleteSelected = () => {
    svgBridge.deleteSelection();
    refreshTree();
  };

  // --- DRAG & DROP REORDERING ---
  const handleDragStart = (e: React.DragEvent, node: SvgTreeNode) => {
    setDraggedNodeId(node.id);
    e.dataTransfer.setData('text/plain', node.id);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent, node: SvgTreeNode) => {
    e.preventDefault();
    e.stopPropagation();
    if (!draggedNodeId || draggedNodeId === node.id) return;

    const rect = e.currentTarget.getBoundingClientRect();
    const relY = e.clientY - rect.top;
    const height = rect.height;

    let pos: 'before' | 'after' | 'inside' = 'after';
    if (node.type === 'layer' || node.type === 'group') {
      if (relY < height * 0.25) pos = 'before';
      else if (relY > height * 0.75) pos = 'after';
      else pos = 'inside';
    } else {
      pos = relY < height * 0.5 ? 'before' : 'after';
    }

    setDragOverNodeId(node.id);
    setDropPosition(pos);
  };

  const handleDragLeave = () => {
    setDragOverNodeId(null);
  };

  const handleDrop = (e: React.DragEvent, targetNode: SvgTreeNode) => {
    e.preventDefault();
    e.stopPropagation();
    if (!draggedNodeId || draggedNodeId === targetNode.id) {
      setDragOverNodeId(null);
      setDraggedNodeId(null);
      return;
    }

    svgBridge.reorderNode(draggedNodeId, targetNode.id, dropPosition);
    setDragOverNodeId(null);
    setDraggedNodeId(null);
    refreshTree();
  };

  // Helper for Node Icon
  const getNodeIcon = (type: SvgTreeNode['type']) => {
    switch (type) {
      case 'layer':
        return <Layers size={13} className="text-blue-400 shrink-0" />;
      case 'group':
        return <Folder size={13} className="text-purple-400 shrink-0" />;
      case 'star':
        return <Star size={13} className="text-amber-400 shrink-0" />;
      case 'polygon':
        return <Hexagon size={13} className="text-indigo-400 shrink-0" />;
      case 'rect':
        return <Square size={13} className="text-emerald-400 shrink-0" />;
      case 'circle':
      case 'ellipse':
        return <Circle size={13} className="text-rose-400 shrink-0" />;
      case 'path':
        return <Spline size={13} className="text-cyan-400 shrink-0" />;
      case 'text':
        return <Type size={13} className="text-sky-300 shrink-0" />;
      case 'image':
        return <ImageIcon size={13} className="text-teal-400 shrink-0" />;
      default:
        return <Box size={13} className="text-studio-muted shrink-0" />;
    }
  };

  // Recursive Tree Node Renderer
  const renderTreeNode = (node: SvgTreeNode, depth = 0) => {
    const isExpandable = (node.type === 'layer' || node.type === 'group') && node.children.length > 0;
    const isExpanded = expandedNodes.has(node.id);
    const isEditing = editingNodeId === node.id;
    const isDragTarget = dragOverNodeId === node.id;

    let dropIndicatorClass = '';
    if (isDragTarget) {
      if (dropPosition === 'before') dropIndicatorClass = 'border-t-2 border-cyan-400';
      else if (dropPosition === 'after') dropIndicatorClass = 'border-b-2 border-cyan-400';
      else if (dropPosition === 'inside') dropIndicatorClass = 'bg-cyan-500/20 ring-1 ring-cyan-400';
    }

    return (
      <div key={node.id} className="flex flex-col select-none">
        <div
          id={`tree-node-${node.id}`}
          draggable={!isEditing}
          onDragStart={(e) => handleDragStart(e, node)}
          onDragOver={(e) => handleDragOver(e, node)}
          onDragLeave={handleDragLeave}
          onDrop={(e) => handleDrop(e, node)}
          onClick={(e) => handleSelectNode(e, node)}
          onDoubleClick={(e) => startRename(e, node)}
          style={{ paddingLeft: `${depth * 14 + 6}px` }}
          className={`flex items-center gap-1.5 py-1.5 pr-2 rounded-lg transition-all cursor-pointer group text-xs relative shrink-0 ${dropIndicatorClass} ${
            node.isSelected
              ? 'bg-cyan-500/20 text-studio-text border border-cyan-400/40 font-medium'
              : 'hover:bg-studio-card-hover border border-transparent text-studio-muted hover:text-studio-text'
          } ${!node.isVisible ? 'opacity-40 italic' : ''} ${node.isLocked ? 'cursor-not-allowed opacity-80' : ''}`}
        >
          {/* Expand/Collapse Chevron */}
          <div className="w-4 h-4 flex items-center justify-center shrink-0">
            {isExpandable ? (
              <button
                onClick={(e) => toggleExpand(e, node.id)}
                className="p-0.5 hover:text-studio-text text-studio-muted"
              >
                {isExpanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
              </button>
            ) : (
              <span className="w-3" />
            )}
          </div>

          {/* Node Icon */}
          {getNodeIcon(node.type)}

          {/* Node Name or Inline Rename Input */}
          <div className="flex-1 min-w-0 truncate">
            {isEditing ? (
              <input
                ref={inputRef}
                type="text"
                value={editingName}
                onChange={(e) => setEditingName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') commitRename();
                  if (e.key === 'Escape') cancelRename();
                }}
                onBlur={commitRename}
                className="w-full bg-studio-input text-xs text-studio-text border border-cyan-400 rounded px-1.5 py-0.5 outline-none"
              />
            ) : (
              <span
                title={`${node.name} (${node.tagName}) - Doble clic para renombrar`}
                className="truncate block"
              >
                {node.name}
              </span>
            )}
          </div>

          {/* Quick Actions: Visibility & Semantic Lock */}
          <div className="flex items-center gap-0.5 shrink-0">
            {/* Eye / Visibility */}
            <button
              onClick={(e) => handleToggleVisibility(e, node)}
              className={`p-1 rounded hover:bg-studio-card-hover transition-colors ${
                !node.isVisible ? 'text-amber-400 opacity-100' : 'text-studio-muted hover:text-studio-text'
              }`}
              title={node.isVisible ? 'Ocultar elemento' : 'Mostrar elemento'}
            >
              {node.isVisible ? <Eye size={12} /> : <EyeOff size={12} />}
            </button>

            {node.type === 'layer' && (
              <select
                aria-label={`Fusión de ${node.name}`}
                title="Modo de fusión"
                value={node.blendMode || 'normal'}
                onClick={(e) => e.stopPropagation()}
                onPointerDown={(e) => e.stopPropagation()}
                onChange={(e) => {
                  e.stopPropagation();
                  svgBridge.setNodeBlendMode(node.id, e.target.value);
                }}
                className="h-5 max-w-[6.2rem] shrink-0 px-0.5 text-[10px]"
              >
                {BLEND_MODES.map((mode) => (
                  <option key={mode.id} value={mode.id}>{mode.label}</option>
                ))}
              </select>
            )}

            {node.type === 'layer' && (
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round((node.opacity ?? 1) * 100)}
                aria-label={`Opacidad de ${node.name}`}
                title={`Opacidad ${Math.round((node.opacity ?? 1) * 100)}%`}
                onClick={(e) => e.stopPropagation()}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  e.currentTarget.dataset.prev = node.opacity === 1 ? '' : String(node.opacity);
                }}
                onChange={(e) => {
                  e.stopPropagation();
                  svgBridge.setNodeOpacity(node.id, Number(e.target.value) / 100);
                }}
                onPointerUp={(e) => {
                  const previous = e.currentTarget.dataset.prev ?? '';
                  svgBridge.setNodeOpacity(node.id, Number(e.currentTarget.value) / 100, previous);
                }}
                className="w-14 h-4 accent-cyan-400"
              />
            )}

            {/* Lock / Semantic Lock */}
            <button
              onClick={(e) => handleToggleLock(e, node)}
              className={`p-1 rounded hover:bg-studio-card-hover transition-colors ${
                node.isLocked ? 'text-amber-400' : 'text-studio-muted hover:text-studio-text'
              }`}
              title={node.isLocked ? 'Elemento bloqueado (clic para desbloquear)' : 'Bloquear elemento'}
            >
              {node.isLocked ? <Lock size={12} /> : <Unlock size={12} />}
            </button>
          </div>
        </div>

        {/* Render Children when expanded */}
        {isExpandable && isExpanded && (
          <div className="flex flex-col shrink-0">
            {node.children.map((child) => renderTreeNode(child, depth + 1))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className={className || "w-full h-full flex flex-col overflow-hidden select-none bg-studio-panel"}>
      {/* Hierarchy Header & Tools */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-studio-line bg-studio-card shrink-0">
        <div className="flex items-center gap-1.5">
          <Layers size={13} className="text-cyan-400" />
          <span className="text-[11px] font-bold uppercase tracking-wider text-studio-muted">
            Capas & Jerarquía
          </span>
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={handleCreateLayer}
            className="p-1 hover:bg-studio-card-hover rounded text-studio-muted hover:text-studio-text transition-colors"
            title="Crear Nueva Capa"
          >
            <Plus size={14} />
          </button>
          <button
            onClick={() => svgBridge.groupSelection()}
            className="p-1 hover:bg-studio-card-hover rounded text-studio-muted hover:text-studio-text transition-colors"
            title="Agrupar Selección (Ctrl+G)"
          >
            <Group size={14} />
          </button>
          <button
            onClick={() => svgBridge.ungroupSelection()}
            className="p-1 hover:bg-studio-card-hover rounded text-studio-muted hover:text-studio-text transition-colors"
            title="Desagrupar (Ctrl+Shift+G)"
          >
            <Ungroup size={14} />
          </button>
          <button
            onClick={() => svgBridge.moveUp()}
            className="p-1 hover:bg-studio-card-hover rounded text-studio-muted hover:text-studio-text transition-colors"
            title="Subir Nivel (Ctrl+])"
          >
            <ArrowUp size={14} />
          </button>
          <button
            onClick={() => svgBridge.moveDown()}
            className="p-1 hover:bg-studio-card-hover rounded text-studio-muted hover:text-studio-text transition-colors"
            title="Bajar Nivel (Ctrl+[)"
          >
            <ArrowDown size={14} />
          </button>
          <button
            onClick={handleDeleteSelected}
            className="p-1 hover:bg-red-500/20 rounded text-studio-muted hover:text-red-400 transition-colors"
            title="Eliminar Selección (Delete)"
          >
            <Trash2 size={14} />
          </button>
        </div>
      </div>

      {/* Tree Content */}
      <div className="flex-1 min-h-0 overflow-y-auto p-2 flex flex-col gap-0.5 custom-scrollbar">
        {tree.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center p-6 text-center text-studio-faint">
            <span className="text-xs">No hay elementos en el lienzo</span>
            <span className="text-[10px] mt-1 text-studio-faint">Inserta una forma o texto para comenzar</span>
          </div>
        ) : (
          tree.map((layerNode) => renderTreeNode(layerNode, 0))
        )}
      </div>

      {/* Footer Info */}
      <div className="px-3 py-1.5 border-t border-studio-line-subtle text-[10px] text-studio-faint flex items-center justify-between bg-black/20 shrink-0">
        <span>Arrastra para reordenar</span>
        <span className="font-mono text-cyan-400/80">UndoMgr Sync</span>
      </div>
    </div>
  );
};
