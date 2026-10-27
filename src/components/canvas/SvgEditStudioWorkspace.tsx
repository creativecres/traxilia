import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Editor from '../../../svgedit-master/src/editor/Editor.js';
import { snapController } from '../../core/snapping/SnapController';
import { smartGuideRenderer } from '../../core/snapping/SmartGuideRenderer';
import { svgBridge } from '../../core/svgEngine/svgCanvasBridge';
import { useDocumentStore } from '../../store/documentStore';
import { GoldenRatioGrid } from './GoldenRatioGrid';
import { ClearSpaceGuide } from '../ui/ClearSpaceGuide';
import { IllustrationStudio } from './IllustrationStudio';
import { StudioCanvasMenu } from '../ui/StudioCanvasMenu';
import { CurveGesture } from './CurveGesture';
import { CutGesture } from './CutGesture';
import { DeformGesture, LassoGesture } from './ShapeGestures';
import { Loader2 } from 'lucide-react';

interface SvgEditStudioWorkspaceProps {
  onEditorReady?: (editor: any) => void;
}

export const SvgEditStudioWorkspace: React.FC<SvgEditStudioWorkspaceProps> = ({ onEditorReady }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const smartGuideRef = useRef<SVGSVGElement>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [canvasMenu, setCanvasMenu] = useState<{ x: number; y: number } | null>(null);
  const [initError, setInitError] = useState<string | null>(null);
  const showGoldenGrid = useDocumentStore((state) => state.showGoldenGrid);
  const activeTool = useDocumentStore((state) => state.activeTool);
  const [knifeLine, setKnifeLine] = useState<{ x1: number; y1: number; x2: number; y2: number } | null>(null);
  const knifeLineRef = useRef<{ x1: number; y1: number; x2: number; y2: number } | null>(null);
  const [eraserPoints, setEraserPoints] = useState<{ x: number; y: number }[]>([]);
  const [eraserWidth, setEraserWidth] = useState(16);
  const eraserClients = useRef<{ x: number; y: number }[]>([]);

  const initializedRef = useRef(false);

  useEffect(() => {
    const host = containerRef.current;
    if (!host) return;
    const onContextMenu = (event: MouseEvent) => {
      const workarea = document.getElementById('workarea');
      if (!workarea?.contains(event.target as Node)) return;
      event.preventDefault();
      svgBridge.selectAtClient(event.clientX, event.clientY);
      setCanvasMenu({ x: event.clientX, y: event.clientY });
    };
    host.addEventListener('contextmenu', onContextMenu);
    const onDoubleClick = (event: MouseEvent) => {
      const workarea = document.getElementById('workarea');
      if (!workarea?.contains(event.target as Node)) return;
      const target = event.target as Element | null;
      if (target?.id?.startsWith('pathpointgrip_') || target?.id?.startsWith('ctrlpointgrip_')) return;
      svgBridge.selectAtClient(event.clientX, event.clientY);
      const kind = svgBridge.selectionKind();
      if (kind === 'text') {
        svgBridge.editTextAt(event.clientX, event.clientY);
        return;
      }
      if (kind === 'image') return;
      svgBridge.editShape();
    };
    host.addEventListener('dblclick', onDoubleClick);
    return () => {
      host.removeEventListener('contextmenu', onContextMenu);
      host.removeEventListener('dblclick', onDoubleClick);
    };
  }, []);

  useEffect(() => {
    const svg = smartGuideRef.current;
    if (!svg) return;
    smartGuideRenderer.attach(svg);
    const remeasure = () => smartGuideRenderer.remeasure();
    const allow = () => snapController.allowGuides();
    const hide = () => snapController.hideGuides();
    window.addEventListener('pointerdown', allow, true);
    window.addEventListener('mousedown', allow, true);
    window.addEventListener('pointerup', hide, true);
    window.addEventListener('mouseup', hide, true);
    window.addEventListener('pointercancel', hide, true);
    window.addEventListener('blur', hide);
    window.addEventListener('resize', remeasure);
    const workarea = document.getElementById('workarea');
    workarea?.addEventListener('scroll', remeasure);
    return () => {
      window.removeEventListener('pointerdown', allow, true);
      window.removeEventListener('mousedown', allow, true);
      window.removeEventListener('pointerup', hide, true);
      window.removeEventListener('mouseup', hide, true);
      window.removeEventListener('pointercancel', hide, true);
      window.removeEventListener('blur', hide);
      window.removeEventListener('resize', remeasure);
      workarea?.removeEventListener('scroll', remeasure);
      smartGuideRenderer.detach();
    };
  }, []);

  useEffect(() => {
    if (initializedRef.current) return;
    initializedRef.current = true;
    let isMounted = true;
    const container = containerRef.current;
    if (!container) return;

    const initSvgEditor = async () => {
      try {
        setIsLoading(true);
        setInitError(null);

        // Clear container before mount if re-running
        container.innerHTML = '';

        // Instantiate SVG-Edit Editor and expose globally immediately for web components
        const editor = new Editor(container);
        window.svgEditor = editor;

        // Pre-set storage preference cookie so SVG-Edit doesn't show popup dialog
        try {
          if (!/(?:^|;\s*)svgeditstore=/.test(document.cookie)) {
            document.cookie = 'svgeditstore=prefsAndContent; expires=Fri, 31 Dec 9999 23:59:59 GMT; path=/';
          }
        } catch (_) {}

        // Configure default environment & paths
        editor.setConfig({
          imgPath: '/images/',
          extPath: '/extensions',
          canvasName: 'logo-creator-studio-pro',
          dimensions: [1200, 800],
          initFill: {
            color: '3B82F6',
            opacity: 1,
          },
          initStroke: {
            width: 2,
            color: '00F0FF',
            opacity: 1,
          },
          text: {
            stroke_width: 0,
            font_size: 32,
            font_family: 'Inter, sans-serif',
          },
          showRulers: true,
          baseUnit: 'px',
          gridSnapping: false,
          snappingStep: 10,
          no_save_warning: true,
          showlayers: true,
          forceStorage: true,
        });

        // Initialize SVG-Edit
        await editor.init();

        if (!isMounted) return;

        // Expose globally for extensions, tools and window access
        window.svgEditor = editor;

        // Bridge SVG-Edit canvas instance with Logo Creator PRO core
        if (editor.svgCanvas) {
          svgBridge.setCanvasInstance(editor.svgCanvas, editor.workarea);
          (window as any).svgBridge = svgBridge;
        }

        // Center canvas and trigger layout resize calculation
        setTimeout(() => {
          if (!isMounted) return;
          try {
            svgBridge.fitZoom();
            window.dispatchEvent(new Event('resize'));
          } catch (e) {
            console.warn('Canvas resize dispatch:', e);
          }
          setIsLoading(false);
          onEditorReady?.(editor);
        }, 150);
      } catch (err: any) {
        console.error('Failed to initialize SVG-Edit Studio Workspace:', err);
        if (isMounted) {
          setInitError(err?.message || 'Error al iniciar SVG-Edit Studio Workspace');
          setIsLoading(false);
        }
      }
    };

    initSvgEditor();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (activeTool === 'knife' || activeTool === 'eraser' || activeTool === 'crop' || activeTool === 'virtual-segment' || activeTool === 'smartfill' || activeTool === 'eyedropper' || activeTool === 'deform' || activeTool === 'lasso' || activeTool === 'attributes' || activeTool.startsWith('curve-')) {
      svgBridge.setTool(activeTool);
    }
  }, [activeTool]);

  useEffect(() => {
    if (activeTool !== 'shape') return undefined;
    svgBridge.setTool('shape');
    const area = document.getElementById('workarea');
    if (!area) return undefined;
    const onDown = (event: PointerEvent) => {
      if (event.button !== 0) return;
      const target = event.target instanceof Element ? event.target : null;
      const id = target?.id || '';
      if (id.startsWith('pathpointgrip_') || id.startsWith('ctrlpointgrip_') || id.startsWith('selectorGrip')) return;
      const edited = svgBridge.getCanvas()?.getPathObj?.()?.elem as Element | undefined;
      const shape = target?.closest?.('path, rect, circle, ellipse, polygon, polyline, line');
      if (edited && shape === edited) return;
      if (!svgBridge.editShapeAt(event.clientX, event.clientY)) return;
      event.preventDefault();
      event.stopPropagation();
    };
    area.addEventListener('pointerdown', onDown, true);
    return () => area.removeEventListener('pointerdown', onDown, true);
  }, [activeTool]);

  useEffect(() => {
    if (activeTool !== 'node-edit' && activeTool !== 'shape') return undefined;
    const area = document.getElementById('workarea');
    if (!area) return undefined;
    let bending = false;
    const onDown = (event: PointerEvent) => {
      if (event.button !== 0) return;
      const target = event.target instanceof Element ? event.target : null;
      const id = target?.id || '';
      if (id.startsWith('pathpointgrip_') || id.startsWith('ctrlpointgrip_') || id.startsWith('selectorGrip')) return;
      if (!svgBridge.bendSegment(event.clientX, event.clientY, 'down')) return;
      bending = true;
      event.preventDefault();
      event.stopPropagation();
    };
    const onMove = (event: PointerEvent) => {
      if (!bending) return;
      svgBridge.bendSegment(event.clientX, event.clientY, 'move');
    };
    const onUp = (event: PointerEvent) => {
      if (!bending) return;
      bending = false;
      svgBridge.bendSegment(event.clientX, event.clientY, 'up');
    };
    area.addEventListener('pointerdown', onDown, true);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      area.removeEventListener('pointerdown', onDown, true);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, [activeTool]);

  useEffect(() => {
    if (activeTool !== 'knife' && activeTool !== 'eraser' && activeTool !== 'smartfill') return undefined;
    const cancel = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      knifeLineRef.current = null;
      setKnifeLine(null);
      eraserClients.current = [];
      setEraserPoints([]);
      useDocumentStore.getState().setActiveTool('select');
    };
    window.addEventListener('keydown', cancel);
    return () => window.removeEventListener('keydown', cancel);
  }, [activeTool]);

  const knifeTarget = (): SVGPathElement | null => {
    if (svgBridge.isPathEditMode()) {
      const edited = svgBridge.getCanvas()?.getPathObj?.()?.elem as SVGPathElement | undefined;
      return edited && edited.tagName.toLowerCase() === 'path' ? edited : null;
    }
    const selected = svgBridge.getSelectedElements();
    if (selected.length !== 1) return null;
    const element = selected[0];
    return element.tagName.toLowerCase() === 'path' ? element as SVGPathElement : null;
  };

  const clientToParent = (path: SVGGraphicsElement, clientX: number, clientY: number) => {
    const parent = path.parentElement as SVGGraphicsElement | null;
    const svg = path.ownerSVGElement;
    if (!parent || !svg) return null;
    const ctm = parent.getScreenCTM();
    if (!ctm) return null;
    const point = svg.createSVGPoint();
    point.x = clientX;
    point.y = clientY;
    const mapped = point.matrixTransform(ctm.inverse());
    return { x: mapped.x, y: mapped.y };
  };

  const handleKnifeDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    event.preventDefault();
    const rect = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const next = { x1: x, y1: y, x2: x, y2: y };
    knifeLineRef.current = next;
    setKnifeLine(next);
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handleKnifeMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const line = knifeLineRef.current;
    if (!line) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const next = {
      x1: line.x1,
      y1: line.y1,
      x2: event.clientX - rect.left,
      y2: event.clientY - rect.top,
    };
    knifeLineRef.current = next;
    setKnifeLine(next);
  };

  const handleKnifeUp = (event: React.PointerEvent<HTMLDivElement>) => {
    const line = knifeLineRef.current;
    knifeLineRef.current = null;
    setKnifeLine(null);
    if (!line) return;
    const path = knifeTarget();
    if (!path) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const start = clientToParent(path, rect.left + line.x1, rect.top + line.y1);
    const end = clientToParent(path, rect.left + line.x2, rect.top + line.y2);
    if (!start || !end) return;
    void svgBridge.knife(start.x, start.y, end.x, end.y);
  };

  const eraserAnchor = (): SVGGraphicsElement | null => {
    if (svgBridge.isPathEditMode()) {
      const edited = svgBridge.getCanvas()?.getPathObj?.()?.elem as SVGGraphicsElement | undefined;
      return edited && edited.tagName.toLowerCase() === 'path' ? edited : null;
    }
    const selected = svgBridge.getSelectedElements().find((element) => element.tagName.toLowerCase() === 'path');
    return selected ? selected as SVGGraphicsElement : null;
  };

  const eraserBand = () => {
    const content = svgBridge.getSvgContent();
    const ctm = content?.getScreenCTM();
    if (!ctm) return 16;
    return Math.max(2, 8 * 2 * Math.hypot(ctm.a, ctm.b));
  };

  const handleEraserDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    event.preventDefault();
    const rect = event.currentTarget.getBoundingClientRect();
    const next = [{ x: event.clientX - rect.left, y: event.clientY - rect.top }];
    eraserClients.current = [{ x: event.clientX, y: event.clientY }];
    setEraserPoints(next);
    setEraserWidth(eraserBand());
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handleEraserMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (eraserClients.current.length === 0) return;
    const rect = event.currentTarget.getBoundingClientRect();
    eraserClients.current = [...eraserClients.current, { x: event.clientX, y: event.clientY }];
    setEraserPoints((points) => [...points, { x: event.clientX - rect.left, y: event.clientY - rect.top }]);
  };

  const handleEraserUp = () => {
    const clients = eraserClients.current;
    eraserClients.current = [];
    setEraserPoints([]);
    if (clients.length === 0) return;
    const anchor = eraserAnchor();
    if (!anchor) return;
    const parentPoints = clients
      .map((point) => clientToParent(anchor, point.x, point.y))
      .filter((point): point is { x: number; y: number } => !!point);
    if (parentPoints.length < 2) return;
    void svgBridge.eraser(parentPoints, 8);
  };

  return (
    <div id="studio-canvas-host" className="relative flex-1 min-w-0 min-h-0 w-full h-full overflow-hidden bg-studio-app select-none">
      {/* SVG-Edit Host DOM Mountpoint */}
      <div
        id="svgedit-host-container"
        ref={containerRef}
        className="w-full h-full relative"
      />
      <svg
        id="smart-guide-overlay"
        ref={smartGuideRef}
        className="pointer-events-none absolute inset-0 z-30 h-full w-full"
        aria-hidden="true"
      />

      {activeTool === 'eraser' && document.getElementById('workarea') && createPortal(
        <div
          id="eraser-gesture"
          className="absolute inset-0 z-10 cursor-crosshair"
          onPointerDown={handleEraserDown}
          onPointerMove={handleEraserMove}
          onPointerUp={handleEraserUp}
        >
          {eraserPoints.length > 1 && (
            <svg className="absolute inset-0 w-full h-full pointer-events-none">
              <polyline
                points={eraserPoints.map((point) => `${point.x},${point.y}`).join(' ')}
                fill="none"
                stroke="#fb7185"
                strokeWidth={eraserWidth}
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity="0.45"
              />
            </svg>
          )}
        </div>,
        document.getElementById('workarea') as HTMLElement,
      )}

      {activeTool === 'smartfill' && document.getElementById('workarea') && createPortal(
        <div
          id="smart-fill-gesture"
          className="absolute inset-0 z-10 cursor-crosshair"
          onPointerDown={(event) => {
            if (event.button !== 0) return;
            event.preventDefault();
            void svgBridge.smartFill(event.clientX, event.clientY);
          }}
        />,
        document.getElementById('workarea') as HTMLElement,
      )}

      {activeTool.startsWith('curve-') && <CurveGesture tool={activeTool} />}
      {(activeTool === 'crop' || activeTool === 'virtual-segment') && <CutGesture tool={activeTool} />}
      {activeTool === 'deform' && <DeformGesture />}
      {activeTool === 'lasso' && <LassoGesture />}

      {activeTool === 'knife' && document.getElementById('workarea') && createPortal(
        <div
          id="knife-gesture"
          className="absolute inset-0 z-10 cursor-crosshair"
          onPointerDown={handleKnifeDown}
          onPointerMove={handleKnifeMove}
          onPointerUp={handleKnifeUp}
        >
          {knifeLine && (
            <svg className="absolute inset-0 w-full h-full pointer-events-none">
              <line
                x1={knifeLine.x1}
                y1={knifeLine.y1}
                x2={knifeLine.x2}
                y2={knifeLine.y2}
                stroke="#f97316"
                strokeWidth="1.5"
              />
            </svg>
          )}
        </div>,
        document.getElementById('workarea') as HTMLElement,
      )}

      <IllustrationStudio />

      {/* Golden Ratio Guide Grid Overlay */}
      <GoldenRatioGrid visible={showGoldenGrid} />
      <ClearSpaceGuide />
      {canvasMenu && (
        <StudioCanvasMenu
          x={canvasMenu.x}
          y={canvasMenu.y}
          onClose={() => setCanvasMenu(null)}
        />
      )}

      {/* Loading Overlay */}
      {isLoading && (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-[var(--color-bg-app-glass)] backdrop-blur-md">
          <div className="flex items-center gap-3 mb-3">
            <img src="/favicon.svg" alt="Logo Creator Studio PRO" width={40} height={40} className="w-10 h-10 rounded-xl shadow-[0_0_24px_rgba(0,240,255,0.35)] animate-pulse" />
            <span className="text-lg font-bold text-studio-text tracking-wider">
              Logo Creator <span className="text-primary italic">Studio PRO</span>
            </span>
          </div>
          <div className="flex items-center gap-2 text-cyan-400 text-sm">
            <Loader2 className="w-5 h-5 animate-spin" />
            <span>Cargando Logo Creator Studio PRO...</span>
          </div>
        </div>
      )}

      {/* Error Fallback */}
      {initError && (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-studio-app p-6 text-center">
          <div className="p-4 rounded-xl bg-red-950/40 border border-red-500/30 max-w-md">
            <h3 className="text-red-400 font-bold mb-2">Error al inicializar Logo Creator Studio PRO</h3>
            <p className="text-xs text-studio-muted font-mono mb-4">{initError}</p>
            <button
              onClick={() => window.location.reload()}
              className="px-4 py-2 bg-primary hover:bg-primary-dark text-white text-xs font-semibold rounded-lg"
            >
              Reintentar
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
