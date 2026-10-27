import { useEffect, useRef, useState, type ReactNode } from 'react';
import { svgBridge } from '../../core/svgEngine/svgCanvasBridge';
import { useDocumentStore } from '../../store/documentStore';
import { useIllustrationStore } from '../../core/illustration/illustrationStore';
import {
  AlignCenter, AlignCenterVertical, AlignEndVertical, AlignLeft, AlignRight, AlignStartVertical,
  Bold, CopyPlus, FlipHorizontal, FlipVertical, Italic, PenLine, RotateCcw, RotateCw, Trash2,
} from 'lucide-react';

const TOOL_FROM_ID: Record<string, string> = {
  tool_select: 'select',
  tool_shape: 'shape',
  tool_zoom: 'zoom',
  tool_fhpath: 'curve-freehand',
  tool_line: 'curve-line2',
  tool_path: 'curve-pen',
  tool_curve_freehand: 'curve-freehand',
  tool_curve_line2: 'curve-line2',
  tool_curve_bezier: 'curve-bezier',
  tool_curve_bspline: 'curve-bspline',
  tool_curve_polyline: 'curve-polyline',
  tool_curve_3: 'curve-curve3',
  tool_rect: 'rect',
  tool_square: 'square',
  tool_fhrect: 'fhrect',
  tool_ellipse: 'ellipse',
  tool_circle: 'circle',
  tool_fhellipse: 'fhellipse',
  tool_text: 'text',
  tool_image: 'image',
  tool_shapelib: 'shapelib',
  tool_star: 'star',
  tool_polygon: 'polygon',
  tool_eyedropper: 'eyedropper',
  tool_smartfill: 'smartfill',
  tool_illustrate: 'illustrate',
  tool_crop: 'crop',
  tool_knife: 'knife',
  tool_virtual_segment: 'virtual-segment',
  tool_cut_eraser: 'eraser',
};

const LABELS: Record<string, string> = {
  select: 'Seleccionar',
  shape: 'Forma',
  zoom: 'Zoom',
  fhpath: 'Mano alzada',
  line: 'Línea de 2 puntos',
  path: 'Pluma',
  'curve-freehand': 'Mano alzada',
  'curve-line2': 'Línea de 2 puntos',
  'curve-bezier': 'Bézier',
  'curve-pen': 'Pluma',
  'curve-bspline': 'B-Spline',
  'curve-polyline': 'Polilínea',
  'curve-curve3': 'Curva de 3 puntos',
  rect: 'Rectángulo',
  square: 'Cuadrado',
  fhrect: 'Rectángulo libre',
  ellipse: 'Elipse',
  circle: 'Círculo',
  fhellipse: 'Elipse libre',
  text: 'Texto',
  image: 'Imagen',
  shapelib: 'Formas',
  star: 'Estrella',
  polygon: 'Polígono',
  illustrate: 'Ilustrar',
  'node-edit': 'Nodos',
  pathedit: 'Nodos',
  knife: 'Cuchillo',
  crop: 'Recortar',
  'virtual-segment': 'Eliminar segmento virtual',
  eraser: 'Borrador',
  eyedropper: 'Cuentagotas',
  deform: 'Deformar',
  lasso: 'Lazo',
  attributes: 'Atributos',
};

function toolFromEvent(event: Event): string | null {
  const path = event.composedPath();
  for (const node of path) {
    if (node instanceof Element && TOOL_FROM_ID[node.id]) return TOOL_FROM_ID[node.id];
  }
  return null;
}

