import React, { useRef, useEffect, useState } from 'react';
import { svgBridge } from '../../core/svgEngine/svgCanvasBridge';
import { useDocumentStore } from '../../store/documentStore';
import { ContextMenu } from '../ui/ContextMenu';

export const Canvas: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const workareaRef = useRef<HTMLDivElement>(null);
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number } | null>(null);
  const { activeTool, showGoldenGrid, snapToGrid } = useDocumentStore();

  useEffect(() => {
    if (svgBridge.canvas?.setSnapToGrid) {
      svgBridge.canvas.setSnapToGrid(snapToGrid);
    }
  }, [snapToGrid]);

  useEffect(() => {
    if (!containerRef.current) return;

    // Initialize the SvgCanvas instance inside container
    svgBridge.init(containerRef.current, {
      dimensions: [1200, 800],
      canvas_expansion: 2,
    }).then(() => {
      // Sync tool
      svgBridge.setTool(activeTool);
    });

    // Spacebar panning listener
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !e.repeat && !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)) {
        workareaRef.current?.classList.add('cursor-grab');
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        workareaRef.current?.classList.remove('cursor-grab', 'cursor-grabbing');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  // Sync activeTool whenever it changes in Zustand store
  useEffect(() => {
    svgBridge.setTool(activeTool);
  }, [activeTool]);

  const handleWheel = (e: React.WheelEvent) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      if (e.deltaY < 0) {
        svgBridge.zoomIn();
      } else {
        svgBridge.zoomOut();
      }
    }
  };

  return (
    <div
      ref={workareaRef}
      id="workarea"
      className="relative w-full h-full overflow-auto bg-studio-app select-none flex items-center justify-center"
      onWheel={handleWheel}
      onContextMenu={(e) => {
        e.preventDefault();
        setContextMenu({ x: e.clientX, y: e.clientY });
      }}
    >
      {/* SvgCanvas DOM Mountpoint */}
      <div
        id="svgcanvas"
        ref={containerRef}
        className="relative shadow-2xl rounded-sm"
      />

      {/* Optional Proportional / Golden Ratio Grid Overlay */}
      {showGoldenGrid && (
        <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
          <svg className="w-[1200px] h-[800px] opacity-25">
            <line x1="38.2%" y1="0" x2="38.2%" y2="100%" stroke="#00f0ff" strokeDasharray="3 3" strokeWidth="1" />
            <line x1="61.8%" y1="0" x2="61.8%" y2="100%" stroke="#00f0ff" strokeDasharray="3 3" strokeWidth="1" />
            <line x1="0" y1="38.2%" x2="100%" y2="38.2%" stroke="#00f0ff" strokeDasharray="3 3" strokeWidth="1" />
            <line x1="0" y1="61.8%" x2="100%" y2="61.8%" stroke="#00f0ff" strokeDasharray="3 3" strokeWidth="1" />
            <circle cx="50%" cy="50%" r="200" stroke="#f59e0b" fill="none" strokeDasharray="4 4" strokeWidth="1" />
            <circle cx="50%" cy="50%" r="323" stroke="#f59e0b" fill="none" strokeDasharray="4 4" strokeWidth="1" />
          </svg>
        </div>
      )}

      {/* Custom Context Menu */}
      {contextMenu && (
        <ContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          onClose={() => setContextMenu(null)}
        />
      )}
    </div>
  );
};
