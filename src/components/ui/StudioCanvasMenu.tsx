import React, { useEffect } from 'react';
import {
  ClipboardPaste, Copy, CopyPlus, FlipHorizontal, FlipVertical, Group, Lock,
  MoveDown, MoveUp, PenLine, RotateCw, Scissors, Trash2, Ungroup,
} from 'lucide-react';
import { svgBridge } from '../../core/svgEngine/svgCanvasBridge';

interface StudioCanvasMenuProps {
  x: number;
  y: number;
  onClose: () => void;
}

export const StudioCanvasMenu: React.FC<StudioCanvasMenuProps> = ({ x, y, onClose }) => {
  useEffect(() => {
    const close = () => onClose();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('pointerdown', close);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('pointerdown', close);
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  const run = (action: () => void) => {
    action();
    onClose();
  };

  const count = svgBridge.getSelectedElementsCount();
  const kind = svgBridge.selectionKind();
  const editing = svgBridge.isPowerClipEditing();
  const clipped = svgBridge.selectionHasPowerClip();
  const locked = svgBridge.selectionIsLocked();
  const left = Math.min(x, window.innerWidth - 260);
  const top = Math.min(y, window.innerHeight - 420);

  return (
    <div
      id="studio-canvas-menu"
      className="fixed z-[80] max-h-[70vh] w-60 overflow-y-auto rounded-xl border border-studio-line bg-studio-surface p-1.5 text-studio-text shadow-2xl"
      style={{ left, top }}
      onPointerDown={(event) => event.stopPropagation()}
    >
      {kind === 'empty' && (
        <>
          <MenuItem label="Pegar" shortcut="Ctrl+V" icon={<ClipboardPaste size={14} />} onClick={() => run(() => svgBridge.paste())} />
          <MenuItem label="Pegar aquí" shortcut="" icon={<ClipboardPaste size={14} />} onClick={() => run(() => svgBridge.pasteAt(x, y))} />
          <MenuItem label="Pegar en el sitio" shortcut="" icon={<ClipboardPaste size={14} />} onClick={() => run(() => svgBridge.pasteInPlace())} />
          <MenuItem label="Seleccionar todo" shortcut="Ctrl+A" icon={<Copy size={14} />} onClick={() => run(() => svgBridge.selectAll())} />
        </>
      )}
      {kind === 'text' && (
        <MenuItem id="btn-menu-curves" label="A curvas" shortcut="" icon={<PenLine size={14} />} onClick={() => run(() => { void svgBridge.convertTextToOutlines(); })} />
      )}
      {kind === 'image' && (
        <>
          <MenuItem id="btn-menu-enhance" label="Mejorar 4×" shortcut="" icon={<PenLine size={14} />} onClick={() => run(() => { void svgBridge.enhanceSelectedImage(4); })} />
          <MenuItem id="btn-menu-clip" label="Meter en la forma" shortcut="" icon={<PenLine size={14} />} onClick={() => run(() => svgBridge.powerClip())} />
        </>
      )}
      {(kind === 'outline' || kind === 'group') && (
        <MenuItem id="btn-menu-ungroup" label="Desagrupar" shortcut="Ctrl+Mayús+G" icon={<Ungroup size={14} />} onClick={() => run(() => svgBridge.ungroupSelection())} />
      )}
      {kind !== 'empty' && (
        <>
      <MenuItem label="Copiar" shortcut="Ctrl+C" icon={<Copy size={14} />} disabled={count === 0} onClick={() => run(() => svgBridge.copy())} />
      <MenuItem label="Cortar" shortcut="Ctrl+X" icon={<Scissors size={14} />} disabled={count === 0} onClick={() => run(() => svgBridge.cut())} />
      <MenuItem label="Pegar" shortcut="Ctrl+V" icon={<ClipboardPaste size={14} />} onClick={() => run(() => svgBridge.paste())} />
      <MenuItem label="Pegar aquí" shortcut="" icon={<ClipboardPaste size={14} />} onClick={() => run(() => svgBridge.pasteAt(x, y))} />
      <MenuItem label="Pegar en el sitio" shortcut="" icon={<ClipboardPaste size={14} />} onClick={() => run(() => svgBridge.pasteInPlace())} />
      <MenuItem label="Duplicar" shortcut="Ctrl+D" icon={<CopyPlus size={14} />} disabled={count === 0} onClick={() => run(() => svgBridge.duplicateSelection())} />
      <div className="my-1 h-px bg-studio-line" />
      <MenuItem label="Agrupar" shortcut="Ctrl+G" icon={<Group size={14} />} disabled={count < 2} onClick={() => run(() => svgBridge.groupSelection())} />
      {kind !== 'outline' && kind !== 'group' && (
        <MenuItem label="Desagrupar" shortcut="Ctrl+Mayús+G" icon={<Ungroup size={14} />} disabled={count === 0} onClick={() => run(() => svgBridge.ungroupSelection())} />
      )}
      <MenuItem label="Al frente" shortcut="" icon={<MoveUp size={14} />} disabled={count === 0} onClick={() => run(() => svgBridge.bringToFront())} />
      <MenuItem label="Subir" shortcut="" icon={<MoveUp size={14} />} disabled={count === 0} onClick={() => run(() => svgBridge.moveUp())} />
      <MenuItem label="Bajar" shortcut="" icon={<MoveDown size={14} />} disabled={count === 0} onClick={() => run(() => svgBridge.moveDown())} />
      <MenuItem label="Al fondo" shortcut="" icon={<MoveDown size={14} />} disabled={count === 0} onClick={() => run(() => svgBridge.sendToBack())} />
      <div className="my-1 h-px bg-studio-line" />
      <MenuItem label="Girar 90°" shortcut="" icon={<RotateCw size={14} />} disabled={count === 0} onClick={() => run(() => svgBridge.rotateBy(90))} />
      <MenuItem label="Voltear horizontal" shortcut="" icon={<FlipHorizontal size={14} />} disabled={count === 0} onClick={() => run(() => svgBridge.flipHorizontal())} />
      <MenuItem label="Voltear vertical" shortcut="" icon={<FlipVertical size={14} />} disabled={count === 0} onClick={() => run(() => svgBridge.flipVertical())} />
      {kind !== 'text' && kind !== 'image' && (
        <MenuItem label="Nodos" shortcut="" icon={<PenLine size={14} />} disabled={count === 0} onClick={() => run(() => { svgBridge.editShape(); })} />
      )}
      <MenuItem label={locked ? 'Desbloquear' : 'Bloquear'} shortcut="" icon={<Lock size={14} />} disabled={count === 0} onClick={() => run(() => svgBridge.lockSelection())} />
      <div className="my-1 h-px bg-studio-line" />
      <MenuItem label="Editar contenido" shortcut="" icon={<PenLine size={14} />} disabled={!clipped || editing} onClick={() => run(() => svgBridge.beginPowerClipEdit())} />
      <MenuItem label="Aplicar recorte" shortcut="" icon={<PenLine size={14} />} disabled={!editing} onClick={() => run(() => svgBridge.applyPowerClipEdit())} />
      <MenuItem label="Sacar de la forma" shortcut="" icon={<Ungroup size={14} />} disabled={!clipped} onClick={() => run(() => svgBridge.releasePowerClip())} />
      <MenuItem label="Seleccionar todo" shortcut="Ctrl+A" icon={<Copy size={14} />} onClick={() => run(() => svgBridge.selectAll())} />
      <div className="my-1 h-px bg-studio-line" />
      <MenuItem label="Eliminar" shortcut="Supr" icon={<Trash2 size={14} />} disabled={count === 0} danger onClick={() => run(() => svgBridge.deleteSelection())} />
        </>
      )}
    </div>
  );
};

const MenuItem: React.FC<{
  id?: string;
  label: string;
  shortcut: string;
  icon: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
  danger?: boolean;
}> = ({ id, label, shortcut, icon, onClick, disabled, danger }) => (
  <button
    id={id}
    type="button"
    disabled={disabled}
    onClick={onClick}
    className={`flex w-full items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-xs ${
      disabled
        ? 'cursor-not-allowed text-studio-faint'
        : danger
          ? 'text-red-400 hover:bg-red-500/10'
          : 'text-studio-text hover:bg-studio-card-hover'
    }`}
  >
    <span className="flex items-center gap-2">{icon}{label}</span>
    {shortcut && <span className="font-mono text-[10px] text-studio-muted">{shortcut}</span>}
  </button>
);
