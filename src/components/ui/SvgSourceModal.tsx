import React, { useState, useEffect } from 'react';
import { svgBridge } from '../../core/svgEngine/svgCanvasBridge';
import { Code2, Copy, Check, Download, Play, X, RefreshCw } from 'lucide-react';

interface SvgSourceModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SvgSourceModal: React.FC<SvgSourceModalProps> = ({ isOpen, onClose }) => {
  const [svgCode, setSvgCode] = useState('');
  const [copied, setCopied] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      const code = svgBridge.getSvgString();
      setSvgCode(code || '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800"></svg>');
      setStatusMessage(null);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(svgCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setStatusMessage('Error al copiar al portapapeles');
    }
  };

  const handleDownload = () => {
    svgBridge.exportSVG('codigo-fuente.svg');
  };

  const handleApply = () => {
    try {
      const success = svgBridge.setSvgString(svgCode);
      if (success !== false) {
        setStatusMessage('✓ Código SVG aplicado correctamente');
        setTimeout(() => {
          onClose();
        }, 600);
      } else {
        setStatusMessage('Error al procesar el código SVG');
      }
    } catch (e: any) {
      setStatusMessage(`Error: ${e.message || 'Código SVG inválido'}`);
    }
  };

  const handleFormat = () => {
    try {
      // Basic clean XML indentation formatting
      const formatted = svgCode
        .replace(/>\s*</g, '>\n<')
        .replace(/<([^/][^>]*[^/])>/g, '$&\n')
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)
        .join('\n');
      setSvgCode(formatted);
    } catch {
      // ignore
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm md:p-4">
      <div className="relative w-full md:max-w-4xl h-full md:h-[85vh] bg-studio-panel border-0 md:border md:border-studio-line rounded-none md:rounded-2xl shadow-2xl flex flex-col overflow-hidden text-studio-text">
        {/* Header */}
        <div className="flex items-center justify-between px-4 md:px-6 py-3.5 md:py-4 border-b border-studio-line bg-studio-card shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-primary/20 flex items-center justify-center text-primary">
              <Code2 size={18} />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-studio-text tracking-wide">Editor de Código Fuente SVG (XML)</h2>
              <p className="text-xs text-studio-muted">Inspecciona y edita el código vectorial SVG en vivo</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-studio-card-hover text-studio-muted hover:text-studio-text transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Toolbar */}
        <div className="flex items-center justify-between px-6 py-2.5 bg-studio-header border-b border-studio-line-subtle text-xs">
          <div className="flex items-center gap-2">
            <button
              onClick={handleFormat}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-studio-card hover:bg-studio-card-hover text-studio-muted hover:text-studio-text transition-colors border border-studio-line-subtle"
            >
              <RefreshCw size={13} /> Formatear XML
            </button>
            <button
              onClick={handleCopy}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-studio-card hover:bg-studio-card-hover text-studio-muted hover:text-studio-text transition-colors border border-studio-line-subtle"
            >
              {copied ? <Check size={13} className="text-emerald-400" /> : <Copy size={13} />}
              {copied ? 'Copiado' : 'Copiar'}
            </button>
            <button
              onClick={handleDownload}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-studio-card hover:bg-studio-card-hover text-studio-muted hover:text-studio-text transition-colors border border-studio-line-subtle"
            >
              <Download size={13} /> Descargar .svg
            </button>
          </div>

          {statusMessage && (
            <span className={`text-xs font-medium ${statusMessage.startsWith('✓') ? 'text-emerald-400' : 'text-amber-400'}`}>
              {statusMessage}
            </span>
          )}
        </div>

        {/* Code Editor Body */}
        <div className="flex-1 p-4 bg-studio-app overflow-hidden">
          <textarea
            value={svgCode}
            onChange={(e) => setSvgCode(e.target.value)}
            spellCheck={false}
            className="w-full h-full p-4 bg-transparent resize-none font-mono text-xs text-cyan-300/90 leading-relaxed outline-none border border-studio-line-subtle rounded-xl focus:border-primary/50 focus:ring-1 focus:ring-primary/40 selection:bg-primary/30"
            placeholder="Pega o escribe código SVG aquí..."
          />
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-studio-line bg-studio-card">
          <div className="text-xs text-studio-muted font-mono">
            Longitud: {svgCode.length} caracteres
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-xs font-medium text-studio-muted hover:bg-studio-card-hover transition-colors"
            >
              Cancelar
            </button>
            <button
              onClick={handleApply}
              className="flex items-center gap-2 px-5 py-2 rounded-lg text-xs font-semibold bg-primary hover:bg-primary/90 text-white shadow-lg shadow-primary/20 transition-all hover:scale-[1.02] active:scale-[0.98]"
            >
              <Play size={14} /> Aplicar Cambios al Lienzo
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
