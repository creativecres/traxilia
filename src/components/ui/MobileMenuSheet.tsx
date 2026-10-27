import React from 'react';
import {
  X,
  Sparkles,
  Wand2,
  Shapes,
  Code2,
  ScanLine,
  ZoomIn,
  ZoomOut,
  Compass,
  Info,
  ExternalLink,
  ChevronRight,
  SlidersHorizontal,
  Check
} from 'lucide-react';
import { svgBridge } from '../../core/svgEngine/svgCanvasBridge';
import { useDocumentStore } from '../../store/documentStore';
import { ThemeModeSwitch } from './ThemeModeSwitch';

interface MobileMenuSheetProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenBrandKit: () => void;
  onOpenAutoTrace: () => void;
  onOpenShapes: () => void;
  onOpenParametric: () => void;
  onOpenSvgSource: () => void;
  onOpenCredits: () => void;
  isGoldenGridActive: boolean;
  onToggleGoldenGrid: () => void;
  isWireframeActive: boolean;
  onToggleWireframe: () => void;
}

export const MobileMenuSheet: React.FC<MobileMenuSheetProps> = ({
  isOpen,
  onClose,
  onOpenBrandKit,
  onOpenAutoTrace,
  onOpenShapes,
  onOpenParametric,
  onOpenSvgSource,
  onOpenCredits,
  isGoldenGridActive,
  onToggleGoldenGrid,
  isWireframeActive,
  onToggleWireframe,
}) => {
  const showClearSpace = useDocumentStore((state) => state.showClearSpace);
  const setShowClearSpace = useDocumentStore((state) => state.setShowClearSpace);
  if (!isOpen) return null;

  return (
    <div className="min-[1024px]:hidden fixed inset-0 z-50 flex flex-col justify-end animate-in fade-in duration-200">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/75 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Sheet Content */}
      <div className="relative z-10 w-full max-h-[85dvh] bg-[var(--color-bg-surface)] text-[var(--color-text-primary)] border-t border-[var(--color-border-main)] rounded-t-3xl shadow-2xl flex flex-col overflow-hidden animate-in slide-in-from-bottom duration-300">
        {/* Drag Pill Handle */}
        <div
          className="w-full flex justify-center py-2.5 bg-[var(--color-bg-panel-header)] shrink-0 cursor-pointer"
          onClick={onClose}
        >
          <div className="w-12 h-1.5 bg-[var(--color-text-muted)] opacity-40 rounded-full" />
        </div>

        {/* Sheet Header */}
        <div className="flex items-center justify-between px-5 py-3 border-b border-[var(--color-border-subtle)] bg-[var(--color-bg-panel-header)] shrink-0">
          <div className="flex items-center gap-2.5">
            <img
              src="/favicon.svg"
              alt="Logo Studio"
              className="w-7 h-7 rounded-lg border border-cyan-400/40 p-0.5 bg-studio-panel"
            />
            <div>
              <h3 className="text-sm font-black text-[var(--color-text-primary)] tracking-wide">
                HERRAMIENTAS & SUITE
              </h3>
              <p className="text-[10px] text-[var(--color-text-secondary)]">
                Funciones Pro de Logo Creator Studio PRO
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-bg-card-hover)] transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Scrollable Actions Container */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar pb-[max(5rem,calc(env(safe-area-inset-bottom)+4.5rem))]">
          
          {/* Official CreativeCR Free Resources Highlight Card */}
          <a
            href="https://creativecr.es/recursos-gratuitos.html"
            target="_self"
            className="block p-3.5 rounded-2xl bg-gradient-to-r from-blue-950/80 via-cyan-950/60 to-indigo-950/80 border border-cyan-500/40 hover:border-cyan-400 shadow-lg shadow-cyan-950/50 transition-all active:scale-[0.98] group"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="relative flex h-3 w-3 shrink-0">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-cyan-500"></span>
                </span>
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-black text-studio-text tracking-wider">CREATIVECR.ES</span>
                    <span className="text-[9px] uppercase font-bold px-1.5 py-0.2 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/40">Oficial</span>
                  </div>
                  <h4 className="text-xs font-bold text-cyan-300 mt-0.5 group-hover:text-cyan-200">
                    Recursos Gratuitos de Diseño
                  </h4>
                  <p className="text-[11px] text-studio-muted mt-0.5 leading-snug">
                    Descarga plantillas, vectores, paletas y herramientas sin costo en el portal oficial.
                  </p>
                </div>
              </div>
              <ExternalLink size={16} className="text-cyan-400 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform shrink-0 mt-1" />
            </div>
          </a>

          {/* Section: Specialized Studio Suites */}
          <div>
            <span className="text-[10px] font-bold text-studio-muted uppercase tracking-wider block mb-2 px-1">
              Suites Profesionales
            </span>
            <div className="grid grid-cols-2 gap-2">
              {/* Brand Kit */}
              <button
                onClick={() => {
                  onClose();
                  onOpenBrandKit();
                }}
                className="flex items-center gap-2.5 p-3 rounded-xl bg-studio-card hover:bg-studio-card-hover border border-studio-line text-left transition-all active:scale-95 cursor-pointer"
              >
                <div className="w-8 h-8 rounded-lg bg-amber-500/20 text-amber-300 flex items-center justify-center shrink-0">
                  <Sparkles size={16} />
                </div>
                <div className="overflow-hidden">
                  <div className="text-xs font-bold text-studio-text truncate">Brand Kit</div>
                  <div className="text-[10px] text-studio-muted truncate">Favicons & Redes</div>
                </div>
              </button>

              {/* Auto Trace */}
              <button
                onClick={() => {
                  onClose();
                  onOpenAutoTrace();
                }}
                className="flex items-center gap-2.5 p-3 rounded-xl bg-studio-card hover:bg-studio-card-hover border border-studio-line text-left transition-all active:scale-95 cursor-pointer"
              >
                <div className="w-8 h-8 rounded-lg bg-purple-500/20 text-purple-300 flex items-center justify-center shrink-0">
                  <Wand2 size={16} />
                </div>
                <div className="overflow-hidden">
                  <div className="text-xs font-bold text-studio-text truncate">Auto-Trace</div>
                  <div className="text-[10px] text-studio-muted truncate">Imagen a Vector</div>
                </div>
              </button>

              {/* Shapes Library */}
              <button
                onClick={() => {
                  onClose();
                  onOpenShapes();
                }}
                className="flex items-center gap-2.5 p-3 rounded-xl bg-studio-card hover:bg-studio-card-hover border border-studio-line text-left transition-all active:scale-95 cursor-pointer"
              >
                <div className="w-8 h-8 rounded-lg bg-cyan-500/20 text-cyan-300 flex items-center justify-center shrink-0">
                  <Shapes size={16} />
                </div>
                <div className="overflow-hidden">
                  <div className="text-xs font-bold text-studio-text truncate">Formas</div>
                  <div className="text-[10px] text-studio-muted truncate">12 Categorías</div>
                </div>
              </button>

              {/* Parametric Engine */}
              <button
                onClick={() => {
                  onClose();
                  onOpenParametric();
                }}
                className="flex items-center gap-2.5 p-3 rounded-xl bg-studio-card hover:bg-studio-card-hover border border-studio-line text-left transition-all active:scale-95 cursor-pointer"
              >
                <div className="w-8 h-8 rounded-lg bg-orange-500/20 text-orange-300 flex items-center justify-center shrink-0">
                  <SlidersHorizontal size={16} />
                </div>
                <div className="overflow-hidden">
                  <div className="text-xs font-bold text-studio-text truncate">Paramétrico</div>
                  <div className="text-[10px] text-studio-muted truncate">Isotipos Sagrados</div>
                </div>
              </button>
            </div>
          </div>

          {/* Section: Canvas & Viewport Modes */}
          <div>
            <span className="text-[10px] font-bold text-studio-muted uppercase tracking-wider block mb-2 px-1">
              Visualización y Guías
            </span>
            <div className="space-y-1.5">
              <div className="grid grid-cols-4 gap-2">
                <button
                  type="button"
                  onClick={() => svgBridge.zoomOut()}
                  className="min-h-12 flex flex-col items-center justify-center gap-0.5 rounded-xl bg-studio-card border border-studio-line text-studio-text text-[11px] font-semibold touch-manipulation"
                >
                  <ZoomOut size={16} />
                  Alejar
                </button>
                <button
                  type="button"
                  onClick={() => svgBridge.fitZoom()}
                  className="min-h-12 flex flex-col items-center justify-center gap-0.5 rounded-xl bg-studio-card border border-studio-line text-studio-text text-[11px] font-semibold touch-manipulation"
                >
                  Ajustar
                </button>
                <button
                  type="button"
                  onClick={() => svgBridge.resetZoom()}
                  className="min-h-12 flex items-center justify-center rounded-xl bg-studio-card border border-studio-line text-studio-text text-xs font-semibold touch-manipulation"
                >
                  100%
                </button>
                <button
                  type="button"
                  onClick={() => svgBridge.zoomIn()}
                  className="min-h-12 flex flex-col items-center justify-center gap-0.5 rounded-xl bg-studio-card border border-studio-line text-studio-text text-[11px] font-semibold touch-manipulation"
                >
                  <ZoomIn size={16} />
                  Acercar
                </button>
              </div>
              {/* Golden Ratio */}
              <button
                onClick={onToggleGoldenGrid}
                className={`w-full flex items-center justify-between p-3 rounded-xl border transition-all cursor-pointer ${
                  isGoldenGridActive
                    ? 'bg-cyan-500/15 border-cyan-400/50 text-studio-text'
                    : 'bg-studio-card border-studio-line text-studio-muted'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Compass size={16} className={isGoldenGridActive ? 'text-cyan-400' : 'text-studio-muted'} />
                  <span className="text-xs font-medium">Guías de Proporción Áurea (Φ)</span>
                </div>
                {isGoldenGridActive && <Check size={14} className="text-cyan-400" />}
              </button>
              <button
                type="button"
                onClick={() => setShowClearSpace(!showClearSpace)}
                className={`w-full flex items-center justify-between p-3 rounded-xl border transition-all cursor-pointer ${
                  showClearSpace
                    ? 'bg-amber-500/15 border-amber-400/50 text-studio-text'
                    : 'bg-studio-card border-studio-line text-studio-muted'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <ScanLine size={16} className={showClearSpace ? 'text-amber-300' : 'text-studio-muted'} />
                  <span className="text-xs font-medium">Área de reserva</span>
                </div>
                {showClearSpace && <Check size={14} className="text-amber-300" />}
              </button>

              {/* Wireframe Mode */}
              <button
                onClick={onToggleWireframe}
                className={`w-full flex items-center justify-between p-3 rounded-xl border transition-all cursor-pointer ${
                  isWireframeActive
                    ? 'bg-cyan-500/15 border-cyan-400/50 text-studio-text'
                    : 'bg-studio-card border-studio-line text-studio-muted'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <ScanLine size={16} className={isWireframeActive ? 'text-cyan-400' : 'text-studio-muted'} />
                  <span className="text-xs font-medium">Modo Contorno / Wireframe</span>
                </div>
                {isWireframeActive && <Check size={14} className="text-cyan-400" />}
              </button>

              <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[var(--color-bg-card)] border border-[var(--color-border-main)]">
                <span className="text-xs font-semibold text-[var(--color-text-primary)]">Tema de la herramienta</span>
                <ThemeModeSwitch />
              </div>

              {/* SVG Source Editor */}
              <button
                onClick={() => {
                  onClose();
                  onOpenSvgSource();
                }}
                className="w-full flex items-center justify-between p-3 rounded-xl bg-studio-card border border-studio-line text-studio-muted hover:text-studio-text transition-all cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <Code2 size={16} className="text-emerald-400" />
                  <span className="text-xs font-medium">Editor de Código Fuente SVG (XML)</span>
                </div>
                <ChevronRight size={14} className="text-studio-faint" />
              </button>

              {/* Credits & License */}
              <button
                onClick={() => {
                  onClose();
                  onOpenCredits();
                }}
                className="w-full flex items-center justify-between p-3 rounded-xl bg-studio-card border border-studio-line text-studio-muted hover:text-studio-text transition-all cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <Info size={16} className="text-cyan-400" />
                  <span className="text-xs font-medium">Créditos de Tecnología y Licencias</span>
                </div>
                <ChevronRight size={14} className="text-studio-faint" />
              </button>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};
