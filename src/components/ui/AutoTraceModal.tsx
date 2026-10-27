import React, { useState, useEffect, useRef } from 'react';
import {
  X, Wand2, Upload, Sliders, Sparkles
} from 'lucide-react';
import { traceImageToSvg, type TraceOptions, type TraceResult } from '../../core/tracer/autoTraceEngine';
import { svgBridge } from '../../core/svgEngine/svgCanvasBridge';
import { REPLICATE_COST_NOTICE, vectorizeColorImage } from '../../core/brand/replicateClient';

interface AutoTraceModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AutoTraceModal: React.FC<AutoTraceModalProps> = ({ isOpen, onClose }) => {
  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [threshold, setThreshold] = useState<number>(128);
  const [smoothing, setSmoothing] = useState<number>(2);
  const [minArea, setMinArea] = useState<number>(10);
  const [invert, setInvert] = useState<boolean>(false);
  const [traceResult, setTraceResult] = useState<TraceResult | null>(null);
  const [isTracing, setIsTracing] = useState<boolean>(false);
  const [colorBusy, setColorBusy] = useState(false);
  const [colorError, setColorError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (imageSrc) {
      runTrace();
    }
  }, [imageSrc, threshold, smoothing, minArea, invert]);

  if (!isOpen) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (ev) => {
        setImageSrc(ev.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const runTrace = async () => {
    if (!imageSrc) return;
    setIsTracing(true);
    try {
      const options: TraceOptions = {
        threshold,
        smoothing,
        minArea,
        invert
      };
      const result = await traceImageToSvg(imageSrc, options);
      setTraceResult(result);
    } catch (err) {
      console.error('Error tracing image:', err);
    } finally {
      setIsTracing(false);
    }
  };

  const handleVectorizeColor = async () => {
    if (!imageSrc) return;
    if (!window.confirm(REPLICATE_COST_NOTICE)) return;
    setColorBusy(true);
    setColorError(null);
    try {
      await vectorizeColorImage(imageSrc);
      onClose();
    } catch (err) {
      setColorError(err instanceof Error ? err.message : 'No se pudo vectorizar a color.');
    } finally {
      setColorBusy(false);
    }
  };

  const handleInsertToCanvas = () => {
    if (!traceResult || !traceResult.pathData) return;

    const svgContent = svgBridge.canvas?.getSvgContent?.() || document.getElementById('svgcontent');
    if (!svgContent) return;

    const svgDoc = svgContent.ownerDocument || document;
    const currentLayer = svgBridge.canvas?.getCurrentDrawing?.()?.getCurrentLayer?.() || svgContent;

    const newPath = svgDoc.createElementNS('http://www.w3.org/2000/svg', 'path');
    newPath.setAttribute('id', `traced-vector-${Date.now()}`);
    newPath.setAttribute('d', traceResult.pathData);
    newPath.setAttribute('fill', '#00f0ff');
    newPath.setAttribute('stroke', '#ffffff');
    newPath.setAttribute('stroke-width', '1');
    newPath.setAttribute('transform', 'translate(100, 100) scale(0.8)');

    currentLayer.appendChild(newPath);

    if (svgBridge.canvas?.selectOnly) {
      svgBridge.canvas.selectOnly([newPath], true);
    }
    svgBridge.syncSelectedElementState();
    svgBridge.updateLayers();
    svgBridge.notify('changed');
    svgBridge.notify('layers-tree-changed');

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center md:p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full md:max-w-4xl h-full md:h-auto md:max-h-[90vh] flex flex-col rounded-none md:rounded-2xl bg-studio-panel border-0 md:border md:border-cyan-500/20 shadow-2xl shadow-cyan-950/50 text-studio-text overflow-hidden">
        
        {/* Header */}
        <div className="flex items-center justify-between px-4 md:px-6 py-3.5 md:py-4 border-b border-studio-line bg-studio-header shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-purple-500 to-cyan-500 flex items-center justify-center shadow-lg shadow-cyan-500/20">
              <Wand2 size={18} className="text-studio-text" />
            </div>
            <div>
              <h2 className="text-base font-bold text-studio-text tracking-wide">
                Image to Vector (Auto-Trace Inteligente)
              </h2>
              <p className="text-xs text-studio-muted">
                Convierte bocetos, logotipos rasterizados y dibujos en curvas vectoriales Bézier editables
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-studio-muted hover:text-studio-text hover:bg-studio-card-hover transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-6 flex flex-col md:flex-row gap-6 min-h-[380px]">
          
          {/* Left Column: Upload & Live Previews */}
          <div className="flex-1 flex flex-col gap-4">
            {!imageSrc ? (
              <div
                onClick={() => fileInputRef.current?.click()}
                className="w-full h-72 rounded-2xl border-2 border-dashed border-cyan-500/40 hover:border-cyan-400 bg-studio-card hover:bg-studio-card-hover flex flex-col items-center justify-center gap-3 cursor-pointer transition-all group"
              >
                <div className="w-14 h-14 rounded-2xl bg-cyan-500/10 flex items-center justify-center group-hover:scale-110 transition-transform">
                  <Upload size={28} className="text-cyan-400" />
                </div>
                <div className="text-center">
                  <p className="text-sm font-bold text-studio-text">Haz clic o arrastra una imagen aquí</p>
                  <p className="text-xs text-studio-muted mt-1">PNG, JPG, WebP (Bocetos, siluetas, logos)</p>
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between text-xs text-studio-muted">
                  <span className="font-semibold text-studio-text">Vista Previa Vectorial</span>
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="text-cyan-400 hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <Upload size={12} />
                    <span>Cambiar imagen</span>
                  </button>
                </div>

                {/* Vector Render Preview Canvas */}
                <div className="w-full h-72 rounded-2xl bg-studio-app border border-studio-line p-4 flex items-center justify-center overflow-hidden relative shadow-inner">
                  {isTracing && (
                    <div className="absolute inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center gap-2 text-cyan-400 text-xs font-semibold z-10">
                      <Sparkles size={16} className="animate-spin" />
                      <span>Vectorizando curvas Bézier...</span>
                    </div>
                  )}

                  {traceResult && traceResult.pathData ? (
                    <svg
                      viewBox={`0 0 ${traceResult.width} ${traceResult.height}`}
                      className="w-full h-full object-contain filter drop-shadow-[0_0_12px_rgba(0,240,255,0.3)]"
                    >
                      <path d={traceResult.pathData} fill="#00f0ff" stroke="#ffffff" strokeWidth="0.5" />
                    </svg>
                  ) : (
                    <span className="text-xs text-studio-faint">Ajusta los controles para trazar</span>
                  )}
                </div>

                {traceResult && (
                  <div className="flex items-center justify-between text-[11px] text-studio-muted bg-studio-card px-3 py-2 rounded-xl border border-studio-line-subtle">
                    <span>Dimensiones: <strong className="text-studio-text">{traceResult.width} × {traceResult.height} px</strong></span>
                    <span>Nodos Bézier detectados: <strong className="text-cyan-400">{traceResult.nodesCount}</strong></span>
                  </div>
                )}
              </div>
            )}

            <input
              type="file"
              ref={fileInputRef}
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />
          </div>

          {/* Right Column: Parameters Sliders */}
          <div className="w-full md:w-80 flex flex-col gap-4 border-t md:border-t-0 md:border-l border-studio-line pt-4 md:pt-0 md:pl-6">
            <span className="text-xs font-bold uppercase tracking-wider text-studio-muted flex items-center gap-1.5">
              <Sliders size={14} className="text-cyan-400" /> Parámetros de Trazado
            </span>

            {/* Threshold */}
            <div className="flex flex-col gap-1.5 bg-studio-card p-3 rounded-xl border border-studio-line-subtle">
              <div className="flex justify-between items-center text-xs">
                <span className="text-studio-muted font-semibold">Umbral de Corte</span>
                <span className="font-mono text-cyan-400 font-bold">{threshold}</span>
              </div>
              <input
                type="range"
                min="10"
                max="245"
                value={threshold}
                onChange={(e) => setThreshold(parseInt(e.target.value))}
                className="w-full h-1.5 bg-studio-card-hover rounded-lg appearance-none cursor-pointer accent-cyan-400"
              />
              <span className="text-[10px] text-studio-faint">Separa primer plano de fondo</span>
            </div>

            {/* Smoothing */}
            <div className="flex flex-col gap-1.5 bg-studio-card p-3 rounded-xl border border-studio-line-subtle">
              <div className="flex justify-between items-center text-xs">
                <span className="text-studio-muted font-semibold">Suavizado Bézier</span>
                <span className="font-mono text-cyan-400 font-bold">{smoothing}</span>
              </div>
              <input
                type="range"
                min="1"
                max="5"
                value={smoothing}
                onChange={(e) => setSmoothing(parseInt(e.target.value))}
                className="w-full h-1.5 bg-studio-card-hover rounded-lg appearance-none cursor-pointer accent-cyan-400"
              />
              <span className="text-[10px] text-studio-faint">Curvas más fluidas vs fidelidad</span>
            </div>

            {/* Min Area (Despeckle) */}
            <div className="flex flex-col gap-1.5 bg-studio-card p-3 rounded-xl border border-studio-line-subtle">
              <div className="flex justify-between items-center text-xs">
                <span className="text-studio-muted font-semibold">Filtro de Ruido</span>
                <span className="font-mono text-cyan-400 font-bold">{minArea} px</span>
              </div>
              <input
                type="range"
                min="4"
                max="60"
                value={minArea}
                onChange={(e) => setMinArea(parseInt(e.target.value))}
                className="w-full h-1.5 bg-studio-card-hover rounded-lg appearance-none cursor-pointer accent-cyan-400"
              />
              <span className="text-[10px] text-studio-faint">Elimina motas pequeñas y artefactos</span>
            </div>

            {/* Invert */}
            <label className="flex items-center justify-between p-3 rounded-xl bg-studio-card border border-studio-line-subtle cursor-pointer hover:bg-studio-card-hover">
              <span className="text-xs text-studio-muted font-semibold">Invertir Silueta (B/N)</span>
              <input
                type="checkbox"
                checked={invert}
                onChange={(e) => setInvert(e.target.checked)}
                className="w-4 h-4 rounded text-cyan-500 focus:ring-0 cursor-pointer accent-cyan-400"
              />
            </label>

            <button
              type="button"
              onClick={() => { void handleVectorizeColor(); }}
              disabled={!imageSrc || colorBusy}
              className="w-full py-2.5 px-4 rounded-xl border border-cyan-400/40 text-xs font-bold text-cyan-200 disabled:opacity-40"
            >
              {colorBusy ? 'Vectorizando a color…' : 'Vectorizar a color'}
            </button>
            {colorError && <p className="text-[11px] text-red-400">{colorError}</p>}

            {/* Insert Button */}
            <button
              onClick={handleInsertToCanvas}
              disabled={!traceResult || !traceResult.pathData}
              className="w-full mt-auto py-3 px-4 rounded-xl bg-gradient-to-r from-purple-600 via-indigo-600 to-cyan-500 hover:from-purple-500 hover:to-cyan-400 text-xs font-bold text-white flex items-center justify-center gap-2 shadow-xl shadow-cyan-950/40 transition-all cursor-pointer disabled:opacity-40"
            >
              <Sparkles size={16} />
              <span>Insertar Vector al Lienzo</span>
            </button>
          </div>

        </div>

        {/* Footer */}
        <div className="px-6 py-3 bg-studio-header border-t border-studio-line flex items-center justify-between text-xs text-studio-faint">
          <span>El calco local sigue en el navegador. Vectorizar a color usa Replicate y tiene costo.</span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-studio-card hover:bg-studio-card-hover text-studio-muted hover:text-studio-text transition-colors"
          >
            Cerrar
          </button>
        </div>

      </div>
    </div>
  );
};
