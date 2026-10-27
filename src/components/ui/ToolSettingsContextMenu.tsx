import React, { useEffect } from 'react';
import { useDocumentStore } from '../../store/documentStore';
import { Settings2, Hash, RotateCcw, Zap } from 'lucide-react';

interface ToolSettingsContextMenuProps {
    tool: string;
    x: number;
    y: number;
    onClose: () => void;
}

export const ToolSettingsContextMenu: React.FC<ToolSettingsContextMenuProps> = ({ tool, x, y, onClose }) => {
    const { toolSettings, setToolSetting } = useDocumentStore();
    const settings = toolSettings[tool];

    useEffect(() => {
        const handleClick = () => onClose();
        window.addEventListener('click', handleClick);
        return () => window.removeEventListener('click', handleClick);
    }, [onClose]);

    if (!settings) return null;

    return (
        <div
            className="fixed z-[200] w-64 bg-studio-surface border border-studio-line rounded-xl shadow-2xl p-4 flex flex-col gap-4 backdrop-blur-xl animate-in fade-in zoom-in duration-150"
            style={{ top: y, left: x }}
            onClick={(e) => e.stopPropagation()}
        >
            <div className="flex items-center gap-2 pb-2 border-b border-studio-line-subtle">
                <Settings2 size={14} className="text-primary" />
                <h4 className="text-[10px] font-bold text-studio-muted uppercase tracking-widest">Configuración: {tool}</h4>
            </div>

            {tool === 'star' && (
                <div className="flex flex-col gap-4">
                    <SettingItem label="Puntas" value={settings.points}>
                        <input
                            type="range" min="3" max="20" value={settings.points}
                            onChange={(e) => setToolSetting(tool, 'points', parseInt(e.target.value))}
                            className="w-full h-1 bg-studio-card-hover rounded-lg appearance-none accent-primary"
                        />
                    </SettingItem>
                    <SettingItem label="Radio Interno" value={`${Math.round(settings.innerRadius * 100)}%`}>
                        <input
                            type="range" min="0.1" max="0.9" step="0.05" value={settings.innerRadius}
                            onChange={(e) => setToolSetting(tool, 'innerRadius', parseFloat(e.target.value))}
                            className="w-full h-1 bg-studio-card-hover rounded-lg appearance-none accent-primary"
                        />
                    </SettingItem>
                </div>
            )}

            {tool === 'spiral' && (
                <div className="flex flex-col gap-4">
                    <SettingItem label="Vueltas" value={settings.turns}>
                        <input
                            type="range" min="1" max="20" value={settings.turns}
                            onChange={(e) => setToolSetting(tool, 'turns', parseInt(e.target.value))}
                            className="w-full h-1 bg-studio-card-hover rounded-lg appearance-none accent-primary"
                        />
                    </SettingItem>
                </div>
            )}

            {tool === 'path' && (
                <div className="flex flex-col gap-2">
                    <button
                        onClick={() => setToolSetting(tool, 'mode', 'bezier')}
                        className={`flex items-center gap-2 px-3 py-2 rounded-lg text-[10px] transition-all ${settings.mode === 'bezier' ? 'bg-primary text-white' : 'text-studio-muted hover:bg-studio-card-hover'}`}
                    >
                        <Zap size={12} /> Curvas Bézier Suaves
                    </button>
                    <button
                        onClick={() => setToolSetting(tool, 'mode', 'polygon')}
                        className={`flex items-center gap-2 px-3 py-2 rounded-lg text-[10px] transition-all ${settings.mode === 'polygon' ? 'bg-primary text-white' : 'text-studio-muted hover:bg-studio-card-hover'}`}
                    >
                        <Hash size={12} /> Líneas Poligonales
                    </button>
                </div>
            )}

            <button
                onClick={onClose}
                className="mt-2 w-full py-2 bg-studio-card hover:bg-studio-card-hover text-[10px] text-studio-muted rounded-lg border border-studio-line-subtle transition-all flex items-center justify-center gap-2"
            >
                <RotateCcw size={12} /> RESTABLECER
            </button>
        </div>
    );
};

const SettingItem: React.FC<{ label: string, value: any, children: React.ReactNode }> = ({ label, value, children }) => (
    <div className="flex flex-col gap-2">
        <div className="flex justify-between text-[9px] font-bold text-studio-faint uppercase">
            <span>{label}</span>
            <span className="text-primary font-mono">{value}</span>
        </div>
        {children}
    </div>
);
