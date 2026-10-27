import React from 'react';
import {
  Palette,
  Sliders,
  Layers,
  FolderOpen,
  Menu,
  Sparkles
} from 'lucide-react';

interface MobileBottomNavProps {
  activeSheet: 'none' | 'properties' | 'layers' | 'menu';
  onToggleSheet: (sheet: 'properties' | 'layers' | 'menu') => void;
  onOpenProjects: () => void;
  hasSelection?: boolean;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  activeSheet,
  onToggleSheet,
  onOpenProjects,
  hasSelection = false,
}) => {
  return (
    <nav
      className="min-[1024px]:hidden fixed bottom-0 left-0 right-0 z-40 bg-[var(--color-bg-panel-glass)] backdrop-blur-xl border-t border-studio-line px-1 pt-1 pb-[max(0.35rem,env(safe-area-inset-bottom))] flex items-stretch justify-around select-none shadow-[0_-8px_25px_rgba(0,0,0,0.6)]"
      style={{ touchAction: 'manipulation' }}
    >
      {/* 1. Lienzo (Canvas / Tools Focus) */}
      <button
        onClick={() => {
          if (activeSheet !== 'none') {
            onToggleSheet(activeSheet as any); // close current
          }
        }}
        className={`flex flex-1 flex-col items-center justify-center min-h-12 min-w-11 py-1.5 px-1 rounded-xl transition-all cursor-pointer touch-manipulation ${
          activeSheet === 'none'
            ? 'text-cyan-400 font-bold'
            : 'text-studio-muted hover:text-studio-text'
        }`}
        title="Lienzo de Diseño"
      >
        <Palette size={22} className={activeSheet === 'none' ? 'scale-110 drop-shadow-[0_0_8px_rgba(0,240,255,0.6)]' : ''} />
        <span className="text-[10px] mt-0.5 tracking-tight">Lienzo</span>
      </button>

      {/* 2. Propiedades (Properties Sheet) */}
      <button
        onClick={() => onToggleSheet('properties')}
        className={`relative flex flex-1 flex-col items-center justify-center min-h-12 min-w-11 py-1.5 px-1 rounded-xl transition-all cursor-pointer touch-manipulation ${
          activeSheet === 'properties'
            ? 'text-cyan-400 font-bold'
            : 'text-studio-muted hover:text-studio-text'
        }`}
        title="Panel de Propiedades y Estilos"
      >
        {hasSelection && (
          <span className="absolute top-1 right-2.5 w-2 h-2 rounded-full bg-cyan-400 animate-pulse ring-2 ring-studio-panel" />
        )}
        <Sliders size={22} className={activeSheet === 'properties' ? 'scale-110 drop-shadow-[0_0_8px_rgba(0,240,255,0.6)]' : ''} />
        <span className="text-[10px] mt-0.5 tracking-tight">Propiedades</span>
      </button>

      {/* 3. Capas (Layers Sheet) */}
      <button
        onClick={() => onToggleSheet('layers')}
        className={`flex flex-1 flex-col items-center justify-center min-h-12 min-w-11 py-1.5 px-1 rounded-xl transition-all cursor-pointer touch-manipulation ${
          activeSheet === 'layers'
            ? 'text-cyan-400 font-bold'
            : 'text-studio-muted hover:text-studio-text'
        }`}
        title="Árbol de Capas"
      >
        <Layers size={22} className={activeSheet === 'layers' ? 'scale-110 drop-shadow-[0_0_8px_rgba(0,240,255,0.6)]' : ''} />
        <span className="text-[10px] mt-0.5 tracking-tight">Capas</span>
      </button>

      {/* 4. Proyectos (Modal) */}
      <button
        onClick={onOpenProjects}
        className="flex flex-1 flex-col items-center justify-center min-h-12 min-w-11 py-1.5 px-1 rounded-xl text-studio-muted hover:text-studio-text transition-all cursor-pointer touch-manipulation"
        title="Mis Proyectos Guardados"
      >
        <FolderOpen size={22} />
        <span className="text-[10px] mt-0.5 tracking-tight">Proyectos</span>
      </button>

      {/* 5. Más / Suite Menu Sheet */}
      <button
        onClick={() => onToggleSheet('menu')}
        className={`flex flex-1 flex-col items-center justify-center min-h-12 min-w-11 py-1.5 px-1 rounded-xl transition-all cursor-pointer touch-manipulation ${
          activeSheet === 'menu'
            ? 'text-cyan-400 font-bold'
            : 'text-studio-muted hover:text-studio-text'
        }`}
        title="Menú de Herramientas y Recursos"
      >
        <div className="relative">
          <Menu size={22} className={activeSheet === 'menu' ? 'scale-110' : ''} />
          <Sparkles size={9} className="absolute -top-1 -right-1 text-amber-400" />
        </div>
        <span className="text-[10px] mt-0.5 tracking-tight">Más</span>
      </button>
    </nav>
  );
};
