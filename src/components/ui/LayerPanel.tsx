import React, { useState, useEffect } from 'react';
import { svgBridge, type CanvasLayer } from '../../core/svgEngine/svgCanvasBridge';
import { Layers, Eye, EyeOff, Plus, Trash2, Check } from 'lucide-react';

export interface LayerPanelProps {
  className?: string;
}

export const LayerPanel: React.FC<LayerPanelProps> = ({ className }) => {
  const [layers, setLayers] = useState<CanvasLayer[]>(svgBridge.layers || []);
  const [currentLayer, setCurrentLayer] = useState<string>(svgBridge.currentLayerName || 'Layer 1');
  const [newLayerName, setNewLayerName] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  useEffect(() => {
    svgBridge.updateLayers();
    setLayers([...svgBridge.layers]);
    setCurrentLayer(svgBridge.currentLayerName);

    const unsubscribe = svgBridge.subscribe((event: string, data?: any) => {
      if (event === 'layers') {
        setLayers([...(data || svgBridge.layers)]);
        setCurrentLayer(svgBridge.currentLayerName);
      } else if (event === 'changed' || event === 'ready') {
        setLayers([...svgBridge.layers]);
        setCurrentLayer(svgBridge.currentLayerName);
      }
    });

    return unsubscribe;
  }, []);

  const handleCreateLayer = () => {
    const name = newLayerName.trim() || `Capa ${layers.length + 1}`;
    svgBridge.createLayer(name);
    setNewLayerName('');
    setIsCreating(false);
  };

  const handleSelectLayer = (name: string) => {
    svgBridge.setCurrentLayer(name);
    setCurrentLayer(name);
  };

  const handleToggleVisibility = (e: React.MouseEvent, name: string) => {
    e.stopPropagation();
    svgBridge.toggleLayerVisibility(name);
  };

  const handleDeleteLayer = (e: React.MouseEvent, name: string) => {
    e.stopPropagation();
    if (layers.length <= 1) return;
    svgBridge.deleteLayer(name);
  };

  return (
    <aside className={className || "w-64 border-l border-studio-line glass-panel py-6 px-3 flex flex-col gap-4 overflow-hidden select-none"}>
      {/* Header */}
      <div className="flex items-center justify-between px-2">
        <h3 className="text-xs font-semibold text-studio-muted uppercase tracking-widest flex items-center gap-2">
          <Layers size={14} className="text-primary" /> Capas del Documento
        </h3>
        <button
          onClick={() => setIsCreating(true)}
          className="p-1 rounded-md hover:bg-studio-card-hover text-studio-muted hover:text-studio-text transition-colors"
          title="Crear Nueva Capa"
        >
          <Plus size={15} />
        </button>
      </div>

      {/* New Layer Input */}
      {isCreating && (
        <div className="flex items-center gap-2 px-2 py-1.5 bg-studio-card rounded-lg border border-primary/30">
          <input
            type="text"
            placeholder="Nombre de capa..."
            value={newLayerName}
            onChange={(e) => setNewLayerName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleCreateLayer();
              if (e.key === 'Escape') setIsCreating(false);
            }}
            autoFocus
            className="flex-1 bg-transparent text-xs text-studio-text placeholder-gray-500 outline-none"
          />
          <button
            onClick={handleCreateLayer}
            className="p-1 text-primary hover:text-studio-text transition-colors"
          >
            <Check size={14} />
          </button>
        </div>
      )}

      {/* Layers List */}
      <div className="flex-1 overflow-y-auto flex flex-col gap-1 pr-1 custom-scrollbar">
        {layers.length === 0 ? (
          <div className="p-4 text-center text-xs text-studio-faint">
            Cargando capas...
          </div>
        ) : (
          [...layers].reverse().map((layer) => {
            const isCurrent = layer.name === currentLayer;
            return (
              <div
                key={layer.name}
                onClick={() => handleSelectLayer(layer.name)}
                className={`flex items-center gap-2.5 py-2 px-2.5 rounded-lg transition-all cursor-pointer group ${
                  isCurrent
                    ? 'bg-primary/20 border border-primary/40 text-studio-text'
                    : 'hover:bg-studio-card-hover border border-transparent text-studio-muted hover:text-studio-text'
                }`}
              >
                <Layers size={13} className={isCurrent ? 'text-primary' : 'text-studio-faint'} />

                <span className="text-xs flex-1 truncate font-medium">
                  {layer.name}
                </span>

                {/* Layer Actions */}
                <div className="flex items-center gap-1">
                  <button
                    onClick={(e) => handleToggleVisibility(e, layer.name)}
                    className={`p-1 rounded hover:bg-studio-card-hover transition-colors ${
                      layer.isVisible ? 'text-studio-muted hover:text-studio-text' : 'text-primary'
                    }`}
                    title={layer.isVisible ? 'Ocultar capa' : 'Mostrar capa'}
                  >
                    {layer.isVisible ? <Eye size={13} /> : <EyeOff size={13} />}
                  </button>

                  {layers.length > 1 && (
                    <button
                      onClick={(e) => handleDeleteLayer(e, layer.name)}
                      className="p-1 rounded opacity-0 group-hover:opacity-100 hover:bg-red-500/20 text-studio-muted hover:text-red-400 transition-all"
                      title="Eliminar capa"
                    >
                      <Trash2 size={13} />
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Layer Helper Info */}
      <div className="px-2 pt-3 border-t border-studio-line-subtle text-[11px] text-studio-faint flex items-center justify-between">
        <span>Total: {layers.length} {layers.length === 1 ? 'capa' : 'capas'}</span>
        <span className="font-mono text-[10px] text-primary/80">SVGCanvas Core</span>
      </div>
    </aside>
  );
};