export function ToolOptionsBar() {
  const activeTool = useDocumentStore((state) => state.activeTool);
  const setActiveTool = useDocumentStore((state) => state.setActiveTool);
  const [width, setWidth] = useState(160);
  const [height, setHeight] = useState(100);
  const [fontSize, setFontSize] = useState(32);
  const [fontFamily, setFontFamily] = useState('Inter');
  const [repeatTexture, setRepeatTexture] = useState(false);
  const [clipEditing, setClipEditing] = useState(false);
  const [effectTune, setEffectTune] = useState<'sombra' | 'extrusion' | 'mezcla' | 'contorno' | null>(null);
  const [shadowDistance, setShadowDistance] = useState(100);
  const [shadowBlur, setShadowBlur] = useState(100);
  const [shadowOpacity, setShadowOpacity] = useState(75);
  const [extrudeDepth, setExtrudeDepth] = useState(100);
  const [extrudeSteps, setExtrudeSteps] = useState(16);
  const [extrudeDirX, setExtrudeDirX] = useState(100);
  const [extrudeDirY, setExtrudeDirY] = useState(100);
  const [extrudeFrom, setExtrudeFrom] = useState('#334155');
  const [extrudeTo, setExtrudeTo] = useState('#0f172a');
  const [blendSteps, setBlendSteps] = useState(7);
  const [contourOffset, setContourOffset] = useState(12);
  const [contourSteps, setContourSteps] = useState(3);
  const [contourDir, setContourDir] = useState<1 | -1>(1);
  const [contourColor, setContourColor] = useState('#1B2838');
  const [opacityPct, setOpacityPct] = useState(100);
  const [reduceAmount, setReduceAmount] = useState(25);
  const [pickedFill, setPickedFill] = useState('#3b82f6');
  const [curvesHint, setCurvesHint] = useState<string | null>(null);
  const [enhanceHint, setEnhanceHint] = useState<string | null>(null);
  const [clipHint, setClipHint] = useState<string | null>(null);
  const [repeatCols, setRepeatCols] = useState(4);
  const [repeatRows, setRepeatRows] = useState(3);
  const [repeatStepX, setRepeatStepX] = useState(140);
  const [repeatStepY, setRepeatStepY] = useState(108);
  const [repeatShift, setRepeatShift] = useState(70);
  const [frame, setFrame] = useState<{ x: number; y: number; width: number; height: number; rotation: number } | null>(null);
  const [kind, setKind] = useState<'empty' | 'text' | 'image' | 'outline' | 'group' | 'shape'>('empty');
  const [paint, setPaint] = useState({ fill: '#FF7A1A', stroke: '#1B2838' });
  const [page, setPage] = useState({ w: 1200, h: 800 });
  const [zoomPct, setZoomPct] = useState(100);
  const [meshOn, setMeshOn] = useState(false);
  const [fountainOn, setFountainOn] = useState(false);
  const [meshFrom, setMeshFrom] = useState('#FF7A1A');
  const [meshTo, setMeshTo] = useState('#1B2838');
  const [fountainAngle, setFountainAngle] = useState(0);
  const [skewX, setSkewX] = useState(0);

  useEffect(() => {
    const readFrame = () => {
      const nextKind = svgBridge.selectionKind();
      setKind(nextKind);
      const sheet = svgBridge.getResolution();
      setPage({ w: Math.round(sheet.w || 1200), h: Math.round(sheet.h || 800) });
      setZoomPct(Math.round(svgBridge.getZoom() * 100));
      const live = (svgBridge.getCanvas()?.getSelectedElements?.() || []).filter(Boolean);
      setMeshOn(live.some((el: Element) => el.hasAttribute('data-malla')));
      setFountainOn(live.some((el: Element) => (el.getAttribute('mask') || '').includes('fundido')));
      if (live.length === 0) {
        setFrame(null);
        return;
      }
      const state = svgBridge.getSelectedState();
      if (!state) {
        setFrame(null);
        return;
      }
      const pitch = svgBridge.cubeRepeatPitch();
      if (pitch) {
        setRepeatStepX(pitch.stepX);
        setRepeatStepY(pitch.stepY);
        setRepeatShift(pitch.rowShift);
      }
      const rawOpacity = live[0]?.getAttribute('opacity');
      setOpacityPct(rawOpacity == null || rawOpacity === '' ? 100 : Math.round(Number(rawOpacity) * 100));
      const hex = (value: string, fallback: string) => (/^#[0-9a-fA-F]{6}$/.test(value) ? value : fallback);
      setPaint({ fill: hex(state.fill || '', '#FF7A1A'), stroke: hex(state.stroke || '', '#1B2838') });
      if (state.fontSize) setFontSize(Math.round(state.fontSize));
      const family = (state.fontFamily || '').split(',')[0].replace(/['"]/g, '').trim();
      if (['Inter', 'Arial', 'Georgia', 'Times New Roman'].includes(family)) setFontFamily(family);
      setFrame({
        x: state.x,
        y: state.y,
        width: state.width,
        height: state.height,
        rotation: Math.round(state.rotation || 0),
      });
    };
    readFrame();
    return svgBridge.subscribe((event, data) => {
      if (event === 'color-picked' && data && typeof data === 'object' && 'fill' in data) {
        setPickedFill(String((data as { fill: string }).fill));
      }
      if (event === 'selected' || event === 'changed' || event === 'mode') readFrame();
    });
  }, []);

  useEffect(() => {
    const onClick = (event: Event) => {
      const tool = toolFromEvent(event);
      if (!tool) return;
      setActiveTool(tool);
      if (tool === 'shapelib') window.dispatchEvent(new CustomEvent('open-shapes-library'));
    };
    document.addEventListener('click', onClick, true);
    const unsubscribe = svgBridge.subscribe((event, data) => {
      if (event === 'powerclip-edit') {
        setClipEditing(data === true);
        if (data === true) setActiveTool('select');
        return;
      }
      if (event === 'effect-tune' && (data === 'sombra' || data === 'extrusion' || data === 'mezcla' || data === 'contorno')) {
        setEffectTune(data);
        setActiveTool('select');
        if (data === 'extrusion') {
          const tune = svgBridge.extrusionTuneState();
          if (tune) {
            setExtrudeDepth(Math.round(tune.depth * 100));
            setExtrudeSteps(tune.steps);
            setExtrudeDirX(Math.round(tune.dirX * 100));
            setExtrudeDirY(Math.round(tune.dirY * 100));
            setExtrudeFrom(tune.from);
            setExtrudeTo(tune.to);
          }
        }
        if (data === 'contorno') {
          const tune = svgBridge.contourTuneState();
          if (tune) {
            setContourOffset(Math.round(tune.offset));
            setContourSteps(tune.steps);
            setContourDir(tune.direction);
            setContourColor(tune.color);
          }
        }
        return;
      }
      if (event !== 'mode' || typeof data !== 'string') return;
      if (data === 'pathedit' && useDocumentStore.getState().activeTool === 'shape') return;
      setActiveTool(data === 'pathedit' ? 'node-edit' : data);
    });
    return () => {
      document.removeEventListener('click', onClick, true);
      unsubscribe();
    };
  }, [setActiveTool]);

  const tool = activeTool === 'pathedit' ? 'node-edit' : activeTool === 'textedit' ? 'text' : activeTool;
  const kindLabel = { empty: 'Hoja', text: 'Texto', image: 'Imagen', outline: 'Curvas', group: 'Grupo', shape: 'Forma' }[kind];
  const label = tool === 'select' ? kindLabel : (LABELS[tool] || 'Seleccionar');

  const placeRect = () => {
    const side = tool === 'square' ? Math.max(width, height) : width;
    const tall = tool === 'square' ? side : height;
    svgBridge.insertRect(600 - side / 2, 400 - tall / 2, side, tall);
  };
  const placeEllipse = () => {
    if (tool === 'circle') svgBridge.insertCircle(600, 400, Math.max(width, height) / 2);
    else svgBridge.insertEllipse(600, 400, width / 2, height / 2);
  };
  const placeText = () => {
    svgBridge.insertText('Texto', 520, 420);
    svgBridge.setFontFamily(fontFamily);
    svgBridge.setFontSize(fontSize);
  };
  const enhanceImage = async () => {
    setEnhanceHint('Mejorando la imagen…');
    try {
      const message = await svgBridge.enhanceSelectedImage(4);
      setEnhanceHint(message || 'La imagen tiene más detalle. El tamaño en la hoja no cambia.');
    } catch (error) {
      setEnhanceHint(error instanceof Error ? error.message : 'No se pudo mejorar la imagen.');
    }
    window.setTimeout(() => setEnhanceHint(null), 3200);
  };
  const showBrush = () => {
    if (!useIllustrationStore.getState().active) {
      document.getElementById('tool_illustrate')?.click();
    }
    window.setTimeout(() => document.getElementById('illustration-bar')?.focus(), 50);
  };

  return (
    <div
      id="tool-options-bar"
      className="flex min-h-10 max-h-28 flex-wrap items-center gap-1 overflow-auto border-b border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] px-2 py-1 text-[var(--color-text-primary)]"
    >
      <span id="tool-options-label" className="mr-1 shrink-0 text-[11px] font-bold uppercase tracking-wide text-[var(--color-text-secondary)]">
        {clipEditing ? 'Contenido' : effectTune === 'sombra' ? 'Sombra' : effectTune === 'extrusion' ? 'Extrusión' : effectTune === 'mezcla' ? 'Mezcla' : effectTune === 'contorno' ? 'Contorno' : label}
      </span>

      {clipEditing && (
        <>
          <TextButton id="btn-clip-zoom-in" onClick={() => svgBridge.scalePowerClipContent(1.15)}>Ampliar</TextButton>
          <TextButton id="btn-clip-zoom-out" onClick={() => svgBridge.scalePowerClipContent(0.87)}>Reducir</TextButton>
          <TextButton id="btn-clip-center" onClick={() => svgBridge.centerPowerClipContent()}>Centrar</TextButton>
          <TextButton id="btn-clip-apply" onClick={() => svgBridge.applyPowerClipEdit()}>Aplicar</TextButton>
          <span className="text-[11px] text-[var(--color-text-secondary)]">Arrastra la imagen y usa las esquinas para escalarla. Aplicar deja el recorte.</span>
        </>
      )}

      {!clipEditing && effectTune === 'sombra' && (
        <>
          <Grade id="effect-shadow-distance" label="Distancia" min={20} max={220} value={shadowDistance} onChange={(value) => { setShadowDistance(value); svgBridge.tuneShadow(value / 100, shadowBlur / 100, shadowOpacity / 100); }} />
          <Grade id="effect-shadow-blur" label="Desenfoque" min={20} max={220} value={shadowBlur} onChange={(value) => { setShadowBlur(value); svgBridge.tuneShadow(shadowDistance / 100, value / 100, shadowOpacity / 100); }} />
          <Grade id="effect-shadow-opacity" label="Opacidad" min={10} max={100} value={shadowOpacity} onChange={(value) => { setShadowOpacity(value); svgBridge.tuneShadow(shadowDistance / 100, shadowBlur / 100, value / 100); }} />
          <TextButton id="btn-effect-done" onClick={() => setEffectTune(null)}>Listo</TextButton>
        </>
      )}

      {!clipEditing && effectTune === 'extrusion' && (
        <>
          <Grade id="effect-extrude-depth" label="Profundidad" min={20} max={220} value={extrudeDepth} onChange={(value) => { setExtrudeDepth(value); svgBridge.tuneExtrusionDepth(value / 100); }} />
          <Grade id="effect-extrude-dir-x" label="Horizontal" min={-150} max={150} value={extrudeDirX} onChange={(value) => { setExtrudeDirX(value); svgBridge.tuneExtrusionDirection(value / 100, extrudeDirY / 100); }} />
          <Grade id="effect-extrude-dir-y" label="Vertical" min={-150} max={150} value={extrudeDirY} onChange={(value) => { setExtrudeDirY(value); svgBridge.tuneExtrusionDirection(extrudeDirX / 100, value / 100); }} />
          <label className="flex items-center gap-1 text-[11px] font-semibold text-[var(--color-text-secondary)]">
            Canto
            <input id="effect-extrude-from" type="color" aria-label="Color inicial del canto" value={extrudeFrom} className="h-7 w-8 bg-transparent" onPointerDown={() => svgBridge.beginEffectGesture()} onChange={(event) => { setExtrudeFrom(event.target.value); svgBridge.tuneExtrusionColors(event.target.value, extrudeTo); }} onPointerUp={() => svgBridge.commitEffectGesture()} />
            <input id="effect-extrude-to" type="color" aria-label="Color final del canto" value={extrudeTo} className="h-7 w-8 bg-transparent" onPointerDown={() => svgBridge.beginEffectGesture()} onChange={(event) => { setExtrudeTo(event.target.value); svgBridge.tuneExtrusionColors(extrudeFrom, event.target.value); }} onPointerUp={() => svgBridge.commitEffectGesture()} />
          </label>
          <Grade id="effect-extrude-steps" label="Pasos" min={4} max={24} value={extrudeSteps} onChange={setExtrudeSteps} onCommit={(value) => svgBridge.replaceExtrusionSteps(value)} gesture={false} />
          <TextButton id="btn-effect-done" onClick={() => setEffectTune(null)}>Listo</TextButton>
        </>
      )}

      {!clipEditing && effectTune === 'mezcla' && (
        <>
          <Grade id="effect-blend-steps" label="Pasos" min={3} max={16} value={blendSteps} onChange={setBlendSteps} onCommit={(value) => svgBridge.replaceBlendSteps(value)} gesture={false} />
          <TextButton id="btn-effect-done" onClick={() => setEffectTune(null)}>Listo</TextButton>
        </>
      )}

      {!clipEditing && effectTune === 'contorno' && (
        <>
          <Grade id="effect-contour-offset" label="Separación" min={2} max={80} value={contourOffset} gesture={false} onChange={(value) => { setContourOffset(value); svgBridge.tuneContour(value, contourDir, contourColor); }} />
          <Grade id="effect-contour-steps" label="Pasos" min={1} max={8} value={contourSteps} gesture={false} onChange={setContourSteps} onCommit={(value) => svgBridge.replaceContourSteps(value)} />
          <TextButton id="btn-contour-dir" onClick={() => { const next = contourDir === 1 ? -1 : 1; setContourDir(next); svgBridge.tuneContour(contourOffset, next, contourColor); }}>{contourDir === 1 ? 'Fuera' : 'Dentro'}</TextButton>
          <label className="flex items-center gap-1 text-[11px] font-semibold text-[var(--color-text-secondary)]">
            Color
            <input id="effect-contour-color" type="color" aria-label="Color del contorno" value={contourColor} className="h-7 w-8 bg-transparent" onChange={(event) => { setContourColor(event.target.value); svgBridge.tuneContour(contourOffset, contourDir, event.target.value); }} />
          </label>
          <TextButton id="btn-effect-done" onClick={() => setEffectTune(null)}>Listo</TextButton>
        </>
      )}

      {tool === 'select' && !clipEditing && kind === 'empty' && !effectTune && (
        <>
          <span id="page-size" className="text-[11px] font-semibold text-[var(--color-text-secondary)]">Hoja {page.w} × {page.h}</span>
          <span id="page-zoom" className="text-[11px] font-semibold text-[var(--color-text-secondary)]">{zoomPct}%</span>
          <TextButton id="btn-page-zoom-in" onClick={() => svgBridge.zoomIn()}>Acercar</TextButton>
          <TextButton id="btn-page-zoom-out" onClick={() => svgBridge.zoomOut()}>Alejar</TextButton>
        </>
      )}

      {tool === 'select' && !clipEditing && frame && kind !== 'empty' && kind !== 'text' && (
        <>
          <GeometryField id="geom-x" label="X" value={frame.x} min={-4000} max={4000} onCommit={(value) => svgBridge.setX(value)} />
          <GeometryField id="geom-y" label="Y" value={frame.y} min={-4000} max={4000} onCommit={(value) => svgBridge.setY(value)} />
          <GeometryField id="geom-w" label="Ancho" value={frame.width} min={1} max={4000} onCommit={(value) => svgBridge.setWidth(value)} />
          <GeometryField id="geom-h" label="Alto" value={frame.height} min={1} max={4000} onCommit={(value) => svgBridge.setHeight(value)} />
          <GeometryField id="geom-angle" label="Ángulo" value={frame.rotation} min={-360} max={360} onCommit={(value) => svgBridge.setRotation(value)} />
          {(kind === 'shape' || kind === 'group' || kind === 'outline') && (
            <>
              <label className="flex items-center gap-1 text-[11px] font-semibold text-[var(--color-text-secondary)]">
                Relleno
                <input id="bar-fill" type="color" aria-label="Relleno" value={paint.fill} className="h-7 w-8 bg-transparent" onChange={(event) => { setPaint((current) => ({ ...current, fill: event.target.value })); svgBridge.setFill(event.target.value); }} />
              </label>
              <label className="flex items-center gap-1 text-[11px] font-semibold text-[var(--color-text-secondary)]">
                Trazo
                <input id="bar-stroke" type="color" aria-label="Trazo" value={paint.stroke} className="h-7 w-8 bg-transparent" onChange={(event) => { setPaint((current) => ({ ...current, stroke: event.target.value })); svgBridge.setStroke(event.target.value); }} />
              </label>
            </>
          )}
        </>
      )}

      {tool === 'select' && !clipEditing && kind === 'text' && (
        <>
          <label className="flex items-center gap-1 text-[11px] font-semibold text-[var(--color-text-secondary)]">
            Familia
            <select
              id="bar-font"
              value={fontFamily}
              onChange={(event) => { setFontFamily(event.target.value); svgBridge.setFontFamily(event.target.value); }}
              className="h-7 rounded-md border border-[var(--color-border-main)] bg-[var(--color-bg-input)] px-1 text-xs text-[var(--color-text-primary)]"
            >
              {['Inter', 'Arial', 'Georgia', 'Times New Roman'].map((family) => (
                <option key={family} value={family}>{family}</option>
              ))}
            </select>
          </label>
          <Measure label="Tamaño" value={fontSize} min={6} max={400} onChange={(value) => { setFontSize(value); svgBridge.setFontSize(value); }} />
          <TextButton id="btn-text-to-curves" onClick={() => {
            void svgBridge.convertTextToOutlines().then((ok) => {
              setCurvesHint(ok ? 'El texto ya es una figura. Puedes editar nodos, relleno y textura.' : 'Selecciona un texto para pasarlo a curvas.');
              window.setTimeout(() => setCurvesHint(null), 2800);
            });
          }}>A curvas</TextButton>
          {curvesHint && <span className="text-[11px] text-[var(--color-text-secondary)]">{curvesHint}</span>}
        </>
      )}

      {tool === 'select' && !clipEditing && kind === 'outline' && (
        <>
          <TextButton id="btn-shape-tool" onClick={() => svgBridge.editShape()}>Nodos</TextButton>
          <TextButton id="btn-outline-ungroup" onClick={() => svgBridge.ungroupSelection()}>Desagrupar</TextButton>
        </>
      )}

      {tool === 'select' && !clipEditing && kind === 'image' && (
        <>
          <TextButton id="btn-realesrgan" onClick={() => { void enhanceImage(); }}>Mejorar 4×</TextButton>
          <TextButton id="btn-powerclip" onClick={() => {
            const ok = svgBridge.powerClip();
            setClipHint(ok ? null : 'Selecciona la imagen y la forma.');
            if (!ok) window.setTimeout(() => setClipHint(null), 2400);
          }}>Meter en la forma</TextButton>
          <TextButton id="btn-powerclip-release" onClick={() => svgBridge.releasePowerClip()}>Sacar de la forma</TextButton>
          {clipHint && <span className="text-[11px] text-[var(--color-text-secondary)]">{clipHint}</span>}
          {enhanceHint && <span className="text-[11px] text-[var(--color-text-secondary)]">{enhanceHint}</span>}
        </>
      )}

      {tool === 'select' && !clipEditing && (kind === 'shape' || kind === 'group') && (
        <>
          <AlignButton title="Alinear a la izquierda" onClick={() => svgBridge.align('left', 'page')} icon={<AlignLeft size={14} />} />
          <AlignButton title="Centrar horizontalmente" onClick={() => svgBridge.align('center', 'page')} icon={<AlignCenter size={14} />} />
          <AlignButton title="Alinear a la derecha" onClick={() => svgBridge.align('right', 'page')} icon={<AlignRight size={14} />} />
          <AlignButton title="Alinear arriba" onClick={() => svgBridge.align('top', 'page')} icon={<AlignStartVertical size={14} />} />
          <AlignButton title="Centrar verticalmente" onClick={() => svgBridge.align('middle', 'page')} icon={<AlignCenterVertical size={14} />} />
          <AlignButton title="Alinear abajo" onClick={() => svgBridge.align('bottom', 'page')} icon={<AlignEndVertical size={14} />} />
          <AlignButton id="btn-rotate-left" title="Girar a la izquierda" onClick={() => svgBridge.rotateBy(-90)} icon={<RotateCcw size={14} />} />
          <AlignButton id="btn-rotate-right" title="Girar a la derecha" onClick={() => svgBridge.rotateBy(90)} icon={<RotateCw size={14} />} />
          <AlignButton id="btn-mirror-h" title="Espejo horizontal" onClick={() => svgBridge.flipHorizontal()} icon={<FlipHorizontal size={14} />} />
          <AlignButton id="btn-mirror-v" title="Espejo vertical" onClick={() => svgBridge.flipVertical()} icon={<FlipVertical size={14} />} />
          <TextButton id="btn-reflect-h" onClick={() => svgBridge.reflectSelection('horizontal')}>Simetría</TextButton>
          <TextButton id="btn-reflect-v" onClick={() => svgBridge.reflectSelection('vertical')}>Simetría vertical</TextButton>
          <Grade id="sel-opacity" label="Transparencia" min={0} max={100} value={opacityPct} gesture={false} onBegin={() => svgBridge.beginOpacity()} onChange={(value) => { setOpacityPct(value); svgBridge.previewOpacity(value / 100); }} onCommit={(value) => svgBridge.commitOpacity(value / 100)} />
          <TextButton onClick={() => svgBridge.bringToFront()}>Al frente</TextButton>
          <TextButton onClick={() => svgBridge.sendToBack()}>Al fondo</TextButton>
          <TextButton onClick={() => svgBridge.duplicateSelection()} icon={<CopyPlus size={13} />}>Duplicar</TextButton>
          <Measure label="Columnas" value={repeatCols} min={1} max={12} onChange={setRepeatCols} />
          <Measure label="Filas" value={repeatRows} min={1} max={12} onChange={setRepeatRows} />
          <Measure label="Paso X" value={repeatStepX} min={-800} max={800} onChange={setRepeatStepX} />
          <Measure label="Paso Y" value={repeatStepY} min={-800} max={800} onChange={setRepeatStepY} />
          <Measure label="Desfase" value={repeatShift} min={-800} max={800} onChange={setRepeatShift} />
          <TextButton id="btn-repeat" onClick={() => svgBridge.repeatSelection(repeatCols, repeatRows, repeatStepX, repeatStepY, repeatShift)}>Repetir</TextButton>
          <TextButton onClick={() => svgBridge.deleteSelection()} icon={<Trash2 size={13} />}>Borrar</TextButton>
          <TextButton id="btn-shape-tool" onClick={() => svgBridge.editShape()}>Nodos</TextButton>
          <TextButton id="btn-expand-stroke" onClick={() => svgBridge.expandStroke()}>Contornear trazo</TextButton>
          <TextButton id="btn-smart-fill" onClick={() => setActiveTool('smartfill')}>Relleno inteligente</TextButton>
          <TextButton id="btn-insert-image" onClick={() => document.getElementById('image-file')?.click()}>Insertar imagen</TextButton>
          <TextButton id="btn-arrow-end" onClick={() => svgBridge.setArrow('end')}>Flecha</TextButton>
          <TextButton id="btn-attributes" onClick={() => svgBridge.beginAttributeDrop()}>Atributos</TextButton>
          <Grade id="sel-skew" label="Inclinar" min={-45} max={45} value={skewX} gesture={false} onBegin={() => svgBridge.beginSkew()} onChange={(value) => { setSkewX(value); svgBridge.previewSkew(value, 0); }} onCommit={() => svgBridge.commitSkew()} />
        </>
      )}

      {tool === 'select' && meshOn && (
        <label className="flex items-center gap-1 text-[11px] font-semibold text-[var(--color-text-secondary)]">
          Malla
          <input id="mesh-from" type="color" aria-label="Color inicial de la malla" value={meshFrom} className="h-7 w-8 bg-transparent" onChange={(event) => { setMeshFrom(event.target.value); svgBridge.tuneMesh(event.target.value, meshTo); }} />
          <input id="mesh-to" type="color" aria-label="Color final de la malla" value={meshTo} className="h-7 w-8 bg-transparent" onChange={(event) => { setMeshTo(event.target.value); svgBridge.tuneMesh(meshFrom, event.target.value); }} />
        </label>
      )}

      {tool === 'select' && fountainOn && (
        <Grade id="fountain-angle" label="Fundido" min={0} max={360} value={fountainAngle} gesture={false} onChange={(value) => { setFountainAngle(value); svgBridge.tuneFountain(value); }} />
      )}

      {tool === 'deform' && (
        <>
          {([
            ['smudge', 'Difuminar'],
            ['twirl', 'Torbellino'],
            ['attract', 'Atraer'],
            ['repel', 'Repeler'],
            ['roughen', 'Agreste'],
          ] as const).map(([mode, name]) => (
            <TextButton key={mode} id={`btn-deform-${mode}`} onClick={() => { svgBridge.deformMode = mode; }}>{name}</TextButton>
          ))}
          <span className="text-[11px] text-[var(--color-text-secondary)]">Arrastra sobre el borde. Escape suelta la herramienta.</span>
        </>
      )}

      {tool === 'lasso' && (
        <span className="text-[11px] text-[var(--color-text-secondary)]">Arrastra un lazo alrededor de lo que quieres seleccionar.</span>
      )}

      {tool === 'attributes' && (
        <span className="text-[11px] text-[var(--color-text-secondary)]">Haz clic en la figura de la que quieres copiar relleno, trazo, grosor y sombra.</span>
      )}

      {(tool === 'rect' || tool === 'square') && (
        <>
          <Measure label="Ancho" value={width} onChange={setWidth} />
          {tool !== 'square' && <Measure label="Alto" value={height} onChange={setHeight} />}
          <TextButton onClick={placeRect}>Insertar</TextButton>
        </>
      )}

      {(tool === 'ellipse' || tool === 'circle') && (
        <>
          <Measure label={tool === 'circle' ? 'Diámetro' : 'Ancho'} value={width} onChange={setWidth} />
          {tool !== 'circle' && <Measure label="Alto" value={height} onChange={setHeight} />}
          <TextButton onClick={placeEllipse}>Insertar</TextButton>
        </>
      )}

      {tool === 'shapelib' && (
        <span className="text-[11px] text-[var(--color-text-secondary)]">Elige una figura en la biblioteca.</span>
      )}

      {tool === 'eyedropper' && (
        <>
          <span id="eyedropper-swatch" className="inline-block h-5 w-5 rounded border border-[var(--color-border-main)]" style={{ background: pickedFill }} />
          <span className="text-[11px] text-[var(--color-text-secondary)]">Haz clic en un color del dibujo. La siguiente figura usa ese relleno.</span>
        </>
      )}

      {tool === 'text' && (
        <>
          <label className="flex items-center gap-1 text-[11px] font-semibold text-[var(--color-text-secondary)]">
            Familia
            <select
              id="tool-options-font"
              value={fontFamily}
              onChange={(event) => setFontFamily(event.target.value)}
              className="h-7 rounded-md border border-[var(--color-border-main)] bg-[var(--color-bg-input)] px-1 text-xs text-[var(--color-text-primary)]"
            >
              {['Inter', 'Arial', 'Georgia', 'Times New Roman'].map((family) => (
                <option key={family} value={family}>{family}</option>
              ))}
            </select>
          </label>
          <Measure label="Tamaño" value={fontSize} min={6} max={400} onChange={setFontSize} />
          <TextButton onClick={() => svgBridge.setFontWeight(svgBridge.getSelectedState()?.fontWeight === 'bold' || svgBridge.getSelectedState()?.fontWeight === '700' ? 'normal' : 'bold')} icon={<Bold size={13} />}>Negrita</TextButton>
          <TextButton onClick={() => svgBridge.setFontStyle(svgBridge.getSelectedState()?.fontStyle === 'italic' ? 'normal' : 'italic')} icon={<Italic size={13} />}>Cursiva</TextButton>
          <TextButton id="btn-text-tool-curves" onClick={() => {
            void svgBridge.convertTextToOutlines().then((ok) => {
              setCurvesHint(ok ? 'El texto ya es una figura. Puedes editar nodos, relleno y textura.' : 'Selecciona un texto para pasarlo a curvas.');
              window.setTimeout(() => setCurvesHint(null), 2800);
            });
          }}>A curvas</TextButton>
          {curvesHint && <span className="text-[11px] text-[var(--color-text-secondary)]">{curvesHint}</span>}
          <TextButton onClick={placeText}>Insertar texto</TextButton>
        </>
      )}

      {tool === 'image' && (
        <>
          <Measure label="Ancho" value={width} onChange={setWidth} />
          <Measure label="Alto" value={height} onChange={setHeight} />
          <TextButton onClick={() => svgBridge.setDimensions(width, height)}>Aplicar</TextButton>
          <TextButton id="btn-insert-image-tool" onClick={() => document.getElementById('image-file')?.click()}>Insertar</TextButton>
          <TextButton id="btn-realesrgan-tool" onClick={() => { void enhanceImage(); }}>Mejorar 4×</TextButton>
          {enhanceHint && <span className="text-[11px] text-[var(--color-text-secondary)]">{enhanceHint}</span>}
          <label className="flex items-center gap-1 text-[11px] font-semibold text-[var(--color-text-secondary)]">
            <input
              id="image-tile"
              type="checkbox"
              checked={repeatTexture}
              onChange={(event) => setRepeatTexture(event.target.checked)}
            />
            Repetir
          </label>
          <span className="text-[11px] text-[var(--color-text-secondary)]">Si hay una forma seleccionada, la imagen la rellena. Si no, se coloca en la hoja.</span>
        </>
      )}

      <input
        id="image-file"
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = '';
          if (!file) return;
          const reader = new FileReader();
          reader.onload = () => {
            const dataUrl = String(reader.result || '');
            const probe = new Image();
            const place = (w: number, h: number) => svgBridge.insertTexture(dataUrl, w, h, repeatTexture);
            probe.onload = () => {
              const limit = Math.max(8, width);
              const scale = probe.naturalWidth > limit ? limit / probe.naturalWidth : 1;
              place(Math.max(8, Math.round(probe.naturalWidth * scale)), Math.max(8, Math.round((probe.naturalHeight || 1) * scale)));
            };
            probe.onerror = () => place(width, height);
            probe.src = dataUrl;
          };
          reader.readAsDataURL(file);
        }}
      />

      {tool === 'illustrate' && (
        <TextButton onClick={showBrush} icon={<PenLine size={13} />}>Ver pincel</TextButton>
      )}

      {(tool === 'node-edit' || tool === 'shape') && (
        <>
          <TextButton id="btn-node-corner" onClick={() => svgBridge.setNodeType('corner')}>Esquina</TextButton>
          <TextButton id="btn-node-smooth" onClick={() => svgBridge.setNodeType('smooth')}>Suave</TextButton>
          <TextButton id="btn-node-smooth-all" onClick={() => svgBridge.smoothAllNodes()}>Suavizar curva</TextButton>
          <TextButton id="btn-node-symmetric" onClick={() => svgBridge.setNodeType('symmetric')}>Simétrico</TextButton>
          <TextButton id="btn-node-add" onClick={() => svgBridge.addPathNode()}>Añadir nodo</TextButton>
          <TextButton id="btn-node-delete" onClick={() => svgBridge.deletePathNode()}>Borrar nodo</TextButton>
          <TextButton id="btn-node-split" onClick={() => { void svgBridge.splitPath(); }}>Cortar nodo</TextButton>
          <TextButton id="btn-node-join" onClick={() => { void svgBridge.joinPaths(); }}>Unir</TextButton>
          <TextButton id="btn-node-toggle" onClick={() => svgBridge.toggleOpenClosePath()}>Abrir o cerrar</TextButton>
          <label
            className="flex items-center gap-1 text-[11px] font-semibold text-[var(--color-text-secondary)]"
            title="Suelta el control para quitar nodos. Un valor más alto deja menos nodos y la curva más suave."
          >
            Reducir nodos
            <input
              id="input-reduce-nodes"
              type="range"
              min={1}
              max={100}
              value={reduceAmount}
              aria-label="Reducir nodos"
              onChange={(event) => setReduceAmount(Number(event.target.value))}
              onPointerUp={(event) => {
                const next = Number(event.currentTarget.value);
                setReduceAmount(next);
                void svgBridge.reduceNodes(next);
              }}
              className="w-24"
            />
            <span>{reduceAmount}</span>
          </label>
          <span className="text-[11px] text-[var(--color-text-secondary)]">Arrastra una línea de la figura para curvarla.</span>
        </>
      )}

      {['zoom', 'fhpath', 'line', 'path', 'curve-freehand', 'curve-line2', 'curve-bezier', 'curve-pen', 'curve-bspline', 'curve-polyline', 'curve-curve3', 'fhrect', 'fhellipse', 'knife', 'eraser', 'crop', 'virtual-segment', 'smartfill'].includes(tool) && (
        <span className="text-[11px] text-[var(--color-text-secondary)]">
          {tool === 'zoom' && 'Arrastra un recuadro o usa la rueda para acercar.'}
          {(tool === 'fhpath' || tool === 'curve-freehand') && 'Arrastra para dibujar. Clic en el inicio para cerrar. Doble clic o clic derecho termina. Escape suelta la herramienta.'}
          {(tool === 'line' || tool === 'curve-line2') && 'Clic en el inicio y clic en el final. También puedes arrastrar. Ctrl ajusta a 15°. Escape suelta la herramienta.'}
          {tool === 'curve-bezier' && 'Clic para una esquina. Arrastra para curvar. Clic en el primer punto cierra. Doble clic o clic derecho termina.'}
          {(tool === 'path' || tool === 'curve-pen') && 'Clic para nodos y arrastre para curvas. Al acercarte al inicio la curva se cierra. Doble clic termina.'}
          {tool === 'curve-bspline' && 'Cada clic es un punto de control. Clic en el primero cierra. Doble clic o clic derecho termina.'}
          {tool === 'curve-polyline' && 'Clic para recta, arrastra para mano alzada. Clic en el inicio cierra. Doble clic termina.'}
          {tool === 'curve-curve3' && 'Clic en el inicio, clic en el final y clic en el punto por donde debe pasar la curva.'}
          {(tool === 'fhrect' || tool === 'fhellipse') && 'Arrastra para dibujar la forma a mano.'}
          {tool === 'crop' && 'Arrastra un marco. Lo que queda fuera se quita y lo de dentro se conserva.'}
          {tool === 'knife' && 'Arrastra para cortar el objeto seleccionado.'}
          {tool === 'virtual-segment' && 'Haz clic en el tramo que sobra entre dos cruces. Si no cruza nada, se quita el objeto.'}
          {tool === 'eraser' && 'Arrastra sobre el trazado para borrar un tramo. Atajo X.'}
          {tool === 'smartfill' && 'Haz clic en un hueco cerrado. Se crea una forma con el relleno actual.'}
        </span>
      )}
    </div>
  );
}

function Grade({
  id, label, min, max, value, onChange, onCommit, onBegin, gesture = true,
}: {
  id: string;
  label: string;
  min: number;
  max: number;
  value: number;
  onChange: (value: number) => void;
  onCommit?: (value: number) => void;
  onBegin?: () => void;
  gesture?: boolean;
}) {
  return (
    <label className="flex items-center gap-1 text-[11px] font-semibold text-[var(--color-text-secondary)]">
      {label}
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        value={value}
        aria-label={label}
        onPointerDown={() => { onBegin?.(); if (gesture) svgBridge.beginEffectGesture(); }}
        onChange={(event) => onChange(Number(event.target.value))}
        onPointerUp={(event) => {
          const next = Number(event.currentTarget.value);
          onChange(next);
          onCommit?.(next);
          if (gesture) svgBridge.commitEffectGesture();
        }}
        className="w-24"
      />
    </label>
  );
}

function GeometryField({
  id, label, value, min, max, onCommit,
}: {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  onCommit: (value: number) => void;
}) {
  const [draft, setDraft] = useState(String(value));
  const focused = useRef(false);
  useEffect(() => {
    if (!focused.current) setDraft(String(value));
  }, [value]);
  const commit = () => {
    const next = Number(draft);
    if (!Number.isFinite(next)) return;
    onCommit(Math.min(max, Math.max(min, next)));
  };
  return (
    <label className="flex items-center gap-1 text-[11px] font-semibold text-[var(--color-text-secondary)]">
      {label}
      <input
        id={id}
        type="number"
        min={min}
        max={max}
        value={draft}
        aria-label={label}
        onFocus={() => { focused.current = true; }}
        onBlur={() => { focused.current = false; commit(); }}
        onKeyDown={(event) => {
          if (event.key === 'Enter') event.currentTarget.blur();
        }}
        onChange={(event) => setDraft(event.target.value)}
        className="h-7 w-16 rounded-md border border-[var(--color-border-main)] bg-[var(--color-bg-input)] px-1 text-center text-xs text-[var(--color-text-primary)]"
      />
    </label>
  );
}

function Measure({
  label, value, onChange, min = 1, max = 2000, step = 1,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
}) {
  return (
    <label className="flex items-center gap-1 text-[11px] font-semibold text-[var(--color-text-secondary)]">
      {label}
      <input
        type="number"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-label={label}
        onChange={(event) => {
          const next = Number(event.target.value);
          onChange(Number.isFinite(next) ? next : min);
        }}
        className="h-7 w-16 rounded-md border border-[var(--color-border-main)] bg-[var(--color-bg-input)] px-1 text-center text-xs text-[var(--color-text-primary)]"
      />
    </label>
  );
}

function TextButton({ children, onClick, icon, id }: { children: string; onClick: () => void; icon?: ReactNode; id?: string }) {
  return (
    <button
      id={id}
      type="button"
      onClick={onClick}
      className="flex h-7 items-center gap-1 rounded-md border border-[var(--color-border-main)] bg-[var(--color-bg-card)] px-2 text-[11px] font-semibold text-[var(--color-text-primary)] hover:bg-[var(--color-bg-card-hover)]"
    >
      {icon}
      {children}
    </button>
  );
}

function AlignButton({ title, onClick, icon, id }: { title: string; onClick: () => void; icon: ReactNode; id?: string }) {
  return (
    <button
      id={id}
      type="button"
      title={title}
      aria-label={title}
      onClick={onClick}
      className="flex h-7 w-7 items-center justify-center rounded-md border border-[var(--color-border-main)] text-[var(--color-text-primary)] hover:bg-[var(--color-bg-card-hover)]"
    >
      {icon}
    </button>
  );
}
