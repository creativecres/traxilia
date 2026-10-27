import React from 'react';
import { useDocumentStore } from '../../store/documentStore';

const LOGO_COLORS = [
    '#000000', '#333333', '#666666', '#999999', '#CCCCCC', '#FFFFFF',
    '#FF0000', '#FF4500', '#FF8C00', '#FFA500', '#FFD700', '#FFFF00',
    '#ADFF2F', '#7FFF00', '#00FF00', '#32CD32', '#00FA9A', '#00FFFF',
    '#1E90FF', '#0000FF', '#4B0082', '#8B008B', '#FF00FF', '#FF1493',
    // Tonos pastel
    '#FFB6C1', '#FFDAB9', '#FFFACD', '#E0FFFF', '#E6E6FA', '#F0FFF0',
    // Tonos tierra
    '#8B4513', '#A0522D', '#D2691E', '#CD853F', '#F4A460', '#DEB887'
];

export const ColorPalette: React.FC = () => {
    const { selection, updateNode } = useDocumentStore();

    const handleColorClick = (color: string) => {
        if (selection.length > 0) {
            selection.forEach(id => {
                updateNode(id, { style: { fill: color } });
            });
        }
    };

    return (
        <div className="h-10 border-t border-studio-line-subtle bg-studio-header flex items-center px-4 gap-1 overflow-x-auto custom-scrollbar">
            <div className="flex items-center gap-1 border-r border-studio-line pr-2 mr-2">
                <button
                    onClick={() => handleColorClick('none')}
                    className="w-6 h-6 rounded flex items-center justify-center border border-studio-line hover:border-studio-line transition-all relative overflow-hidden"
                >
                    <div className="absolute w-[120%] h-[1px] bg-red-500 rotate-45" />
                </button>
            </div>

            {LOGO_COLORS.map(color => (
                <button
                    key={color}
                    onClick={() => handleColorClick(color)}
                    className="w-6 h-6 rounded-sm flex-shrink-0 hover:scale-110 active:scale-95 transition-all border border-black/20"
                    style={{ backgroundColor: color }}
                    title={color}
                />
            ))}
        </div>
    );
};
