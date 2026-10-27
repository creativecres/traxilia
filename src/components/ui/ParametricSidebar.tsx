import React, { useState } from 'react';
import { Settings, Download, X } from 'lucide-react';
import { generateParametricSVG, type ParametricOptions } from '../../core/generators/parametricEngine';
import { svgBridge } from '../../core/svgEngine/svgCanvasBridge';

interface ParametricSidebarProps {
    onClose?: () => void;
}

export const ParametricSidebar: React.FC<ParametricSidebarProps> = ({ onClose }) => {
    const [opts, setOpts] = useState<ParametricOptions>({
        sides: 6,
        rotationStep: 15,
        strokeWidth: 2,
        radialCopies: 4,
        booleanMode: 'union'
    });

    const [preview, setPreview] = useState(generateParametricSVG(opts));

    const update = (newOpts: Partial<ParametricOptions>) => {
        const updated = { ...opts, ...newOpts };
        setOpts(updated);
        setPreview(generateParametricSVG(updated));
    };

    const download = () => {
        const blob = new Blob([preview], { type: 'image/svg+xml' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `parametric_logo_${opts.sides}_sides.svg`;
        link.click();
    };

    return (
        <aside className="w-full min-[1024px]:w-80 border-t min-[1024px]:border-t-0 min-[1024px]:border-l border-[var(--color-border-main)] py-4 px-4 flex flex-col gap-5 overflow-y-auto h-full max-h-full min-h-0 custom-scrollbar bg-[var(--color-bg-surface)] backdrop-blur-xl shadow-2xl transition-colors duration-200">
            {/* Mobile Drag Handle */}
            <div
                className="min-[1024px]:hidden flex justify-center pb-2 -mt-1 shrink-0 cursor-pointer touch-manipulation"
                onClick={onClose}
                title="Deslizar o tocar para cerrar"
            >
                <div className="w-12 h-1.5 bg-[var(--color-border-subtle)] rounded-full" />
            </div>

            <div className="flex items-center justify-between shrink-0">
                <h3 className="text-sm font-semibold text-[var(--color-text-primary)] uppercase tracking-widest flex items-center gap-2">
                    <Settings size={16} className="text-cyan-500" />
                    Motor Paramétrico
                </h3>
                {onClose && (
                    <button
                        onClick={onClose}
                        className="p-1.5 rounded-lg text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-border-main)] transition-colors"
                        title="Cerrar"
                    >
                        <X size={16} />
                    </button>
                )}
            </div>

            <div className="aspect-square bg-[var(--color-bg-card)] rounded-xl overflow-hidden shadow-inner border border-[var(--color-border-main)] flex items-center justify-center p-4">
                <div dangerouslySetInnerHTML={{ __html: preview }} className="w-full h-full" />
            </div>

            <div className="flex flex-col gap-5">
                <ControlGroup label="Geometría">
                    <RangeControl
                        label="Lados" min={3} max={12} value={opts.sides}
                        onChange={v => update({ sides: v })}
                    />
                    <RangeControl
                        label="Copias Radiales" min={1} max={20} value={opts.radialCopies}
                        onChange={v => update({ radialCopies: v })}
                    />
                </ControlGroup>

                <ControlGroup label="Transformación">
                    <RangeControl
                        label="Paso de Rotación" min={0} max={180} value={opts.rotationStep}
                        onChange={v => update({ rotationStep: v })}
                    />
                    <RangeControl
                        label="Grosor Trazo" min={0} max={20} step={0.5} value={opts.strokeWidth}
                        onChange={v => update({ strokeWidth: v })}
                    />
                </ControlGroup>

                <ControlGroup label="Operación Booleana">
                    <div className="flex gap-1 p-1 bg-[var(--color-bg-input)] rounded-lg border border-[var(--color-border-main)]">
                        {(['union', 'subtract', 'intersect'] as const).map(m => (
                            <button
                                key={m}
                                onClick={() => update({ booleanMode: m })}
                                className={`flex-1 py-1.5 text-[10px] uppercase font-bold rounded transition-all ${opts.booleanMode === m ? 'bg-primary text-white' : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]'}`}
                            >
                                {m}
                            </button>
                        ))}
                    </div>
                </ControlGroup>

                <div className="flex flex-col gap-2 pt-2">
                    <button
                        onClick={() => svgBridge.importSvgSnippet(preview)}
                        className="w-full py-2.5 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white rounded-xl font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all active:scale-95 shadow-lg shadow-cyan-500/25"
                    >
                        <Settings size={15} />
                        Insertar en Lienzo
                    </button>

                    <button
                        onClick={download}
                        className="w-full py-2.5 bg-[var(--color-bg-card)] hover:bg-[var(--color-border-main)] text-[var(--color-text-primary)] rounded-xl font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all active:scale-95 border border-[var(--color-border-main)]"
                    >
                        <Download size={15} />
                        Descargar SVG
                    </button>
                </div>
            </div>
        </aside>
    );
};

const ControlGroup: React.FC<{ label: string, children: React.ReactNode }> = ({ label, children }) => (
    <div className="flex flex-col gap-3">
        <span className="text-[10px] font-bold text-studio-faint uppercase tracking-tighter">{label}</span>
        {children}
    </div>
);

const RangeControl: React.FC<{ label: string, min: number, max: number, step?: number, value: number, onChange: (v: number) => void }> = ({ label, min, max, step = 1, value, onChange }) => (
    <div className="flex flex-col gap-1.5">
        <div className="flex justify-between text-[10px] text-studio-muted px-0.5">
            <span>{label}</span>
            <span className="text-primary font-mono">{value}</span>
        </div>
        <input
            type="range" min={min} max={max} step={step} value={value}
            onChange={e => onChange(parseFloat(e.target.value))}
            className="w-full h-1 bg-studio-card-hover rounded-lg appearance-none cursor-pointer accent-primary"
        />
    </div>
);
