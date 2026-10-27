import React, { useState, useMemo } from 'react';
import { svgBridge } from '../../core/svgEngine/svgCanvasBridge';
import {
  SHAPE_CATEGORIES,
  ALL_PREDEFINED_SHAPES,
  type PredefinedShape,
} from '../../core/svgEngine/shapesCatalog';
import {
  Shapes, Search, X, Check,
  Square, ArrowRight, Sparkles, GitBranch,
  MessageSquare, Cat, Box, Music, Gamepad2, Cpu, Hash, Compass, Shield
} from 'lucide-react';

interface ShapesLibraryModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const CATEGORY_ICONS: Record<string, React.ReactNode> = {
  basic: <Square size={14} />,
  arrow: <ArrowRight size={14} />,
  symbol: <Sparkles size={14} />,
  flowchart: <GitBranch size={14} />,
  dialog_balloon: <MessageSquare size={14} />,
  animal: <Cat size={14} />,
  object: <Box size={14} />,
  music: <Music size={14} />,
  game: <Gamepad2 size={14} />,
  electronics: <Cpu size={14} />,
  math: <Hash size={14} />,
  misc: <Compass size={14} />,
  marca: <Shield size={14} />,
};

export const ShapesLibraryModal: React.FC<ShapesLibraryModalProps> = ({ isOpen, onClose }) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('basic');
  const [searchQuery, setSearchQuery] = useState('');
  const [justInserted, setJustInserted] = useState<string | null>(null);

  const displayedShapes = useMemo(() => {
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      return ALL_PREDEFINED_SHAPES.filter(
        (s) => s.name.toLowerCase().includes(q) || s.category.toLowerCase().includes(q)
      );
    }
    const cat = SHAPE_CATEGORIES.find((c) => c.id === selectedCategory);
    return cat ? cat.shapes : [];
  }, [selectedCategory, searchQuery]);

  if (!isOpen) return null;

  const handleInsert = (shape: PredefinedShape) => {
    svgBridge.insertPredefinedShape(shape.d, shape.name);
    setJustInserted(shape.id);
    setTimeout(() => {
      setJustInserted(null);
    }, 1200);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md md:p-4">
      <div className="relative w-full md:max-w-5xl h-full md:h-[85vh] bg-[var(--color-bg-surface)] border-0 md:border md:border-[var(--color-border-main)] rounded-none md:rounded-2xl shadow-2xl flex flex-col overflow-hidden text-[var(--color-text-primary)] transition-colors duration-200">
        {/* Header */}
        <div className="flex items-center justify-between px-4 md:px-6 py-3.5 md:py-4 border-b border-[var(--color-border-main)] bg-[var(--color-bg-header)] shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-primary/20 flex items-center justify-center text-primary">
              <Shapes size={20} />
            </div>
            <div>
              <h2 className="text-base font-semibold text-[var(--color-text-primary)] tracking-wide">Biblioteca de Formas Vectoriales (ext-shapes)</h2>
              <p className="text-xs text-[var(--color-text-secondary)]">Colección completa de figuras prediseñadas listas para logotipos</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-[var(--color-border-main)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Search bar & filter summary */}
        <div className="flex items-center justify-between px-4 md:px-6 py-2.5 md:py-3 bg-[var(--color-bg-app)] border-b border-[var(--color-border-subtle)] gap-3 shrink-0">
          <div className="relative flex-1 max-w-md">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]" />
            <input
              type="text"
              placeholder="Buscar entre cientos de formas vectoriales..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-[var(--color-bg-input)] border border-[var(--color-border-main)] rounded-xl text-xs text-[var(--color-text-primary)] placeholder-[var(--color-text-muted)] focus:outline-none focus:border-primary/50"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] text-xs"
              >
                ✕
              </button>
            )}
          </div>
          <div className="text-xs text-[var(--color-text-secondary)] hidden sm:block">
            {displayedShapes.length > 72 ? `72 de ${displayedShapes.length} formas` : `${displayedShapes.length} formas disponibles`}
          </div>
        </div>

        {/* Content Layout */}
        <div className="flex flex-col md:flex-row flex-1 overflow-hidden">
          {/* Categories Sidebar */}
          {!searchQuery && (
            <aside className="w-full md:w-56 border-b md:border-b-0 md:border-r border-[var(--color-border-main)] bg-[var(--color-bg-app)] p-2 md:p-3 flex flex-row md:flex-col gap-1 overflow-x-auto md:overflow-y-auto shrink-0 custom-scrollbar">
              <span className="text-[10px] font-semibold text-[var(--color-text-muted)] uppercase tracking-widest px-3 py-1.5">
                Categorías
              </span>
              {SHAPE_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-all text-left ${
                    selectedCategory === cat.id
                      ? 'bg-primary text-white shadow-lg shadow-primary/20'
                      : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-border-main)]'
                  }`}
                >
                  <span className={selectedCategory === cat.id ? 'text-white' : 'text-[var(--color-text-muted)]'}>
                    {CATEGORY_ICONS[cat.id] || <Box size={14} />}
                  </span>
                  <span className="flex-1 truncate">{cat.title}</span>
                  <span className="text-[10px] opacity-60">{cat.shapes.length}</span>
                </button>
              ))}
            </aside>
          )}

          {/* Shapes Grid */}
          <main className="flex-1 p-6 overflow-y-auto custom-scrollbar bg-[var(--color-bg-app)]">
            {displayedShapes.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-[var(--color-text-muted)] gap-2">
                <Shapes size={36} className="opacity-40" />
                <p className="text-sm">No se encontraron formas para esta búsqueda.</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
                {displayedShapes.slice(0, 72).map((shape) => {
                  const isInserted = justInserted === shape.id;
                  return (
                    <div
                      key={shape.id}
                      onClick={() => handleInsert(shape)}
                      title={`Clic para insertar ${shape.name}`}
                      className="group relative flex flex-col items-center p-3 rounded-xl bg-[var(--color-bg-card)] border border-[var(--color-border-subtle)] hover:border-primary/50 hover:bg-[var(--color-bg-surface)] cursor-pointer transition-all hover:scale-105 shadow-md"
                    >
                      {/* SVG Preview */}
                      <div className="w-20 h-20 flex items-center justify-center p-2 rounded-lg bg-[var(--color-bg-surface)] border border-[var(--color-border-main)] group-hover:border-primary/30 transition-all">
                        <svg
                          viewBox={shape.viewBox || '0 0 300 300'}
                          className="w-full h-full text-cyan-500 group-hover:text-primary transition-colors fill-current"
                        >
                          <path d={shape.d} />
                        </svg>
                      </div>

                      <span className="mt-2 text-[11px] font-medium text-[var(--color-text-secondary)] group-hover:text-[var(--color-text-primary)] text-center truncate w-full">
                        {shape.name}
                      </span>

                      {/* Inserted feedback badge */}
                      {isInserted && (
                        <div className="absolute inset-0 bg-primary/90 backdrop-blur-xs rounded-xl flex items-center justify-center text-white text-xs font-semibold gap-1 animate-fade-in">
                          <Check size={16} /> Insertado
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </main>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-3 border-t border-[var(--color-border-main)] bg-[var(--color-bg-header)] text-xs text-[var(--color-text-secondary)]">
          <span>Haz clic sobre cualquier figura para insertarla directamente en el lienzo activo.</span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-[var(--color-bg-card)] hover:bg-[var(--color-border-main)] text-[var(--color-text-primary)] font-medium transition-colors"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
};
