import React, { useEffect } from 'react';
import { useDocumentStore } from '../../store/documentStore';
import {
    Copy, Scissors, Clipboard, Trash2, Lock,
    Group, Ungroup, MoveUp, MoveDown
} from 'lucide-react';

interface ContextMenuProps {
    x: number;
    y: number;
    onClose: () => void;
}

export const ContextMenu: React.FC<ContextMenuProps> = ({ x, y, onClose }) => {
    const {
        selection, nodes, updateNode, deleteNodes,
        groupSelection, ungroupSelection, duplicateNodes,
        bringToFront, sendToBack
    } = useDocumentStore();
    const selectedId = selection[0];
    const node = selectedId ? nodes[selectedId] : null;

    useEffect(() => {
        const handleClick = () => onClose();
        window.addEventListener('click', handleClick);
        return () => window.removeEventListener('click', handleClick);
    }, [onClose]);

    const handleAction = (action: () => void) => {
        action();
        onClose();
    };

    if (!node && selection.length === 0) return null;

    return (
        <div
            className="fixed z-[100] w-56 bg-studio-surface border border-studio-line rounded-xl shadow-2xl p-1.5 flex flex-col backdrop-blur-xl"
            style={{ top: y, left: x }}
            onClick={(e) => e.stopPropagation()}
        >
            {node && (
                <>
                    <ContextItem
                        icon={<Lock size={14} />}
                        label={node.isLocked ? "Desbloquear" : "Bloquear"}
                        onClick={() => handleAction(() => updateNode(node.id, { isLocked: !node.isLocked }))}
                    />
                    <div className="h-[1px] bg-studio-card my-1" />
                </>
            )}

            <ContextItem icon={<Copy size={14} />} label="Duplicar" onClick={() => handleAction(() => duplicateNodes(selection))} shortcut="Ctrl+D" />
            <ContextItem icon={<Scissors size={14} />} label="Cortar" onClick={() => { }} shortcut="Ctrl+X" />
            <ContextItem icon={<Clipboard size={14} />} label="Pegar" onClick={() => { }} shortcut="Ctrl+V" />

            <div className="h-[1px] bg-studio-card my-1" />

            {selection.length > 1 && (
                <ContextItem icon={<Group size={14} />} label="Agrupar" onClick={() => handleAction(groupSelection)} shortcut="Ctrl+G" />
            )}
            {node?.type === 'group' && (
                <ContextItem icon={<Ungroup size={14} />} label="Desagrupar" onClick={() => handleAction(ungroupSelection)} shortcut="Ctrl+U" />
            )}

            <div className="h-[1px] bg-studio-card my-1" />

            <ContextItem icon={<MoveUp size={14} />} label="Traer al frente" onClick={() => handleAction(() => node && bringToFront(node.id))} />
            <ContextItem icon={<MoveDown size={14} />} label="Enviar al fondo" onClick={() => handleAction(() => node && sendToBack(node.id))} />

            <div className="h-[1px] bg-studio-card my-1" />

            <ContextItem
                icon={<Trash2 size={14} />}
                label="Eliminar"
                onClick={() => handleAction(() => deleteNodes(selection))}
                variant="danger"
                shortcut="Del"
            />
        </div>
    );
};

interface ContextItemProps {
    icon: React.ReactNode;
    label: string;
    onClick: () => void;
    shortcut?: string;
    variant?: 'default' | 'danger';
}

const ContextItem: React.FC<ContextItemProps> = ({ icon, label, onClick, shortcut, variant = 'default' }) => (
    <button
        onClick={onClick}
        className={`
            flex items-center justify-between px-3 py-2 rounded-lg text-[11px] font-medium transition-all
            ${variant === 'danger' ? 'text-red-400 hover:bg-red-500/10' : 'text-studio-muted hover:bg-studio-card-hover hover:text-studio-text'}
        `}
    >
        <div className="flex items-center gap-3">
            <span className="opacity-70">{icon}</span>
            <span>{label}</span>
        </div>
        {shortcut && <span className="text-[9px] text-studio-faint font-mono tracking-tighter">{shortcut}</span>}
    </button>
);
