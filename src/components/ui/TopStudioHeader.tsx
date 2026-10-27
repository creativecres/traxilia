import React, { useState, useEffect, useRef } from 'react';
import { svgBridge } from '../../core/svgEngine/svgCanvasBridge';
import {
  Download, ChevronDown, Check, FileCode, ImageIcon, ExternalLink, Maximize2,
  Undo2, Redo2, ZoomIn, ZoomOut, FolderOpen, Sparkles,
} from 'lucide-react';
import { exportLogoProFile } from '../../core/storage/projectDb';
import { exportBrandPackage } from '../../core/brand/brandPackage';
import { ThemeModeSwitch } from './ThemeModeSwitch';
import { StudioRibbon } from './StudioRibbon';

interface TopStudioHeaderProps {
  onOpenProjectsModal?: () => void;
  onOpenBrandKitModal?: (section?: 'assets' | 'palette' | 'mockups' | 'variants' | 'proofs') => void;
  onOpenAutoTraceModal?: () => void;
  onOpenShapesModal: () => void;
  onOpenSvgSourceModal: () => void;
  onToggleParametric: () => void;
  isParametricActive: boolean;
  onOpenCreditsModal: () => void;
  onToggleProperties?: () => void;
  isPropertiesActive?: boolean;
  onOpenPrint?: () => void;
}

