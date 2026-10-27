import React, { useRef, useState } from 'react';
import { svgBridge } from '../../core/svgEngine/svgCanvasBridge';
import { ArrowLeft, RefreshCw, Download, Maximize2, Minimize2, Check, Sparkles } from 'lucide-react';

interface SvgEditSuiteViewProps {
  onClose: () => void;
}

export const SvgEditSuiteView: React.FC<SvgEditSuiteViewProps> = ({ onClose }) => {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [syncStatus, setSyncStatus] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Sync current document from Logo Studio PRO into SVG-Edit on load
  const syncToSvgEdit = () => {
    try {
      const currentSvg = svgBridge.getSvgString();
      if (!currentSvg || !iframeRef.current?.contentWindow) return;

      const iframeWin = iframeRef.current.contentWindow as any;
      if (iframeWin.svgEditor?.svgCanvas?.setSvgString) {
        iframeWin.svgEditor.svgCanvas.setSvgString(currentSvg);
        setSyncStatus('✓ Sincronizado a SVG-Edit Suite');
        setTimeout(() => setSyncStatus(null), 2000);
      }
    } catch (e: any) {
      console.warn('Sync to SvgEdit error:', e);
    }
  };

  // Sync SVG from SVG-Edit suite back to Logo Studio PRO
  const syncBackToLogoStudio = () => {
    try {
      if (!iframeRef.current?.contentWindow) return;
      const iframeWin = iframeRef.current.contentWindow as any;

      let svgStr = '';
      if (iframeWin.svgEditor?.svgCanvas?.getSvgString) {
        svgStr = iframeWin.svgEditor.svgCanvas.getSvgString();
      }

      if (svgStr) {
        svgBridge.setSvgString(svgStr);
        setSyncStatus('✓ Sincronizado a Logo Studio PRO');
        setTimeout(() => setSyncStatus(null), 2000);
      }
    } catch (e: any) {
      console.warn('Sync from SvgEdit error:', e);
    }
  };

  const handleIframeLoad = () => {
    setIsLoaded(true);
    // Give SVG-Edit a brief moment to finish its internal init then inject our current SVG
    setTimeout(() => {
      syncToSvgEdit();
    }, 800);
  };

  return (
    <div className={`fixed inset-0 z-40 bg-studio-panel flex flex-col ${isFullscreen ? 'z-50' : 'top-10'}`}>
      {/* Top Suite Toolbar */}
      <div className="h-11 bg-studio-header border-b border-studio-line px-4 flex items-center justify-between text-studio-text select-none shadow-md">
        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              syncBackToLogoStudio();
              onClose();
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary hover:bg-primary/90 text-white text-xs font-semibold shadow-md shadow-primary/20 transition-all hover:scale-105"
          >
            <ArrowLeft size={14} />
            <span>Guardar y Volver a Logo Studio</span>
          </button>

          <div className="h-4 w-[1px] bg-studio-card-hover" />

          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-studio-text tracking-wide flex items-center gap-1.5">
              <Sparkles size={14} className="text-amber-400" />
              SVG-Edit Suite Completa (svgedit.netlify.app)
            </span>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
              Modo Clásico Oficial
            </span>
          </div>
        </div>

        {/* Sync Controls */}
        <div className="flex items-center gap-2 text-xs">
          {syncStatus && (
            <span className="text-emerald-400 font-medium flex items-center gap-1 bg-emerald-500/10 px-2.5 py-1 rounded-md border border-emerald-500/20 animate-fade-in">
              <Check size={13} /> {syncStatus}
            </span>
          )}

          <button
            onClick={syncToSvgEdit}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-studio-card hover:bg-studio-card-hover text-studio-muted hover:text-studio-text transition-colors border border-studio-line-subtle text-[11px]"
            title="Enviar el diseño de Logo Studio hacia este editor"
          >
            <RefreshCw size={12} /> Traer de Logo Studio
          </button>

          <button
            onClick={syncBackToLogoStudio}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-studio-card hover:bg-studio-card-hover text-studio-muted hover:text-studio-text transition-colors border border-studio-line-subtle text-[11px]"
            title="Enviar los cambios hechos en SVG-Edit hacia Logo Studio"
          >
            <Download size={12} /> Aplicar a Logo Studio
          </button>

          <button
            onClick={() => setIsFullscreen(!isFullscreen)}
            className="p-1.5 rounded-md hover:bg-studio-card-hover text-studio-muted hover:text-studio-text transition-colors"
            title={isFullscreen ? 'Salir de Pantalla Completa' : 'Pantalla Completa'}
          >
            {isFullscreen ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
          </button>
        </div>
      </div>

      {/* Embedded Suite Frame */}
      <div className="flex-1 relative w-full h-full bg-studio-app overflow-hidden">
        {!isLoaded && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-studio-muted bg-studio-app">
            <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            <p className="text-xs font-medium">Iniciando Suite SVG-Edit Completa...</p>
          </div>
        )}

        <iframe
          ref={iframeRef}
          src="/svgedit-master/src/editor/index.html"
          title="SVG-Edit Master Suite"
          onLoad={handleIframeLoad}
          className="w-full h-full border-none"
        />
      </div>
    </div>
  );
};