export const TopStudioHeader: React.FC<TopStudioHeaderProps> = ({
  onOpenProjectsModal,
  onOpenBrandKitModal,
  onOpenAutoTraceModal,
  onOpenShapesModal,
  onOpenSvgSourceModal,
  onToggleParametric,
  isParametricActive,
  onOpenCreditsModal,
  onToggleProperties,
  isPropertiesActive = true,
  onOpenPrint,
}) => {
  const [showExportMenu, setShowExportMenu] = useState(false);
  const exportMenuRef = useRef<HTMLDivElement>(null);
  const [exportNotice, setExportNotice] = useState<string | null>(null);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);
  const [zoomPercent, setZoomPercent] = useState(100);
  const [isWireframe, setIsWireframe] = useState(false);

  useEffect(() => {
    const updateHeaderState = () => {
      setCanUndo(svgBridge.canUndo());
      setCanRedo(svgBridge.canRedo());
      setZoomPercent(Math.round(svgBridge.getZoom() * 100));
      setIsWireframe(svgBridge.isWireframe());
    };

    updateHeaderState();
    const unsubscribe = svgBridge.subscribe(() => {
      updateHeaderState();
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!showExportMenu) return undefined;
    const closeOnOutside = (event: PointerEvent) => {
      const root = exportMenuRef.current;
      if (root && event.target instanceof Node && root.contains(event.target)) return;
      setShowExportMenu(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setShowExportMenu(false);
    };
    document.addEventListener('pointerdown', closeOnOutside);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOnOutside);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [showExportMenu]);

  const handleToggleWireframe = () => {
    const next = svgBridge.toggleWireframe();
    setIsWireframe(next);
  };

  const triggerNotice = (msg: string) => {
    setExportNotice(msg);
    setTimeout(() => setExportNotice(null), 2500);
  };

  const handleExportSVG = () => {
    svgBridge.exportSVG();
    triggerNotice('✓ SVG Exportado');
    setShowExportMenu(false);
  };

  const handleExportPNG = async (scale: number = 2) => {
    setShowExportMenu(false);
    try {
      const ok = await svgBridge.exportRaster('png', scale);
      triggerNotice(ok ? `✓ PNG ${scale === 4 ? '4K Ultra' : 'HD'} Exportado` : 'No se pudo exportar el PNG');
    } catch (e) {
      console.warn('Export PNG error:', e);
      triggerNotice('No se pudo exportar el PNG');
    }
  };

  const handleExportPDF = async () => {
    try {
      await svgBridge.exportPDF();
      triggerNotice('✓ PDF Vectorial Generado');
    } catch (e) {
      console.warn('PDF export error:', e);
      triggerNotice('⚠️ Error en PDF');
    }
    setShowExportMenu(false);
  };

  return (
    <header className="shrink-0 bg-[var(--color-bg-header)] text-[var(--color-text-primary)] border-b border-[var(--color-border-main)] z-30 select-none shadow-sm relative overflow-visible transition-colors duration-200">
      <div className="flex h-14 items-center gap-2 overflow-visible px-2 sm:px-3 md:px-4">
      {/* Left: High-Contrast Logo & Studio Branding */}
      <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3 overflow-hidden">
        <div className="flex items-center gap-2.5 shrink-0">
          <img
            src="/favicon.svg"
            alt="Logo Creator Studio PRO"
            className="w-8 h-8 rounded-xl shadow-lg shadow-cyan-500/25 border border-cyan-400/40 ring-1 ring-studio-line shrink-0 object-contain p-0.5 bg-studio-panel"
          />
          <div>
            <div className="flex items-center gap-1.5 leading-none">
              <span className="hidden min-[480px]:inline font-black text-xs sm:text-sm tracking-wider text-[var(--color-text-primary)] drop-shadow-sm">LOGO CREATOR</span>
              <span className="font-black text-xs sm:text-sm text-[var(--color-accent-cyan)] italic tracking-tight drop-shadow-sm">STUDIO PRO</span>
            </div>
            <span className="text-[9px] text-[var(--color-text-secondary)] font-medium tracking-normal block mt-0.5 hidden sm:block">Suite Vectorial Profesional • CreativeCR</span>
          </div>
        </div>

        <div className="h-5 w-px bg-[var(--color-border-main)] hidden lg:block shrink-0" />

        {/* Undo / Redo Global Controls */}
        <div className="flex items-center gap-1 bg-[var(--color-bg-card)] p-1 rounded-xl border border-[var(--color-border-subtle)] shrink-0">
          <button
            onClick={() => svgBridge.undo()}
            disabled={!canUndo}
            className={`p-1.5 rounded-lg transition-colors ${
              canUndo ? 'text-[var(--color-text-primary)] hover:bg-[var(--color-bg-card-hover)]' : 'text-[var(--color-text-muted)] cursor-not-allowed opacity-40'
            }`}
            title="Deshacer (Ctrl+Z)"
          >
            <Undo2 size={14} />
          </button>
          <button
            onClick={() => svgBridge.redo()}
            disabled={!canRedo}
            className={`p-1.5 rounded-lg transition-colors ${
              canRedo ? 'text-[var(--color-text-primary)] hover:bg-[var(--color-bg-card-hover)]' : 'text-[var(--color-text-muted)] cursor-not-allowed opacity-40'
            }`}
            title="Rehacer (Ctrl+Y)"
          >
            <Redo2 size={14} />
          </button>
        </div>

        <ThemeModeSwitch />

        {/* Zoom Viewport Controls */}
        <div className="hidden sm:flex items-center gap-1 bg-[var(--color-bg-card)] px-1.5 py-1 rounded-xl border border-[var(--color-border-subtle)] text-xs text-[var(--color-text-secondary)] shrink-0">
          <button
            onClick={() => svgBridge.zoomOut()}
            className="p-1 hover:bg-[var(--color-bg-card-hover)] rounded text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] transition-colors"
            title="Alejar Lienzo (Ctrl+-)"
          >
            <ZoomOut size={13} />
          </button>
          <button
            id="btn-zoom-100"
            onClick={() => svgBridge.resetZoom()}
            className="px-1.5 py-0.5 font-mono text-[11px] hover:text-cyan-400 transition-colors"
            title="Zoom real al 100%, centrado (Ctrl+0)"
          >
            {zoomPercent}%
          </button>
          <button
            id="btn-zoom-fit"
            onClick={() => svgBridge.fitZoom()}
            className="flex items-center gap-1 px-1.5 py-0.5 hover:text-cyan-400 transition-colors"
            title="Ajustar la hoja completa dentro de la pantalla"
          >
            <Maximize2 size={12} />
            <span className="hidden xl:inline">Ajustar</span>
          </button>
          <button
            onClick={() => svgBridge.zoomIn()}
            className="p-1 hover:bg-[var(--color-bg-card-hover)] rounded text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] transition-colors"
            title="Acercar Lienzo (Ctrl++)"
          >
            <ZoomIn size={13} />
          </button>
        </div>

      </div>

      {/* Right: Export & Official CreativeCR.es Badge */}
      <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
        {/* Notice Badge */}
        {exportNotice && (
          <span className="text-xs text-cyan-300 bg-cyan-950/80 border border-cyan-500/40 px-2.5 py-1 rounded-lg flex items-center gap-1.5 shadow-md shadow-cyan-500/10 font-medium shrink-0">
            <Check size={13} className="text-cyan-400" /> {exportNotice}
          </span>
        )}

        {/* Export Pro Action Menu */}
        <div ref={exportMenuRef} className="relative shrink-0">
          <button
            id="btn-export-menu"
            onClick={() => setShowExportMenu(!showExportMenu)}
            className="flex items-center gap-1.5 sm:gap-2 px-3 sm:px-3.5 py-2 bg-gradient-to-r from-blue-600 via-cyan-600 to-teal-500 hover:from-blue-500 hover:to-cyan-400 text-white text-xs font-bold rounded-xl shadow-lg shadow-cyan-500/25 transition-all active:scale-95 shrink-0"
          >
            <Download size={16} />
            <span className="hidden sm:inline">Exportar</span>
            <ChevronDown size={13} className={`transition-transform duration-200 ${showExportMenu ? 'rotate-180' : ''}`} />
          </button>

          {showExportMenu && (
            <div id="export-menu" className="absolute right-0 top-full z-[80] mt-2 flex w-52 flex-col gap-1 rounded-2xl border border-[var(--color-border-main)] bg-[var(--color-bg-surface)] p-2 text-[var(--color-text-primary)] shadow-2xl">
              <button
                onClick={() => {
                  void exportLogoProFile();
                  triggerNotice('✓ Proyecto .logopro Descargado');
                  setShowExportMenu(false);
                }}
                className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-card-hover)] hover:text-[var(--color-text-primary)] transition-colors text-left cursor-pointer"
              >
                <FolderOpen size={15} className="text-blue-500 shrink-0" />
                <div>
                  <div className="font-semibold text-[var(--color-text-primary)]">Proyecto .logopro</div>
                  <div className="text-[10px] text-[var(--color-text-muted)]">Guardar editable completo</div>
                </div>
              </button>

              {onOpenBrandKitModal && (
                <button
                  onClick={() => {
                    onOpenBrandKitModal();
                    setShowExportMenu(false);
                  }}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-card-hover)] hover:text-[var(--color-text-primary)] transition-colors text-left cursor-pointer"
                >
                  <Sparkles size={15} className="text-amber-500 shrink-0" />
                  <div>
                    <div className="font-semibold text-[var(--color-text-primary)]">Brand Kit Completo...</div>
                  <div className="text-[10px] text-[var(--color-text-muted)]">Favicons, Redes y Paleta</div>
                </div>
              </button>
              )}

              <button
                type="button"
                onClick={() => {
                  void exportBrandPackage().then((result) => {
                    if (result.ok) triggerNotice('✓ Paquete de marca descargado');
                    else if (result.cancelled) triggerNotice('Paquete cancelado');
                  });
                  setShowExportMenu(false);
                }}
                className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-card-hover)] hover:text-[var(--color-text-primary)] transition-colors text-left cursor-pointer"
              >
                <Download size={15} className="text-teal-400 shrink-0" />
                <div>
                  <div className="font-semibold text-[var(--color-text-primary)]">Paquete de marca</div>
                  <div className="text-[10px] text-[var(--color-text-muted)]">Variantes, pruebas y manual</div>
                </div>
              </button>

              <button
                id="btn-export-svg"
                onClick={handleExportSVG}
                className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-card-hover)] hover:text-[var(--color-text-primary)] transition-colors text-left border-t border-[var(--color-border-subtle)] pt-1.5 cursor-pointer"
              >
                <FileCode size={15} className="text-cyan-500 shrink-0" />
                <div>
                  <div className="font-semibold text-[var(--color-text-primary)]">Vector SVG (.svg)</div>
                  <div className="text-[10px] text-[var(--color-text-muted)]">Escalable infinito sin pérdida</div>
                </div>
              </button>

              <button
                id="btn-export-png"
                onClick={() => handleExportPNG(2)}
                className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-card-hover)] hover:text-[var(--color-text-primary)] transition-colors text-left cursor-pointer"
              >
                <ImageIcon size={15} className="text-emerald-500 shrink-0" />
                <div>
                  <div className="font-semibold text-[var(--color-text-primary)]">PNG HD (2x)</div>
                  <div className="text-[10px] text-[var(--color-text-muted)]">Fondo transparente nítido</div>
                </div>
              </button>

              <button
                id="btn-export-png-4k"
                onClick={() => handleExportPNG(4)}
                className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-card-hover)] hover:text-[var(--color-text-primary)] transition-colors text-left cursor-pointer"
              >
                <Sparkles size={15} className="text-amber-500 shrink-0" />
                <div>
                  <div className="font-semibold text-[var(--color-text-primary)]">PNG 4K Ultra (4x)</div>
                  <div className="text-[10px] text-[var(--color-text-muted)]">Máxima resolución imprenta</div>
                </div>
              </button>

              <button
                id="btn-export-pdf"
                onClick={handleExportPDF}
                className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-card-hover)] hover:text-[var(--color-text-primary)] transition-colors text-left border-t border-[var(--color-border-subtle)] mt-1 pt-2 cursor-pointer"
              >
                <Download size={15} className="text-purple-500 shrink-0" />
                <div>
                  <div className="font-semibold text-[var(--color-text-primary)]">PDF Vectorial Imprenta</div>
                  <div className="text-[10px] text-[var(--color-text-muted)]">Curvas vectoriales reales</div>
                </div>
              </button>
            </div>
          )}
        </div>

        {/* CreativeCR.es Official Brand Link Badge */}
        <a
          href="https://creativecr.es/recursos-gratuitos.html"
          target="_self"
          className="hidden xl:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-gradient-to-r from-blue-950/60 via-cyan-950/40 to-indigo-950/60 hover:from-blue-900/80 hover:to-cyan-900/80 text-cyan-300 border border-cyan-500/35 hover:border-cyan-400/70 transition-all shadow-md shadow-cyan-500/10 group select-none cursor-pointer shrink-0"
          title="Recursos Gratuitos de Diseño - CreativeCR.es"
        >
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-cyan-500"></span>
          </span>
          <span className="font-black text-[10px] sm:text-[11px] tracking-wider text-studio-text group-hover:text-cyan-200 hidden min-[1024px]:inline">CREATIVECR.ES</span>
          <span className="font-black text-[10px] tracking-wider text-studio-text group-hover:text-cyan-200 min-[1024px]:hidden">RECURSOS</span>
          <ExternalLink size={11} className="text-cyan-400 opacity-75 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
        </a>
      </div>
      </div>
      <StudioRibbon
        onOpenProjects={onOpenProjectsModal}
        onOpenBrandKit={onOpenBrandKitModal}
        onOpenAutoTrace={onOpenAutoTraceModal}
        onOpenShapes={onOpenShapesModal}
        onOpenSvgSource={onOpenSvgSourceModal}
        onOpenCredits={onOpenCreditsModal}
        onToggleParametric={onToggleParametric}
        isParametricActive={isParametricActive}
        onToggleProperties={onToggleProperties}
        isPropertiesActive={isPropertiesActive}
        isWireframe={isWireframe}
        onToggleWireframe={handleToggleWireframe}
        onOpenPrint={onOpenPrint}
      />
    </header>
  );
};
