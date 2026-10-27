/**
 * SvgCanvasBridge - High Performance Reactive Bridge connecting React / Zustand UI
 * with the industrial-strength @svgedit/svgcanvas core engine and its extensions.
 */

import SvgCanvas from '@svgedit/svgcanvas';
import type { Config } from '../../../svgedit-master/packages/svgcanvas/svgcanvas.d.ts';
import { InsertElementCommand, RemoveElementCommand, BatchCommand, MoveElementCommand, ChangeElementCommand } from '../../../svgedit-master/packages/svgcanvas/core/history.js';
import type { ISvgEngineAdapter, SelectedElementState, CanvasLayer, AdapterEventListener, SvgTreeNode, PathNodeInfo, PathState } from './ISvgEngineAdapter.ts';
import { TransientGeometryEngine, type BooleanPiece, type GeometryOperand } from '../geometry/TransientGeometryEngine.ts';
import { splitSubpaths, transformPathData } from '../geometry/compoundPathOps.ts';
import {
  closeOpenSubpath,
  joinOrientedSubpaths,
  locateVertex,
  modelInParentSpace,
  openSubpathIndexes,
  parsePathModel,
  splitAtCommand,
} from '../geometry/joinSplitOps.ts';
import { simplifyPathData } from '../geometry/pathSimplifyOps.ts';
import { smoothPathData } from '../geometry/pathSmoothOps.ts';
import { knifePathData } from '../geometry/knifeOps.ts';
import { eraserPathData, type Affine } from '../geometry/eraserOps.ts';
import { snapController } from '../snapping/SnapController.ts';
import {
  applyBooleanPresentation,
  BOOLEAN_PRESENTATION_ATTRIBUTES,
  matrixToAncestor,
  presentationSource,
  collectGeometryLeaves,
  localPathData,
  resolveOperands,
  selectionIncludesUnexpandedUse,
  sortByDocumentOrder,
  toAbsolutePathData,
} from '../geometry/svgGeometryResolve.ts';
import { distortPathData, effectNumber, envelopePathData, lerpHex } from '../geometry/effectOps.ts';
import { offsetPathData, spiralPath } from '../geometry/contourOps.ts';
import { fountainVector, meshCorners, meshPng } from '../geometry/meshFill.ts';
import { calligraphyPath, deformPathData, recognizePath, type DeformMode } from '../geometry/deformBrush.ts';
import { shieldPath } from '../geometry/shieldPath.ts';
import { clipPathData, virtualSegmentPieces } from '../geometry/trimOps.ts';
import { openStrokePoints, outlineOpenStroke, type StrokeCap, type StrokeJoin } from '../geometry/strokeOutline.ts';
import {
  createOrUpdateGradient,
  parseGradientFromDefs,
  type GradientData,
} from '../geometry/gradientEngine.ts';
import { layoutPrint, type PrintRequest } from '../print/printSheet.ts';
import {
  ensureWebFontLoaded,
  mountTextOnPath,
  createArcGuidePath,
  detachTextFromPath,
  convertTextToOutlines,
  outlineTextsInSvg,
} from '../typography/textEngine.ts';

const SVG_NS = 'http://www.w3.org/2000/svg';

export type BridgeListener = AdapterEventListener;
export type { SelectedElementState, CanvasLayer, SvgTreeNode, PathNodeInfo, PathState };

export class SvgCanvasBridge implements ISvgEngineAdapter {
  public static instance: SvgCanvasBridge | null = null;
  public canvas: any = null;
  public container: HTMLElement | null = null;
  public isInitialized = false;

  private listeners: Set<BridgeListener> = new Set();
  public selectedElements: Element[] = [];
  public currentSelectedState: SelectedElementState | null = null;
  public layers: CanvasLayer[] = [{ name: 'Layer 1', isVisible: true, isLocked: false }];
  public currentLayerName = 'Layer 1';
  public currentTool = 'select';
  public zoom = 1;
  public keyObjectId: string | null = null;

  // Active Drawing Settings
  public activeFill = '#3b82f6';
  public activeStroke = '#00f0ff';
  public activeStrokeWidth = 2;
  public deformMode: DeformMode = 'smudge';
  private deformUndo: { el: SVGPathElement; d: string } | null = null;
  private attributeTargets: Element[] = [];
  private skewUndo: { el: Element; transform: string }[] = [];

  // Polystar parameters
  public starPoints = 5;
  public starInnerRatio = 2.5;
  public polygonSides = 6;
  private booleanOpInFlight = false;
  private smartFillBusy = false;
  private eyedropperBound = false;
  private curvePreview: SVGPathElement | null = null;
  private curveGuide: SVGPathElement | null = null;
  private segmentDrag: { index: number; ax: number; ay: number; bx: number; by: number; moved: boolean } | null = null;

  private constructor() { }

  public static getInstance(): SvgCanvasBridge {
    const g = (typeof window !== 'undefined' ? window : globalThis) as any;
    if (!g.__creativecr_svg_bridge__) {
      g.__creativecr_svg_bridge__ = new SvgCanvasBridge();
    }
    SvgCanvasBridge.instance = g.__creativecr_svg_bridge__;
    return g.__creativecr_svg_bridge__;
  }

  public subscribe(listener: BridgeListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  public notify(event: string, data?: any) {
    this.listeners.forEach((listener) => {
      try {
        listener(event, data);
      } catch (err) {
        console.error('Error in bridge listener:', err);
      }
    });
  }

  /**
   * Initializes SvgCanvas attached to a DOM container.
   */
  public async init(container: HTMLElement, config?: Partial<Config>): Promise<any> {
    if (this.canvas && this.container === container) {
      return this.canvas;
    }

    this.container = container;
    container.innerHTML = ''; // clean container

    const defaultConfig: Partial<Config> = {
      canvas_expansion: 2,
      initFill: { color: '3b82f6', opacity: 1 },
      initStroke: { width: 2, color: '00f0ff', opacity: 1 },
      text: { stroke_width: 0, font_size: 28, font_family: 'Inter, sans-serif' },
      selectionColor: '#00f0ff',
      gridColor: 'rgba(255, 255, 255, 0.08)',
      dimensions: [1200, 800],
      baseUnit: 'px',
      show_outside_canvas: true,
      selectNew: true,
      ...config,
    };

    this.canvas = new (SvgCanvas as any)(container, defaultConfig);
    this.isInitialized = true;

    // Bind Core Events
    this.canvas.bind('selected', this.handleSelected.bind(this));
    this.canvas.bind('changed', this.handleChanged.bind(this));
    this.canvas.bind('cleared', this.handleCleared.bind(this));
    this.canvas.bind('zoom', this.handleZoom.bind(this));

    this.bindEyedropper(container);

    // Initialize document & default layer
    this.updateLayers();
    this.notify('ready', this.canvas);
    return this.canvas;
  }

  /**
   * Attaches bridge directly to an existing SvgCanvas instance (such as from SVG-Edit Editor).
   */
  /**
   * Attaches bridge directly to an existing SvgCanvas instance (such as from SVG-Edit Editor).
   */
  public getSnap() {
    return snapController;
  }

  public setCanvasInstance(canvasInstance: any, container?: HTMLElement) {
    this.canvas = canvasInstance;
    if (container) {
      this.container = container;
      this.bindEyedropper(container);
    }
    this.isInitialized = true;
    snapController.attach(this.canvas, { isLocked: (el) => this.isElementLocked(el) });
    this.mountTextInput();

    try {
      // Install semantic lock interceptor on addToSelection and selectOnly
      const origAddToSelection = this.canvas.addToSelection.bind(this.canvas);
      this.canvas.addToSelection = (elemsToAdd: any, showGrips?: boolean) => {
        const list = Array.isArray(elemsToAdd) ? elemsToAdd : elemsToAdd ? [elemsToAdd] : [];
        const allowed = list.filter((el: any) => el && el.nodeType && !this.isElementLocked(el));
        if (allowed.length === 0 && list.length > 0) {
          return;
        }
        return origAddToSelection(allowed, showGrips);
      };

      const origSelectOnly = this.canvas.selectOnly.bind(this.canvas);
      this.canvas.selectOnly = (elems: any, showGrips?: boolean) => {
        const list = Array.isArray(elems) ? elems : elems ? [elems] : [];
        const allowed = list.filter((el: any) => el && el.nodeType && !this.isElementLocked(el));
        return origSelectOnly(allowed, showGrips);
      };

      this.canvas.bind('selected', this.handleSelected.bind(this));
      this.canvas.bind('changed', this.handleChanged.bind(this));
      this.canvas.bind('cleared', this.handleCleared.bind(this));
      this.canvas.bind('zoom', this.handleZoom.bind(this));
      this.updateLayers();
    } catch (e) {
      console.warn('Error binding canvas instance events:', e);
    }

    this.notify('ready', this.canvas);
  }

  private handleSelected(winOrElems: any, elems?: any) {
    const raw = Array.isArray(winOrElems)
      ? winOrElems
      : Array.isArray(elems)
        ? elems
        : elems && elems.nodeType
          ? [elems]
          : winOrElems && winOrElems.nodeType
            ? [winOrElems]
            : [];
    this.selectedElements = raw.filter((el: any) => el && el.nodeType && !this.isElementLocked(el));
    this.syncSelectedElementState();
    this.notify('selected', {
      elements: this.selectedElements,
      state: this.currentSelectedState,
    });
    this.notify('layers-tree-changed');
  }

  private handleChanged(winOrElems: any, elems?: any) {
    const raw = Array.isArray(winOrElems)
      ? winOrElems
      : Array.isArray(elems)
        ? elems
        : elems && elems.nodeType
          ? [elems]
          : winOrElems && winOrElems.nodeType
            ? [winOrElems]
            : [];
    this.syncSelectedElementState();
    this.updateLayers();
    this.notify('changed', {
      elements: raw,
      state: this.currentSelectedState,
    });
    this.notify('layers-tree-changed');
  }

  private handleCleared() {
    this.selectedElements = [];
    this.currentSelectedState = null;
    this.keyObjectId = null;
    this.updateLayers();
    this.notify('cleared');
    this.notify('layers-tree-changed');
  }

  private handleZoom(winOrZoom: any, zoom?: any) {
    const zoomVal = typeof winOrZoom === 'number' ? winOrZoom : typeof zoom === 'number' ? zoom : 1;
    this.zoom = zoomVal;
    this.notify('zoom', zoomVal);
  }

  public importSvgSnippet(svgContent: string): SVGElement | null {
    if (!this.canvas) return null;
    try {
      if (typeof this.canvas.importSvgString === 'function') {
        const imported = this.canvas.importSvgString(svgContent);
        this.syncSelectedElementState();
        this.notify('changed');
        return imported || null;
      } else {
        const parser = new DOMParser();
        const doc = parser.parseFromString(svgContent, 'image/svg+xml');
        const elements = Array.from(doc.documentElement.children);
        const currentLayer = this.canvas.getCurrentDrawing?.()?.getCurrentLayer?.();
        if (currentLayer) {
          const batchCmd = new BatchCommand('Import SVG Snippet');
          const importedElements: SVGElement[] = [];
          elements.forEach((el) => {
            const imported = document.importNode(el, true) as SVGElement;
            currentLayer.appendChild(imported);
            batchCmd.addSubCommand(new InsertElementCommand(imported, 'Import Snippet Element'));
            importedElements.push(imported);
          });
          this.canvas.addCommandToHistory(batchCmd);
          this.canvas.selectOnly(importedElements, true);
          this.canvas.call('changed', importedElements);
          this.syncSelectedElementState();
          this.notify('changed');
          return importedElements[0] || null;
        }
      }
    } catch (e) {
      console.warn('importSvgSnippet failed:', e);
    }
    return null;
  }

  public insertSvgGroup(svgContent: string): SVGElement | null {
    if (!this.canvas) return null;
    try {
      const parser = new DOMParser();
      const doc = parser.parseFromString(svgContent, 'image/svg+xml');
      if (doc.querySelector('parsererror')) return null;
      const elements = Array.from(doc.documentElement.children);
      const currentLayer = this.canvas.getCurrentDrawing?.()?.getCurrentLayer?.() || this.canvas.getSvgContent?.();
      if (!currentLayer || elements.length === 0) return null;
      const batchCmd = new BatchCommand('Insertar propuesta');
      const importedElements: SVGElement[] = [];
      elements.forEach((el) => {
        const imported = document.importNode(el, true) as SVGElement;
        currentLayer.appendChild(imported);
        batchCmd.addSubCommand(new InsertElementCommand(imported, 'Propuesta'));
        importedElements.push(imported);
      });
      this.canvas.addCommandToHistory(batchCmd);
      this.canvas.selectOnly(importedElements, true);
      this.canvas.call('changed', importedElements);
      this.syncSelectedElementState();
      this.updateLayers();
      this.notify('changed');
      this.notify('layers-tree-changed');
      return importedElements[0] || null;
    } catch (error) {
      console.warn('insertSvgGroup failed:', error);
      return null;
    }
  }

  public tagSelectionAsBrandPart(part: 'symbol' | 'wordmark'): boolean {
    if (!this.canvas) return false;
    const selected = this.getSelectedElements().filter((el) => el && el.nodeType === 1);
    if (selected.length === 0) return false;
    const svgContent = this.canvas.getSvgContent?.();
    if (!svgContent) return false;
    const batch = new BatchCommand(part === 'symbol' ? 'Marcar símbolo' : 'Marcar nombre');
    const previous = [...svgContent.querySelectorAll(`[data-brand-part="${part}"]`)];
    previous.forEach((el) => {
      if (selected.includes(el)) return;
      const oldValue = el.getAttribute('data-brand-part') || '';
      el.removeAttribute('data-brand-part');
      batch.addSubCommand(new ChangeElementCommand(el, { 'data-brand-part': oldValue }, 'Quitar pieza de marca'));
    });
    selected.forEach((el) => {
      const oldValue = el.getAttribute('data-brand-part') || '';
      el.setAttribute('data-brand-part', part);
      batch.addSubCommand(new ChangeElementCommand(el, { 'data-brand-part': oldValue }, 'Marcar pieza de marca'));
    });
    this.canvas.addCommandToHistory(batch);
    this.canvas.call?.('changed', selected);
    this.notify('changed');
    this.notify('layers-tree-changed');
    return true;
  }

  public updateLayers() {
    if (!this.canvas) return;
    try {
      const drawing = this.canvas.getCurrentDrawing?.();
      if (!drawing) {
        this.layers = [{ name: 'Layer 1', isVisible: true, isLocked: false }];
        this.notify('layers', this.layers);
        return;
      }

      const num = drawing.getNumLayers?.() || 0;
      const layerList: CanvasLayer[] = [];
      const current = drawing.getCurrentLayerName?.() || 'Layer 1';
      this.currentLayerName = current;

      for (let i = 0; i < num; i++) {
        const layer = drawing.getLayerName?.(i) || `Layer ${i + 1}`;
        const isVis = drawing.getLayerVisibility?.(layer) ?? true;
        layerList.push({
          name: layer,
          isVisible: isVis,
          isLocked: false,
        });
      }
      this.layers = layerList.length > 0 ? layerList : [{ name: current, isVisible: true, isLocked: false }];
      this.notify('layers', this.layers);
    } catch (err) {
      console.warn('Error reading layers:', err);
    }
  }

  public getSelectedElements(): Element[] {
    if (this.canvas && typeof this.canvas.getSelectedElements === 'function') {
      const live = (this.canvas.getSelectedElements() || []).filter(Boolean);
      if (live.length > 0) {
        this.selectedElements = live;
      }
    }
    return this.selectedElements;
  }

  public getSelectedState(): SelectedElementState | null {
    this.syncSelectedElementState();
    return this.currentSelectedState;
  }

  public syncSelectedElementState() {
    if (this.canvas && typeof this.canvas.getSelectedElements === 'function') {
      const live = (this.canvas.getSelectedElements() || []).filter(Boolean);
      if (live.length > 0) {
        this.selectedElements = live;
      } else if (this.isPathEditMode()) {
        const pathObj = this.canvas.getPathObj?.();
        if (pathObj?.elem) {
          this.selectedElements = [pathObj.elem];
        }
      }
    }

    if (!this.selectedElements || this.selectedElements.length === 0 || !this.selectedElements[0]) {
      this.currentSelectedState = null;
      return;
    }

    const elem = this.selectedElements[0];
    if (!elem) {
      this.currentSelectedState = null;
      return;
    }

    try {
      const bbox = this.canvas.getStrokedBBox?.([elem]) || (elem as SVGGraphicsElement).getBBox?.() || { x: 0, y: 0, width: 0, height: 0 };
      const fill = elem.getAttribute('fill') || '#3b82f6';
      const stroke = elem.getAttribute('stroke') || '#000000';
      const strokeWidth = parseFloat(elem.getAttribute('stroke-width') || '1');
      const opacity = parseFloat(elem.getAttribute('opacity') || '1');
      const fillOpacity = parseFloat(elem.getAttribute('fill-opacity') || '1');
      const strokeOpacity = parseFloat(elem.getAttribute('stroke-opacity') || '1');
      const strokeDashArray = elem.getAttribute('stroke-dasharray') || 'none';
      const strokeLinecap = elem.getAttribute('stroke-linecap') || 'butt';
      const strokeLinejoin = elem.getAttribute('stroke-linejoin') || 'miter';
      const rotation = this.canvas.getRotationAngle?.(elem) || 0;

      let rx = 0;
      let ry = 0;
      if (elem.nodeName === 'rect') {
        rx = parseFloat(elem.getAttribute('rx') || '0');
        ry = parseFloat(elem.getAttribute('ry') || '0');
      }

      let fontSize: number | undefined;
      let fontFamily: string | undefined;
      let fontWeight: string | undefined;
      let fontStyle: string | undefined;
      let textContent: string | undefined;
      let letterSpacing: number | undefined;
      let textAnchor: 'start' | 'middle' | 'end' | undefined;
      let isTextOnPath = false;

      if (elem.nodeName === 'text') {
        fontSize = parseFloat(elem.getAttribute('font-size') || '24');
        fontFamily = elem.getAttribute('font-family') || 'Inter, sans-serif';
        fontWeight = elem.getAttribute('font-weight') || 'normal';
        fontStyle = elem.getAttribute('font-style') || 'normal';
        letterSpacing = parseFloat(elem.getAttribute('letter-spacing') || '0');
        textAnchor = (elem.getAttribute('text-anchor') as any) || 'start';
        textContent = elem.textContent || '';
        isTextOnPath = !!elem.querySelector('textPath');
      }

      this.currentSelectedState = {
        id: elem.id,
        tagName: elem.nodeName,
        x: Math.round(bbox.x),
        y: Math.round(bbox.y),
        width: Math.round(bbox.width),
        height: Math.round(bbox.height),
        fill,
        fillOpacity,
        stroke,
        strokeWidth,
        strokeOpacity,
        strokeDashArray,
        strokeLinecap,
        strokeLinejoin,
        opacity,
        rotation,
        rx,
        ry,
        fontSize,
        fontFamily,
        fontWeight,
        fontStyle,
        letterSpacing,
        textAnchor,
        textContent,
        isTextOnPath,
      };
    } catch (err) {
      console.warn('Error reading selected element attrs:', err);
    }
  }

  /** Copia el relleno del objeto bajo el clic. No crea otro motor de color. */
  private bindEyedropper(container: HTMLElement) {
    if (this.eyedropperBound) return;
    this.eyedropperBound = true;
    container.addEventListener('click', (event: MouseEvent) => {
      if (this.currentTool !== 'eyedropper' && this.currentTool !== 'attributes') return;
      const hit = document.elementFromPoint(event.clientX, event.clientY);
      const shape = hit instanceof Element
        ? hit.closest('path, rect, circle, ellipse, polygon, polyline, line, text, image')
        : null;
      const svg = this.canvas?.getSvgContent?.() as SVGSVGElement | undefined;
      if (!(shape instanceof Element) || !svg?.contains(shape)) return;
      const fill = shape.getAttribute('fill') || (shape as HTMLElement).style?.fill;
      const stroke = shape.getAttribute('stroke') || (shape as HTMLElement).style?.stroke;
      const strokeWidth = shape.getAttribute('stroke-width');
      const opacity = shape.getAttribute('opacity');
      if (this.currentTool === 'attributes') {
        this.paintAttributes(shape);
        return;
      }
      const picked = {
        fill: fill && fill !== 'none' ? fill : this.activeFill,
        stroke: stroke && stroke !== 'none' ? stroke : this.activeStroke,
        strokeWidth: strokeWidth ? parseFloat(strokeWidth) : this.activeStrokeWidth,
        opacity: opacity ? parseFloat(opacity) : 1,
      };
      if (picked.fill) this.activeFill = picked.fill;
      if (picked.stroke) this.activeStroke = picked.stroke;
      if (picked.strokeWidth) this.activeStrokeWidth = picked.strokeWidth;
      this.clearSelection();
      this.notify('color-picked', picked);
      this.setTool('select');
    }, true);
  }

  // --- TOOL MODES ---
  public setTool(toolName: string) {
    if (!this.canvas) return;
    this.currentTool = toolName;

    const modeMap: Record<string, string> = {
      'select': 'select',
      'node-edit': 'pathedit',
      'path': 'path',
      'rect': 'rect',
      'square': 'square',
      'circle': 'circle',
      'ellipse': 'ellipse',
      'line': 'line',
      'text': 'text',
      'panning': 'fhellow',
      'zoom': 'zoom',
    };

    if (toolName === 'shape') {
      try {
        this.canvas.setMode?.('select');
      } catch (e) {
        console.warn('Shape mode failed:', e);
      }
      if (this.liveSelection().length > 0) this.editShape();
      this.notify('mode', 'shape');
      return;
    }

    if (toolName === 'node-edit') {
      const selected = this.selectedElements[0];
      if (selected) {
        if (selected.nodeName !== 'path') {
          try {
            this.canvas.convertToPath(selected);
          } catch (e) {
            console.warn('Convert to path failed:', e);
          }
        }
        try {
          this.canvas.pathActions.toEditMode(this.selectedElements[0] || selected);
        } catch (e) {
          console.warn('toEditMode failed:', e);
        }
      }
      this.notify('mode', 'pathedit');
      return;
    }

    if (toolName === 'polygon' || toolName === 'star') {
      try {
        this.canvas.setMode?.('select');
      } catch (e) {
        console.warn('Shape tool mode failed:', e);
      }
      this.notify('mode', toolName);
      return;
    }

    if (toolName === 'eyedropper' || toolName === 'attributes') {
      try {
        this.canvas.setMode?.('select');
      } catch (e) {
        console.warn('Eyedropper mode failed:', e);
      }
      this.notify('mode', toolName);
      return;
    }

    if (toolName === 'knife' || toolName === 'eraser' || toolName === 'crop' || toolName === 'virtual-segment' || toolName === 'smartfill' || toolName === 'deform' || toolName === 'lasso' || toolName.startsWith('curve-')) {
      try {
        this.canvas?.setMode?.('select');
      } catch (e) {
        console.warn('Knife mode failed:', e);
      }
      if (toolName.startsWith('curve-')) this.clearSelection();
      this.notify('mode', toolName);
      return;
    }

    const targetMode = modeMap[toolName] || toolName;
    try {
      this.canvas.setMode(targetMode);
    } catch (e) {
      console.warn(`Set mode ${targetMode} failed:`, e);
    }
    this.notify('mode', targetMode);
  }

  // --- GEOMETRIC GENERATORS & SHAPES (UndoMgr Integrated) ---
  public insertStar(points = 5, outerRadius = 80, innerRadius = 35, cx = 600, cy = 400): SVGElement | null {
    if (!this.canvas) return null;
    let polyPoints = '';
    for (let s = 0; s <= points; s++) {
      const angle = 2.0 * Math.PI * (s / points) - Math.PI / 2;
      const x = outerRadius * Math.cos(angle) + cx;
      const y = outerRadius * Math.sin(angle) + cy;
      polyPoints += `${x.toFixed(1)},${y.toFixed(1)} `;

      if (s < points) {
        const innerAngle = angle + Math.PI / points;
        const ix = innerRadius * Math.cos(innerAngle) + cx;
        const iy = innerRadius * Math.sin(innerAngle) + cy;
        polyPoints += `${ix.toFixed(1)},${iy.toFixed(1)} `;
      }
    }

    const doc = this.canvas.getSvgContent().ownerDocument;
    const newStar = doc.createElementNS('http://www.w3.org/2000/svg', 'polygon');
    newStar.setAttribute('points', polyPoints.trim());
    newStar.setAttribute('fill', this.activeFill);
    newStar.setAttribute('stroke', this.activeStroke);
    newStar.setAttribute('stroke-width', this.activeStrokeWidth.toString());
    newStar.setAttribute('id', `star-${Date.now()}`);

    const currentLayer = this.canvas.getCurrentDrawing().getCurrentLayer();
    currentLayer.appendChild(newStar);
    this.canvas.addCommandToHistory(new InsertElementCommand(newStar, 'Insert Star'));

    this.selectedElements = [newStar];
    this.canvas.selectOnly([newStar], true);
    this.canvas.call('changed', [newStar]);
    this.syncSelectedElementState();
    this.notify('selected', {
      elements: this.selectedElements,
      state: this.currentSelectedState,
    });
    this.notify('changed', {
      elements: this.selectedElements,
      state: this.currentSelectedState,
    });
    return newStar;
  }

  public insertPolygon(sides = 6, radius = 80, cx = 600, cy = 400): SVGElement | null {
    if (!this.canvas) return null;
    let polyPoints = '';
    for (let s = 0; s < sides; s++) {
      const angle = (2.0 * Math.PI * s) / sides - Math.PI / 2;
      const x = radius * Math.cos(angle) + cx;
      const y = radius * Math.sin(angle) + cy;
      polyPoints += `${x.toFixed(1)},${y.toFixed(1)} `;
    }

    const doc = this.canvas.getSvgContent().ownerDocument;
    const newPoly = doc.createElementNS('http://www.w3.org/2000/svg', 'polygon');
    newPoly.setAttribute('points', polyPoints.trim());
    newPoly.setAttribute('fill', this.activeFill);
    newPoly.setAttribute('stroke', this.activeStroke);
    newPoly.setAttribute('stroke-width', this.activeStrokeWidth.toString());
    newPoly.setAttribute('id', `poly-${Date.now()}`);

    const currentLayer = this.canvas.getCurrentDrawing().getCurrentLayer();
    currentLayer.appendChild(newPoly);
    this.canvas.addCommandToHistory(new InsertElementCommand(newPoly, 'Insert Polygon'));

    this.selectedElements = [newPoly];
    this.canvas.selectOnly([newPoly], true);
    this.canvas.call('changed', [newPoly]);
    this.syncSelectedElementState();
    this.notify('selected', {
      elements: this.selectedElements,
      state: this.currentSelectedState,
    });
    this.notify('changed', {
      elements: this.selectedElements,
      state: this.currentSelectedState,
    });
    this.notify('layers-tree-changed');
    return newPoly;
  }

  public insertRect(x = 100, y = 100, width = 150, height = 100): SVGElement | null {
    if (!this.canvas) return null;
    const doc = this.canvas.getSvgContent().ownerDocument;
    const newRect = doc.createElementNS('http://www.w3.org/2000/svg', 'rect');
    newRect.setAttribute('x', x.toString());
    newRect.setAttribute('y', y.toString());
    newRect.setAttribute('width', width.toString());
    newRect.setAttribute('height', height.toString());
    newRect.setAttribute('fill', this.activeFill);
    newRect.setAttribute('stroke', this.activeStroke);
    newRect.setAttribute('stroke-width', this.activeStrokeWidth.toString());
    newRect.setAttribute('id', `rect-${Date.now()}`);

    const currentLayer = this.canvas.getCurrentDrawing().getCurrentLayer();
    currentLayer.appendChild(newRect);
    this.canvas.addCommandToHistory(new InsertElementCommand(newRect, 'Insert Rectangle'));

    this.selectedElements = [newRect];
    this.canvas.selectOnly([newRect], true);
    this.canvas.call('changed', [newRect]);
    this.syncSelectedElementState();
    this.notify('selected', {
      elements: this.selectedElements,
      state: this.currentSelectedState,
    });
    this.notify('changed', {
      elements: this.selectedElements,
      state: this.currentSelectedState,
    });
    this.notify('layers-tree-changed');
    return newRect;
  }

  public insertPolyline(points: { x: number; y: number }[]): SVGElement | null {
    if (!this.canvas || points.length < 2) return null;
    const doc = this.canvas.getSvgContent().ownerDocument;
    const poly = doc.createElementNS('http://www.w3.org/2000/svg', 'polyline');
    poly.setAttribute('points', points.map((point) => `${point.x},${point.y}`).join(' '));
    poly.setAttribute('fill', 'none');
    poly.setAttribute('stroke', this.activeStroke);
    poly.setAttribute('stroke-width', this.activeStrokeWidth.toString());
    poly.setAttribute('stroke-linecap', 'round');
    poly.setAttribute('stroke-linejoin', 'round');
    poly.setAttribute('id', `poly-${Date.now()}`);
    const currentLayer = this.canvas.getCurrentDrawing().getCurrentLayer();
    currentLayer.appendChild(poly);
    this.canvas.addCommandToHistory(new InsertElementCommand(poly, 'Insert Polyline'));
    this.selectedElements = [poly];
    this.canvas.selectOnly([poly], true);
    this.canvas.call('changed', [poly]);
    this.syncSelectedElementState();
    this.notify('selected', { elements: this.selectedElements, state: this.currentSelectedState });
    this.notify('changed', { elements: this.selectedElements, state: this.currentSelectedState });
    this.notify('layers-tree-changed');
    return poly;
  }

  public clientToLayer(clientX: number, clientY: number): { x: number; y: number } | null {
    const layer = this.canvas?.getCurrentDrawing?.()?.getCurrentLayer?.() as SVGGraphicsElement | undefined;
    const svg = (layer?.ownerSVGElement || this.getSvgContent()) as SVGSVGElement | null;
    if (!layer || !svg) return null;
    const matrix = layer.getScreenCTM();
    if (!matrix) return null;
    const point = svg.createSVGPoint();
    point.x = clientX;
    point.y = clientY;
    const mapped = point.matrixTransform(matrix.inverse());
    return { x: mapped.x, y: mapped.y };
  }

  public showCurvePreview(d: string, guides = ''): void {
    if (!d) {
      this.cancelCurvePreview();
      return;
    }
    const path = this.ensureCurvePreview();
    if (!path) return;
    path.setAttribute('d', d);
    if (guides) {
      const guide = this.ensureCurveGuide();
      guide?.setAttribute('d', guides);
    } else if (this.curveGuide) {
      this.curveGuide.remove();
      this.curveGuide = null;
    }
  }

  public commitCurvePreview(closed: boolean): SVGElement | null {
    const path = this.curvePreview;
    this.curvePreview = null;
    if (this.curveGuide) {
      this.curveGuide.remove();
      this.curveGuide = null;
    }
    if (!path || !this.canvas) return null;
    const d = (path.getAttribute('d') || '').trim();
    if (!/[LC]/.test(d)) {
      path.remove();
      return null;
    }
    let finalD = d;
    if (closed && !/[zZ]\s*$/.test(finalD)) finalD = `${finalD} Z`;
    path.setAttribute('d', finalD);
    path.setAttribute('fill', closed ? this.activeFill : 'none');
    path.removeAttribute('data-curve-preview');
    path.removeAttribute('stroke-dasharray');
    path.setAttribute('id', `curva-${Date.now()}`);
    this.canvas.addCommandToHistory(new InsertElementCommand(path, 'Insert curve'));
    this.selectedElements = [path];
    this.canvas.selectOnly([path], true);
    this.canvas.call('changed', [path]);
    this.syncSelectedElementState();
    this.notify('selected', { elements: this.selectedElements, state: this.currentSelectedState });
    this.notify('changed', { elements: this.selectedElements, state: this.currentSelectedState });
    this.notify('layers-tree-changed');
    return path;
  }

  public cancelCurvePreview(): void {
    this.curvePreview?.remove();
    this.curveGuide?.remove();
    this.curvePreview = null;
    this.curveGuide = null;
  }

  /** Arrastra una línea de la figura en edición y la convierte en curva. */
  public bendSegment(clientX: number, clientY: number, phase: 'down' | 'move' | 'up'): boolean {
    const pathObj = this.canvas?.getPathObj?.();
    const elem = pathObj?.elem as SVGPathElement | undefined;
    if (!this.isPathEditMode() || !pathObj || !elem) return false;
    if (phase === 'up') {
      if (!this.segmentDrag) return false;
      if (this.segmentDrag.moved) {
        pathObj.update?.(true);
        pathObj.endChanges?.('Curve segment');
        this.notifyPathStateChanged();
        this.notify('changed');
      }
      this.segmentDrag = null;
      return true;
    }
    const local = this.clientToElement(elem, clientX, clientY);
    if (!local) return false;
    if (phase === 'down') {
      const hit = this.nearestSegment(pathObj, elem, local.x, local.y);
      if (!hit) return false;
      this.segmentDrag = { ...hit, moved: false };
      pathObj.selectPt?.(hit.index);
      return true;
    }
    if (!this.segmentDrag) return false;
    const drag = this.segmentDrag;
    const bow = this.bowHandles(drag.ax, drag.ay, local.x, local.y, drag.bx, drag.by);
    if (!drag.moved) {
      if (Math.hypot(bow.mx - (drag.ax + drag.bx) / 2, bow.my - (drag.ay + drag.by) / 2) < 2) return true;
      const seg = pathObj.segs?.[drag.index];
      if (seg && seg.type !== 6) {
        pathObj.selectPt?.(drag.index);
        pathObj.setSegType?.(6);
      }
      pathObj.storeD?.();
      drag.moved = true;
    }
    const seg = pathObj.segs?.[drag.index];
    if (!seg?.item || !('x1' in seg.item)) return true;
    seg.item.x1 = bow.c1x;
    seg.item.y1 = bow.c1y;
    seg.item.x2 = bow.c2x;
    seg.item.y2 = bow.c2y;
    pathObj.update?.(true);
    this.notifyPathStateChanged();
    return true;
  }

  private clientToElement(elem: SVGGraphicsElement, clientX: number, clientY: number): { x: number; y: number } | null {
    const svg = elem.ownerSVGElement;
    const matrix = elem.getScreenCTM();
    if (!svg || !matrix) return null;
    const point = svg.createSVGPoint();
    point.x = clientX;
    point.y = clientY;
    const mapped = point.matrixTransform(matrix.inverse());
    return { x: mapped.x, y: mapped.y };
  }

  private nearestSegment(
    pathObj: { segs?: Array<{ index?: number; type?: number; item?: { x?: number; y?: number }; prev?: { item?: { x?: number; y?: number } } }> },
    elem: SVGGraphicsElement,
    x: number,
    y: number,
  ): { index: number; ax: number; ay: number; bx: number; by: number } | null {
    const matrix = elem.getScreenCTM();
    const scale = matrix ? Math.hypot(matrix.a, matrix.c) || 1 : 1;
    const limit = 16 / scale;
    let best: { index: number; ax: number; ay: number; bx: number; by: number } | null = null;
    let bestDistance = limit;
    (pathObj.segs || []).forEach((seg, index) => {
      const segIndex = seg?.index ?? index;
      if (!seg?.item || seg.type === 1 || seg.type === 2 || seg.type === 3) return;
      const prev = seg.prev?.item;
      if (!prev || prev.x == null || prev.y == null || seg.item.x == null || seg.item.y == null) return;
      const dx = seg.item.x - prev.x;
      const dy = seg.item.y - prev.y;
      const length = dx * dx + dy * dy || 1;
      const t = Math.max(0, Math.min(1, ((x - prev.x) * dx + (y - prev.y) * dy) / length));
      if (t < 0.12 || t > 0.88) return;
      const px = prev.x + dx * t;
      const py = prev.y + dy * t;
      const distance = Math.hypot(x - px, y - py);
      if (distance < bestDistance) {
        bestDistance = distance;
        best = { index: segIndex, ax: prev.x, ay: prev.y, bx: seg.item.x, by: seg.item.y };
      }
    });
    return best;
  }

  private bowHandles(ax: number, ay: number, mx: number, my: number, bx: number, by: number) {
    const cx = 2 * mx - 0.5 * ax - 0.5 * bx;
    const cy = 2 * my - 0.5 * ay - 0.5 * by;
    return {
      mx,
      my,
      c1x: ax + (2 / 3) * (cx - ax),
      c1y: ay + (2 / 3) * (cy - ay),
      c2x: bx + (2 / 3) * (cx - bx),
      c2y: by + (2 / 3) * (cy - by),
    };
  }

  private ensureCurvePreview(): SVGPathElement | null {
    if (this.curvePreview?.isConnected) return this.curvePreview;
    const layer = this.canvas?.getCurrentDrawing?.()?.getCurrentLayer?.() as SVGElement | undefined;
    const doc = layer?.ownerDocument;
    if (!layer || !doc) return null;
    const path = doc.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('fill', 'none');
    path.setAttribute('stroke', this.activeStroke === 'none' ? '#1B2838' : this.activeStroke);
    path.setAttribute('stroke-width', String(this.activeStrokeWidth || 2));
    path.setAttribute('stroke-linecap', 'round');
    path.setAttribute('stroke-linejoin', 'round');
    path.setAttribute('data-curve-preview', '1');
    path.setAttribute('style', 'pointer-events:none');
    layer.appendChild(path);
    this.curvePreview = path;
    return path;
  }

  private ensureCurveGuide(): SVGPathElement | null {
    if (this.curveGuide?.isConnected) return this.curveGuide;
    const layer = this.curvePreview?.parentElement;
    const doc = layer?.ownerDocument;
    if (!layer || !doc) return null;
    const guide = doc.createElementNS('http://www.w3.org/2000/svg', 'path');
    guide.setAttribute('fill', 'none');
    guide.setAttribute('stroke', '#94a3b8');
    guide.setAttribute('stroke-width', '1');
    guide.setAttribute('stroke-dasharray', '4 3');
    guide.setAttribute('data-curve-preview', 'guide');
    guide.setAttribute('style', 'pointer-events:none');
    layer.appendChild(guide);
    this.curveGuide = guide;
    return guide;
  }

  public insertShield(x = 440, y = 120, width = 270, height = 360): SVGElement | null {
    if (!this.canvas || width <= 0 || height <= 0) return null;
    const doc = this.canvas.getSvgContent().ownerDocument;
    const path = doc.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', shieldPath(x, y, width, height));
    path.setAttribute('fill', this.activeFill);
    path.setAttribute('stroke', 'none');
    path.setAttribute('stroke-width', '0');
    path.setAttribute('id', `escudo-${Date.now()}`);
    const currentLayer = this.canvas.getCurrentDrawing().getCurrentLayer();
    currentLayer.appendChild(path);
    this.canvas.addCommandToHistory(new InsertElementCommand(path, 'Insert Shield'));
    this.selectedElements = [path];
    this.canvas.selectOnly([path], true);
    this.canvas.call('changed', [path]);
    this.syncSelectedElementState();
    this.notify('selected', { elements: this.selectedElements, state: this.currentSelectedState });
    this.notify('changed', { elements: this.selectedElements, state: this.currentSelectedState });
    this.notify('layers-tree-changed');
    return path;
  }

  public insertCircle(cx = 200, cy = 200, radius = 60): SVGElement | null {
    if (!this.canvas) return null;
    const doc = this.canvas.getSvgContent().ownerDocument;
    const newCircle = doc.createElementNS('http://www.w3.org/2000/svg', 'circle');
    newCircle.setAttribute('cx', cx.toString());
    newCircle.setAttribute('cy', cy.toString());
    newCircle.setAttribute('r', radius.toString());
    newCircle.setAttribute('fill', this.activeFill);
    newCircle.setAttribute('stroke', this.activeStroke);
    newCircle.setAttribute('stroke-width', this.activeStrokeWidth.toString());
    newCircle.setAttribute('id', `circle-${Date.now()}`);

    const currentLayer = this.canvas.getCurrentDrawing().getCurrentLayer();
    currentLayer.appendChild(newCircle);
    this.canvas.addCommandToHistory(new InsertElementCommand(newCircle, 'Insert Circle'));

    this.selectedElements = [newCircle];
    this.canvas.selectOnly([newCircle], true);
    this.canvas.call('changed', [newCircle]);
    this.syncSelectedElementState();
    this.notify('selected', {
      elements: this.selectedElements,
      state: this.currentSelectedState,
    });
    this.notify('changed', {
      elements: this.selectedElements,
      state: this.currentSelectedState,
    });
    this.notify('layers-tree-changed');
    return newCircle;
  }

  public insertEllipse(cx = 200, cy = 200, rx = 80, ry = 50): SVGElement | null {
    if (!this.canvas) return null;
    const doc = this.canvas.getSvgContent().ownerDocument;
    const ellipse = doc.createElementNS('http://www.w3.org/2000/svg', 'ellipse');
    ellipse.setAttribute('cx', cx.toString());
    ellipse.setAttribute('cy', cy.toString());
    ellipse.setAttribute('rx', rx.toString());
    ellipse.setAttribute('ry', ry.toString());
    ellipse.setAttribute('fill', this.activeFill);
    ellipse.setAttribute('stroke', this.activeStroke);
    ellipse.setAttribute('stroke-width', this.activeStrokeWidth.toString());
    ellipse.setAttribute('id', `ellipse-${Date.now()}`);
    const currentLayer = this.canvas.getCurrentDrawing().getCurrentLayer();
    currentLayer.appendChild(ellipse);
    this.canvas.addCommandToHistory(new InsertElementCommand(ellipse, 'Insert Ellipse'));
    this.selectedElements = [ellipse];
    this.canvas.selectOnly([ellipse], true);
    this.canvas.call('changed', [ellipse]);
    this.syncSelectedElementState();
    this.notify('selected', { elements: this.selectedElements, state: this.currentSelectedState });
    this.notify('changed', { elements: this.selectedElements, state: this.currentSelectedState });
    this.notify('layers-tree-changed');
    return ellipse;
  }

  /** El campo de escritura de SVG-Edit vive en una barra oculta y el navegador no le da foco. */
  private mountTextInput(): void {
    const input = document.getElementById('text');
    if (!input || input.parentElement === document.body) return;
    input.style.position = 'fixed';
    input.style.left = '-9999px';
    input.style.top = '0';
    input.style.opacity = '0';
    input.style.width = '40px';
    input.style.height = '24px';
    document.body.appendChild(input);
  }

  private visibleTextFill(): string {
    const fill = (this.activeFill || '').trim().toLowerCase();
    if (!fill || fill === 'none' || fill === '#fff' || fill === '#ffffff' || fill === 'white') return '#1B2838';
    return this.activeFill;
  }

  public insertText(text: string, x = 300, y = 300): SVGElement | null {
    if (!this.canvas) return null;
    const doc = this.canvas.getSvgContent().ownerDocument;
    const newText = doc.createElementNS('http://www.w3.org/2000/svg', 'text');
    newText.setAttribute('x', x.toString());
    newText.setAttribute('y', y.toString());
    newText.setAttribute('font-size', '32');
    newText.setAttribute('font-family', 'Inter, sans-serif');
    newText.setAttribute('fill', this.visibleTextFill());
    newText.setAttribute('id', `text-${Date.now()}`);
    newText.textContent = text;

    const currentLayer = this.canvas.getCurrentDrawing().getCurrentLayer();
    currentLayer.appendChild(newText);
    this.canvas.addCommandToHistory(new InsertElementCommand(newText, 'Insert Text'));

    this.selectedElements = [newText];
    this.canvas.selectOnly([newText], true);
    this.canvas.call('changed', [newText]);
    this.syncSelectedElementState();
    this.notify('selected', {
      elements: this.selectedElements,
      state: this.currentSelectedState,
    });
    this.notify('changed', {
      elements: this.selectedElements,
      state: this.currentSelectedState,
    });
    this.notify('layers-tree-changed');
    return newText;
  }

  public insertPredefinedShape(shapeD: string, title?: string): SVGElement | null {
    if (!this.canvas) return null;
    const doc = this.canvas.getSvgContent().ownerDocument;
    const newPath = doc.createElementNS('http://www.w3.org/2000/svg', 'path');
    newPath.setAttribute('d', shapeD);
    newPath.setAttribute('fill', this.activeFill);
    newPath.setAttribute('stroke', this.activeStroke);
    newPath.setAttribute('stroke-width', this.activeStrokeWidth.toString());
    newPath.setAttribute('id', `${title || 'shape'}-${Date.now()}`);

    // Center shape roughly in viewport
    const res = this.canvas.getResolution();
    const cx = (res.w || 1200) / 2 - 150;
    const cy = (res.h || 800) / 2 - 150;
    newPath.setAttribute('transform', `translate(${cx}, ${cy})`);

    const currentLayer = this.canvas.getCurrentDrawing().getCurrentLayer();
    currentLayer.appendChild(newPath);
    this.canvas.addCommandToHistory(new InsertElementCommand(newPath, `Insert ${title || 'Shape'}`));

    this.selectedElements = [newPath];
    this.canvas.selectOnly([newPath], true);
    this.canvas.call('changed', [newPath]);
    this.syncSelectedElementState();
    this.notify('selected', {
      elements: this.selectedElements,
      state: this.currentSelectedState,
    });
    this.notify('changed', {
      elements: this.selectedElements,
      state: this.currentSelectedState,
    });
    return newPath;
  }

  // --- ATTRIBUTE MUTATIONS ---
  public setFill(color: string) {
    if (!this.canvas) return;
    this.activeFill = color;
    this.paintSelection('fill', color);
    this.syncSelectedElementState();
    this.notify('changed');
  }

  public setStroke(color: string) {
    if (!this.canvas) return;
    this.activeStroke = color;
    this.paintSelection('stroke', color);
    this.syncSelectedElementState();
    this.notify('changed');
  }

  /** El relleno de un texto en curvas vive en cada letra, no en el grupo. */
  private paintSelection(name: 'fill' | 'stroke', value: string): void {
    const live = this.liveSelection();
    const targets = live.flatMap((el) => (
      el.getAttribute('data-text-outline') === 'true' ? [...el.querySelectorAll('path')] : [el]
    ));
    if (targets.length > 0) this.canvas.changeSelectedAttribute(name, value, targets);
    else this.canvas.changeSelectedAttribute(name, value);
  }

  public applyGradient(target: 'fill' | 'stroke', data: GradientData): string | null {
    if (!this.canvas) return null;
    const svgRoot = this.canvas.getSvgContent() as SVGSVGElement;
    if (!svgRoot) return null;

    // If selected element already has a gradient, reuse its ID unless a specific ID was passed
    const elem = this.selectedElements[0];
    let gradId = data.id;
    if (!gradId && elem) {
      const currentAttr = elem.getAttribute(target) || '';
      if (currentAttr.startsWith('url(#') && currentAttr.endsWith(')')) {
        gradId = currentAttr.slice(5, -1);
      }
    }

    const finalId = createOrUpdateGradient(svgRoot, { ...data, id: gradId });
    const urlValue = `url(#${finalId})`;

    if (target === 'fill') {
      this.activeFill = urlValue;
    } else {
      this.activeStroke = urlValue;
    }

    this.canvas.changeSelectedAttribute(target, urlValue);
    this.syncSelectedElementState();
    this.notify('changed');
    return finalId;
  }

  public getGradientData(urlOrId: string): GradientData | null {
    if (!this.canvas) return null;
    const svgRoot = this.canvas.getSvgContent() as SVGSVGElement;
    if (!svgRoot) return null;
    return parseGradientFromDefs(svgRoot, urlOrId);
  }

  public setStrokeWidth(width: number) {
    if (!this.canvas) return;
    this.activeStrokeWidth = width;
    this.canvas.changeSelectedAttribute('stroke-width', width);
    this.syncSelectedElementState();
    this.notify('changed');
  }

  public setNodeBlendMode(nodeId: string, mode: string) {
    if (!this.canvas) return;
    const allowed = ['normal', 'multiply', 'screen', 'overlay', 'lighten'];
    if (!allowed.includes(mode)) return;
    const svgContent = this.canvas.getSvgContent();
    const node = svgContent?.querySelector(`#${CSS.escape(nodeId)}`);
    if (!node || !(node instanceof SVGElement)) return;
    const previous = node.getAttribute('style') ?? '';
    if (mode === 'normal') node.style.removeProperty('mix-blend-mode');
    else node.style.mixBlendMode = mode;
    if (!node.getAttribute('style')) node.removeAttribute('style');
    this.canvas.addCommandToHistory(new ChangeElementCommand(node, { style: previous }, 'Fusión de capa'));
    this.canvas.call('changed', [node]);
    this.notify('layers-tree-changed');
    this.notify('changed');
  }

  public setNodeOpacity(nodeId: string, opacity: number, previous?: string) {
    if (!this.canvas) return;
    const svgContent = this.canvas.getSvgContent();
    const node = svgContent?.querySelector(`#${CSS.escape(nodeId)}`);
    if (!node) return;
    const value = String(Math.round(Math.max(0, Math.min(1, opacity)) * 100) / 100);
    if (previous !== undefined) {
      this.canvas.addCommandToHistory(new ChangeElementCommand(node, { opacity: previous }, 'Opacidad de capa'));
    }
    node.setAttribute('opacity', value);
    this.canvas.call('changed', [node]);
    this.notify('layers-tree-changed');
    this.notify('changed');
  }

  public setOpacity(opacity: number) {
    if (!this.canvas) return;
    this.canvas.changeSelectedAttribute('opacity', opacity);
    this.syncSelectedElementState();
    this.notify('changed');
  }

  private opacityBefore: { el: Element; opacity: string }[] = [];

  public beginOpacity(): void {
    this.opacityBefore = this.liveSelection().map((el) => ({ el, opacity: el.getAttribute('opacity') ?? '' }));
  }

  public previewOpacity(opacity: number): void {
    const value = String(Math.max(0, Math.min(1, opacity)));
    for (const item of this.opacityBefore) item.el.setAttribute('opacity', value);
  }

  public commitOpacity(opacity: number): void {
    if (!this.canvas || this.opacityBefore.length === 0) return;
    const value = String(Math.max(0, Math.min(1, opacity)));
    const batch = new BatchCommand('Transparencia');
    for (const item of this.opacityBefore) {
      item.el.setAttribute('opacity', value);
      batch.addSubCommand(new ChangeElementCommand(item.el, { opacity: item.opacity }, 'Transparencia'));
    }
    this.canvas.addCommandToHistory(batch);
    this.opacityBefore = [];
    this.syncSelectedElementState();
    this.notify('changed');
  }

  public setRotation(angle: number) {
    if (!this.canvas) return;
    this.canvas.setRotationAngle(angle);
    this.syncSelectedElementState();
    this.notify('changed');
  }

  /**
   * Crea la región cerrada bajo el clic: la intersección de las formas que
   * contienen el punto, menos las que no. Un solo deshacer.
   */
  public async smartFill(clientX: number, clientY: number): Promise<SVGElement | null> {
    if (!this.canvas || this.smartFillBusy) return null;
    const svg = this.getSvgContent();
    const layer = this.canvas.getCurrentDrawing?.()?.getCurrentLayer?.() as SVGGElement | undefined;
    if (!svg || !layer) return null;

    const containers: SVGGraphicsElement[] = [];
    const outsiders: SVGGraphicsElement[] = [];
    for (const el of collectGeometryLeaves(svg)) {
      if (!this.canSmartFill(el)) continue;
      if (this.shapeContainsClientPoint(el, clientX, clientY)) containers.push(el);
      else outsiders.push(el);
    }
    if (containers.length === 0) return null;
    const areaOf = (el: SVGGraphicsElement) => {
      const box = el.getBoundingClientRect();
      return Math.max(0, box.width) * Math.max(0, box.height);
    };
    containers.sort((a, b) => areaOf(a) - areaOf(b));
    if (containers.length > 4) containers.length = 4;
    const frame = containers[0].getBoundingClientRect();
    const near = outsiders.filter((el) => {
      const box = el.getBoundingClientRect();
      return box.right > frame.left && box.left < frame.right && box.bottom > frame.top && box.top < frame.bottom;
    }).sort((a, b) => areaOf(a) - areaOf(b));
    if (near.length > 6) near.length = 6;
    outsiders.length = 0;
    outsiders.push(...near);

    this.smartFillBusy = true;
    try {
      const engine = new TransientGeometryEngine();
      const operandOf = (el: SVGGraphicsElement): GeometryOperand | null => resolveOperands([el], layer)[0] ?? null;
      const inside = containers.map(operandOf).filter((item): item is GeometryOperand => !!item);
      if (inside.length === 0) return null;

      let face = inside[0];
      for (let i = 1; i < inside.length; i += 1) {
        const hit = await engine.booleanIntersect(face, inside[i]);
        if (!hit) return null;
        face = { pathData: hit.pathData, fillRule: 'nonzero' };
      }
      if (inside.length === 1) {
        const baked = await engine.booleanUnion(face, face);
        face = { pathData: baked.pathData, fillRule: 'nonzero' };
      }

      const outside = outsiders.map(operandOf).filter((item): item is GeometryOperand => !!item);
      if (outside.length > 0) {
        let clip = outside[0];
        for (let i = 1; i < outside.length; i += 1) {
          const united = await engine.booleanUnion(clip, outside[i]);
          clip = { pathData: united.pathData, fillRule: 'nonzero' };
        }
        if (outside.length === 1) {
          const baked = await engine.booleanUnion(clip, clip);
          clip = { pathData: baked.pathData, fillRule: 'nonzero' };
        }
        const cut = await engine.booleanSubtract(face, clip);
        if (!cut) return null;
        face = { pathData: cut.pathData, fillRule: 'nonzero' };
      }

      const path = svg.ownerDocument.createElementNS(SVG_NS, 'path');
      path.setAttribute('d', face.pathData);
      path.setAttribute('fill', this.activeFill);
      path.setAttribute('fill-rule', 'nonzero');
      path.setAttribute('stroke', 'none');
      path.setAttribute('id', `relleno-${Date.now()}`);
      layer.appendChild(path);
      this.canvas.addCommandToHistory(new InsertElementCommand(path, 'Relleno inteligente'));
      this.selectOnly([path], true);
      this.canvas.call?.('changed', [path]);
      this.updateLayers();
      this.notify('changed');
      this.notify('layers-tree-changed');
      return path;
    } catch (err) {
      console.warn('Relleno inteligente falló:', err);
      return null;
    } finally {
      this.smartFillBusy = false;
    }
  }

  /** Suma grados al objeto principal. Izquierda es −90; derecha es +90. */
  public rotateBy(degrees: number) {
    if (!this.canvas) return;
    const elem = this.liveSelection()[0];
    if (!elem) return;
    const current = Number(this.canvas.getRotationAngle(elem)) || 0;
    this.setRotation(current + degrees);
  }

  public setPosition(x: number, y: number) {
    if (!this.canvas || !this.selectedElements[0]) return;
    const elem = this.selectedElements[0];
    const bbox = this.canvas.getStrokedBBox?.([elem]) || (elem as SVGGraphicsElement).getBBox?.() || { x: 0, y: 0 };
    const dx = x - bbox.x;
    const dy = y - bbox.y;
    const zoom = this.canvas.getZoom?.() || 1;
    this.canvas.moveSelectedElements(dx * zoom, dy * zoom, true);
    this.syncSelectedElementState();
    this.notify('changed');
  }

  public setX(x: number): void {
    if (!this.canvas) return;
    this.syncSelectedElementState();
    if (!this.selectedElements[0]) return;
    const elem = this.selectedElements[0];
    const bbox = this.canvas.getStrokedBBox?.([elem]) || (elem as SVGGraphicsElement).getBBox?.() || { x: 0, y: 0 };
    const dx = x - bbox.x;
    if (Math.abs(dx) > 0.001) {
      const zoom = this.canvas.getZoom?.() || 1;
      this.canvas.moveSelectedElements(dx * zoom, 0, true);
      this.syncSelectedElementState();
      this.notify('changed');
    }
  }

  public setY(y: number): void {
    if (!this.canvas) return;
    this.syncSelectedElementState();
    if (!this.selectedElements[0]) return;
    const elem = this.selectedElements[0];
    const bbox = this.canvas.getStrokedBBox?.([elem]) || (elem as SVGGraphicsElement).getBBox?.() || { x: 0, y: 0 };
    const dy = y - bbox.y;
    if (Math.abs(dy) > 0.001) {
      const zoom = this.canvas.getZoom?.() || 1;
      this.canvas.moveSelectedElements(0, dy * zoom, true);
      this.syncSelectedElementState();
      this.notify('changed');
    }
  }

  public setDimensions(width: number, height: number): void {
    this.setWidth(width);
    this.setHeight(height);
  }

  public setWidth(width: number): void {
    if (!this.canvas || width <= 0) return;
    this.syncSelectedElementState();
    if (!this.selectedElements[0]) return;
    const elem = this.selectedElements[0];
    const tagName = elem.tagName.toLowerCase();
    if (['rect', 'image'].includes(tagName)) {
      this.canvas.changeSelectedAttribute('width', width);
    } else if (tagName === 'circle') {
      this.canvas.changeSelectedAttribute('r', width / 2);
    } else if (tagName === 'ellipse') {
      this.canvas.changeSelectedAttribute('rx', width / 2);
    } else if (['path', 'polygon', 'polyline', 'g'].includes(tagName)) {
      const bbox = this.canvas.getStrokedBBox?.([elem]) || (elem as SVGGraphicsElement).getBBox?.();
      if (bbox && bbox.width > 0) {
        const sx = width / bbox.width;
        if (Math.abs(sx - 1) > 0.001) {
          const cx = bbox.x;
          const cy = bbox.y;
          const oldTransform = elem.getAttribute('transform') || '';
          const scaleTransform = `translate(${cx} ${cy}) scale(${sx} 1) translate(${-cx} ${-cy})`;
          const newTransform = oldTransform ? `${oldTransform} ${scaleTransform}` : scaleTransform;
          this.canvas.changeSelectedAttribute('transform', newTransform);
          try {
            this.canvas.recalculateDimensions?.(elem);
          } catch (_) { }
        }
      }
    } else {
      this.canvas.changeSelectedAttribute('width', width);
    }
    this.syncSelectedElementState();
    this.notify('changed');
  }

  public setHeight(height: number): void {
    if (!this.canvas || height <= 0) return;
    this.syncSelectedElementState();
    if (!this.selectedElements[0]) return;
    const elem = this.selectedElements[0];
    const tagName = elem.tagName.toLowerCase();
    if (['rect', 'image'].includes(tagName)) {
      this.canvas.changeSelectedAttribute('height', height);
    } else if (tagName === 'circle') {
      this.canvas.changeSelectedAttribute('r', height / 2);
    } else if (tagName === 'ellipse') {
      this.canvas.changeSelectedAttribute('ry', height / 2);
    } else if (['path', 'polygon', 'polyline', 'g'].includes(tagName)) {
      const bbox = this.canvas.getStrokedBBox?.([elem]) || (elem as SVGGraphicsElement).getBBox?.();
      if (bbox && bbox.height > 0) {
        const sy = height / bbox.height;
        if (Math.abs(sy - 1) > 0.001) {
          const cx = bbox.x;
          const cy = bbox.y;
          const oldTransform = elem.getAttribute('transform') || '';
          const scaleTransform = `translate(${cx} ${cy}) scale(1 ${sy}) translate(${-cx} ${-cy})`;
          const newTransform = oldTransform ? `${oldTransform} ${scaleTransform}` : scaleTransform;
          this.canvas.changeSelectedAttribute('transform', newTransform);
          try {
            this.canvas.recalculateDimensions?.(elem);
          } catch (_) { }
        }
      }
    } else {
      this.canvas.changeSelectedAttribute('height', height);
    }
    this.syncSelectedElementState();
    this.notify('changed');
  }

  public setStrokeDashArray(dash: string): void {
    if (!this.canvas) return;
    this.canvas.changeSelectedAttribute('stroke-dasharray', dash);
    this.syncSelectedElementState();
    this.notify('changed');
  }

  public setCornerRadius(rx: number) {
    if (!this.canvas || !this.selectedElements[0]) return;
    if (this.selectedElements[0].nodeName === 'rect') {
      this.canvas.changeSelectedAttribute('rx', rx);
      this.canvas.changeSelectedAttribute('ry', rx);
      this.syncSelectedElementState();
      this.notify('changed');
    }
  }

  public setFontFamily(font: string) {
    if (!this.canvas) return;
    ensureWebFontLoaded(font);
    this.canvas.changeSelectedAttribute('font-family', font);
    this.syncSelectedElementState();
    this.notify('changed');
  }

  public setFontSize(size: number) {
    if (!this.canvas) return;
    this.canvas.changeSelectedAttribute('font-size', size);
    this.syncSelectedElementState();
    this.notify('changed');
  }

  public setTextContent(text: string) {
    if (!this.canvas || !this.selectedElements[0]) return;
    if (this.selectedElements[0].nodeName === 'text') {
      const textElem = this.selectedElements[0] as SVGTextElement;
      const textPath = textElem.querySelector('textPath');
      if (textPath) {
        textPath.textContent = text;
      } else {
        textElem.textContent = text;
      }
      this.canvas.call('changed', [textElem]);
      this.syncSelectedElementState();
      this.notify('changed');
    }
  }

  public setLetterSpacing(spacing: number) {
    if (!this.canvas) return;
    this.canvas.changeSelectedAttribute('letter-spacing', spacing);
    this.syncSelectedElementState();
    this.notify('changed');
  }

  public setTextAnchor(anchor: 'start' | 'middle' | 'end') {
    if (!this.canvas) return;
    this.canvas.changeSelectedAttribute('text-anchor', anchor);
    this.syncSelectedElementState();
    this.notify('changed');
  }

  public setFontWeight(weight: string) {
    if (!this.canvas) return;
    this.canvas.changeSelectedAttribute('font-weight', weight);
    this.syncSelectedElementState();
    this.notify('changed');
  }

  public setFontStyle(style: 'normal' | 'italic') {
    if (!this.canvas) return;
    this.canvas.changeSelectedAttribute('font-style', style);
    this.syncSelectedElementState();
    this.notify('changed');
  }

  /** Sale de la edición de texto mientras el nodo sigue en la hoja, para no borrar el texto ni dejar el lienzo en modo texto. */
  private finishTextEditing(): void {
    if (!this.canvas || this.canvas.getMode?.() !== 'textedit') return;
    try {
      this.canvas.textActions?.toSelectMode?.();
    } catch {
      this.canvas.setCurrentMode?.('select');
    }
  }

  public async convertTextToOutlines(element?: SVGTextElement): Promise<boolean> {
    if (!this.canvas) return false;
    this.finishTextEditing();
    const roots = element ? [element] : this.liveSelection();
    const targets = roots.flatMap((el) => (
      el.localName === 'text' ? [el as SVGTextElement] : [...el.querySelectorAll('text')]
    ));
    const unique = [...new Set(targets)].filter((text) => (text.textContent || '').trim());
    if (unique.length === 0) return false;

    const batch = new BatchCommand('A curvas');
    const created: SVGElement[] = [];
    try {
      for (const target of unique) {
        const parent = target.parentNode;
        if (!parent) continue;
        const pathElem = await convertTextToOutlines(target);
        if (!pathElem.querySelector('path')) continue;
        const next = target.nextSibling;
        parent.replaceChild(pathElem, target);
        batch.addSubCommand(new RemoveElementCommand(target, next, parent, 'A curvas'));
        batch.addSubCommand(new InsertElementCommand(pathElem, 'A curvas'));
        created.push(pathElem);
      }
    } catch (err) {
      console.error('Error converting text to outlines:', err);
      return false;
    }
    if (created.length === 0 || batch.isEmpty()) return false;
    this.canvas.addCommandToHistory(batch);
    this.selectOnly(created, true);
    this.setTool('select');
    this.canvas.call?.('changed', created);
    this.updateLayers();
    this.notify('changed');
    this.notify('layers-tree-changed');
    return true;
  }

  public curveTextOnArc(side: 'top' | 'bottom' = 'top', radius?: number): void {
    if (!this.canvas) return;
    const target = this.selectedElements.find(el => el && el.nodeName === 'text') as SVGTextElement;
    if (!target) return;

    const svgContent = this.canvas.getSvgContent?.() || document.getElementById('svgcontent');
    if (!svgContent) return;

    let defs = svgContent.querySelector('defs');
    if (!defs) {
      defs = svgContent.ownerDocument.createElementNS('http://www.w3.org/2000/svg', 'defs');
      svgContent.insertBefore(defs, svgContent.firstChild);
    }

    const bbox = this.canvas.getStrokedBBox([target]);
    const cx = bbox.x + bbox.width / 2;
    const cy = bbox.y + bbox.height / 2;
    const arcRadius = radius ?? Math.max(bbox.width * 0.8, 100);

    const guidePath = createArcGuidePath(svgContent.ownerDocument, defs, cx, cy, arcRadius, side);
    mountTextOnPath(target, guidePath, { startOffset: '50%', align: 'middle' });

    this.canvas.call('changed', [target]);
    this.syncSelectedElementState();
    this.notify('changed');
  }

  public detachTextFromPath(): void {
    if (!this.canvas) return;
    const target = this.selectedElements.find(el => el && el.nodeName === 'text') as SVGTextElement;
    if (!target) return;

    detachTextFromPath(target);
    this.canvas.call('changed', [target]);
    this.syncSelectedElementState();
    this.notify('changed');
  }

  // Key Object Management
  public setKeyObjectId(id: string | null): void {
    this.keyObjectId = id;
    this.notify('key-object-changed', id);
    this.notify('changed');
  }

  public getKeyObjectId(): string | null {
    return this.keyObjectId;
  }

  // --- PATH EDITING ACTIONS ---
  public convertToPath(element?: SVGElement) {
    if (!this.canvas) return;
    const target = element || (this.selectedElements[0] as SVGElement);
    if (!target) return;
    const res = this.canvas.convertToPath(target);
    this.syncSelectedElementState();
    this.updateLayers();
    this.notify('changed');
    this.notify('layers-tree-changed');
    return res;
  }

  public convertSelectionToPath() {
    if (!this.canvas) return;
    const selected = [...this.selectedElements].filter(Boolean);
    if (selected.length === 0) return;
    selected.forEach((el) => {
      if (el) {
        const tag = el.tagName.toLowerCase();
        if (['rect', 'circle', 'ellipse', 'line', 'polygon', 'polyline'].includes(tag)) {
          this.canvas.convertToPath(el);
        }
      }
    });
    this.syncSelectedElementState();
    this.updateLayers();
    this.notify('changed');
    this.notify('layers-tree-changed');
  }

  /** Pasa la selección a curvas y muestra los nodos. Si es un grupo, abre el trazado más grande. */
  public editShape(): boolean {
    if (!this.canvas) return false;
    const selected = this.liveSelection();
    if (selected.length === 0) return false;
    this.selectedElements = selected;
    const nested = this.largestPath(selected);
    if (nested) {
      this.selectOnly([nested], false);
      this.toPathEditMode(nested);
      this.notify('mode', 'pathedit');
      return true;
    }
    this.convertSelectionToPath();
    const path = (this.liveSelection().find((el) => el.localName === 'path')
      || this.selectedElements.find((el) => el.localName === 'path')) as SVGElement | undefined;
    if (!path) return false;
    this.toPathEditMode(path);
    this.notify('mode', 'pathedit');
    return true;
  }

  /** Forma: muestra los nodos de la figura bajo el puntero, no del grupo entero. */
  public editShapeAt(clientX: number, clientY: number): boolean {
    const svg = this.getSvgContent();
    if (!svg) return false;
    const hit = document.elementsFromPoint(clientX, clientY).find((el) => {
      if (!svg.contains(el) || el === svg) return false;
      if (el.classList?.contains('layer')) return false;
      return el.localName !== 'svg' && el.localName !== 'defs';
    });
    const shape = hit?.closest?.('path, rect, circle, ellipse, polygon, polyline, line');
    if (!shape || !svg.contains(shape) || shape.closest('defs')) return false;
    if (this.isElementLocked(shape)) return false;
    const editing = this.canvas?.getPathObj?.()?.elem as Element | undefined;
    if (editing === shape) return true;
    this.selectOnly([shape], false);
    const opened = this.editShape();
    if (opened && this.currentTool === 'shape') this.notify('mode', 'shape');
    return opened;
  }

  private largestPath(elements: Element[]): SVGPathElement | null {
    const found: SVGPathElement[] = [];
    const visit = (el: Element) => {
      if (el.localName === 'path') found.push(el as SVGPathElement);
      else if (el.localName === 'g') Array.from(el.children).forEach(visit);
    };
    elements.forEach(visit);
    let best: SVGPathElement | null = null;
    let area = -1;
    for (const path of found) {
      const box = path.getBBox?.();
      const next = box ? box.width * box.height : 0;
      if (next > area) {
        best = path;
        area = next;
      }
    }
    return best;
  }

  // --- ALIGNMENT & DISTRIBUTION ---

  public align(
    alignment: 'left' | 'center' | 'right' | 'top' | 'middle' | 'bottom',
    relativeTo: 'page' | 'selected' | 'keyObject' = 'page',
    keyElementId?: string
  ) {
    if (!this.canvas) return;

    if (relativeTo === 'keyObject') {
      const selected = (this.canvas.getSelectedElements?.() || this.selectedElements).filter(Boolean);
      if (selected.length < 2) return;

      const targetId = keyElementId || this.keyObjectId;
      const doc = this.canvas.getSvgContent()?.ownerDocument || document;
      const keyElem = (targetId ? doc.getElementById(targetId) : null) || selected[0];
      if (!keyElem) return;

      const bboxes = selected.map((el: Element) => this.canvas.getStrokedBBox([el]));
      const keyBBox = this.canvas.getStrokedBBox([keyElem]);

      const minx = keyBBox.x;
      const maxx = keyBBox.x + keyBBox.width;
      const miny = keyBBox.y;
      const maxy = keyBBox.y + keyBBox.height;

      const dx: number[] = [];
      const dy: number[] = [];

      for (let i = 0; i < selected.length; i++) {
        const elem = selected[i];
        if (elem === keyElem) {
          dx[i] = 0;
          dy[i] = 0;
          continue;
        }
        const bbox = bboxes[i];
        dx[i] = 0;
        dy[i] = 0;
        switch (alignment) {
          case 'left':
            dx[i] = minx - bbox.x;
            break;
          case 'center':
            dx[i] = (minx + maxx) / 2 - (bbox.x + bbox.width / 2);
            break;
          case 'right':
            dx[i] = maxx - (bbox.x + bbox.width);
            break;
          case 'top':
            dy[i] = miny - bbox.y;
            break;
          case 'middle':
            dy[i] = (miny + maxy) / 2 - (bbox.y + bbox.height / 2);
            break;
          case 'bottom':
            dy[i] = maxy - (bbox.y + bbox.height);
            break;
        }
      }

      this.canvas.moveSelectedElements(dx, dy);
      this.syncSelectedElementState();
      this.notify('changed');
      return;
    }

    const charMap: Record<string, string> = {
      left: 'l',
      center: 'c',
      right: 'r',
      top: 't',
      middle: 'm',
      bottom: 'b',
    };
    const type = charMap[alignment] || 'c';
    this.canvas.alignSelectedElements(type, relativeTo);
    this.syncSelectedElementState();
    this.notify('changed');
  }

  public distribute(axis: 'h' | 'v') {
    if (!this.canvas) return;
    const type = axis === 'h' ? 'dh' : 'dv';
    this.canvas.alignSelectedElements(type, 'selected');
    this.syncSelectedElementState();
    this.notify('changed');
  }

  /**
   * Entrada única de la UI (Propiedades, menú Trayecto, barra futura).
   *
   * Orden de documento: el hermano posterior se pinta encima.
   * A = frente = último en orden de documento = subject (estilo e id).
   * B = el otro seleccionado = clip / cutter.
   * union = A ∪ B, subtract = A − B, intersect = A ∩ B.
   * exclude = (A − B) ∪ (B − A), un solo path.
   * divide = piezas vivas [solo B, solape, solo A], omitiendo las vacías.
   * Sin solape, divide no muta. La geometría se calcula antes de quitar operandos.
   */
  public applyBoolean(operation: 'union' | 'subtract' | 'intersect' | 'exclude' | 'divide'): Promise<SVGElement | null> {
    if (operation === 'union') return this.booleanUnion();
    if (operation === 'subtract' || operation === 'intersect' || operation === 'exclude' || operation === 'divide') {
      return this.commitBoolean(operation);
    }
    return Promise.resolve(null);
  }

  /** F4.3-A — Unión. La UI entra por applyBoolean; el cálculo es el mismo commit. */
  public booleanUnion(): Promise<SVGElement | null> {
    return this.commitBoolean('union');
  }

  private async foldUnion(engine: TransientGeometryEngine, operands: GeometryOperand[]) {
    let pathData = operands[0].pathData;
    let carryMatrix = operands[0].matrix;
    let carryRule = operands[0].fillRule;
    for (let i = 1; i < operands.length; i += 1) {
      const united = await engine.booleanUnion(
        { pathData, matrix: carryMatrix, fillRule: carryRule },
        operands[i]
      );
      pathData = united.pathData;
      carryMatrix = null;
      carryRule = united.fillRule;
    }
    return { pathData, matrix: carryMatrix, fillRule: carryRule };
  }

  /**
   * Paper.js solo devuelve pathData. El DOM cambia aquí, en un BatchCommand:
   * quitar A, quitar B, insertar el resultado. Si el cálculo no produce área,
   * esta función vuelve antes de clearSelection y de remove.
   */
  private async commitBoolean(operation: 'union' | 'subtract' | 'intersect' | 'exclude' | 'divide'): Promise<SVGElement | null> {
    if (!this.canvas || this.booleanOpInFlight) return null;
    this.booleanOpInFlight = true;

    try {
      if (this.isPathEditMode()) this.exitPathEditMode();

      const live = (this.canvas.getSelectedElements?.() || []).filter(Boolean) as Element[];
      const selected = (live.length > 0 ? live : this.selectedElements).filter(
        (el) => el && el.nodeType === 1 && !this.isElementLocked(el)
      );
      if (selected.length !== 2) return null;
      if (selectionIncludesUnexpandedUse(selected)) return null;
      if (selected[0].contains(selected[1]) || selected[1].contains(selected[0])) return null;
      if (selected.some((el) => el.tagName === 'g' && el.classList.contains('layer'))) return null;

      const ordered = sortByDocumentOrder(selected);
      const primary = ordered[ordered.length - 1];
      const parentNode = primary.parentNode;
      if (!parentNode || parentNode.nodeType !== 1) return null;
      const parent = parentNode as Element;

      const engine = new TransientGeometryEngine();
      const clipElement = ordered[0];
      let pieces: BooleanPiece[] | null = null;

      if (operation === 'union') {
        const operands = resolveOperands(ordered, parent);
        if (operands.length < 2) return null;
        const folded = await this.foldUnion(engine, operands);
        pieces = [{ pathData: folded.pathData, role: 'subject' }];
      } else {
        const subjectLeaves = resolveOperands([primary], parent);
        const clipLeaves = resolveOperands([clipElement], parent);
        if (subjectLeaves.length < 1 || clipLeaves.length < 1) return null;
        const subject = await this.foldUnion(engine, subjectLeaves);
        const clip = await this.foldUnion(engine, clipLeaves);
        if (operation === 'subtract') {
          const computed = await engine.booleanSubtract(subject, clip);
          pieces = computed ? [{ pathData: computed.pathData, role: 'subject' }] : null;
        } else if (operation === 'intersect') {
          const computed = await engine.booleanIntersect(subject, clip);
          pieces = computed ? [{ pathData: computed.pathData, role: 'overlap' }] : null;
        } else if (operation === 'exclude') {
          const computed = await engine.booleanExclude(subject, clip);
          pieces = computed ? [{ pathData: computed.pathData, role: 'subject' }] : null;
        } else {
          pieces = await engine.booleanDivide(subject, clip);
        }
      }

      if (!pieces || pieces.length === 0) return null;
      const normalized = pieces.map((piece) => ({
        role: piece.role,
        pathData: toAbsolutePathData(piece.pathData),
      }));
      if (normalized.some((piece) => !piece.pathData || /NaN|Infinity/i.test(piece.pathData) || !/[Mm]/.test(piece.pathData))) {
        return null;
      }

      const doc = this.canvas.getSvgContent().ownerDocument;
      const built = normalized.map((piece) => {
        const path = doc.createElementNS('http://www.w3.org/2000/svg', 'path');
        path.setAttribute('d', piece.pathData);
        const fromClip = piece.role === 'clip';
        const identity = fromClip ? clipElement : primary;
        applyBooleanPresentation(identity, presentationSource(identity), path, 'nonzero');
        return { path, role: piece.role };
      });

      const snapshots = ordered.map((el) => ({
        el,
        parent: el.parentNode as Element,
        next: el.nextSibling,
      }));
      const front = snapshots[snapshots.length - 1];

      this.clearSelection();
      for (const snap of snapshots) snap.el.remove();

      const subjectPieces = built.filter((piece) => piece.role !== 'clip');
      const idOwner = subjectPieces[subjectPieces.length - 1] ?? built[built.length - 1];
      let extra = 0;
      for (const piece of built) {
        if (piece === idOwner) {
          piece.path.setAttribute('id', primary.id || `${operation}-${Date.now()}`);
        } else if (piece.role === 'clip') {
          piece.path.setAttribute('id', clipElement.id || `divide-b-${Date.now()}`);
        } else {
          extra += 1;
          piece.path.setAttribute('id', `divide-${Date.now()}-${extra}`);
        }
      }

      const anchor = front.next && front.next.parentNode === front.parent ? front.next : null;
      for (const piece of built) {
        if (anchor) front.parent.insertBefore(piece.path, anchor);
        else front.parent.appendChild(piece.path);
      }

      const historyText = operation === 'union'
        ? 'Boolean Union'
        : operation === 'subtract'
          ? 'Boolean Subtract'
          : operation === 'intersect'
            ? 'Boolean Intersect'
            : operation === 'exclude'
              ? 'Boolean Exclude'
              : 'Boolean Divide';
      const paths = built.map((piece) => piece.path);
      const batch = new BatchCommand(historyText);
      const recorded = batch as unknown as {
        booleanOperands: Element[];
        booleanResult: SVGElement;
        booleanResults: SVGElement[];
      };
      recorded.booleanOperands = ordered;
      recorded.booleanResult = paths[paths.length - 1];
      recorded.booleanResults = paths;
      for (const snap of snapshots) {
        batch.addSubCommand(new RemoveElementCommand(snap.el, snap.next, snap.parent, 'Remove boolean operand'));
      }
      for (const path of paths) {
        const inserted = new InsertElementCommand(path, `Insert boolean ${operation}`);
        // Todas las piezas comparten el hermano que ya estaba detrás de A.
        // Si cada comando apunta a la pieza siguiente, el redo la inserta
        // antes de un nodo que todavía no está en el DOM y el orden se invierte.
        (inserted as { nextSibling: Node | null }).nextSibling = anchor;
        batch.addSubCommand(inserted);
      }
      this.canvas.addCommandToHistory(batch);

      this.selectOnly(paths, true);
      this.canvas.call?.('changed', paths);
      this.updateLayers();
      this.notify('changed', { elements: paths, state: this.currentSelectedState });
      this.notify('layers-tree-changed');
      return paths[paths.length - 1];
    } catch (err) {
      console.warn(`Boolean ${operation} failed:`, err);
      return null;
    } finally {
      this.booleanOpInFlight = false;
    }
  }

  /**
   * Compound Path. Solo `<path>`, de atrás hacia delante, sin Boolean Core.
   * El `d` se concatena tal cual. Un transform se hornea y no se hereda a medias.
   */
  public compoundPath(): Promise<SVGElement | null> {
    return this.commitCompoundPath();
  }

  /** Break Apart. Cada subpath M/m queda como un path, con el mismo `d` y el mismo transform. */
  public breakApart(): Promise<SVGElement | null> {
    return this.commitBreakApart();
  }

  /** Join. Conecta dos extremos. No es Compound Path y no usa el Boolean Core. */
  public joinPaths(): Promise<SVGElement | null> {
    return this.commitJoin();
  }

  /** Split. Corta en un nodo interior existente. No inserta nodos ni parte el segmento. */
  public splitPath(): Promise<SVGElement | null> {
    return this.commitSplit();
  }

  /** Simplify Path. Reduce nodos dentro de la tolerancia local. No hornea el transform. */
  public simplifyPath(tolerance?: number): Promise<SVGElement | null> {
    return this.commitSimplify(tolerance);
  }

  /**
   * Reducir nodos. La fuerza 1–100 es una fracción del tamaño del trazado.
   * Después de quitar anclas, reorienta las manillas que siguen.
   */
  public async reduceNodes(amount = 25): Promise<number> {
    if (!this.canvas || this.booleanOpInFlight) return 0;
    const strength = Math.min(100, Math.max(1, Number.isFinite(amount) ? amount : 25));
    const editing = this.isPathEditMode();
    const edited = editing ? (this.canvas.getPathObj?.()?.elem as SVGPathElement | undefined) : undefined;
    let targets = edited && edited.localName === 'path' ? [edited] : this.pathsInSelection();
    if (targets.length === 0 && this.editShape()) {
      const path = this.canvas.getPathObj?.()?.elem as SVGPathElement | undefined;
      if (path?.localName === 'path') targets = [path];
    }
    if (targets.length === 0) return 0;
    this.booleanOpInFlight = true;
    const changed: SVGPathElement[] = [];
    try {
      for (const elem of targets) {
        if (!elem.isConnected || this.isElementLocked(elem)) continue;
        const next = this.reducedPathData(elem, strength);
        if (!next) continue;
        if (this.commitDOnly(elem, next, 'Reducir nodos')) changed.push(elem);
      }
    } finally {
      this.booleanOpInFlight = false;
    }
    const back = edited && edited.isConnected ? edited : changed[0];
    if (back && (this.currentTool === 'shape' || this.currentTool === 'node-edit' || editing)) {
      this.toPathEditMode(back);
      this.notify('mode', this.currentTool === 'shape' ? 'shape' : 'pathedit');
    }
    return changed.length;
  }

  private pathsInSelection(): SVGPathElement[] {
    const found: SVGPathElement[] = [];
    const visit = (el: Element) => {
      if (this.isElementLocked(el)) return;
      if (el.localName === 'path') found.push(el as SVGPathElement);
      else if (el.localName === 'g' && !el.classList.contains('layer')) Array.from(el.children).forEach(visit);
    };
    this.liveSelection().forEach(visit);
    return found;
  }

  /** Tolerancia proporcional al tamaño. Luego suaviza las manillas que quedan. */
  private reducedPathData(elem: SVGPathElement, amount: number): string | null {
    const original = elem.getAttribute('d') || '';
    if (!original) return null;
    let diagonal = 100;
    try {
      const box = elem.getBBox();
      diagonal = Math.hypot(box.width, box.height) || 100;
    } catch {
      diagonal = 100;
    }
    const tolerance = Math.min(100, Math.max(0.2, diagonal * (amount / 100) * 0.06));
    const simplified = simplifyPathData(original, tolerance);
    let next = simplified || original;
    const smoothed = smoothPathData(next);
    if (smoothed) next = smoothed;
    return next !== original ? next : null;
  }

  /** Smooth Path. Reorienta manillas cúbica-cúbica. No es el Smooth de un nodo. */
  public smoothPath(): Promise<SVGElement | null> {
    return this.commitSmooth();
  }

  /**
   * Knife. El segmento está en el espacio del padre del path.
   * El d se corta en espacio local y el transform se copia.
   */
  public knife(x1: number, y1: number, x2: number, y2: number): Promise<SVGElement | null> {
    return this.commitKnife(x1, y1, x2, y2);
  }

  /**
   * Eraser. Los puntos y el radio están en el espacio del padre de cada path.
   * Un gesto confirmado es un solo comando. Un resultado inválido no muta.
   */
  public eraser(
    points: { x: number; y: number }[],
    radius: number,
    scope: 'selection' | 'layer' = 'selection',
  ): Promise<SVGElement | null> {
    return this.commitEraser(points, radius, scope);
  }

  /** Recorta al marco en coordenadas de pantalla. Lo de fuera se quita. Lo de dentro se queda. */
  public crop(left: number, top: number, right: number, bottom: number): Promise<number> {
    return this.commitCrop(left, top, right, bottom);
  }

  /** Borra el tramo entre cruces que está bajo el puntero. Sin cruce, quita el objeto. */
  public deleteVirtualSegment(clientX: number, clientY: number): Promise<boolean> {
    return this.commitVirtualSegment(clientX, clientY);
  }

  private clientOn(el: Element, clientX: number, clientY: number): { x: number; y: number } | null {
    const node = el as SVGGraphicsElement;
    const svg = node.ownerSVGElement;
    const ctm = node.getScreenCTM?.();
    if (!svg || !ctm) return null;
    const point = svg.createSVGPoint();
    point.x = clientX;
    point.y = clientY;
    const mapped = point.matrixTransform(ctm.inverse());
    if (!Number.isFinite(mapped.x) || !Number.isFinite(mapped.y)) return null;
    return { x: mapped.x, y: mapped.y };
  }

  private cropLeaves(): SVGGraphicsElement[] {
    const layer = this.canvas?.getCurrentDrawing?.()?.getCurrentLayer?.() as Element | undefined;
    if (!layer) return [];
    const selected = this.liveSelection().filter((el) => !this.isElementLocked(el));
    const roots = selected.length > 0 ? selected : [layer];
    const leaves: SVGGraphicsElement[] = [];
    roots.forEach((root) => leaves.push(...collectGeometryLeaves(root)));
    return leaves.filter((el) => el.isConnected && !this.isElementLocked(el));
  }

  private clipQuad(parent: Element, left: number, top: number, right: number, bottom: number): string | null {
    const corners = [
      this.clientOn(parent, left, top),
      this.clientOn(parent, right, top),
      this.clientOn(parent, right, bottom),
      this.clientOn(parent, left, bottom),
    ];
    if (corners.some((corner) => !corner)) return null;
    const fmt = (value: number) => String(Math.round(value * 1000) / 1000);
    const [a, b, c, d] = corners as { x: number; y: number }[];
    return `M ${fmt(a.x)} ${fmt(a.y)} L ${fmt(b.x)} ${fmt(b.y)} L ${fmt(c.x)} ${fmt(c.y)} L ${fmt(d.x)} ${fmt(d.y)} Z`;
  }

  private dropLeaf(batch: InstanceType<typeof BatchCommand>, elem: Element): void {
    const parent = elem.parentNode as Element | null;
    if (!parent || !elem.isConnected) return;
    const next = elem.nextSibling;
    if (this.isPathEditMode()) this.exitPathEditMode();
    if (elem.id) this.canvas.removePath_?.(elem.id);
    elem.remove();
    batch.addSubCommand(new RemoveElementCommand(elem, next, parent, 'Quitar recorte'));
  }

  private swapLeaf(batch: InstanceType<typeof BatchCommand>, elem: SVGGraphicsElement, pieces: string[], stamp: number): SVGElement[] {
    const parent = elem.parentNode as Element | null;
    if (!parent || pieces.length === 0) return [];
    const doc = elem.ownerDocument;
    const next = elem.nextSibling;
    const skip = new Set(['d', 'transform', 'id', 'x', 'y', 'width', 'height', 'rx', 'ry', 'cx', 'cy', 'r', 'x1', 'y1', 'x2', 'y2', 'points']);
    const built = pieces.map((d, index) => {
      const path = doc.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('d', d);
      for (const attr of [...elem.attributes]) {
        if (!skip.has(attr.name)) path.setAttribute(attr.name, attr.value);
      }
      path.setAttribute('id', index === 0 && elem.id ? elem.id : `trim-${stamp}-${index}`);
      return path;
    });
    if (this.isPathEditMode()) this.exitPathEditMode();
    if (elem.id) this.canvas.removePath_?.(elem.id);
    elem.remove();
    for (const path of built) {
      if (next && next.parentNode === parent) parent.insertBefore(path, next);
      else parent.appendChild(path);
    }
    batch.addSubCommand(new RemoveElementCommand(elem, next, parent, 'Quitar recorte'));
    for (const path of built) {
      const inserted = new InsertElementCommand(path, 'Insertar recorte');
      (inserted as { nextSibling: Node | null }).nextSibling = next && next.parentNode === parent ? next : null;
      batch.addSubCommand(inserted);
    }
    return built;
  }

  private async commitCrop(left: number, top: number, right: number, bottom: number): Promise<number> {
    if (!this.canvas || this.booleanOpInFlight) return 0;
    if (![left, top, right, bottom].every(Number.isFinite) || right - left < 2 || bottom - top < 2) return 0;
    this.booleanOpInFlight = true;
    try {
      const batch = new BatchCommand('Recortar');
      const created: SVGElement[] = [];
      let changed = 0;
      const stamp = Date.now();
      for (const leaf of this.cropLeaves()) {
        const box = leaf.getBoundingClientRect();
        const outside = box.right < left || box.left > right || box.bottom < top || box.top > bottom;
        const inside = box.left >= left && box.right <= right && box.top >= top && box.bottom <= bottom;
        if (inside) continue;
        if (outside) {
          this.dropLeaf(batch, leaf);
          changed += 1;
          continue;
        }
        const parent = leaf.parentElement;
        const operand = parent ? resolveOperands([leaf], parent)[0] : null;
        const quad = parent ? this.clipQuad(parent, left, top, right, bottom) : null;
        if (!operand || !quad) continue;
        const clipped = await clipPathData(operand, quad);
        if (!clipped) this.dropLeaf(batch, leaf);
        else created.push(...this.swapLeaf(batch, leaf, [clipped], stamp + changed));
        changed += 1;
      }
      if (changed === 0) return 0;
      this.canvas.addCommandToHistory(batch);
      if (created.length > 0) this.selectOnly(created, true);
      else this.clearSelection();
      this.canvas.call?.('changed', created);
      this.updateLayers();
      this.notify('changed', { elements: created, state: this.currentSelectedState });
      this.notify('layers-tree-changed');
      return changed;
    } catch (err) {
      console.warn('Crop failed:', err);
      return 0;
    } finally {
      this.booleanOpInFlight = false;
    }
  }

  private async commitVirtualSegment(clientX: number, clientY: number): Promise<boolean> {
    if (!this.canvas || this.booleanOpInFlight) return false;
    const layer = this.canvas.getCurrentDrawing?.()?.getCurrentLayer?.() as Element | undefined;
    if (!layer) return false;
    this.booleanOpInFlight = true;
    try {
      const leaves = collectGeometryLeaves(layer).filter((el) => el.isConnected && !this.isElementLocked(el));
      for (const leaf of [...leaves].reverse()) {
        const box = leaf.getBoundingClientRect();
        if (clientX < box.left - 18 || clientX > box.right + 18 || clientY < box.top - 18 || clientY > box.bottom + 18) continue;
        const parent = leaf.parentElement;
        if (!parent) continue;
        const point = this.clientOn(parent, clientX, clientY);
        const ctm = (parent as unknown as SVGGraphicsElement).getScreenCTM?.();
        if (!point || !ctm) continue;
        const tolerance = 14 / (Math.hypot(ctm.a, ctm.b) || 1);
        const operand = resolveOperands([leaf], parent)[0];
        if (!operand) continue;
        const others = leaves
          .filter((other) => other !== leaf)
          .map((other) => resolveOperands([other], parent)[0])
          .filter((item): item is NonNullable<typeof item> => Boolean(item));
        const pieces = await virtualSegmentPieces(operand, others, point.x, point.y, tolerance);
        if (pieces == null) continue;
        const batch = new BatchCommand('Eliminar segmento virtual');
        const created = pieces.length === 0 ? [] : this.swapLeaf(batch, leaf, pieces, Date.now());
        if (pieces.length === 0) this.dropLeaf(batch, leaf);
        this.canvas.addCommandToHistory(batch);
        if (created.length > 0) this.selectOnly(created, true);
        else this.clearSelection();
        this.canvas.call?.('changed', created);
        this.updateLayers();
        this.notify('changed', { elements: created, state: this.currentSelectedState });
        this.notify('layers-tree-changed');
        return true;
      }
      return false;
    } catch (err) {
      console.warn('Virtual segment failed:', err);
      return false;
    } finally {
      this.booleanOpInFlight = false;
    }
  }

  private geometrySelection(minCount: number, maxCount: number): Element[] | null {
    const live = (this.canvas.getSelectedElements?.() || []).filter(Boolean) as Element[];
    const selected = (live.length > 0 ? live : this.selectedElements).filter(
      (el) => el && el.nodeType === 1 && !this.isElementLocked(el)
    );
    if (selected.length < minCount || selected.length > maxCount) return null;
    if (selectionIncludesUnexpandedUse(selected)) return null;
    for (let i = 0; i < selected.length; i += 1) {
      for (let j = 0; j < selected.length; j += 1) {
        if (i !== j && selected[i].contains(selected[j])) return null;
      }
    }
    if (selected.some((el) => el.tagName === 'g' && el.classList.contains('layer'))) return null;
    return selected;
  }

  /** Transform en el elemento o en un ancestro que no es el padre de inserción. */
  private needsBakedTransform(elem: Element, parent: Element): boolean {
    let cursor: Element | null = elem;
    while (cursor && cursor !== parent) {
      if (cursor instanceof SVGGraphicsElement && cursor.transform?.baseVal?.numberOfItems > 0) return true;
      cursor = cursor.parentElement;
    }
    return false;
  }

  private async commitCompoundPath(): Promise<SVGElement | null> {
    if (!this.canvas || this.booleanOpInFlight) return null;
    this.booleanOpInFlight = true;
    try {
      if (this.isPathEditMode()) this.exitPathEditMode();
      const selected = this.geometrySelection(2, 64);
      if (!selected) return null;
      if (selected.some((el) => el.tagName.toLowerCase() !== 'path')) return null;
      const ordered = sortByDocumentOrder(selected);
      const primary = ordered[ordered.length - 1];
      const parentNode = primary.parentNode;
      if (!parentNode || parentNode.nodeType !== 1) return null;
      const parent = parentNode as Element;

      const parts: string[] = [];
      for (const el of ordered) {
        const raw = (el.getAttribute('d') || '').trim();
        if (!splitSubpaths(raw)) return null;
        if (!this.needsBakedTransform(el, parent)) {
          parts.push(raw);
          continue;
        }
        const matrix = matrixToAncestor(el as SVGGraphicsElement, parent);
        const baked = transformPathData(raw, matrix);
        if (!baked) return null;
        parts.push(baked);
      }
      const pathData = parts.join('');
      const subpaths = splitSubpaths(pathData);
      if (!subpaths || subpaths.length < 2) return null;

      const styleElement = presentationSource(primary);
      const fillRule = styleElement.getAttribute('fill-rule') === 'evenodd' ? 'evenodd' : 'nonzero';
      return this.replaceWithPaths(
        ordered,
        parent,
        [{ pathData, transform: null }],
        primary,
        styleElement,
        fillRule,
        'Compound Path',
      );
    } catch (err) {
      console.warn('Compound Path failed:', err);
      return null;
    } finally {
      this.booleanOpInFlight = false;
    }
  }

  private async commitBreakApart(): Promise<SVGElement | null> {
    if (!this.canvas || this.booleanOpInFlight) return null;
    this.booleanOpInFlight = true;
    try {
      if (this.isPathEditMode()) this.exitPathEditMode();
      const selected = this.geometrySelection(1, 1);
      if (!selected) return null;
      const source = selected[0];
      if (source.tagName.toLowerCase() !== 'path') return null;
      const parentNode = source.parentNode;
      if (!parentNode || parentNode.nodeType !== 1) return null;
      const parts = splitSubpaths(source.getAttribute('d') || '');
      if (!parts || parts.length < 2) return null;

      const transformAttr = source.getAttribute('transform');
      const transform = transformAttr && transformAttr.trim() ? transformAttr : null;
      const fillRule = source.getAttribute('fill-rule') === 'evenodd' ? 'evenodd' : 'nonzero';
      const pieces = parts.map((pathData) => ({ pathData, transform }));
      return this.replaceWithPaths([source], parentNode as Element, pieces, source, source, fillRule, 'Break Apart');
    } catch (err) {
      console.warn('Break Apart failed:', err);
      return null;
    } finally {
      this.booleanOpInFlight = false;
    }
  }

  private selectionHasLocked(): boolean {
    const live = (this.canvas?.getSelectedElements?.() || []).filter(Boolean) as Element[];
    const selected = live.length > 0 ? live : this.selectedElements;
    return selected.some((el) => el && this.isElementLocked(el));
  }

  private captureEditedNodes(): { element: SVGPathElement; indices: number[] } | null {
    if (!this.isPathEditMode()) return null;
    const pathObj = this.canvas?.getPathObj?.();
    const element = pathObj?.elem as SVGPathElement | undefined;
    if (!element || element.tagName.toLowerCase() !== 'path') return null;
    const indices = [...(pathObj.selected_pts || [])].filter((index: unknown) => Number.isInteger(index)) as number[];
    return { element, indices };
  }

  private modelFor(el: Element, parent: Element) {
    const raw = el.getAttribute('d') || '';
    const matrix = this.needsBakedTransform(el, parent) ? matrixToAncestor(el as SVGGraphicsElement, parent) : null;
    return modelInParentSpace(raw, matrix);
  }

  private planJoinNodes(element: SVGPathElement, indices: number[]): { d: string; transform: string | null } | null {
    const parentNode = element.parentNode;
    if (!parentNode || parentNode.nodeType !== 1) return null;
    const parent = parentNode as Element;
    const bake = this.needsBakedTransform(element, parent);
    const model = this.modelFor(element, parent);
    if (!model) return null;
    const located = indices.map((index) => locateVertex(model, index));
    if (located.some((item) => !item)) return null;
    const first = located[0];
    const second = located[1];
    if (!first || !second) return null;
    const endpoint = (role: string) => role === 'start' || role === 'end';
    if (!endpoint(first.role) || !endpoint(second.role)) return null;
    const built = first.subpathIndex === second.subpathIndex
      ? (first.role === second.role ? null : closeOpenSubpath(model, first.subpathIndex))
      : joinOrientedSubpaths(
        model,
        (first.subpathIndex < second.subpathIndex ? first : second).subpathIndex,
        (first.subpathIndex < second.subpathIndex ? first : second).role === 'start',
        model,
        (first.subpathIndex < second.subpathIndex ? second : first).subpathIndex,
        (first.subpathIndex < second.subpathIndex ? second : first).role === 'start',
      );
    if (!built || !parsePathModel(built.d)) return null;
    return { d: built.d, transform: bake ? null : element.getAttribute('transform') };
  }

  private planJoinClose(element: Element): { d: string; transform: string | null } | null {
    if (element.tagName.toLowerCase() !== 'path') return null;
    const parentNode = element.parentNode;
    if (!parentNode || parentNode.nodeType !== 1) return null;
    const parent = parentNode as Element;
    const bake = this.needsBakedTransform(element, parent);
    const model = this.modelFor(element, parent);
    if (!model) return null;
    const opens = openSubpathIndexes(model);
    if (opens.length !== 1) return null;
    const built = closeOpenSubpath(model, opens[0]);
    if (!built || !parsePathModel(built.d)) return null;
    return { d: built.d, transform: bake ? null : element.getAttribute('transform') };
  }

  private planJoinTwo(back: Element, front: Element): { d: string } | null {
    if (back.tagName.toLowerCase() !== 'path' || front.tagName.toLowerCase() !== 'path') return null;
    const parentNode = front.parentNode;
    if (!parentNode || parentNode.nodeType !== 1) return null;
    const parent = parentNode as Element;
    const backModel = this.modelFor(back, parent);
    const frontModel = this.modelFor(front, parent);
    if (!backModel || !frontModel) return null;
    const backOpen = openSubpathIndexes(backModel);
    const frontOpen = openSubpathIndexes(frontModel);
    if (backOpen.length !== 1 || frontOpen.length !== 1) return null;
    const built = joinOrientedSubpaths(backModel, backOpen[0], false, frontModel, frontOpen[0], true);
    if (!built || !parsePathModel(built.d)) return null;
    return { d: built.d };
  }

  private planSplit(element: SVGPathElement, index: number): { kind: 'open' | 'cut'; head: string; tail: string | null } | null {
    const model = parsePathModel(element.getAttribute('d') || '');
    if (!model) return null;
    const pieces = splitAtCommand(model, index);
    if (!pieces || !parsePathModel(pieces.head)) return null;
    if (pieces.tail != null && !parsePathModel(pieces.tail)) return null;
    return pieces;
  }

  private commitInPlace(elem: SVGElement, nextD: string, transform: string | null, historyText: string): SVGElement | null {
    if (!elem.isConnected) return null;
    const oldD = elem.getAttribute('d');
    const oldTransform = elem.getAttribute('transform');
    elem.setAttribute('d', nextD);
    if (transform && transform.trim()) elem.setAttribute('transform', transform);
    else elem.removeAttribute('transform');
    const batch = new BatchCommand(historyText);
    const recorded = batch as unknown as {
      booleanOperands: Element[];
      booleanResult: SVGElement;
      booleanResults: SVGElement[];
    };
    recorded.booleanOperands = [elem];
    recorded.booleanResult = elem;
    recorded.booleanResults = [elem];
    batch.addSubCommand(new ChangeElementCommand(elem, { d: oldD, transform: oldTransform }, historyText));
    this.canvas.addCommandToHistory(batch);
    this.selectOnly([elem], true);
    this.canvas.call?.('changed', [elem]);
    this.updateLayers();
    this.notify('changed', { elements: [elem], state: this.currentSelectedState });
    this.notify('layers-tree-changed');
    return elem;
  }

  private singleUnlockedPath(): SVGPathElement | null {
    if (this.isPathEditMode()) {
      const element = this.canvas?.getPathObj?.()?.elem as SVGElement | undefined;
      if (!element || element.tagName.toLowerCase() !== 'path') return null;
      if (this.isElementLocked(element)) return null;
      return element as SVGPathElement;
    }
    const live = (this.canvas?.getSelectedElements?.() || []).filter(Boolean) as Element[];
    const selected = (live.length > 0 ? live : this.selectedElements).filter((el) => el && el.nodeType === 1);
    if (selected.length !== 1) return null;
    if (this.isElementLocked(selected[0])) return null;
    if (selectionIncludesUnexpandedUse(selected)) return null;
    if (selected[0].tagName.toLowerCase() !== 'path') return null;
    return selected[0] as SVGPathElement;
  }

  private commitDOnly(elem: SVGPathElement, nextD: string, historyText: string): SVGElement | null {
    if (!elem.isConnected || nextD === elem.getAttribute('d')) return null;
    if (this.isPathEditMode()) this.exitPathEditMode();
    if (elem.id) this.canvas.removePath_?.(elem.id);
    const oldD = elem.getAttribute('d');
    const oldTransform = elem.getAttribute('transform');
    elem.setAttribute('d', nextD);
    const batch = new BatchCommand(historyText);
    const recorded = batch as unknown as {
      booleanOperands: Element[];
      booleanResult: SVGElement;
      booleanResults: SVGElement[];
    };
    recorded.booleanOperands = [elem];
    recorded.booleanResult = elem;
    recorded.booleanResults = [elem];
    batch.addSubCommand(new ChangeElementCommand(elem, { d: oldD, transform: oldTransform }, historyText));
    this.canvas.addCommandToHistory(batch);
    this.selectOnly([elem], true);
    this.canvas.call?.('changed', [elem]);
    this.updateLayers();
    this.notify('changed', { elements: [elem], state: this.currentSelectedState });
    this.notify('layers-tree-changed');
    return elem;
  }

  private async commitSimplify(tolerance?: number): Promise<SVGElement | null> {
    if (!this.canvas || this.booleanOpInFlight) return null;
    this.booleanOpInFlight = true;
    try {
      if (this.selectionHasLocked()) return null;
      const elem = this.singleUnlockedPath();
      if (!elem) return null;
      const next = simplifyPathData(elem.getAttribute('d') || '', tolerance);
      if (!next) return null;
      return this.commitDOnly(elem, next, 'Simplify');
    } catch (err) {
      console.warn('Simplify failed:', err);
      return null;
    } finally {
      this.booleanOpInFlight = false;
    }
  }

  private async commitSmooth(): Promise<SVGElement | null> {
    if (!this.canvas || this.booleanOpInFlight) return null;
    this.booleanOpInFlight = true;
    try {
      if (this.selectionHasLocked()) return null;
      const elem = this.singleUnlockedPath();
      if (!elem) return null;
      const next = smoothPathData(elem.getAttribute('d') || '');
      if (!next) return null;
      return this.commitDOnly(elem, next, 'Smooth');
    } catch (err) {
      console.warn('Smooth failed:', err);
      return null;
    } finally {
      this.booleanOpInFlight = false;
    }
  }

  private knifeLocalSegment(
    elem: SVGGraphicsElement,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
  ): { x1: number; y1: number; x2: number; y2: number } | null {
    const svg = elem.ownerSVGElement;
    const list = elem.transform?.baseVal;
    if (!list || list.numberOfItems === 0 || !svg) return { x1, y1, x2, y2 };
    let matrix = svg.createSVGMatrix();
    for (let i = 0; i < list.numberOfItems; i += 1) {
      matrix = matrix.multiply(list.getItem(i).matrix);
    }
    const det = matrix.a * matrix.d - matrix.b * matrix.c;
    if (!Number.isFinite(det) || Math.abs(det) < 1e-12) return null;
    let inverse: SVGMatrix;
    try {
      inverse = matrix.inverse();
    } catch {
      return null;
    }
    if (!inverse) return null;
    const apply = (x: number, y: number) => {
      const point = svg.createSVGPoint();
      point.x = x;
      point.y = y;
      const mapped = point.matrixTransform(inverse);
      return { x: mapped.x, y: mapped.y };
    };
    const start = apply(x1, y1);
    const end = apply(x2, y2);
    if (![start.x, start.y, end.x, end.y].every(Number.isFinite)) return null;
    return { x1: start.x, y1: start.y, x2: end.x, y2: end.y };
  }

  private commitKnifePieces(elem: SVGPathElement, pieces: string[]): SVGElement | null {
    const parent = elem.parentNode;
    if (!parent || parent.nodeType !== 1 || !elem.isConnected) return null;
    const doc = elem.ownerDocument;
    const transform = elem.getAttribute('transform');
    const fillRule = elem.getAttribute('fill-rule');
    const built = pieces.map((d) => {
      const path = doc.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('d', d);
      if (transform && transform.trim()) path.setAttribute('transform', transform);
      for (const name of ['fill', 'stroke', 'stroke-width', 'opacity']) {
        const value = elem.getAttribute(name);
        if (value != null && value !== '') path.setAttribute(name, value);
      }
      if (fillRule != null && fillRule !== '') path.setAttribute('fill-rule', fillRule);
      return path;
    });
    const stamp = Date.now();
    built.forEach((path, index) => {
      if (index === 0) {
        path.setAttribute('id', elem.id || `knife-${stamp}`);
        const title = elem.querySelector(':scope > title');
        if (title?.textContent) {
          const copy = doc.createElementNS('http://www.w3.org/2000/svg', 'title');
          copy.textContent = title.textContent;
          path.appendChild(copy);
        }
      } else {
        path.setAttribute('id', `knife-${stamp}-${index}`);
      }
    });
    const next = elem.nextSibling;
    const host = parent as Element;
    if (this.isPathEditMode()) this.exitPathEditMode();
    if (elem.id) this.canvas.removePath_?.(elem.id);
    elem.remove();
    for (const path of built) {
      if (next && next.parentNode === host) host.insertBefore(path, next);
      else host.appendChild(path);
    }
    const batch = new BatchCommand('Knife');
    const recorded = batch as unknown as {
      booleanOperands: Element[];
      booleanResult: SVGElement;
      booleanResults: SVGElement[];
    };
    recorded.booleanOperands = [elem];
    recorded.booleanResult = built[0];
    recorded.booleanResults = built;
    batch.addSubCommand(new RemoveElementCommand(elem, next, host, 'Remove knife source'));
    for (const path of built) {
      const inserted = new InsertElementCommand(path, 'Insert Knife');
      (inserted as { nextSibling: Node | null }).nextSibling = next && next.parentNode === host ? next : null;
      batch.addSubCommand(inserted);
    }
    this.canvas.addCommandToHistory(batch);
    this.selectOnly(built, true);
    this.canvas.call?.('changed', built);
    this.updateLayers();
    this.notify('changed', { elements: built, state: this.currentSelectedState });
    this.notify('layers-tree-changed');
    return built[0];
  }

  private async commitKnife(x1: number, y1: number, x2: number, y2: number): Promise<SVGElement | null> {
    if (!this.canvas || this.booleanOpInFlight) return null;
    if (![x1, y1, x2, y2].every(Number.isFinite)) return null;
    if (Math.hypot(x2 - x1, y2 - y1) <= 0.001) return null;
    this.booleanOpInFlight = true;
    try {
      if (this.selectionHasLocked()) return null;
      const elem = this.singleUnlockedPath();
      if (!elem) return null;
      const local = this.knifeLocalSegment(elem, x1, y1, x2, y2);
      if (!local) return null;
      const pieces = knifePathData(elem.getAttribute('d') || '', local.x1, local.y1, local.x2, local.y2);
      if (!pieces || pieces.length === 0) return null;
      if (pieces.length === 1) return this.commitDOnly(elem, pieces[0], 'Knife');
      return this.commitKnifePieces(elem, pieces);
    } catch (err) {
      console.warn('Knife failed:', err);
      return null;
    } finally {
      this.booleanOpInFlight = false;
    }
  }

  /** Paths de la capa activa sin transform, en el mismo espacio que el trazo de ilustración. */
  private layerPathTargets(): SVGPathElement[] | null {
    const layer = this.canvas?.getCurrentDrawing?.()?.getCurrentLayer?.() as Element | undefined;
    if (!layer) return null;
    const paths = Array.from(layer.querySelectorAll('path')).filter((element) => {
      if (this.isElementLocked(element)) return false;
      let cursor: Element | null = element;
      while (cursor && cursor !== layer) {
        if (cursor instanceof SVGGraphicsElement && cursor.transform?.baseVal?.numberOfItems > 0) return false;
        cursor = cursor.parentElement;
      }
      return cursor === layer;
    }) as SVGPathElement[];
    return paths.length > 0 ? paths : null;
  }

  private pathParentMatrix(elem: SVGGraphicsElement): Affine | null | 'singular' {
    const svg = elem.ownerSVGElement;
    const list = elem.transform?.baseVal;
    if (!list || list.numberOfItems === 0 || !svg) return null;
    let matrix = svg.createSVGMatrix();
    for (let i = 0; i < list.numberOfItems; i += 1) {
      matrix = matrix.multiply(list.getItem(i).matrix);
    }
    const det = matrix.a * matrix.d - matrix.b * matrix.c;
    if (!Number.isFinite(det) || Math.abs(det) < 1e-12) return 'singular';
    return { a: matrix.a, b: matrix.b, c: matrix.c, d: matrix.d, e: matrix.e, f: matrix.f };
  }

  private eraserTargets(): SVGPathElement[] | null {
    if (this.isPathEditMode()) {
      const element = this.canvas?.getPathObj?.()?.elem as SVGElement | undefined;
      if (!element || element.tagName.toLowerCase() !== 'path') return null;
      if (this.isElementLocked(element)) return null;
      return [element as SVGPathElement];
    }
    const live = (this.canvas?.getSelectedElements?.() || []).filter(Boolean) as Element[];
    const selected = (live.length > 0 ? live : this.selectedElements).filter((el) => el && el.nodeType === 1);
    if (selected.length === 0) return null;
    const paths = selected.filter((el) => {
      if (el.tagName.toLowerCase() !== 'path') return false;
      if (this.isElementLocked(el)) return false;
      return true;
    }) as SVGPathElement[];
    if (paths.length === 0) return null;
    return sortByDocumentOrder(paths) as SVGPathElement[];
  }

  private commitEraserPieces(elem: SVGPathElement, pieces: string[], stamp: number, extra: { n: number }): SVGElement[] | null {
    const parent = elem.parentNode;
    if (!parent || parent.nodeType !== 1 || !elem.isConnected) return null;
    const doc = elem.ownerDocument;
    const transform = elem.getAttribute('transform');
    const fillRule = elem.getAttribute('fill-rule');
    const built = pieces.map((d) => {
      const path = doc.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('d', d);
      if (transform && transform.trim()) path.setAttribute('transform', transform);
      for (const name of ['fill', 'stroke', 'stroke-width', 'opacity']) {
        const value = elem.getAttribute(name);
        if (value != null && value !== '') path.setAttribute(name, value);
      }
      if (fillRule != null && fillRule !== '') path.setAttribute('fill-rule', fillRule);
      return path;
    });
    built.forEach((path, index) => {
      if (index === 0) {
        path.setAttribute('id', elem.id || `eraser-${stamp}`);
        const title = elem.querySelector(':scope > title');
        if (title?.textContent) {
          const copy = doc.createElementNS('http://www.w3.org/2000/svg', 'title');
          copy.textContent = title.textContent;
          path.appendChild(copy);
        }
      } else {
        extra.n += 1;
        path.setAttribute('id', `eraser-${stamp}-${extra.n}`);
      }
    });
    return built;
  }

  private async commitEraser(
    points: { x: number; y: number }[],
    radius: number,
    scope: 'selection' | 'layer' = 'selection',
  ): Promise<SVGElement | null> {
    if (!this.canvas || this.booleanOpInFlight) return null;
    if (!Array.isArray(points) || points.length < 2) return null;
    if (!points.every((point) => Number.isFinite(point.x) && Number.isFinite(point.y))) return null;
    if (!(radius > 0.001 && radius <= 200)) return null;
    let length = 0;
    for (let i = 1; i < points.length; i += 1) {
      length += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
    }
    if (length <= 0.001) return null;
    const targets = scope === 'layer' ? this.layerPathTargets() : this.eraserTargets();
    if (!targets) return null;
    this.booleanOpInFlight = true;
    try {
      type Plan =
        | { kind: 'same'; elem: SVGPathElement }
        | { kind: 'd'; elem: SVGPathElement; next: string }
        | { kind: 'pieces'; elem: SVGPathElement; pieces: string[] }
        | { kind: 'remove'; elem: SVGPathElement };
      const plans: Plan[] = [];
      for (const elem of targets) {
        const matrix = this.pathParentMatrix(elem);
        if (matrix === 'singular') return null;
        const result = eraserPathData(elem.getAttribute('d') || '', points, radius, matrix);
        if (result.status === 'invalid') return null;
        if (result.status === 'unchanged') plans.push({ kind: 'same', elem });
        else if (result.status === 'remove') plans.push({ kind: 'remove', elem });
        else if (result.pieces.length === 1) plans.push({ kind: 'd', elem, next: result.pieces[0] });
        else plans.push({ kind: 'pieces', elem, pieces: result.pieces });
      }
      if (plans.every((plan) => plan.kind === 'same')) return null;
      for (const plan of plans) {
        if (plan.kind === 'same' || plan.kind === 'd') continue;
        if (!plan.elem.parentNode || plan.elem.parentNode.nodeType !== 1) return null;
      }
      const stamp = Date.now();
      const extra = { n: 0 };
      const built = new Map<SVGPathElement, SVGElement[]>();
      for (const plan of plans) {
        if (plan.kind !== 'pieces') continue;
        const paths = this.commitEraserPieces(plan.elem, plan.pieces, stamp, extra);
        if (!paths) return null;
        built.set(plan.elem, paths);
      }
      if (this.isPathEditMode()) this.exitPathEditMode();
      const batch = new BatchCommand('Eraser');
      const operands: Element[] = [];
      const results: SVGElement[] = [];
      for (const plan of plans) {
        operands.push(plan.elem);
        if (plan.kind === 'same') {
          results.push(plan.elem);
          continue;
        }
        if (plan.elem.id) this.canvas.removePath_?.(plan.elem.id);
        if (plan.kind === 'd') {
          const oldD = plan.elem.getAttribute('d');
          const oldTransform = plan.elem.getAttribute('transform');
          plan.elem.setAttribute('d', plan.next);
          batch.addSubCommand(new ChangeElementCommand(plan.elem, { d: oldD, transform: oldTransform }, 'Eraser'));
          results.push(plan.elem);
          continue;
        }
        const parent = plan.elem.parentNode;
        if (!parent || parent.nodeType !== 1) return null;
        const next = plan.elem.nextSibling;
        const host = parent as Element;
        plan.elem.remove();
        batch.addSubCommand(new RemoveElementCommand(plan.elem, next, host, 'Remove eraser source'));
        if (plan.kind === 'remove') continue;
        const paths = built.get(plan.elem) || [];
        for (const path of paths) {
          if (next && next.parentNode === host) host.insertBefore(path, next);
          else host.appendChild(path);
          const inserted = new InsertElementCommand(path, 'Insert Eraser');
          (inserted as { nextSibling: Node | null }).nextSibling = next && next.parentNode === host ? next : null;
          batch.addSubCommand(inserted);
          results.push(path);
        }
      }
      const recorded = batch as unknown as {
        booleanOperands: Element[];
        booleanResult: SVGElement | undefined;
        booleanResults: SVGElement[];
      };
      recorded.booleanOperands = operands;
      recorded.booleanResult = results[0];
      recorded.booleanResults = results;
      this.canvas.addCommandToHistory(batch);
      this.selectOnly(results, true);
      this.canvas.call?.('changed', results);
      this.updateLayers();
      this.notify('changed', { elements: results, state: this.currentSelectedState });
      this.notify('layers-tree-changed');
      return results[0] || null;
    } catch (err) {
      console.warn('Eraser failed:', err);
      return null;
    } finally {
      this.booleanOpInFlight = false;
    }
  }

  private async commitJoin(): Promise<SVGElement | null> {
    if (!this.canvas || this.booleanOpInFlight) return null;
    this.booleanOpInFlight = true;
    try {
      if (this.selectionHasLocked()) return null;
      if (this.isPathEditMode()) {
        const nodes = this.captureEditedNodes();
        if (!nodes || nodes.indices.length !== 2) return null;
        const plan = this.planJoinNodes(nodes.element, nodes.indices);
        if (!plan) return null;
        this.exitPathEditMode();
        return this.commitInPlace(nodes.element, plan.d, plan.transform, 'Join');
      }
      const selected = this.geometrySelection(1, 2);
      if (!selected || selected.some((el) => el.tagName.toLowerCase() !== 'path')) return null;
      if (selected.length === 1) {
        const plan = this.planJoinClose(selected[0]);
        if (!plan) return null;
        return this.commitInPlace(selected[0] as SVGElement, plan.d, plan.transform, 'Join');
      }
      const ordered = sortByDocumentOrder(selected);
      const front = ordered[ordered.length - 1];
      const back = ordered[0];
      const plan = this.planJoinTwo(back, front);
      if (!plan) return null;
      const parentNode = front.parentNode;
      if (!parentNode || parentNode.nodeType !== 1) return null;
      const fillRule = front.getAttribute('fill-rule') === 'evenodd' ? 'evenodd' : 'nonzero';
      return this.replaceWithPaths(
        ordered,
        parentNode as Element,
        [{ pathData: plan.d, transform: null }],
        front,
        front,
        fillRule,
        'Join',
      );
    } catch (err) {
      console.warn('Join failed:', err);
      return null;
    } finally {
      this.booleanOpInFlight = false;
    }
  }

  private async commitSplit(): Promise<SVGElement | null> {
    if (!this.canvas || this.booleanOpInFlight) return null;
    this.booleanOpInFlight = true;
    try {
      if (this.selectionHasLocked()) return null;
      if (!this.isPathEditMode()) return null;
      const nodes = this.captureEditedNodes();
      if (!nodes || nodes.indices.length !== 1) return null;
      const plan = this.planSplit(nodes.element, nodes.indices[0]);
      if (!plan) return null;
      const source = nodes.element;
      const parentNode = source.parentNode;
      if (!parentNode || parentNode.nodeType !== 1) return null;
      this.exitPathEditMode();
      if (plan.kind === 'open' || plan.tail == null) {
        return this.commitInPlace(source, plan.head, source.getAttribute('transform'), 'Split');
      }
      const transformAttr = source.getAttribute('transform');
      const transform = transformAttr && transformAttr.trim() ? transformAttr : null;
      const fillRule = source.getAttribute('fill-rule') === 'evenodd' ? 'evenodd' : 'nonzero';
      return this.replaceWithPaths(
        [source],
        parentNode as Element,
        [
          { pathData: plan.head, transform },
          { pathData: plan.tail, transform },
        ],
        source,
        source,
        fillRule,
        'Split',
        0,
      );
    } catch (err) {
      console.warn('Split failed:', err);
      return null;
    } finally {
      this.booleanOpInFlight = false;
    }
  }

  /**
   * Quita los operandos e inserta paths ya validados.
   * Compound y Break Apart dejan el id en la última pieza.
   * Split lo deja en la primera. El estilo es el de styleElement.
   * fillRule se escribe tal cual: esta ruta no fuerza nonzero.
   */
  private replaceWithPaths(
    ordered: Element[],
    parent: Element,
    pieces: { pathData: string; transform: string | null }[],
    identity: Element,
    styleElement: Element,
    fillRule: 'nonzero' | 'evenodd',
    historyText: string,
    idOwnerIndex = -1,
  ): SVGElement | null {
    const doc = this.canvas.getSvgContent().ownerDocument;
    const built = pieces.map((piece) => {
      const path = doc.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('d', piece.pathData);
      if (piece.transform) path.setAttribute('transform', piece.transform);
      return path;
    });
    if (built.length === 0) return null;

    const snapshots = ordered.map((el) => ({
      el,
      parent: el.parentNode as Element,
      next: el.nextSibling,
    }));
    const front = snapshots[snapshots.length - 1];
    const anchor = front.next && front.next.parentNode === front.parent ? front.next : null;

    this.clearSelection();
    for (const snap of snapshots) {
      if (snap.el.id) this.canvas.removePath_?.(snap.el.id);
      snap.el.remove();
    }

    const ownerAt = idOwnerIndex >= 0 ? idOwnerIndex : built.length - 1;
    const idOwner = built[ownerAt] ?? built[built.length - 1];
    const prefix = historyText === 'Split' ? 'split' : historyText === 'Join' ? 'join' : historyText === 'Break Apart' ? 'breakapart' : 'compound';
    let extra = 0;
    for (const path of built) {
      applyBooleanPresentation(identity, styleElement, path, fillRule, path === idOwner);
      if (path === idOwner) {
        path.setAttribute('id', identity.id || `${prefix}-${Date.now()}`);
      } else {
        extra += 1;
        path.setAttribute('id', `${prefix}-${Date.now()}-${extra}`);
      }
    }

    for (const path of built) {
      if (anchor && anchor.parentNode === parent) parent.insertBefore(path, anchor);
      else parent.appendChild(path);
    }

    const batch = new BatchCommand(historyText);
    const recorded = batch as unknown as {
      booleanOperands: Element[];
      booleanResult: SVGElement;
      booleanResults: SVGElement[];
    };
    recorded.booleanOperands = ordered;
    recorded.booleanResult = idOwner;
    recorded.booleanResults = built;
    for (const snap of snapshots) {
      batch.addSubCommand(new RemoveElementCommand(snap.el, snap.next, snap.parent, 'Remove compound operand'));
    }
    for (const path of built) {
      const inserted = new InsertElementCommand(path, `Insert ${historyText}`);
      (inserted as { nextSibling: Node | null }).nextSibling = anchor && anchor.parentNode === parent ? anchor : null;
      batch.addSubCommand(inserted);
    }
    this.canvas.addCommandToHistory(batch);
    this.selectOnly(built, true);
    this.canvas.call?.('changed', built);
    this.updateLayers();
    this.notify('changed', { elements: built, state: this.currentSelectedState });
    this.notify('layers-tree-changed');
    return idOwner;
  }

  // --- UNDO / REDO ---
  private restoreBooleanSelection(cmd: { text?: string; booleanOperands?: Element[]; booleanResult?: SVGElement; booleanResults?: SVGElement[] } | null, mode: 'undo' | 'redo'): boolean {
    const historyNames = new Set(['Boolean Union', 'Boolean Subtract', 'Boolean Intersect', 'Boolean Exclude', 'Boolean Divide', 'Compound Path', 'Break Apart', 'Join', 'Split', 'Simplify', 'Smooth', 'Knife', 'Eraser']);
    if (!cmd || !historyNames.has(cmd.text || '')) return false;
    if (mode === 'undo' && Array.isArray(cmd.booleanOperands)) {
      const live = cmd.booleanOperands.filter((el) => el && (el as SVGElement).isConnected);
      if (live.length > 0) {
        this.selectOnly(live, true);
        this.updateLayers();
        return true;
      }
    }
    if (mode === 'redo') {
      const listed = Array.isArray(cmd.booleanResults) && cmd.booleanResults.length > 0
        ? cmd.booleanResults
        : cmd.booleanResult
          ? [cmd.booleanResult]
          : [];
      const live = listed.filter((el) => el && el.isConnected);
      if (live.length > 0) {
        this.selectOnly(live, true);
        this.updateLayers();
        return true;
      }
    }
    return false;
  }

  public undo() {
    if (!this.canvas) return;
    const wasPathEdit = this.isPathEditMode();
    const editElem = wasPathEdit ? this.canvas.getPathObj?.()?.elem : null;
    const mgr = this.canvas.undoMgr;
    const cmd = mgr?.undoStack?.[mgr.undoStackPointer - 1] ?? null;

    this.canvas.undoMgr.undo();

    if (!this.restoreBooleanSelection(cmd, 'undo')) {
      if (wasPathEdit && editElem && typeof this.canvas.pathActions?.toEditMode === 'function') {
        this.canvas.pathActions.toEditMode(editElem);
        const pathObj = this.canvas.getPathObj?.();
        if (pathObj && pathObj.segs && pathObj.segs.length > 1) {
          pathObj.selectPt?.(1);
        }
        this.notifyPathStateChanged();
      } else {
        this.syncSelectedElementState();
        this.updateLayers();
      }
    }
    this.notify('changed');
  }

  public redo() {
    if (!this.canvas) return;
    const wasPathEdit = this.isPathEditMode();
    const editElem = wasPathEdit ? this.canvas.getPathObj?.()?.elem : null;
    const mgr = this.canvas.undoMgr;
    const cmd = mgr?.undoStack?.[mgr.undoStackPointer] ?? null;

    this.canvas.undoMgr.redo();

    if (!this.restoreBooleanSelection(cmd, 'redo')) {
      if (wasPathEdit && editElem && typeof this.canvas.pathActions?.toEditMode === 'function') {
        this.canvas.pathActions.toEditMode(editElem);
        const pathObj = this.canvas.getPathObj?.();
        if (pathObj && pathObj.segs && pathObj.segs.length > 1) {
          pathObj.selectPt?.(1);
        }
        this.notifyPathStateChanged();
      } else {
        this.syncSelectedElementState();
        this.updateLayers();
      }
    }
    this.notify('changed');
  }

  public canUndo(): boolean {
    if (!this.canvas?.undoMgr) return false;
    if (typeof this.canvas.undoMgr.getUndoStackSize === 'function') {
      return this.canvas.undoMgr.getUndoStackSize() > 0;
    }
    return (this.canvas.undoMgr.undoStackPointer || 0) > 0;
  }

  public canRedo(): boolean {
    if (!this.canvas?.undoMgr) return false;
    if (typeof this.canvas.undoMgr.getRedoStackSize === 'function') {
      return this.canvas.undoMgr.getRedoStackSize() > 0;
    }
    const stack = this.canvas.undoMgr.undoStack || [];
    const ptr = this.canvas.undoMgr.undoStackPointer || 0;
    return stack.length - ptr > 0;
  }

  // --- ZOOM & VIEW ---
  public setZoom(level: number) {
    if (!this.canvas) return;
    this.canvas.setZoom(Math.max(0.1, Math.min(10, level)));
    this.zoom = this.canvas.getZoom();
    const editor = (window as unknown as { svgEditor?: { updateCanvas?: (center?: boolean) => void } }).svgEditor;
    if (typeof editor?.updateCanvas === 'function') {
      try {
        editor.updateCanvas(true);
      } catch {
        /* the editor can still be mounting */
      }
    }
    const zoomEl = document.getElementById('zoom');
    if (zoomEl instanceof HTMLInputElement) {
      zoomEl.value = (this.zoom * 100).toFixed(1);
    }
    this.notify('zoom', this.zoom);
  }

  public zoomIn() {
    this.setZoom(this.zoom * 1.25);
  }

  public zoomOut() {
    this.setZoom(this.zoom / 1.25);
  }

  public resetZoom() {
    this.setZoom(1);
  }

  /** Encaja la hoja completa en el área visible, sin pasar del 100 %. */
  public fitZoom() {
    if (!this.canvas) return;
    const work = document.getElementById('workarea');
    if (!work || work.clientWidth < 40 || work.clientHeight < 40) return;
    const resolution = this.canvas.getResolution?.() || { w: 1200, h: 800 };
    const contentW = this.canvas.contentW || resolution.w || 1200;
    const contentH = this.canvas.contentH || resolution.h || 800;
    const margin = 72;
    const availW = Math.max(40, work.clientWidth - margin);
    const availH = Math.max(40, work.clientHeight - margin);
    const level = Math.max(0.1, Math.min(1, Math.min(availW / contentW, availH / contentH)));
    this.setZoom(level);
  }

  // --- LAYERS ---
  public createLayer(name?: string) {
    if (!this.canvas) return;
    const newName = name || `Layer ${this.layers.length + 1}`;
    this.canvas.createLayer(newName);
    this.updateLayers();
    this.notify('layers', this.layers);
  }

  public deleteLayer(_name?: string) {
    if (!this.canvas) return;
    this.canvas.deleteCurrentLayer();
    this.updateLayers();
    this.notify('layers', this.layers);
  }

  public deleteCurrentLayer(): void {
    this.deleteLayer();
  }

  public setCurrentLayer(name: string) {
    if (!this.canvas) return;
    this.canvas.setCurrentLayer(name);
    this.currentLayerName = name;
    this.updateLayers();
    this.notify('layers', this.layers);
  }

  public toggleLayerVisibility(name: string) {
    if (!this.canvas) return;
    const layer = this.layers.find((l) => l.name === name);
    if (layer) {
      this.canvas.setLayerVisibility(name, !layer.isVisible);
      this.updateLayers();
      this.notify('layers', this.layers);
    }
  }

  // --- IMPORT / EXPORT & INJECTION ---
  public getSvgString(): string {
    if (!this.canvas) return '';
    return this.canvas.getSvgString();
  }

  public setSvgString(svgContent: string): boolean {
    if (!this.canvas) return false;
    const res = this.canvas.setSvgString(svgContent);
    this.updateLayers();
    this.notify('changed');
    return res;
  }

  public importImage(dataUrl: string) {
    if (!this.canvas) return;
    this.canvas.embedImage(dataUrl);
    this.notify('changed');
  }

  /** Sustituye los píxeles de la imagen seleccionada. El tamaño en la hoja se queda igual. */
  public async enhanceSelectedImage(scale: 2 | 4 = 4): Promise<string | null> {
    const image = this.selectedImage();
    if (!image || !this.canvas) return 'Selecciona una imagen.';
    const href = image.getAttribute('href') || image.getAttributeNS('http://www.w3.org/1999/xlink', 'href') || '';
    if (!href) return 'La imagen no tiene datos.';
    const source = await fetch(href);
    if (!source.ok) return 'No se pudo leer la imagen.';
    const restored = await fetch(`/api/realesrgan?scale=${scale}`, {
      method: 'POST',
      headers: { 'Content-Type': source.headers.get('Content-Type') || 'application/octet-stream' },
      body: await source.arrayBuffer(),
    });
    if (!restored.ok) return (await restored.text()) || 'No se pudo mejorar la imagen.';
    const png = await restored.blob();
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('No se pudo guardar la imagen mejorada.'));
      reader.readAsDataURL(png);
    });
    const previous = {
      href: image.getAttribute('href') || '',
      'xlink:href': image.getAttributeNS('http://www.w3.org/1999/xlink', 'href') || '',
    };
    image.setAttribute('href', dataUrl);
    image.setAttributeNS('http://www.w3.org/1999/xlink', 'xlink:href', dataUrl);
    this.canvas.addCommandToHistory(new ChangeElementCommand(image, previous, 'Mejorar imagen'));
    this.canvas.call?.('changed', [image]);
    this.notify('changed');
    return null;
  }

  private selectedImage(): SVGImageElement | null {
    for (const el of this.liveSelection()) {
      if (el.localName === 'image') return el as SVGImageElement;
      const nested = el.querySelector?.('image');
      if (nested) return nested as SVGImageElement;
    }
    return null;
  }

  /**
   * Si hay una forma seleccionada, la imagen se vuelve su relleno.
   * Si no, la imagen queda suelta en la hoja.
   */
  public insertTexture(dataUrl: string, width: number, height: number, tile = false): 'fill' | 'place' | null {
    if (!this.canvas || !dataUrl) return null;
    const targets = this.effectSelection().filter((el) => el.localName !== 'image' && el.localName !== 'line');
    if (targets.length === 0) return this.placeImage(dataUrl, width, height) ? 'place' : null;
    if (tile) return this.fillShapesWithPattern(targets, dataUrl, true) ? 'fill' : null;
    const frame = targets[0];
    const box = this.frameBox(frame, width, height);
    const image = this.makeImage(dataUrl, box.x, box.y, box.w, box.h);
    const layer = frame.parentElement;
    if (!image || !layer) return null;
    layer.appendChild(image);
    const group = this.commitPowerClip(frame, [image], [new InsertElementCommand(image, 'Insertar imagen')]);
    if (!group) return null;
    this.selectOnly([frame], true);
    return 'fill';
  }

  private fillShapesWithPattern(targets: SVGGraphicsElement[], dataUrl: string, tile: boolean): boolean {
    if (!this.canvas) return false;
    const content = this.canvas.getSvgContent() as SVGSVGElement;
    const doc = content.ownerDocument;
    const batch = new BatchCommand('Textura');
    let defs = content.querySelector('defs');
    if (!defs) {
      defs = doc.createElementNS(SVG_NS, 'defs');
      content.insertBefore(defs, content.firstChild);
      batch.addSubCommand(new InsertElementCommand(defs, 'Textura'));
    }
    const id = this.nextEffectId('textura');
    const cell = tile ? 0.34 : 1;
    const pattern = doc.createElementNS(SVG_NS, 'pattern');
    pattern.setAttribute('id', id);
    pattern.setAttribute('patternUnits', 'objectBoundingBox');
    pattern.setAttribute('patternContentUnits', 'objectBoundingBox');
    pattern.setAttribute('width', String(cell));
    pattern.setAttribute('height', String(cell));
    const image = doc.createElementNS(SVG_NS, 'image');
    image.setAttribute('href', dataUrl);
    image.setAttribute('x', '0');
    image.setAttribute('y', '0');
    image.setAttribute('width', String(cell));
    image.setAttribute('height', String(cell));
    image.setAttribute('preserveAspectRatio', 'xMidYMid slice');
    pattern.appendChild(image);
    defs.appendChild(pattern);
    batch.addSubCommand(new InsertElementCommand(pattern, 'Textura'));
    const paint = `url(#${id})`;
    targets.forEach((el) => {
      const previous: Record<string, string> = { fill: el.getAttribute('fill') || '' };
      if (el.hasAttribute('style')) previous.style = el.getAttribute('style') || '';
      el.setAttribute('fill', paint);
      const style = el.getAttribute('style');
      if (style) {
        const next = style.split(';').map((part) => part.trim()).filter((part) => part && !/^fill\s*:/.test(part)).join('; ');
        if (next) el.setAttribute('style', next);
        else el.removeAttribute('style');
      }
      batch.addSubCommand(new ChangeElementCommand(el, previous, 'Textura'));
    });
    this.finishEffect(batch, targets);
    return true;
  }

  private placeImage(dataUrl: string, width: number, height: number): SVGElement | null {
    if (!this.canvas) return null;
    const layer = this.canvas.getCurrentDrawing?.()?.getCurrentLayer?.() as Element | undefined;
    const content = this.canvas.getSvgContent() as SVGSVGElement | null;
    if (!layer || !content) return null;
    const w = Math.max(8, Math.round(width) || 160);
    const h = Math.max(8, Math.round(height) || 100);
    const image = content.ownerDocument.createElementNS(SVG_NS, 'image');
    image.setAttribute('id', this.nextEffectId('imagen'));
    image.setAttribute('x', String(600 - w / 2));
    image.setAttribute('y', String(400 - h / 2));
    image.setAttribute('width', String(w));
    image.setAttribute('height', String(h));
    image.setAttribute('preserveAspectRatio', 'xMidYMid meet');
    image.setAttribute('href', dataUrl);
    image.setAttributeNS('http://www.w3.org/1999/xlink', 'href', dataUrl);
    layer.appendChild(image);
    this.canvas.addCommandToHistory(new InsertElementCommand(image, 'Insertar imagen'));
    this.selectOnly([image], true);
    this.canvas.call?.('changed', [image]);
    this.notify('changed');
    this.notify('layers-tree-changed');
    return image;
  }

  private makeImage(dataUrl: string, x: number, y: number, width: number, height: number): SVGImageElement | null {
    const content = this.canvas?.getSvgContent?.() as SVGSVGElement | null;
    if (!content) return null;
    const image = content.ownerDocument.createElementNS(SVG_NS, 'image');
    image.setAttribute('id', this.nextEffectId('imagen'));
    image.setAttribute('x', String(Math.round(x)));
    image.setAttribute('y', String(Math.round(y)));
    image.setAttribute('width', String(Math.max(8, Math.round(width))));
    image.setAttribute('height', String(Math.max(8, Math.round(height))));
    image.setAttribute('preserveAspectRatio', 'xMidYMid slice');
    image.setAttribute('href', dataUrl);
    image.setAttributeNS('http://www.w3.org/1999/xlink', 'href', dataUrl);
    return image;
  }

  private frameBox(frame: Element, width: number, height: number): { x: number; y: number; w: number; h: number } {
    const node = frame as SVGGraphicsElement;
    const parent = frame.parentElement as SVGGraphicsElement | null;
    const svg = node.ownerSVGElement;
    try {
      const local = node.getBBox();
      if (local.width > 1 && local.height > 1 && parent?.getScreenCTM && node.getScreenCTM && svg) {
        const parentMatrix = parent.getScreenCTM();
        const nodeMatrix = node.getScreenCTM();
        if (!parentMatrix || !nodeMatrix) return { x: 600 - width / 2, y: 400 - height / 2, w: width, h: height };
        const matrix = parentMatrix.inverse().multiply(nodeMatrix);
        const map = (x: number, y: number) => {
          const point = svg.createSVGPoint();
          point.x = x;
          point.y = y;
          return point.matrixTransform(matrix);
        };
        const corners = [
          map(local.x, local.y),
          map(local.x + local.width, local.y),
          map(local.x, local.y + local.height),
          map(local.x + local.width, local.y + local.height),
        ];
        const xs = corners.map((point) => point.x);
        const ys = corners.map((point) => point.y);
        const x = Math.min(...xs);
        const y = Math.min(...ys);
        return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
      }
    } catch {
      /* La forma todavía no tiene caja. */
    }
    return { x: 600 - width / 2, y: 400 - height / 2, w: width, h: height };
  }

  public insertVectorPath(d: string, attributes: Record<string, string> = {}) {
    if (!this.canvas) return;
    const doc = this.canvas.getSvgContent().ownerDocument;
    const newPath = doc.createElementNS('http://www.w3.org/2000/svg', 'path');
    newPath.setAttribute('d', d);
    newPath.setAttribute('fill', attributes.fill || this.activeFill);
    newPath.setAttribute('stroke', attributes.stroke || this.activeStroke);
    newPath.setAttribute('stroke-width', attributes.strokeWidth || this.activeStrokeWidth.toString());
    newPath.setAttribute('id', `logo-geom-${Date.now()}`);

    const currentLayer = this.canvas.getCurrentDrawing().getCurrentLayer();
    currentLayer.appendChild(newPath);
    this.canvas.addCommandToHistory(new InsertElementCommand(newPath, 'Insert Vector Path'));

    this.canvas.selectOnly([newPath], true);
    this.canvas.call('changed', [newPath]);
    this.syncSelectedElementState();
    this.notify('changed');
  }

  /** Inserta un trazo de ilustración (y su gradiente, si lo hay) como un solo deshacer. */
  public insertIllustration(elements: SVGElement[]): SVGElement | null {
    if (!this.canvas || elements.length === 0) return null;
    const content = this.canvas.getSvgContent() as SVGSVGElement | null;
    const layer = this.canvas.getCurrentDrawing?.()?.getCurrentLayer?.() as Element | undefined;
    if (!content || !layer) return null;
    let defs = content.querySelector('defs');
    const batch = new BatchCommand('Ilustración');
    const drawn: SVGElement[] = [];
    elements.forEach((element) => {
      const tag = element.tagName.toLowerCase();
      if (tag === 'lineargradient' || tag === 'radialgradient') {
        if (!defs) {
          defs = content.ownerDocument.createElementNS('http://www.w3.org/2000/svg', 'defs');
          content.insertBefore(defs, content.firstChild);
          batch.addSubCommand(new InsertElementCommand(defs, 'Ilustración'));
        }
        defs.appendChild(element);
        batch.addSubCommand(new InsertElementCommand(element, 'Ilustración'));
        return;
      }
      layer.appendChild(element);
      batch.addSubCommand(new InsertElementCommand(element, 'Ilustración'));
      drawn.push(element);
    });
    this.canvas.addCommandToHistory(batch);
    if (drawn.length > 0) {
      this.selectOnly([drawn[drawn.length - 1]], true);
      this.canvas.call?.('changed', drawn);
      this.notify('changed', { elements: drawn, state: this.currentSelectedState });
      this.notify('layers-tree-changed');
    }
    return drawn[drawn.length - 1] || null;
  }

  public async exportPNG(scale = 2, filename = 'logo-studio-pro.png'): Promise<boolean> {
    if (!this.canvas) return false;
    const res = this.canvas.getResolution?.() || { w: 1200, h: 800 };
    const width = Math.max(1, Math.round((res.w || 1200) * scale));
    const height = Math.max(1, Math.round((res.h || 800) * scale));
    const markup = this.rasterSvgMarkup(res.w || 1200, res.h || 800);
    const url = URL.createObjectURL(new Blob([markup], { type: 'image/svg+xml;charset=utf-8' }));
    try {
      const img = new Image();
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('No se pudo leer el dibujo'));
        img.src = url;
      });
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return false;
      ctx.drawImage(img, 0, 0, width, height);
      const png = await new Promise<Blob | null>((resolve) => canvas.toBlob((blob) => resolve(blob), 'image/png'));
      if (!png) return false;
      this.downloadBlob(png, filename);
      return true;
    } catch (err) {
      console.warn('exportPNG error:', err);
      return false;
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  private rasterSvgMarkup(width: number, height: number): string {
    const doc = new DOMParser().parseFromString(this.getSvgString(), 'image/svg+xml');
    const svg = doc.documentElement;
    if (!svg.getAttribute('xmlns')) svg.setAttribute('xmlns', SVG_NS);
    svg.setAttribute('width', String(width));
    svg.setAttribute('height', String(height));
    if (!svg.getAttribute('viewBox')) svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
    return new XMLSerializer().serializeToString(svg);
  }

  private downloadBlob(blob: Blob, filename: string): void {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.download = filename;
    link.href = url;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  public alignElements(letter: string) {
    if (!this.canvas) return;
    try {
      if (this.canvas.alignSelectedElements) {
        this.canvas.alignSelectedElements(letter.charAt(0).toLowerCase(), 'selected');
      }
    } catch (e) {
      console.warn('alignElements error:', e);
    }
  }

  public async exportRaster(_format: string = 'png', scale: number = 2, filename = 'logo-studio-pro.png'): Promise<boolean> {
    return this.exportPNG(scale, filename);
  }

  public async exportPDF(filename = 'logo-studio-pro.pdf') {
    try {
      const { jsPDF } = await import('jspdf');
      await import('svg2pdf.js');

      const svgStr = this.getSvgString();
      const parser = new DOMParser();
      const svgDoc = parser.parseFromString(svgStr, 'image/svg+xml');
      const svgEl = svgDoc.documentElement;

      const res = this.canvas?.getResolution() || { w: 1200, h: 800 };
      const width = res.w || 1200;
      const height = res.h || 800;

      const orientation = width > height ? 'landscape' : 'portrait';
      const doc = new jsPDF({
        orientation,
        unit: 'pt',
        format: [width, height],
      });

      await doc.svg(svgEl, {
        x: 0,
        y: 0,
        width,
        height,
      });

      doc.save(filename);
      return true;
    } catch (err) {
      console.warn('exportPDF fallback error:', err);
      this.exportSVG(filename.replace(/\.pdf$/, '.svg'));
      return false;
    }
  }

  /** PDF 100% curvas para abrir en CorelDRAW. El documento del lienzo no se toca. */
  public async exportForCorelDRAW(filename = 'logo-creativecr-corel.pdf'): Promise<boolean> {
    try {
      const outlinedMarkup = await outlineTextsInSvg(this.getSvgString());
      const parser = new DOMParser();
      const svgEl = parser.parseFromString(outlinedMarkup, 'image/svg+xml').documentElement;
      const res = this.canvas?.getResolution() || { w: 1200, h: 800 };
      const width = res.w || 1200;
      const height = res.h || 800;
      const { jsPDF } = await import('jspdf');
      await import('svg2pdf.js');
      const doc = new jsPDF({
        orientation: width > height ? 'landscape' : 'portrait',
        unit: 'pt',
        format: [width, height],
      });
      await doc.svg(svgEl, { x: 0, y: 0, width, height });
      doc.save(filename);
      return true;
    } catch (err) {
      console.warn('exportForCorelDRAW error:', err);
      return this.exportPDF(filename);
    }
  }

  /** CMX vectorial nativo de Corel. Texto convertido a curvas; el lienzo no se toca. */
  public async exportCMX(filename = 'logo-creativecr.cmx'): Promise<boolean> {
    try {
      const outlinedMarkup = await outlineTextsInSvg(this.getSvgString());
      const { svgMarkupToCmx } = await import('../cmx/svgToCmx');
      const { buildCmxFile } = await import('../cmx/cmxWriter');
      const res = this.canvas?.getResolution?.() || { w: 1200, h: 800 };
      const { file, warnings } = svgMarkupToCmx(outlinedMarkup, {
        docHeight: res.h || 800,
        comment: 'Created by Logo Creator Studio PRO',
      });
      warnings.forEach((w) => console.warn('[exportCMX]', w));
      const bytes = buildCmxFile(file);
      this.downloadBlob(new Blob([bytes.buffer as ArrayBuffer], { type: 'application/x-cmx' }), filename);
      return true;
    } catch (err) {
      console.warn('exportCMX error:', err);
      return false;
    }
  }

  /** PDF de imprenta. El lienzo sigue en su hoja. La página lleva corte, sangrado y marcas. */
  public async exportPrintPdf(request: PrintRequest, filename?: string): Promise<boolean> {
    try {
      const { jsPDF } = await import('jspdf');
      await import('svg2pdf.js');
      const art = this.getResolution();
      const layout = layoutPrint({ ...request, artWidth: art.w || request.artWidth, artHeight: art.h || request.artHeight });
      const parser = new DOMParser();
      const svgEl = parser.parseFromString(this.getSvgString(), 'image/svg+xml').documentElement;
      const doc = new jsPDF({
        orientation: layout.pageWidth > layout.pageHeight ? 'landscape' : 'portrait',
        unit: 'mm',
        format: [layout.pageWidth, layout.pageHeight],
      });
      doc.setFillColor(255, 255, 255);
      doc.rect(0, 0, layout.pageWidth, layout.pageHeight, 'F');
      await doc.svg(svgEl, {
        x: layout.artX,
        y: layout.artY,
        width: layout.artWidth,
        height: layout.artHeight,
      });
      doc.setDrawColor(0, 0, 0);
      doc.setLineWidth(0.15);
      layout.marks.forEach((mark) => doc.line(mark.x1, mark.y1, mark.x2, mark.y2));
      doc.save(filename || `impresion-${request.paperId}.pdf`);
      return true;
    } catch (err) {
      console.warn('exportPrintPdf error:', err);
      return false;
    }
  }

  public exportSVG(filename = 'logo-studio-pro.svg'): string {
    const svgStr = this.getSvgString();
    this.downloadBlob(new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' }), filename);
    return svgStr;
  }

  // --- ISvgEngineAdapter Additional Interface Implementations ---
  public isReady(): boolean {
    return this.isInitialized && !!this.canvas;
  }

  public getCanvas(): any {
    return this.canvas;
  }

  public getSvgContent(): SVGSVGElement | null {
    return this.canvas ? this.canvas.getSvgContent() : null;
  }

  public getCurrentTool(): string {
    return this.currentTool;
  }

  public getLayers(): CanvasLayer[] {
    return this.layers;
  }

  public clearSelection(): void {
    if (!this.canvas) return;
    this.canvas.clearSelection();
    this.selectedElements = [];
    this.currentSelectedState = null;
    this.notify('cleared');
    this.notify('selected', { elements: [], state: null });
    this.notify('selection', []);
  }

  public selectAll(): void {
    if (!this.canvas) return;
    if (typeof this.canvas.selectAllInCurrentLayer === 'function') {
      this.canvas.selectAllInCurrentLayer();
    }
  }

  public moveSelection(dx: number, dy: number): void {
    if (!this.canvas || this.selectedElements.length === 0) return;
    if (typeof this.canvas.moveSelectedElements === 'function') {
      this.canvas.moveSelectedElements(dx, dy, true);
    }
  }

  public getResolution(): { w: number; h: number } {
    return this.canvas?.getResolution() || { w: 1200, h: 800 };
  }

  public getZoom(): number {
    return this.canvas ? this.canvas.getZoom() : this.zoom;
  }

  public selectAtClient(clientX: number, clientY: number): void {
    const svg = this.getSvgContent();
    if (!svg) return;
    const hit = document.elementsFromPoint(clientX, clientY).find((el) => {
      if (!svg.contains(el) || el === svg) return false;
      if (el.classList?.contains('layer')) return false;
      return el.localName !== 'svg' && el.localName !== 'defs';
    });
    if (!hit || this.liveSelection().includes(hit)) return;
    this.selectOnly([hit], true);
  }

  /** Lo que la barra y el botón derecho deben mostrar para la selección actual. */
  public selectionKind(): 'empty' | 'text' | 'image' | 'outline' | 'group' | 'shape' {
    const live = this.liveSelection().filter((el) => el && !el.classList?.contains('layer'));
    if (live.length === 0) return 'empty';
    const el = live[0];
    if (el.localName === 'text' || el.closest?.('text')) return 'text';
    if (el.localName === 'image') return 'image';
    if (el.getAttribute('data-text-outline') === 'true' || el.closest?.('[data-text-outline="true"]')) return 'outline';
    if (el.localName === 'g') return 'group';
    return 'shape';
  }

  /** Doble clic en un texto: se escribe, no se abren los nodos. */
  public editTextAt(clientX: number, clientY: number): boolean {
    if (!this.canvas?.textActions?.select) return false;
    const svg = this.getSvgContent();
    const fromPoint = svg
      ? document.elementsFromPoint(clientX, clientY).find((el) => svg.contains(el) && el.localName !== 'svg')
      : null;
    const text = (fromPoint?.closest?.('text')
      || this.liveSelection().map((el) => (el.localName === 'text' ? el : el.closest?.('text'))).find(Boolean)) as SVGTextElement | null;
    if (!text) return false;
    this.selectOnly([text], true);
    this.canvas.textActions.select(text, clientX, clientY);
    this.notify('mode', 'textedit');
    return true;
  }

  public selectOnly(elements: Element[], showGrips = true): void {
    if (!this.canvas) return;
    const allowed = (elements || []).filter((el) => el && !this.isElementLocked(el));
    this.selectedElements = allowed;
    this.canvas.selectOnly(allowed, showGrips);
    this.syncSelectedElementState();
    this.notify('selected', {
      elements: this.selectedElements,
      state: this.currentSelectedState,
    });
    this.notify('selection', allowed);
    this.notify('layers-tree-changed');
  }

  public addToSelection(elements: Element[], showGrips = true): void {
    if (!this.canvas) return;
    const allowed = (elements || []).filter((el) => el && !this.isElementLocked(el));
    if (allowed.length === 0 && (elements || []).length > 0) return;
    this.canvas.addToSelection(allowed, showGrips);
    this.syncSelectedElementState();
    this.notify('selected', {
      elements: this.selectedElements,
      state: this.currentSelectedState,
    });
    this.notify('selection', this.selectedElements);
    this.notify('layers-tree-changed');
  }

  public removeFromSelection(elemsToRemove: Element[]): void {
    if (!this.canvas || !elemsToRemove.length) return;
    if (typeof this.canvas.removeFromSelection === 'function') {
      this.canvas.removeFromSelection(elemsToRemove);
    } else {
      const remaining = this.selectedElements.filter((el) => !elemsToRemove.includes(el));
      this.selectOnly(remaining);
    }
    this.syncSelectedElementState();
    this.notify('selected', {
      elements: this.selectedElements,
      state: this.currentSelectedState,
    });
    this.notify('layers-tree-changed');
  }

  // --- MULTI-SELECTION HELPERS ---
  public isMultiSelection(): boolean {
    return this.selectedElements.length > 1;
  }

  public getSelectedElementsCount(): number {
    return this.selectedElements.length;
  }

  public getMultiSelectionBBox(): { x: number; y: number; width: number; height: number } | null {
    if (this.selectedElements.length === 0) return null;
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;

    for (const el of this.selectedElements) {
      try {
        const bbox = (el as any).getBBox ? (el as any).getBBox() : null;
        if (bbox) {
          minX = Math.min(minX, bbox.x);
          minY = Math.min(minY, bbox.y);
          maxX = Math.max(maxX, bbox.x + bbox.width);
          maxY = Math.max(maxY, bbox.y + bbox.height);
        }
      } catch (_) { }
    }

    if (minX === Infinity) return null;
    return {
      x: Math.round(minX * 10) / 10,
      y: Math.round(minY * 10) / 10,
      width: Math.round((maxX - minX) * 10) / 10,
      height: Math.round((maxY - minY) * 10) / 10,
    };
  }

  public selectNodes(nodeIds: string[], addToExisting = false): void {
    if (!this.canvas) return;
    const svgContent = this.canvas.getSvgContent();
    if (!svgContent) return;

    const elements: Element[] = [];
    for (const id of nodeIds) {
      const el = svgContent.querySelector(`#${CSS.escape(id)}`);
      if (el && !this.isElementLocked(el)) {
        elements.push(el);
      }
    }

    if (addToExisting) {
      this.addToSelection(elements);
    } else {
      this.selectOnly(elements);
    }
  }

  // --- GROUPING & STACKING (UndoMgr integrated) ---
  public groupSelection(): void {
    if (!this.canvas) return;
    if (this.selectedElements.length > 1) {
      this.canvas.groupSelectedElements();
      this.syncSelectedElementState();
      this.updateLayers();
      this.notify('changed');
      this.notify('layers-tree-changed');
    }
  }

  public ungroupSelection(): void {
    if (!this.canvas) return;
    const live = (this.canvas.getSelectedElements?.() || []).filter(Boolean) as Element[];
    if (live.length > 0) this.selectedElements = live;
    if (this.selectedElements.length === 0) return;
    const target = this.selectedElements[0];
    const released = target instanceof SVGPathElement
      && /^text-outline-\d+$/.test(target.id)
      && this.releaseOutlinedPath(target);
    if (!released) this.canvas.ungroupSelectedElement();
    const next = (this.canvas.getSelectedElements?.() || []).filter(Boolean) as Element[];
    this.selectedElements = next;
    this.syncSelectedElementState();
    this.updateLayers();
    this.notify('selected', { elements: this.selectedElements, state: this.currentSelectedState });
    this.notify('changed');
    this.notify('layers-tree-changed');
  }

  /** Separa un texto antiguo, guardado como un solo trazado, en una figura por letra. Los huecos siguen dentro de su letra. */
  private releaseOutlinedPath(path: SVGPathElement): boolean {
    const letters = this.letterOutlines(path);
    const parent = path.parentNode;
    if (!letters || letters.length < 2 || !parent) return false;
    const batch = new BatchCommand('Desagrupar');
    const anchor = path.nextSibling;
    const created: SVGPathElement[] = [];
    letters.forEach((data, index) => {
      const letter = path.cloneNode(false) as SVGPathElement;
      letter.setAttribute('id', `${path.id}-${index}`);
      letter.setAttribute('d', data);
      parent.insertBefore(letter, path);
      batch.addSubCommand(new InsertElementCommand(letter, 'Desagrupar'));
      created.push(letter);
    });
    path.remove();
    batch.addSubCommand(new RemoveElementCommand(path, anchor, parent, 'Desagrupar'));
    this.canvas.addCommandToHistory(batch);
    this.selectOnly(created, true);
    return true;
  }

  private letterOutlines(path: SVGPathElement): string[] | null {
    const parts = splitSubpaths(path.getAttribute('d') || '');
    const host = path.parentNode;
    const svg = path.ownerSVGElement;
    if (!parts || parts.length < 2 || !host || !svg) return null;
    const probes: { data: string; probe: SVGPathElement; area: number; x: number; y: number; width: number; height: number }[] = [];
    try {
      parts.forEach((data) => {
        const probe = path.ownerDocument.createElementNS(SVG_NS, 'path') as SVGPathElement;
        probe.setAttribute('d', data);
        probe.setAttribute('fill', '#000');
        host.insertBefore(probe, path);
        const length = probe.getTotalLength();
        const steps = Math.min(64, Math.max(8, Math.ceil(length / 3)));
        let minX = Infinity;
        let minY = Infinity;
        let maxX = -Infinity;
        let maxY = -Infinity;
        for (let step = 0; step <= steps; step += 1) {
          const point = probe.getPointAtLength(length * step / steps);
          minX = Math.min(minX, point.x);
          minY = Math.min(minY, point.y);
          maxX = Math.max(maxX, point.x);
          maxY = Math.max(maxY, point.y);
        }
        probes.push({
          data,
          probe,
          area: Math.abs((maxX - minX) * (maxY - minY)),
          x: minX,
          y: minY,
          width: maxX - minX,
          height: maxY - minY,
        });
      });
      const parentOf = probes.map((probe, index) => {
        let best = -1;
        let bestArea = Infinity;
        probes.forEach((other, otherIndex) => {
          if (otherIndex === index || other.area <= probe.area || other.area >= bestArea) return;
          const inside = probe.x >= other.x - 1.5
            && probe.y >= other.y - 1.5
            && probe.x + probe.width <= other.x + other.width + 1.5
            && probe.y + probe.height <= other.y + other.height + 1.5;
          if (inside) best = otherIndex;
          if (inside) bestArea = other.area;
        });
        return best;
      });
      const groups = new Map<number, string[]>();
      probes.forEach((probe, index) => {
        let root = index;
        const seen = new Set<number>();
        while (parentOf[root] !== -1 && !seen.has(root)) {
          seen.add(root);
          root = parentOf[root];
        }
        const list = groups.get(root) || [];
        list.push(probe.data);
        groups.set(root, list);
      });
      const letters = [...groups.values()].map((data) => data.join(' '));
      return letters.length > 1 ? letters : null;
    } finally {
      probes.forEach((probe) => probe.probe.remove());
    }
  }

  public bringToFront(): void {
    if (!this.canvas || this.selectedElements.length === 0) return;
    if (typeof this.canvas.moveToTopSelectedElement === 'function') {
      this.canvas.moveToTopSelectedElement();
    }
    this.syncSelectedElementState();
    this.notify('changed');
    this.notify('layers-tree-changed');
  }

  public sendToBack(): void {
    if (!this.canvas || this.selectedElements.length === 0) return;
    if (typeof this.canvas.moveToBottomSelectedElement === 'function') {
      this.canvas.moveToBottomSelectedElement();
    }
    this.syncSelectedElementState();
    this.notify('changed');
    this.notify('layers-tree-changed');
  }

  public moveUp(): void {
    if (!this.canvas || this.selectedElements.length === 0) return;
    if (typeof this.canvas.moveUpDownSelected === 'function') {
      this.canvas.moveUpDownSelected('Up');
    }
    this.syncSelectedElementState();
    this.notify('changed');
    this.notify('layers-tree-changed');
  }

  public moveDown(): void {
    if (!this.canvas || this.selectedElements.length === 0) return;
    if (typeof this.canvas.moveUpDownSelected === 'function') {
      this.canvas.moveUpDownSelected('Down');
    }
    this.syncSelectedElementState();
    this.notify('changed');
    this.notify('layers-tree-changed');
  }

  public deleteSelection(): void {
    if (!this.canvas || this.selectedElements.length === 0) return;
    // Don't delete locked elements
    const deletable = this.selectedElements.filter((el) => !this.isElementLocked(el));
    if (deletable.length === 0) return;

    if (typeof this.canvas.deleteSelectedElements === 'function') {
      this.canvas.deleteSelectedElements();
    }
    this.selectedElements = [];
    this.currentSelectedState = null;
    this.updateLayers();
    this.notify('cleared');
    this.notify('changed');
    this.notify('layers-tree-changed');
  }

  public duplicateSelection(): void {
    if (!this.canvas || this.selectedElements.length === 0) return;
    if (typeof this.canvas.cloneSelectedElements === 'function') {
      this.canvas.cloneSelectedElements(20, 20);
    }
    this.syncSelectedElementState();
    this.updateLayers();
    this.notify('changed');
    this.notify('layers-tree-changed');
  }

  /**
   * Mete la selección dentro de la última forma. El marco sigue en el lienzo
   * y el contenido que sobresale queda oculto. Un solo paso de deshacer.
   */
  public powerClip(): boolean {
    if (!this.canvas) return false;
    const selected = this.liveSelection();
    if (selected.length < 2) return false;
    const frame = this.pickPowerClipFrame(selected);
    if (!frame || frame.hasAttribute('data-powerclip-frame')) return false;
    const content = selected.filter((el) => {
      if (el === frame || frame.contains(el) || el.contains(frame)) return false;
      if (this.isElementLocked(el) || el.classList?.contains('layer')) return false;
      return !selected.some((other) => other !== el && other !== frame && other.contains(el));
    });
    if (!frame.parentElement || content.length === 0) return false;
    const group = this.commitPowerClip(frame, content);
    if (!group) return false;
    this.selectOnly([frame], true);
    return true;
  }

  /** La forma es el marco. La imagen, o lo que queda delante, es el contenido. */
  private pickPowerClipFrame(selected: Element[]): Element | null {
    const shapes = selected.filter((el) => this.canFramePowerClip(el) && el.localName !== 'image');
    if (shapes.length === 0) return null;
    if (shapes.length === 1) return shapes[0];
    return shapes.slice().sort((a, b) => (
      a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1
    ))[0];
  }

  /** Deja el contenido suelto dentro del marco para moverlo, ampliarlo o reducirlo. */
  public beginPowerClipEdit(group?: SVGGElement | null): boolean {
    if (!this.canvas) return false;
    const found = group || this.liveSelection().map((el) => this.findPowerClipGroup(el)).find((item) => !!item) || null;
    if (!found) return false;
    const kids = [...found.children].filter((el): el is SVGGraphicsElement => el instanceof SVGGraphicsElement);
    if (kids.length === 0) return false;
    const clipId = found.getAttribute('data-powerclip') || '';
    const frame = clipId
      ? (this.getSvgContent()?.querySelector(`[data-powerclip-frame="${clipId}"]`) as Element | null)
      : null;
    this.clipEdit = { group: found, frame };
    this.setTool('select');
    try {
      this.canvas.setContext?.(found);
    } catch (err) {
      console.warn('No se pudo entrar al recorte:', err);
    }
    this.selectOnly(kids, true);
    this.notify('powerclip-edit', true);
    return true;
  }

  public isPowerClipEditing(): boolean {
    return !!this.clipEdit?.group?.isConnected;
  }

  public selectionHasPowerClip(): boolean {
    return this.liveSelection().some((el) => !!this.findPowerClipGroup(el));
  }

  public selectionIsLocked(): boolean {
    const selected = this.liveSelection();
    return selected.length > 0 && selected.every((el) => this.isElementLocked(el));
  }

  public scalePowerClipContent(factor: number): boolean {
    if (!this.clipEdit?.group.isConnected || !this.canvas) return false;
    const batch = new BatchCommand(factor >= 1 ? 'Ampliar' : 'Reducir');
    for (const el of this.clipEdit.group.children) {
      if (!(el instanceof SVGGraphicsElement)) continue;
      const previous = el.getAttribute('transform') ?? '';
      const box = el.getBBox();
      const cx = box.x + box.width / 2;
      const cy = box.y + box.height / 2;
      const next = `translate(${cx} ${cy}) scale(${factor}) translate(${-cx} ${-cy})${previous ? ` ${previous}` : ''}`;
      el.setAttribute('transform', next);
      batch.addSubCommand(new ChangeElementCommand(el, { transform: previous }, 'Escala'));
    }
    if (batch.isEmpty()) return false;
    this.canvas.addCommandToHistory(batch);
    this.canvas.call?.('changed', [...this.clipEdit.group.children]);
    this.notify('changed');
    return true;
  }

  public centerPowerClipContent(): boolean {
    if (!this.clipEdit?.group.isConnected || !this.clipEdit.frame || !this.canvas) return false;
    const svg = this.getSvgContent();
    const ctm = svg?.getScreenCTM();
    const frame = this.clipEdit.frame as SVGGraphicsElement;
    if (!svg || !ctm) return false;
    const frameBox = frame.getBoundingClientRect();
    const targetX = frameBox.left + frameBox.width / 2;
    const targetY = frameBox.top + frameBox.height / 2;
    const inv = ctm.inverse();
    const toUser = (x: number, y: number) => {
      const point = svg.createSVGPoint();
      point.x = x;
      point.y = y;
      return point.matrixTransform(inv);
    };
    const origin = toUser(0, 0);
    const batch = new BatchCommand('Centrar');
    for (const el of this.clipEdit.group.children) {
      if (!(el instanceof SVGGraphicsElement)) continue;
      const box = el.getBoundingClientRect();
      const shifted = toUser(targetX - (box.left + box.width / 2), targetY - (box.top + box.height / 2));
      const dx = shifted.x - origin.x;
      const dy = shifted.y - origin.y;
      const previous = el.getAttribute('transform') ?? '';
      el.setAttribute('transform', `translate(${dx} ${dy})${previous ? ` ${previous}` : ''}`);
      batch.addSubCommand(new ChangeElementCommand(el, { transform: previous }, 'Centrar'));
    }
    if (batch.isEmpty()) return false;
    this.canvas.addCommandToHistory(batch);
    this.notify('changed');
    return true;
  }

  /** Cierra la edición. El recorte se queda con el tamaño y el lugar elegidos. */
  public applyPowerClipEdit(): boolean {
    if (!this.clipEdit) return false;
    const frame = this.clipEdit.frame;
    this.clipEdit = null;
    try {
      this.canvas?.leaveContext?.();
    } catch (err) {
      console.warn('No se pudo salir del recorte:', err);
    }
    if (frame?.isConnected) this.selectOnly([frame], true);
    this.notify('powerclip-edit', false);
    return true;
  }

  private clipEdit: { group: SVGGElement; frame: Element | null } | null = null;

  private commitPowerClip(
    frame: Element,
    content: Element[],
    extra: InstanceType<typeof InsertElementCommand>[] = [],
  ): SVGGElement | null {
    if (!this.canvas || !frame.parentElement || content.length === 0) return null;
    const parent = frame.parentElement;
    const svg = this.canvas.getSvgContent() as SVGSVGElement;
    const doc = svg.ownerDocument;
    const clipId = `powerclip-${Date.now()}`;
    const clip = doc.createElementNS(SVG_NS, 'clipPath');
    clip.setAttribute('id', clipId);
    clip.setAttribute('clipPathUnits', 'userSpaceOnUse');
    clip.appendChild(this.cloneClipShape(frame));

    const group = doc.createElementNS(SVG_NS, 'g') as SVGGElement;
    group.setAttribute('id', `powerclip-content-${clipId}`);
    group.setAttribute('clip-path', `url(#${clipId})`);
    group.setAttribute('data-powerclip', clipId);

    const moves = content.map((el) => ({
      el,
      oldNext: el.nextSibling,
      oldParent: el.parentNode,
    }));
    const previousFill = frame.getAttribute('fill');
    const previousStyle = frame.getAttribute('style');

    this.ensureDefs(svg).appendChild(clip);
    parent.insertBefore(group, frame);
    for (const move of moves) group.appendChild(move.el);
    const fitted = this.fitImagesToFrame(frame, content);
    frame.setAttribute('data-powerclip-fill', previousFill ?? '');
    frame.setAttribute('data-powerclip-frame', clipId);
    frame.setAttribute('fill', 'none');
    if (previousStyle && /(?:^|;)\s*fill\s*:/i.test(previousStyle)) {
      const nextStyle = previousStyle.split(';').map((part) => part.trim()).filter((part) => part && !/^fill\s*:/i.test(part)).join('; ');
      if (nextStyle) frame.setAttribute('style', nextStyle);
      else frame.removeAttribute('style');
    }

    const batch = new BatchCommand('Meter en la forma');
    extra.forEach((command) => batch.addSubCommand(command));
    batch.addSubCommand(new InsertElementCommand(clip, 'Recorte'));
    batch.addSubCommand(new InsertElementCommand(group, 'Contenido recortado'));
    for (const move of moves) {
      if (!move.oldParent) continue;
      batch.addSubCommand(new MoveElementCommand(move.el, move.oldNext, move.oldParent, 'Meter en la forma'));
    }
    batch.addSubCommand(new ChangeElementCommand(frame, {
      fill: previousFill ?? '',
      style: previousStyle ?? '',
      'data-powerclip-fill': '',
      'data-powerclip-frame': '',
    }, 'Marco'));
    fitted.forEach((command) => batch.addSubCommand(command));
    this.canvas.addCommandToHistory(batch);
    this.canvas.call?.('changed', [group, frame, ...content]);
    this.updateLayers();
    this.notify('changed');
    this.notify('layers-tree-changed');
    return group;
  }

  /** La imagen cubre la forma. Lo que sobra lo esconde el recorte. */
  private fitImagesToFrame(frame: Element, content: Element[]): InstanceType<typeof ChangeElementCommand>[] {
    const box = this.frameBox(frame, 100, 100);
    if (box.w < 2 || box.h < 2) return [];
    const commands: InstanceType<typeof ChangeElementCommand>[] = [];
    for (const el of content) {
      if (el.localName !== 'image') continue;
      const previous = {
        x: el.getAttribute('x') ?? '',
        y: el.getAttribute('y') ?? '',
        width: el.getAttribute('width') ?? '',
        height: el.getAttribute('height') ?? '',
        preserveAspectRatio: el.getAttribute('preserveAspectRatio') ?? '',
        transform: el.getAttribute('transform') ?? '',
      };
      el.setAttribute('x', String(Math.round(box.x * 100) / 100));
      el.setAttribute('y', String(Math.round(box.y * 100) / 100));
      el.setAttribute('width', String(Math.round(box.w * 100) / 100));
      el.setAttribute('height', String(Math.round(box.h * 100) / 100));
      el.setAttribute('preserveAspectRatio', 'xMidYMid slice');
      if (previous.transform) el.removeAttribute('transform');
      commands.push(new ChangeElementCommand(el, previous, 'Ajustar imagen'));
    }
    return commands;
  }

  /** Saca el contenido del recorte y devuelve el relleno del marco. Un solo deshacer. */
  public releasePowerClip(): boolean {
    if (!this.canvas) return false;
    const groups = new Set<SVGGElement>();
    for (const el of this.liveSelection()) {
      const group = this.findPowerClipGroup(el);
      if (group) groups.add(group);
    }
    if (groups.size === 0) return false;

    const batch = new BatchCommand('Sacar de la forma');
    const released: Element[] = [];
    for (const group of groups) {
      released.push(...this.releaseOnePowerClip(group, batch));
    }
    if (batch.isEmpty()) return false;
    this.canvas.addCommandToHistory(batch);
    this.selectOnly(released, true);
    this.canvas.call?.('changed', released);
    this.updateLayers();
    this.notify('changed');
    this.notify('layers-tree-changed');
    return true;
  }

  /** Sombra suave. El filtro vive en defs y un deshacer lo quita. */
  public applyDropShadow(): boolean {
    if (!this.canvas) return false;
    const targets = this.effectSelection();
    if (targets.length === 0) return false;
    const svg = this.canvas.getSvgContent() as SVGSVGElement;
    const doc = svg.ownerDocument;
    const batch = new BatchCommand('Sombra');
    const touched: Element[] = [];
    for (const el of targets) {
      const previous = el.getAttribute('filter');
      const filter = doc.createElementNS(SVG_NS, 'filter');
      filter.setAttribute('id', this.nextEffectId('sombra'));
      const span = this.effectSpan(el);
      const blur = Math.max(3, Math.min(span.w, span.h) * 0.05);
      const dx = Math.max(6, span.w * 0.06);
      const dy = Math.max(8, span.h * 0.09);
      filter.setAttribute('data-base-dx', String(Math.round(dx * 10) / 10));
      filter.setAttribute('data-base-dy', String(Math.round(dy * 10) / 10));
      filter.setAttribute('data-base-blur', String(Math.round(blur * 10) / 10));
      filter.setAttribute('filterUnits', 'objectBoundingBox');
      filter.setAttribute('primitiveUnits', 'userSpaceOnUse');
      filter.setAttribute('x', '-0.7');
      filter.setAttribute('y', '-0.7');
      filter.setAttribute('width', '2.4');
      filter.setAttribute('height', '2.4');
      this.appendShadowFilter(filter, doc, dx, dy, blur);
      this.ensureDefs(svg).appendChild(filter);
      el.setAttribute('filter', `url(#${filter.id})`);
      batch.addSubCommand(new InsertElementCommand(filter, 'Sombra'));
      batch.addSubCommand(new ChangeElementCommand(el, { filter: previous ?? '' }, 'Sombra'));
      touched.push(el, filter);
    }
    return this.finishEffect(batch, touched);
  }

  /** Sombra que oscurece el borde de adentro. */
  public applyInnerShadow(): boolean {
    if (!this.canvas) return false;
    const targets = this.effectSelection();
    if (targets.length === 0) return false;
    const svg = this.canvas.getSvgContent() as SVGSVGElement;
    const doc = svg.ownerDocument;
    const batch = new BatchCommand('Sombra interior');
    const touched: Element[] = [];
    for (const el of targets) {
      const previous = el.getAttribute('filter');
      const filter = doc.createElementNS(SVG_NS, 'filter');
      filter.setAttribute('id', this.nextEffectId('sombra-interior'));
      filter.setAttribute('data-efecto-de', this.ensureEffectSourceId(el, batch));
      filter.setAttribute('x', '-20%');
      filter.setAttribute('y', '-20%');
      filter.setAttribute('width', '140%');
      filter.setAttribute('height', '140%');
      const flood = doc.createElementNS(SVG_NS, 'feFlood');
      flood.setAttribute('flood-color', '#1B2838');
      flood.setAttribute('flood-opacity', '0.65');
      flood.setAttribute('result', 'ink');
      const outside = doc.createElementNS(SVG_NS, 'feComposite');
      outside.setAttribute('in', 'ink');
      outside.setAttribute('in2', 'SourceAlpha');
      outside.setAttribute('operator', 'out');
      outside.setAttribute('result', 'outside');
      const blur = doc.createElementNS(SVG_NS, 'feGaussianBlur');
      blur.setAttribute('in', 'outside');
      blur.setAttribute('stdDeviation', '3');
      blur.setAttribute('result', 'blur');
      const offset = doc.createElementNS(SVG_NS, 'feOffset');
      offset.setAttribute('in', 'blur');
      offset.setAttribute('dx', '2');
      offset.setAttribute('dy', '3');
      offset.setAttribute('result', 'shifted');
      const inside = doc.createElementNS(SVG_NS, 'feComposite');
      inside.setAttribute('in', 'shifted');
      inside.setAttribute('in2', 'SourceAlpha');
      inside.setAttribute('operator', 'in');
      inside.setAttribute('result', 'shadow');
      const merge = doc.createElementNS(SVG_NS, 'feMerge');
      const back = doc.createElementNS(SVG_NS, 'feMergeNode');
      back.setAttribute('in', 'SourceGraphic');
      const front = doc.createElementNS(SVG_NS, 'feMergeNode');
      front.setAttribute('in', 'shadow');
      merge.append(back, front);
      filter.append(flood, outside, blur, offset, inside, merge);
      this.ensureDefs(svg).appendChild(filter);
      el.setAttribute('filter', `url(#${filter.id})`);
      batch.addSubCommand(new InsertElementCommand(filter, 'Sombra interior'));
      batch.addSubCommand(new ChangeElementCommand(el, { filter: previous ?? '' }, 'Sombra interior'));
      touched.push(el, filter);
    }
    return this.finishEffect(batch, touched);
  }

  /** Relleno de malla: el color cambia dentro de la figura, no en una sola dirección. */
  public applyMesh(from = '#FF7A1A', to = '#1B2838'): boolean {
    if (!this.canvas) return false;
    const targets = this.effectSelection().filter((el) => localPathData(el) || el.localName === 'text');
    if (targets.length === 0) return false;
    const svg = this.canvas.getSvgContent() as SVGSVGElement;
    const doc = svg.ownerDocument;
    const batch = new BatchCommand('Malla');
    const touched: Element[] = [];
    for (const el of targets) {
      if (!(el instanceof SVGGraphicsElement)) continue;
      let box: DOMRect;
      try { box = el.getBBox(); } catch { continue; }
      if (box.width < 2 || box.height < 2) continue;
      const png = meshPng(box.width, box.height, 3, 3, meshCorners(3, 3, from, to));
      if (!png) continue;
      const pattern = doc.createElementNS(SVG_NS, 'pattern');
      const id = this.nextEffectId('malla');
      pattern.setAttribute('id', id);
      pattern.setAttribute('patternUnits', 'userSpaceOnUse');
      pattern.setAttribute('x', String(box.x));
      pattern.setAttribute('y', String(box.y));
      pattern.setAttribute('width', String(box.width));
      pattern.setAttribute('height', String(box.height));
      pattern.setAttribute('data-efecto', 'malla');
      pattern.setAttribute('data-efecto-de', this.ensureEffectSourceId(el, batch));
      pattern.setAttribute('data-from', from);
      pattern.setAttribute('data-to', to);
      const image = doc.createElementNS(SVG_NS, 'image');
      image.setAttribute('href', png);
      image.setAttribute('width', String(box.width));
      image.setAttribute('height', String(box.height));
      pattern.appendChild(image);
      this.ensureDefs(svg).appendChild(pattern);
      const previous = {
        fill: el.getAttribute('fill') ?? '',
        'data-malla': el.getAttribute('data-malla') ?? '',
      };
      el.setAttribute('fill', `url(#${id})`);
      el.setAttribute('data-malla', id);
      batch.addSubCommand(new InsertElementCommand(pattern, 'Malla'));
      batch.addSubCommand(new ChangeElementCommand(el, previous, 'Malla'));
      touched.push(el, pattern);
    }
    return touched.length > 0 && this.finishEffect(batch, touched);
  }

  public tuneMesh(from: string, to: string): boolean {
    const svg = this.canvas?.getSvgContent?.() as SVGSVGElement | undefined;
    const el = this.liveSelection().find((item) => item.getAttribute('data-malla'));
    const pattern = el && svg ? svg.getElementById(el.getAttribute('data-malla') || '') : null;
    if (!el || !(el instanceof SVGGraphicsElement) || !pattern) return false;
    let box: DOMRect;
    try { box = el.getBBox(); } catch { return false; }
    const png = meshPng(box.width, box.height, 3, 3, meshCorners(3, 3, from, to));
    const image = pattern.querySelector('image');
    if (!image || !png) return false;
    image.setAttribute('href', png);
    pattern.setAttribute('data-from', from);
    pattern.setAttribute('data-to', to);
    this.notify('changed');
    return true;
  }

  /** La figura pasa de opaca a invisible en una dirección. */
  public applyFountainTransparency(angle = 0): boolean {
    if (!this.canvas) return false;
    const targets = this.effectSelection();
    if (targets.length === 0) return false;
    const svg = this.canvas.getSvgContent() as SVGSVGElement;
    const doc = svg.ownerDocument;
    const batch = new BatchCommand('Transparencia');
    const touched: Element[] = [];
    const vector = fountainVector(angle);
    for (const el of targets) {
      const mask = doc.createElementNS(SVG_NS, 'mask');
      const id = this.nextEffectId('fundido');
      mask.setAttribute('id', id);
      mask.setAttribute('maskContentUnits', 'objectBoundingBox');
      mask.setAttribute('data-efecto', 'fundido');
      mask.setAttribute('data-efecto-de', this.ensureEffectSourceId(el, batch));
      const gradient = doc.createElementNS(SVG_NS, 'linearGradient');
      const gradientId = `${id}-g`;
      gradient.setAttribute('id', gradientId);
      gradient.setAttribute('gradientUnits', 'objectBoundingBox');
      gradient.setAttribute('x1', String(vector.x1));
      gradient.setAttribute('y1', String(vector.y1));
      gradient.setAttribute('x2', String(vector.x2));
      gradient.setAttribute('y2', String(vector.y2));
      const start = doc.createElementNS(SVG_NS, 'stop');
      start.setAttribute('offset', '0');
      start.setAttribute('stop-color', 'white');
      const end = doc.createElementNS(SVG_NS, 'stop');
      end.setAttribute('offset', '1');
      end.setAttribute('stop-color', 'black');
      gradient.append(start, end);
      const rect = doc.createElementNS(SVG_NS, 'rect');
      rect.setAttribute('width', '1');
      rect.setAttribute('height', '1');
      rect.setAttribute('fill', `url(#${gradientId})`);
      mask.append(gradient, rect);
      this.ensureDefs(svg).appendChild(mask);
      const previous = el.getAttribute('mask');
      el.setAttribute('mask', `url(#${id})`);
      batch.addSubCommand(new InsertElementCommand(mask, 'Transparencia'));
      batch.addSubCommand(new ChangeElementCommand(el, { mask: previous ?? '' }, 'Transparencia'));
      touched.push(el, mask);
    }
    return touched.length > 0 && this.finishEffect(batch, touched);
  }

  public tuneFountain(angle: number): boolean {
    const svg = this.canvas?.getSvgContent?.() as SVGSVGElement | undefined;
    const el = this.liveSelection().find((item) => (item.getAttribute('mask') || '').includes('fundido'));
    if (!el || !svg) return false;
    const match = /url\(#([^)]+)\)/.exec(el.getAttribute('mask') || '');
    const mask = match ? svg.getElementById(match[1]) : null;
    const gradient = mask?.querySelector('linearGradient');
    if (!gradient) return false;
    const vector = fountainVector(angle);
    gradient.setAttribute('x1', String(vector.x1));
    gradient.setAttribute('y1', String(vector.y1));
    gradient.setAttribute('x2', String(vector.x2));
    gradient.setAttribute('y2', String(vector.y2));
    this.notify('changed');
    return true;
  }

  public beginDeform(): void {
    this.convertSelectionToPath();
    const el = this.liveSelection().find((item) => item.localName === 'path') as SVGPathElement | undefined;
    this.deformUndo = el ? { el, d: el.getAttribute('d') || '' } : null;
  }

  public previewDeform(clientX: number, clientY: number, dx: number, dy: number): void {
    if (!this.deformUndo) this.beginDeform();
    const item = this.deformUndo;
    if (!item) return;
    const local = this.clientToElement(item.el, clientX, clientY);
    const origin = this.clientToElement(item.el, clientX - dx, clientY - dy);
    if (!local || !origin) return;
    const next = deformPathData(item.d, this.deformMode, local.x, local.y, 42, local.x - origin.x, local.y - origin.y);
    if (next) item.el.setAttribute('d', next);
  }

  public commitDeform(): void {
    const item = this.deformUndo;
    this.deformUndo = null;
    if (!item || !this.canvas) return;
    if ((item.el.getAttribute('d') || '') === item.d) return;
    this.canvas.addCommandToHistory(new ChangeElementCommand(item.el, { d: item.d }, 'Deformar'));
    this.notify('changed');
  }

  public selectInside(points: { x: number; y: number }[]): void {
    const svg = this.getSvgContent();
    if (!svg || points.length < 3) return;
    const inside = (x: number, y: number) => {
      let hit = false;
      for (let i = 0, j = points.length - 1; i < points.length; j = i, i += 1) {
        const pi = points[i];
        const pj = points[j];
        const cross = ((pi.y > y) !== (pj.y > y))
          && (x < ((pj.x - pi.x) * (y - pi.y)) / ((pj.y - pi.y) || 1e-9) + pi.x);
        if (cross) hit = !hit;
      }
      return hit;
    };
    const found = collectGeometryLeaves(svg).filter((el) => {
      const box = el.getBoundingClientRect();
      return box.width > 0 && inside(box.x + box.width / 2, box.y + box.height / 2);
    });
    if (found.length > 0) this.selectOnly(found, true);
  }

  public beginSkew(): void {
    this.skewUndo = this.liveSelection().map((el) => ({ el, transform: el.getAttribute('transform') ?? '' }));
  }

  public previewSkew(skewX: number, skewY: number): void {
    for (const item of this.skewUndo) {
      if (!(item.el instanceof SVGGraphicsElement)) continue;
      let box: DOMRect;
      try { box = item.el.getBBox(); } catch { continue; }
      const cx = box.x + box.width / 2;
      const cy = box.y + box.height / 2;
      const skew = `translate(${cx} ${cy}) skewX(${skewX}) skewY(${skewY}) translate(${-cx} ${-cy})`;
      item.el.setAttribute('transform', item.transform ? `${skew} ${item.transform}` : skew);
    }
  }

  public commitSkew(): void {
    if (!this.canvas || this.skewUndo.length === 0) return;
    const batch = new BatchCommand('Inclinar');
    for (const item of this.skewUndo) {
      batch.addSubCommand(new ChangeElementCommand(item.el, { transform: item.transform }, 'Inclinar'));
    }
    this.canvas.addCommandToHistory(batch);
    this.skewUndo = [];
    this.notify('changed');
  }

  public setArrow(which: 'none' | 'end' | 'start' | 'both'): void {
    if (!this.canvas) return;
    const svg = this.canvas.getSvgContent() as SVGSVGElement;
    const doc = svg.ownerDocument;
    let marker = svg.getElementById('flecha-creativecr');
    if (!marker && which !== 'none') {
      marker = doc.createElementNS(SVG_NS, 'marker');
      marker.setAttribute('id', 'flecha-creativecr');
      marker.setAttribute('viewBox', '0 0 10 10');
      marker.setAttribute('refX', '8');
      marker.setAttribute('refY', '5');
      marker.setAttribute('markerWidth', '7');
      marker.setAttribute('markerHeight', '7');
      marker.setAttribute('orient', 'auto');
      const head = doc.createElementNS(SVG_NS, 'path');
      head.setAttribute('d', 'M 0 0 L 10 5 L 0 10 Z');
      head.setAttribute('fill', '#1B2838');
      marker.appendChild(head);
      this.ensureDefs(svg).appendChild(marker);
      this.canvas.addCommandToHistory(new InsertElementCommand(marker, 'Flecha'));
    }
    const url = which === 'none' ? '' : 'url(#flecha-creativecr)';
    const batch = new BatchCommand('Flecha');
    for (const el of this.liveSelection()) {
      const previous = {
        'marker-start': el.getAttribute('marker-start') ?? '',
        'marker-end': el.getAttribute('marker-end') ?? '',
      };
      if (which === 'start' || which === 'both') el.setAttribute('marker-start', url);
      else el.removeAttribute('marker-start');
      if (which === 'end' || which === 'both') el.setAttribute('marker-end', url);
      else el.removeAttribute('marker-end');
      batch.addSubCommand(new ChangeElementCommand(el, previous, 'Flecha'));
    }
    if (!batch.isEmpty()) this.canvas.addCommandToHistory(batch);
    this.notify('changed');
  }

  public beginAttributeDrop(): void {
    this.attributeTargets = this.liveSelection().filter((el) => el && !el.classList?.contains('layer'));
    this.setTool('attributes');
  }

  public spraySelection(): boolean {
    if (!this.canvas) return false;
    const source = this.liveSelection().find((el) => el.localName === 'path' || localPathData(el as SVGElement)) as SVGGraphicsElement | undefined;
    if (!source) return false;
    const probe = source.ownerDocument.createElementNS(SVG_NS, 'path');
    const d = source.localName === 'path' ? source.getAttribute('d') : localPathData(source as SVGElement);
    if (!d) return false;
    probe.setAttribute('d', d);
    const length = probe.getTotalLength();
    if (length < 8) return false;
    const parent = source.parentElement;
    if (!parent) return false;
    const batch = new BatchCommand('Diseminar');
    const created: Element[] = [];
    const step = Math.max(18, length / 16);
    for (let distance = 0; distance <= length; distance += step) {
      const point = probe.getPointAtLength(distance);
      const dot = source.ownerDocument.createElementNS(SVG_NS, 'circle');
      dot.setAttribute('cx', String(Math.round(point.x * 10) / 10));
      dot.setAttribute('cy', String(Math.round(point.y * 10) / 10));
      dot.setAttribute('r', '5');
      dot.setAttribute('fill', this.activeFill === 'none' ? '#FF7A1A' : this.activeFill);
      dot.setAttribute('stroke', 'none');
      const transform = source.getAttribute('transform');
      if (transform) dot.setAttribute('transform', transform);
      parent.appendChild(dot);
      batch.addSubCommand(new InsertElementCommand(dot, 'Diseminar'));
      created.push(dot);
    }
    if (batch.isEmpty()) return false;
    this.canvas.addCommandToHistory(batch);
    this.selectOnly(created, true);
    this.notify('changed');
    this.notify('layers-tree-changed');
    return true;
  }

  public smartDraw(): boolean {
    return this.replaceWithMappedPath('Dibujo inteligente', (d) => recognizePath(d));
  }

  public applyCalligraphy(): boolean {
    if (!this.canvas) return false;
    const targets = this.effectSelection().filter((el) => localPathData(el));
    if (targets.length === 0) return false;
    const batch = new BatchCommand('Caligráfica');
    const touched: Element[] = [];
    for (const el of targets) {
      const d = localPathData(el);
      const ribbon = d ? calligraphyPath(d, Math.max(8, this.effectSpan(el).h * 0.08)) : null;
      if (ribbon && el.localName === 'path') {
        const previous = {
          d: el.getAttribute('d') || '',
          fill: el.getAttribute('fill') ?? '',
          stroke: el.getAttribute('stroke') ?? '',
        };
        el.setAttribute('d', ribbon);
        el.setAttribute('fill', this.activeFill === 'none' ? '#1B2838' : this.activeFill);
        el.setAttribute('stroke', 'none');
        batch.addSubCommand(new ChangeElementCommand(el, previous, 'Caligráfica'));
        touched.push(el);
        continue;
      }
      const previous = {
        stroke: el.getAttribute('stroke') ?? '',
        'stroke-width': el.getAttribute('stroke-width') ?? '',
        'stroke-linecap': el.getAttribute('stroke-linecap') ?? '',
      };
      el.setAttribute('stroke', this.activeStroke === 'none' ? '#1B2838' : this.activeStroke);
      el.setAttribute('stroke-width', '8');
      el.setAttribute('stroke-linecap', 'round');
      batch.addSubCommand(new ChangeElementCommand(el, previous, 'Caligráfica'));
      touched.push(el);
    }
    if (batch.isEmpty()) return false;
    this.canvas.addCommandToHistory(batch);
    this.notify('changed');
    return touched.length > 0;
  }

  private paintAttributes(source: Element): void {
    if (!this.canvas) return;
    const names = ['fill', 'stroke', 'stroke-width', 'stroke-dasharray', 'opacity', 'filter'] as const;
    const targets = this.attributeTargets.filter((el) => el !== source && el.isConnected);
    const batch = new BatchCommand('Atributos');
    for (const target of targets) {
      const previous: Record<string, string> = {};
      names.forEach((name) => { previous[name] = target.getAttribute(name) ?? ''; });
      names.forEach((name) => {
        const value = source.getAttribute(name);
        if (value) target.setAttribute(name, value);
      });
      batch.addSubCommand(new ChangeElementCommand(target, previous, 'Atributos'));
    }
    if (!batch.isEmpty()) this.canvas.addCommandToHistory(batch);
    const fill = source.getAttribute('fill');
    const stroke = source.getAttribute('stroke');
    if (fill && fill !== 'none') this.activeFill = fill;
    if (stroke && stroke !== 'none') this.activeStroke = stroke;
    this.attributeTargets = [];
    this.setTool('select');
    this.notify('changed');
  }

  /** Copia sólida desplazada, detrás de la forma. */
  public applyBlockShadow(): boolean {
    return this.placeOffsetCopy('Sombra de bloque', 'sombra-bloque', '#0f172a', (el) => {
      const span = this.effectSpan(el);
      return { dx: Math.max(12, span.w * 0.18), dy: Math.max(12, span.h * 0.18) };
    });
  }

  /** Contorno detrás de la forma, del grosor del trazo. */
  public applySilhouette(): boolean {
    if (!this.canvas) return false;
    const targets = this.effectSelection();
    if (targets.length === 0) return false;
    const batch = new BatchCommand('Silueta');
    const touched: Element[] = [];
    for (const el of targets) {
      const parent = el.parentElement;
      if (!parent) continue;
      const sourceId = this.ensureEffectSourceId(el, batch);
      const clone = this.cloneForEffect(el);
      clone.setAttribute('data-efecto', 'silueta');
      clone.setAttribute('data-efecto-de', sourceId);
      const span = this.effectSpan(el);
      const weight = Math.max(12, Math.min(span.w, span.h) * 0.14);
      this.paintEffect(clone, '#111827', '#111827', String(Math.round(weight)));
      parent.insertBefore(clone, el);
      batch.addSubCommand(new InsertElementCommand(clone, 'Silueta'));
      touched.push(clone);
    }
    return this.finishEffect(batch, touched);
  }

  /** Copias escalonadas detrás de la cara. La forma original sigue delante. */
  public applyExtrusion(): boolean {
    if (!this.canvas) return false;
    const targets = this.effectSelection();
    if (targets.length === 0) return false;
    const doc = (this.canvas.getSvgContent() as SVGSVGElement).ownerDocument;
    const batch = new BatchCommand('Extrusión');
    const touched: Element[] = [];
    const steps = 16;
    for (const el of targets) {
      const parent = el.parentElement;
      if (!parent) continue;
      const sourceId = this.ensureEffectSourceId(el, batch);
      const span = this.effectSpan(el);
      const depthX = Math.max(20, span.w * 0.34);
      const depthY = Math.max(16, span.h * 0.28);
      const face = this.readSolidFill(el) || '#334155';
      const group = doc.createElementNS(SVG_NS, 'g');
      group.setAttribute('id', this.nextEffectId('extrusion'));
      group.setAttribute('data-efecto', 'extrusion');
      group.setAttribute('data-efecto-de', sourceId);
      group.setAttribute('data-depth', '1');
      group.setAttribute('data-steps', String(steps));
      group.setAttribute('data-base-x', String(Math.round(depthX * 10) / 10));
      group.setAttribute('data-base-y', String(Math.round(depthY * 10) / 10));
      group.setAttribute('data-dir-x', '1');
      group.setAttribute('data-dir-y', '1');
      group.setAttribute('data-depth-x', String(Math.round(depthX * 10) / 10));
      group.setAttribute('data-depth-y', String(Math.round(depthY * 10) / 10));
      group.setAttribute('data-face', face);
      group.setAttribute('data-side-from', lerpHex(face, '#0f172a', 0.45));
      group.setAttribute('data-side-to', lerpHex(face, '#0f172a', 0.95));
      for (let i = 0; i < steps; i += 1) {
        const clone = this.cloneForEffect(el);
        clone.setAttribute('data-base-transform', clone.getAttribute('transform') || '');
        group.appendChild(clone);
      }
      this.layoutExtrusion(group);
      parent.insertBefore(group, el);
      batch.addSubCommand(new InsertElementCommand(group, 'Extrusión'));
      touched.push(group);
    }
    return this.finishEffect(batch, touched);
  }

  /** Pasos entre la forma de atrás y la de delante. Hacen falta dos objetos. */
  public applyBlend(steps = 7): boolean {
    if (!this.canvas) return false;
    const targets = this.effectSelection();
    if (targets.length < 2) return false;
    const ordered = sortByDocumentOrder(targets);
    const start = ordered[0] as SVGGraphicsElement;
    const end = ordered[ordered.length - 1] as SVGGraphicsElement;
    const parent = end.parentElement;
    if (!parent || start.parentElement !== parent) return false;
    const boxA = this.effectBox(start);
    const boxB = this.effectBox(end);
    if (!boxA || !boxB || boxA.w < 1 || boxA.h < 1) return false;
    const fillA = this.readSolidFill(start);
    const fillB = this.readSolidFill(end);
    const batch = new BatchCommand('Mezclar');
    const sourceId = this.ensureEffectSourceId(start, batch);
    const endId = end.id || this.ensureEffectSourceId(end, batch);
    const doc = start.ownerDocument;
    const count = Math.round(Math.min(16, Math.max(3, steps)));
    const touched: Element[] = [];
    for (let i = 1; i <= count; i += 1) {
      const t = i / (count + 1);
      const tx = boxA.x + (boxB.x - boxA.x) * t;
      const ty = boxA.y + (boxB.y - boxA.y) * t;
      const tw = Math.max(1, boxA.w + (boxB.w - boxA.w) * t);
      const th = Math.max(1, boxA.h + (boxB.h - boxA.h) * t);
      const wrap = doc.createElementNS(SVG_NS, 'g');
      wrap.setAttribute('id', this.nextEffectId('mezcla'));
      wrap.setAttribute('data-efecto', 'mezcla');
      wrap.setAttribute('data-efecto-de', sourceId);
      wrap.setAttribute('data-blend-end', endId);
      wrap.setAttribute(
        'transform',
        `translate(${effectNumber(tx)} ${effectNumber(ty)}) scale(${effectNumber(tw / boxA.w)} ${effectNumber(th / boxA.h)}) translate(${effectNumber(-boxA.x)} ${effectNumber(-boxA.y)})`,
      );
      const clone = this.cloneForEffect(start);
      this.paintEffect(clone, fillA && fillB ? lerpHex(fillA, fillB, t) : (fillA || '#334155'), 'none', '0');
      wrap.appendChild(clone);
      parent.insertBefore(wrap, end);
      batch.addSubCommand(new InsertElementCommand(wrap, 'Mezcla'));
      touched.push(wrap);
    }
    return this.finishEffect(batch, touched);
  }

  /** Pasos concéntricos que siguen el borde. La figura original queda delante. */
  public applyContour(): boolean {
    if (!this.canvas) return false;
    const targets = this.effectSelection().filter((el) => this.contourSource(el));
    if (targets.length === 0) return false;
    const doc = (this.canvas.getSvgContent() as SVGSVGElement).ownerDocument;
    const batch = new BatchCommand('Contorno');
    const touched: Element[] = [];
    for (const el of targets) {
      const source = this.contourSource(el);
      const parent = el.parentElement;
      if (!source || !parent) continue;
      const span = this.effectSpan(el);
      const offset = Math.max(8, Math.min(span.w, span.h) * 0.08);
      const face = this.readSolidFill(el) || '#FF7A1A';
      const group = doc.createElementNS(SVG_NS, 'g');
      group.setAttribute('id', this.nextEffectId('contorno'));
      group.setAttribute('data-efecto', 'contorno');
      group.setAttribute('data-efecto-de', this.ensureEffectSourceId(el, batch));
      group.setAttribute('data-offset', String(Math.round(offset * 10) / 10));
      group.setAttribute('data-steps', '3');
      group.setAttribute('data-dir', '1');
      group.setAttribute('data-face', face);
      group.setAttribute('data-to', '#1B2838');
      group.setAttribute('data-source-d', source.d);
      if (source.transform) group.setAttribute('data-source-transform', source.transform);
      this.layoutContour(group);
      if (group.childElementCount === 0) continue;
      parent.insertBefore(group, el);
      batch.addSubCommand(new InsertElementCommand(group, 'Contorno'));
      touched.push(group);
    }
    return touched.length > 0 && this.finishEffect(batch, touched);
  }

  public focusContour(): boolean {
    if (!this.contourGroup() && !this.applyContour()) return false;
    this.notify('effect-tune', 'contorno');
    return true;
  }

  public tuneContour(offset: number, direction: 1 | -1, color: string): boolean {
    const group = this.contourGroup();
    if (!group) return false;
    group.setAttribute('data-offset', String(Math.max(2, Math.min(80, offset))));
    group.setAttribute('data-dir', direction < 0 ? '-1' : '1');
    if (/^#[0-9a-fA-F]{6}$/.test(color)) group.setAttribute('data-to', color);
    this.layoutContour(group);
    this.canvas?.call?.('changed', [group]);
    this.notify('changed');
    return true;
  }

  public replaceContourSteps(steps: number): boolean {
    const group = this.contourGroup();
    if (!group) return false;
    group.setAttribute('data-steps', String(Math.max(1, Math.min(8, Math.round(steps)))));
    this.layoutContour(group);
    this.canvas?.call?.('changed', [group]);
    this.notify('changed');
    return true;
  }

  public contourTuneState(): { offset: number; steps: number; direction: 1 | -1; color: string } | null {
    const group = this.contourGroup();
    if (!group) return null;
    return {
      offset: Number(group.getAttribute('data-offset')) || 12,
      steps: Number(group.getAttribute('data-steps')) || 3,
      direction: group.getAttribute('data-dir') === '-1' ? -1 : 1,
      color: group.getAttribute('data-to') || '#1B2838',
    };
  }

  private contourGroup(): SVGGElement | null {
    const svg = this.canvas?.getSvgContent?.() as SVGSVGElement | undefined;
    const selected = this.liveSelection();
    if (!svg) return null;
    for (const el of selected) {
      if (el.getAttribute('data-efecto') === 'contorno') return el as SVGGElement;
      if (!el.id) continue;
      const linked = svg.querySelector(`g[data-efecto="contorno"][data-efecto-de="${CSS.escape(el.id)}"]`);
      if (linked) return linked as SVGGElement;
    }
    return null;
  }

  private contourSource(el: Element): { d: string; transform: string } | null {
    if (el.localName === 'g' && el.getAttribute('data-efecto')) return null;
    const parts = el.localName === 'g'
      ? [...el.querySelectorAll('path,rect,circle,ellipse,polygon')].map((node) => localPathData(node as SVGElement)).filter((d): d is string => !!d)
      : [localPathData(el as SVGElement)].filter((d): d is string => !!d);
    if (parts.length === 0) return null;
    return { d: parts.join(' '), transform: el.getAttribute('transform') || '' };
  }

  private layoutContour(group: SVGGElement): void {
    const source = group.getAttribute('data-source-d') || '';
    const transform = group.getAttribute('data-source-transform') || '';
    const offset = Math.max(2, Number(group.getAttribute('data-offset')) || 12);
    const steps = Math.max(1, Math.min(8, Number(group.getAttribute('data-steps')) || 3));
    const direction = group.getAttribute('data-dir') === '-1' ? -1 : 1;
    const face = group.getAttribute('data-face') || '#FF7A1A';
    const to = group.getAttribute('data-to') || '#1B2838';
    [...group.children].forEach((child) => child.remove());
    const doc = group.ownerDocument;
    for (let step = steps; step >= 1; step -= 1) {
      const d = offsetPathData(source, direction * offset * step);
      if (!d) continue;
      const path = doc.createElementNS(SVG_NS, 'path');
      path.setAttribute('d', d);
      if (transform) path.setAttribute('transform', transform);
      path.setAttribute('fill-rule', 'nonzero');
      this.paintEffect(path, lerpHex(face, to, step / (steps + 1)), 'none', '0');
      group.appendChild(path);
    }
  }

  /** Copia reflejada al lado. La original se queda. */
  public reflectSelection(axis: 'horizontal' | 'vertical'): void {
    if (!this.canvas || this.liveSelection().length === 0) return;
    const box = this.getMultiSelectionBBox();
    if (!box) return;
    const dx = axis === 'horizontal' ? box.width : 0;
    const dy = axis === 'vertical' ? box.height : 0;
    this.canvas.cloneSelectedElements?.(dx, dy);
    this.canvas.flipSelectedElements?.(axis === 'horizontal' ? -1 : 1, axis === 'vertical' ? -1 : 1);
    this.syncSelectedElementState();
    this.updateLayers();
    this.notify('changed');
    this.notify('layers-tree-changed');
  }

  /** Aplica la sombra si falta y abre distancia, desenfoque y opacidad. */
  public focusDropShadow(): boolean {
    if (!this.shadowFilter() && !this.applyDropShadow()) return false;
    this.notify('effect-tune', 'sombra');
    return true;
  }

  /** Aplica la extrusión si falta y abre profundidad y pasos. */
  public focusExtrusion(): boolean {
    if (!this.extrusionGroup() && !this.applyExtrusion()) return false;
    this.notify('effect-tune', 'extrusion');
    return true;
  }

  /** Aplica la mezcla si hace falta y abre los pasos. */
  public focusBlend(): boolean {
    if (this.blendGroups().length === 0 && !this.applyBlend()) return false;
    this.notify('effect-tune', 'mezcla');
    return true;
  }

  public tuneShadow(distance: number, blur: number, opacity: number): boolean {
    const filter = this.shadowFilter();
    if (!filter) return false;
    const baseDx = Number(filter.getAttribute('data-base-dx')) || 12;
    const baseDy = Number(filter.getAttribute('data-base-dy')) || 16;
    const baseBlur = Number(filter.getAttribute('data-base-blur')) || 6;
    filter.querySelector('feOffset')?.setAttribute('dx', String(Math.round(baseDx * distance * 10) / 10));
    filter.querySelector('feOffset')?.setAttribute('dy', String(Math.round(baseDy * distance * 10) / 10));
    filter.querySelector('feGaussianBlur')?.setAttribute('stdDeviation', String(Math.max(0.4, Math.round(baseBlur * blur * 10) / 10)));
    filter.querySelector('feFlood')?.setAttribute('flood-opacity', String(Math.min(1, Math.max(0.05, opacity))));
    this.canvas?.call?.('changed', [filter]);
    return true;
  }

  public tuneExtrusionDepth(depth: number): boolean {
    const group = this.extrusionGroup();
    if (!group) return false;
    const amount = Math.min(2.4, Math.max(0.15, depth));
    group.setAttribute('data-depth', String(Math.round(amount * 100) / 100));
    this.layoutExtrusion(group);
    this.canvas?.call?.('changed', [group]);
    return true;
  }

  /** dirX y dirY van de -1.5 a 1.5. 1 es la dirección inicial, abajo a la derecha. */
  public tuneExtrusionDirection(dirX: number, dirY: number): boolean {
    const group = this.extrusionGroup();
    if (!group) return false;
    const clamp = (value: number) => Math.min(1.5, Math.max(-1.5, value));
    group.setAttribute('data-dir-x', String(Math.round(clamp(dirX) * 100) / 100));
    group.setAttribute('data-dir-y', String(Math.round(clamp(dirY) * 100) / 100));
    this.layoutExtrusion(group);
    this.canvas?.call?.('changed', [group]);
    return true;
  }

  public tuneExtrusionColors(from: string, to: string): boolean {
    const group = this.extrusionGroup();
    if (!group) return false;
    if (/^#[0-9a-fA-F]{6}$/.test(from)) group.setAttribute('data-side-from', from);
    if (/^#[0-9a-fA-F]{6}$/.test(to)) group.setAttribute('data-side-to', to);
    this.layoutExtrusion(group);
    this.canvas?.call?.('changed', [group]);
    return true;
  }

  public extrusionTuneState(): { depth: number; steps: number; dirX: number; dirY: number; from: string; to: string } | null {
    const group = this.extrusionGroup();
    if (!group) return null;
    return {
      depth: Number(group.getAttribute('data-depth')) || 1,
      steps: Number(group.getAttribute('data-steps')) || group.children.length || 16,
      dirX: Number(group.getAttribute('data-dir-x') ?? '1'),
      dirY: Number(group.getAttribute('data-dir-y') ?? '1'),
      from: group.getAttribute('data-side-from') || '#334155',
      to: group.getAttribute('data-side-to') || '#0f172a',
    };
  }

  public replaceExtrusionSteps(steps: number): boolean {
    const group = this.extrusionGroup();
    const source = this.effectSource(group);
    if (!group || !source || !this.canvas) return false;
    const count = Math.round(Math.min(24, Math.max(4, steps)));
    const removed = [...group.children].map((el) => ({ el, next: el.nextSibling }));
    removed.forEach((item) => item.el.remove());
    const fresh: Element[] = [];
    for (let i = 0; i < count; i += 1) {
      const clone = this.cloneForEffect(source);
      clone.setAttribute('data-base-transform', clone.getAttribute('transform') || '');
      group.appendChild(clone);
      fresh.push(clone);
    }
    group.setAttribute('data-steps', String(count));
    this.layoutExtrusion(group);
    const batch = new BatchCommand('Pasos de extrusión');
    removed.forEach((item) => batch.addSubCommand(new RemoveElementCommand(item.el, item.next, group, 'Extrusión')));
    fresh.forEach((el) => batch.addSubCommand(new InsertElementCommand(el, 'Extrusión')));
    this.canvas.addCommandToHistory(batch);
    this.canvas.call?.('changed', [group]);
    return true;
  }

  private layoutExtrusion(group: SVGGElement): void {
    const baseX = Number(group.getAttribute('data-base-x')) || Math.abs(Number(group.getAttribute('data-depth-x'))) || 40;
    const baseY = Number(group.getAttribute('data-base-y')) || Math.abs(Number(group.getAttribute('data-depth-y'))) || 28;
    const dirX = Number(group.getAttribute('data-dir-x') ?? '1');
    const dirY = Number(group.getAttribute('data-dir-y') ?? '1');
    const depth = Number(group.getAttribute('data-depth')) || 1;
    const from = group.getAttribute('data-side-from') || '#334155';
    const to = group.getAttribute('data-side-to') || '#0f172a';
    const children = [...group.children];
    const count = children.length || 1;
    group.setAttribute('data-depth-x', String(Math.round(baseX * dirX * 10) / 10));
    group.setAttribute('data-depth-y', String(Math.round(baseY * dirY * 10) / 10));
    children.forEach((clone, index) => {
      const t = (count - index) / count;
      const fullX = Math.round(baseX * dirX * t * 10) / 10;
      const fullY = Math.round(baseY * dirY * t * 10) / 10;
      clone.setAttribute('data-full-x', String(fullX));
      clone.setAttribute('data-full-y', String(fullY));
      const shift = `translate(${Math.round(fullX * depth * 10) / 10} ${Math.round(fullY * depth * 10) / 10})`;
      const base = clone.getAttribute('data-base-transform') || '';
      clone.setAttribute('transform', base ? `${shift} ${base}` : shift);
      this.paintEffect(clone, lerpHex(from, to, t), 'none', '0');
    });
  }

  /** Tres rombos que forman un cubo. Cada cara se pinta después con el relleno. */
  public insertIsometricCube(cx = 640, cy = 420, radius = 72): SVGGElement | null {
    if (!this.canvas) return null;
    const doc = this.canvas.getSvgContent().ownerDocument;
    const dx = radius * Math.sqrt(3) / 2;
    const dy = radius / 2;
    const point = (x: number, y: number) => `${Math.round(x * 10) / 10},${Math.round(y * 10) / 10}`;
    const top = point(cx, cy - radius);
    const upperRight = point(cx + dx, cy - dy);
    const lowerRight = point(cx + dx, cy + dy);
    const bottom = point(cx, cy + radius);
    const lowerLeft = point(cx - dx, cy + dy);
    const upperLeft = point(cx - dx, cy - dy);
    const mid = point(cx, cy);
    const faces: { name: string; fill: string; points: string }[] = [
      { name: 'techo', fill: '#FFE0B8', points: `${top} ${upperRight} ${mid} ${upperLeft}` },
      { name: 'izquierda', fill: '#FF8A3D', points: `${upperLeft} ${mid} ${bottom} ${lowerLeft}` },
      { name: 'derecha', fill: '#C2410C', points: `${mid} ${upperRight} ${lowerRight} ${bottom}` },
    ];
    const group = doc.createElementNS(SVG_NS, 'g');
    group.setAttribute('id', `cubo-${Date.now()}`);
    group.setAttribute('data-shape', 'cubo-iso');
    for (const face of faces) {
      const poly = doc.createElementNS(SVG_NS, 'polygon');
      poly.setAttribute('id', this.nextEffectId('cara'));
      poly.setAttribute('data-cubo-cara', face.name);
      poly.setAttribute('points', face.points);
      poly.setAttribute('fill', face.fill);
      poly.setAttribute('stroke', 'none');
      group.appendChild(poly);
    }
    const layer = this.canvas.getCurrentDrawing().getCurrentLayer();
    layer.appendChild(group);
    this.canvas.addCommandToHistory(new InsertElementCommand(group, 'Cubo'));
    this.selectedElements = [group];
    this.canvas.selectOnly([group], true);
    this.canvas.call('changed', [group]);
    this.syncSelectedElementState();
    this.updateLayers();
    this.notify('selected', { elements: this.selectedElements, state: this.currentSelectedState });
    this.notify('changed');
    this.notify('layers-tree-changed');
    return group;
  }

  public insertSpiral(cx = 640, cy = 420, radius = 90, turns = 3): SVGElement | null {
    if (!this.canvas) return null;
    const doc = this.canvas.getSvgContent().ownerDocument;
    const path = doc.createElementNS(SVG_NS, 'path');
    path.setAttribute('id', `espiral-${Date.now()}`);
    path.setAttribute('d', spiralPath(cx, cy, radius, turns));
    path.setAttribute('fill', 'none');
    path.setAttribute('stroke', this.activeStroke === 'none' ? '#1B2838' : this.activeStroke);
    path.setAttribute('stroke-width', '3');
    path.setAttribute('stroke-linecap', 'round');
    path.setAttribute('stroke-linejoin', 'round');
    const layer = this.canvas.getCurrentDrawing().getCurrentLayer();
    layer.appendChild(path);
    this.canvas.addCommandToHistory(new InsertElementCommand(path, 'Espiral'));
    this.selectedElements = [path];
    this.canvas.selectOnly([path], true);
    this.canvas.call('changed', [path]);
    this.syncSelectedElementState();
    this.updateLayers();
    this.notify('selected', { elements: this.selectedElements, state: this.currentSelectedState });
    this.notify('changed');
    this.notify('layers-tree-changed');
    return path;
  }

  public cubeRepeatPitch(): { stepX: number; stepY: number; rowShift: number } | null {
    const cube = this.liveSelection().find((el) => el.getAttribute('data-shape') === 'cubo-iso');
    if (!cube || !(cube instanceof SVGGraphicsElement)) return null;
    const box = cube.getBBox();
    if (box.width < 1 || box.height < 1) return null;
    return {
      stepX: Math.round(box.width * 10) / 10,
      stepY: Math.round(box.height * 0.75 * 10) / 10,
      rowShift: Math.round(box.width / 2 * 10) / 10,
    };
  }

  /** Copia la selección en una trama. La fila impar se desplaza. Un solo deshacer. */
  public repeatSelection(columns: number, rows: number, stepX: number, stepY: number, rowShift: number): boolean {
    if (!this.canvas) return false;
    const cols = Math.round(Math.min(12, Math.max(1, columns)));
    const rowCount = Math.round(Math.min(12, Math.max(1, rows)));
    if (cols * rowCount <= 1) return false;
    if (!Number.isFinite(stepX) || !Number.isFinite(stepY) || !Number.isFinite(rowShift)) return false;
    const selected = this.liveSelection().filter((el) => el && !el.classList?.contains('layer') && !this.isElementLocked(el));
    if (selected.length === 0) return false;
    const batch = new BatchCommand('Repetir');
    const touched: Element[] = [];
    for (const el of selected) {
      const parent = el.parentElement;
      if (!parent) continue;
      for (let row = 0; row < rowCount; row += 1) {
        for (let col = 0; col < cols; col += 1) {
          if (row === 0 && col === 0) continue;
          const clone = this.cloneForEffect(el);
          this.prependTranslate(clone, col * stepX + (row % 2) * rowShift, row * stepY);
          parent.insertBefore(clone, el.nextSibling);
          batch.addSubCommand(new InsertElementCommand(clone, 'Repetir'));
          touched.push(clone);
        }
      }
    }
    return this.finishEffect(batch, touched);
  }

  public replaceBlendSteps(steps: number): boolean {
    const groups = this.blendGroups();
    const first = groups[0];
    const svg = this.getSvgContent();
    if (!first || !svg || !this.canvas) return false;
    const start = svg.getElementById(first.getAttribute('data-efecto-de') || '');
    const end = svg.getElementById(first.getAttribute('data-blend-end') || '');
    if (!start || !end) return false;
    const batch = new BatchCommand('Pasos de mezcla');
    groups.forEach((group) => {
      const next = group.nextSibling;
      const parent = group.parentNode;
      if (!parent) return;
      group.remove();
      batch.addSubCommand(new RemoveElementCommand(group, next, parent, 'Mezcla'));
    });
    this.canvas.addCommandToHistory(batch);
    this.selectOnly([start, end], true);
    return this.applyBlend(steps);
  }

  public beginEffectGesture(): void {
    const group = this.extrusionGroup();
    const nodes: Element[] = [...this.shadowPrimitives(), ...((group?.children) || [])];
    if (group) nodes.push(group);
    this.effectGesture = nodes.map((el) => ({
      el,
      attrs: {
        dx: el.getAttribute('dx') ?? '',
        dy: el.getAttribute('dy') ?? '',
        stdDeviation: el.getAttribute('stdDeviation') ?? '',
        'flood-opacity': el.getAttribute('flood-opacity') ?? '',
        transform: el.getAttribute('transform') ?? '',
        fill: el.getAttribute('fill') ?? '',
        'data-full-x': el.getAttribute('data-full-x') ?? '',
        'data-full-y': el.getAttribute('data-full-y') ?? '',
        'data-dir-x': el.getAttribute('data-dir-x') ?? '',
        'data-dir-y': el.getAttribute('data-dir-y') ?? '',
        'data-depth-x': el.getAttribute('data-depth-x') ?? '',
        'data-depth-y': el.getAttribute('data-depth-y') ?? '',
        'data-side-from': el.getAttribute('data-side-from') ?? '',
        'data-side-to': el.getAttribute('data-side-to') ?? '',
        'data-depth': el.getAttribute('data-depth') ?? '',
      },
    }));
  }

  public commitEffectGesture(): void {
    if (!this.canvas || !this.effectGesture || this.effectGesture.length === 0) {
      this.effectGesture = null;
      return;
    }
    const batch = new BatchCommand('Ajustar efecto');
    this.effectGesture.forEach((item) => {
      if (!item.el.isConnected) return;
      batch.addSubCommand(new ChangeElementCommand(item.el, item.attrs, 'Ajustar efecto'));
    });
    this.effectGesture = null;
    if (batch.isEmpty()) return;
    this.canvas.addCommandToHistory(batch);
  }

  private effectGesture: { el: Element; attrs: Record<string, string> }[] | null = null;

  private shadowFilter(): SVGFilterElement | null {
    const svg = this.getSvgContent();
    if (!svg) return null;
    for (const el of this.liveSelection()) {
      const match = /url\(#([^)]+)\)/.exec(el.getAttribute('filter') || '');
      const filter = match ? svg.getElementById(match[1]) : null;
      if (filter?.localName === 'filter' && filter.id.startsWith('sombra-')) return filter as SVGFilterElement;
    }
    return null;
  }

  private shadowPrimitives(): Element[] {
    const filter = this.shadowFilter();
    if (!filter) return [];
    return [...filter.querySelectorAll('feOffset, feGaussianBlur, feFlood')];
  }

  private extrusionGroup(): SVGGElement | null {
    const svg = this.getSvgContent();
    if (!svg) return null;
    for (const el of this.liveSelection()) {
      if (el.localName === 'g' && el.getAttribute('data-efecto') === 'extrusion') return el as SVGGElement;
      if (!el.id) continue;
      const found = svg.querySelector(`g[data-efecto="extrusion"][data-efecto-de="${CSS.escape(el.id)}"]`);
      if (found) return found as SVGGElement;
    }
    return null;
  }

  private effectSource(group: Element | null): Element | null {
    const id = group?.getAttribute('data-efecto-de');
    if (!id) return null;
    return this.getSvgContent()?.getElementById(id) || null;
  }

  private blendGroups(): SVGGElement[] {
    const svg = this.getSvgContent();
    if (!svg) return [];
    for (const el of this.liveSelection()) {
      const sourceId = el.getAttribute('data-efecto') === 'mezcla' ? el.getAttribute('data-efecto-de') : el.id;
      if (!sourceId) continue;
      const bySource = [...svg.querySelectorAll(`g[data-efecto="mezcla"][data-efecto-de="${CSS.escape(sourceId)}"]`)];
      if (bySource.length > 0) return bySource as SVGGElement[];
      const byEnd = [...svg.querySelectorAll(`g[data-efecto="mezcla"][data-blend-end="${CSS.escape(sourceId)}"]`)];
      if (byEnd.length > 0) return byEnd as SVGGElement[];
    }
    return [];
  }

  /** Deforma el contorno. La forma pasa a ser un path y un deshacer la devuelve. */
  public applyDistortion(): boolean {
    return this.replaceWithMappedPath('Distorsión', distortPathData);
  }

  /** Envuelve la forma en un trapecio. Un deshacer recupera la forma anterior. */
  public applyEnvelope(): boolean {
    return this.replaceWithMappedPath('Envoltura', envelopePathData);
  }

  /** Quita sombra, bloque, silueta, extrusión y mezcla de lo seleccionado. */
  public clearEffects(): boolean {
    if (!this.canvas) return false;
    const svg = this.canvas.getSvgContent() as SVGSVGElement | undefined;
    const targets = this.liveSelection().filter((el) => el && !el.classList?.contains('layer'));
    if (!svg || targets.length === 0) return false;
    const batch = new BatchCommand('Quitar efectos');
    for (const el of targets) {
      if (el.id) {
        const extras = [...svg.querySelectorAll(`[data-efecto-de="${CSS.escape(el.id)}"]`)];
        for (const extra of extras) {
          const next = extra.nextSibling;
          const parent = extra.parentNode;
          if (!parent) continue;
          extra.remove();
          batch.addSubCommand(new RemoveElementCommand(extra, next, parent, 'Quitar efectos'));
        }
      }
      const filterValue = el.getAttribute('filter') || '';
      const match = /url\(#([^)]+)\)/.exec(filterValue);
      if (!match) continue;
      const filter = svg.getElementById(match[1]);
      if (!filter || !filter.id.startsWith('sombra-')) continue;
      const next = filter.nextSibling;
      const parent = filter.parentNode;
      if (!parent) continue;
      filter.remove();
      el.removeAttribute('filter');
      batch.addSubCommand(new RemoveElementCommand(filter, next, parent, 'Quitar sombra'));
      batch.addSubCommand(new ChangeElementCommand(el, { filter: filterValue }, 'Quitar sombra'));
    }
    return this.finishEffect(batch, targets);
  }

  private effectSerial = 0;

  private nextEffectId(prefix: string): string {
    this.effectSerial += 1;
    return `${prefix}-${Date.now()}-${this.effectSerial}`;
  }

  private effectSelection(): SVGGraphicsElement[] {
    return this.liveSelection().filter((el): el is SVGGraphicsElement => {
      if (!el || el.classList?.contains('layer') || this.isElementLocked(el)) return false;
      if (el.hasAttribute('data-efecto')) return false;
      return ['rect', 'circle', 'ellipse', 'path', 'polygon', 'polyline', 'line', 'text', 'image', 'use', 'g'].includes(el.localName);
    });
  }

  private placeOffsetCopy(
    label: string,
    kind: string,
    fill: string,
    offset: (el: SVGGraphicsElement) => { dx: number; dy: number },
  ): boolean {
    if (!this.canvas) return false;
    const targets = this.effectSelection();
    if (targets.length === 0) return false;
    const batch = new BatchCommand(label);
    const touched: Element[] = [];
    for (const el of targets) {
      const parent = el.parentElement;
      if (!parent) continue;
      const sourceId = this.ensureEffectSourceId(el, batch);
      const clone = this.cloneForEffect(el);
      clone.setAttribute('data-efecto', kind);
      clone.setAttribute('data-efecto-de', sourceId);
      const shift = offset(el);
      this.paintEffect(clone, fill, 'none', '0');
      this.prependTranslate(clone, shift.dx, shift.dy);
      parent.insertBefore(clone, el);
      batch.addSubCommand(new InsertElementCommand(clone, label));
      touched.push(clone);
    }
    return this.finishEffect(batch, touched);
  }

  private replaceWithMappedPath(label: string, map: (d: string) => string | null): boolean {
    if (!this.canvas) return false;
    const targets = this.effectSelection().filter((el) => localPathData(el));
    if (targets.length === 0) return false;
    const batch = new BatchCommand(label);
    const created: Element[] = [];
    for (const el of targets) {
      const parent = el.parentElement;
      if (!parent) continue;
      const local = localPathData(el);
      const baked = local ? transformPathData(local, matrixToAncestor(el, parent)) : null;
      const mapped = baked ? map(baked) : null;
      if (!mapped) continue;
      const path = el.ownerDocument.createElementNS(SVG_NS, 'path');
      path.setAttribute('d', mapped);
      if (el.id) path.setAttribute('id', el.id);
      for (const name of BOOLEAN_PRESENTATION_ATTRIBUTES) {
        const value = el.getAttribute(name);
        if (value != null && value !== '') path.setAttribute(name, value);
      }
      const next = el.nextSibling;
      parent.insertBefore(path, el);
      el.remove();
      batch.addSubCommand(new InsertElementCommand(path, label));
      batch.addSubCommand(new RemoveElementCommand(el, next, parent, label));
      created.push(path);
    }
    if (created.length === 0) return false;
    this.selectOnly(created, true);
    return this.finishEffect(batch, created);
  }

  private ensureEffectSourceId(el: Element, batch: InstanceType<typeof BatchCommand>): string {
    if (el.id) return el.id;
    const id = this.nextEffectId('forma');
    el.setAttribute('id', id);
    batch.addSubCommand(new ChangeElementCommand(el, { id: '' }, 'Identificador'));
    return id;
  }

  private cloneForEffect(source: Element): SVGElement {
    const clone = source.cloneNode(true) as SVGElement;
    const strip = (node: Element) => {
      node.removeAttribute('id');
      node.removeAttribute('filter');
      node.removeAttribute('data-efecto');
      node.removeAttribute('data-efecto-de');
      for (const child of [...node.children]) {
        if (child.nodeType === 1) strip(child);
      }
    };
    strip(clone);
    clone.setAttribute('id', this.nextEffectId('copia'));
    return clone;
  }

  private paintEffect(el: Element, fill: string, stroke: string, strokeWidth: string): void {
    el.setAttribute('fill', fill);
    el.setAttribute('stroke', stroke);
    el.setAttribute('stroke-width', strokeWidth);
    const style = el.getAttribute('style');
    if (!style) return;
    const next = style
      .split(';')
      .map((part) => part.trim())
      .filter((part) => part && !/^(fill|stroke|stroke-width)\s*:/.test(part))
      .join('; ');
    if (next) el.setAttribute('style', next);
    else el.removeAttribute('style');
  }

  private prependTranslate(el: Element, dx: number, dy: number): void {
    const existing = el.getAttribute('transform');
    el.setAttribute('transform', existing ? `translate(${dx} ${dy}) ${existing}` : `translate(${dx} ${dy})`);
  }

  private effectSpan(el: SVGGraphicsElement): { w: number; h: number } {
    try {
      const box = el.getBBox();
      if (box.width > 1 && box.height > 1) return { w: box.width, h: box.height };
    } catch {
      /* La forma todavía no tiene caja. */
    }
    return { w: 80, h: 80 };
  }

  private appendShadowFilter(filter: Element, doc: Document, dx: number, dy: number, deviation: number): void {
    const blur = doc.createElementNS(SVG_NS, 'feGaussianBlur');
    blur.setAttribute('in', 'SourceAlpha');
    blur.setAttribute('stdDeviation', String(Math.round(deviation * 10) / 10));
    blur.setAttribute('result', 'blur');
    const offset = doc.createElementNS(SVG_NS, 'feOffset');
    offset.setAttribute('in', 'blur');
    offset.setAttribute('dx', String(Math.round(dx * 10) / 10));
    offset.setAttribute('dy', String(Math.round(dy * 10) / 10));
    offset.setAttribute('result', 'offset');
    const flood = doc.createElementNS(SVG_NS, 'feFlood');
    flood.setAttribute('flood-color', '#0f172a');
    flood.setAttribute('flood-opacity', '0.75');
    flood.setAttribute('result', 'color');
    const composite = doc.createElementNS(SVG_NS, 'feComposite');
    composite.setAttribute('in', 'color');
    composite.setAttribute('in2', 'offset');
    composite.setAttribute('operator', 'in');
    composite.setAttribute('result', 'shadow');
    const merge = doc.createElementNS(SVG_NS, 'feMerge');
    const back = doc.createElementNS(SVG_NS, 'feMergeNode');
    back.setAttribute('in', 'shadow');
    const front = doc.createElementNS(SVG_NS, 'feMergeNode');
    front.setAttribute('in', 'SourceGraphic');
    merge.append(back, front);
    filter.append(blur, offset, flood, composite, merge);
  }

  private effectBox(el: SVGGraphicsElement): { x: number; y: number; w: number; h: number } | null {
    const svg = el.ownerSVGElement;
    const parent = el.parentElement as SVGGraphicsElement | null;
    const ctm = el.getScreenCTM();
    const parentCtm = parent?.getScreenCTM?.();
    if (!svg || !parent || !ctm || !parentCtm) return null;
    let box: DOMRect;
    try {
      box = el.getBBox();
    } catch {
      return null;
    }
    if (!(box.width > 0) || !(box.height > 0)) return null;
    const toParent = parentCtm.inverse().multiply(ctm);
    const corners = [
      [box.x, box.y],
      [box.x + box.width, box.y],
      [box.x, box.y + box.height],
      [box.x + box.width, box.y + box.height],
    ].map(([x, y]) => {
      const point = svg.createSVGPoint();
      point.x = x;
      point.y = y;
      return point.matrixTransform(toParent);
    });
    const xs = corners.map((point) => point.x);
    const ys = corners.map((point) => point.y);
    const minX = Math.min(...xs);
    const minY = Math.min(...ys);
    return { x: minX, y: minY, w: Math.max(...xs) - minX, h: Math.max(...ys) - minY };
  }

  private readSolidFill(el: Element): string | null {
    const raw = (el.getAttribute('fill') || '').trim();
    if (/^#[0-9a-fA-F]{3}$/.test(raw) || /^#[0-9a-fA-F]{6}$/.test(raw)) return raw;
    return null;
  }

  private finishEffect(batch: InstanceType<typeof BatchCommand>, touched: Element[]): boolean {
    if (!this.canvas || batch.isEmpty()) return false;
    this.canvas.addCommandToHistory(batch);
    this.canvas.call?.('changed', touched);
    this.updateLayers();
    this.notify('changed');
    this.notify('layers-tree-changed');
    return true;
  }

  private canSmartFill(el: SVGGraphicsElement): boolean {
    let cursor: Element | null = el;
    while (cursor) {
      const tag = cursor.localName;
      if (tag === 'defs' || tag === 'clipPath' || tag === 'mask') return false;
      if (cursor.getAttribute('display') === 'none' || cursor.getAttribute('visibility') === 'hidden') return false;
      cursor = cursor.parentElement;
    }
    if (this.isElementLocked(el)) return false;
    return typeof (el as SVGGeometryElement).isPointInFill === 'function';
  }

  private shapeContainsClientPoint(el: SVGGraphicsElement, clientX: number, clientY: number): boolean {
    const svg = el.ownerSVGElement;
    const ctm = el.getScreenCTM();
    if (!svg || !ctm) return false;
    const point = svg.createSVGPoint();
    point.x = clientX;
    point.y = clientY;
    try {
      return (el as SVGGeometryElement).isPointInFill(point.matrixTransform(ctm.inverse()));
    } catch {
      return false;
    }
  }

  private liveSelection(): Element[] {
    const live = (this.canvas?.getSelectedElements?.() || this.selectedElements || []).filter(Boolean);
    return live.filter((el: Element) => el && el.nodeType === 1);
  }

  private canFramePowerClip(el: Element): boolean {
    if (!el || el.classList?.contains('layer') || this.isElementLocked(el)) return false;
    return ['rect', 'circle', 'ellipse', 'path', 'polygon', 'polyline', 'text', 'image', 'use', 'g'].includes(el.localName);
  }

  private ensureDefs(svg: SVGSVGElement): SVGDefsElement {
    const existing = svg.querySelector(':scope > defs');
    if (existing) return existing as SVGDefsElement;
    const defs = svg.ownerDocument.createElementNS(SVG_NS, 'defs') as SVGDefsElement;
    svg.insertBefore(defs, svg.firstChild);
    return defs;
  }

  private cloneClipShape(source: Element): SVGElement {
    const clone = source.cloneNode(true) as SVGElement;
    const strip = (node: Element) => {
      node.removeAttribute('id');
      node.removeAttribute('clip-path');
      node.removeAttribute('filter');
      node.removeAttribute('data-powerclip');
      node.removeAttribute('data-powerclip-frame');
      node.removeAttribute('data-powerclip-fill');
      for (const child of [...node.children]) {
        if (child.nodeType === 1) strip(child);
      }
    };
    strip(clone);
    if (!clone.getAttribute('fill') || clone.getAttribute('fill') === 'none') {
      clone.setAttribute('fill', '#000000');
    }
    return clone;
  }

  private findPowerClipGroup(el: Element): SVGGElement | null {
    const svg = this.canvas?.getSvgContent?.() as SVGSVGElement | null;
    if (!svg) return null;
    let current: Element | null = el;
    while (current && current !== svg) {
      if (current instanceof SVGGElement && current.hasAttribute('data-powerclip')) return current;
      current = current.parentElement;
    }
    const frameId = el.getAttribute('data-powerclip-frame');
    if (!frameId) return null;
    return svg.querySelector(`g[data-powerclip="${frameId}"]`);
  }

  private releaseOnePowerClip(group: SVGGElement, batch: InstanceType<typeof BatchCommand>): Element[] {
    const parent = group.parentNode;
    if (!parent) return [];
    const svg = this.canvas.getSvgContent() as SVGSVGElement;
    const clipId = group.getAttribute('data-powerclip') || '';
    const clip = clipId ? svg.querySelector(`#${CSS.escape(clipId)}`) : null;
    const frame = clipId ? svg.querySelector(`[data-powerclip-frame="${clipId}"]`) : null;
    const released: Element[] = [];

    for (const child of [...group.children]) {
      if (child.nodeType !== 1) continue;
      const oldNext = child.nextSibling;
      parent.insertBefore(child, group);
      batch.addSubCommand(new MoveElementCommand(child, oldNext, group, 'Sacar de la forma'));
      released.push(child as Element);
    }

    const groupNext = group.nextSibling;
    group.remove();
    batch.addSubCommand(new RemoveElementCommand(group, groupNext, parent, 'Quitar recorte'));

    if (clip?.parentNode) {
      const clipNext = clip.nextSibling;
      const clipParent = clip.parentNode;
      clip.remove();
      batch.addSubCommand(new RemoveElementCommand(clip, clipNext, clipParent, 'Quitar clipPath'));
    }

    if (frame) {
      const clippedFill = frame.getAttribute('fill');
      const stored = frame.getAttribute('data-powerclip-fill');
      const frameMark = frame.getAttribute('data-powerclip-frame');
      if (stored !== null) {
        if (stored === '') frame.removeAttribute('fill');
        else frame.setAttribute('fill', stored);
      }
      frame.removeAttribute('data-powerclip-fill');
      frame.removeAttribute('data-powerclip-frame');
      batch.addSubCommand(new ChangeElementCommand(frame, {
        fill: clippedFill ?? '',
        'data-powerclip-fill': stored ?? '',
        'data-powerclip-frame': frameMark ?? '',
      }, 'Marco'));
      released.push(frame);
    }
    return released;
  }

  // --- CLIPBOARD ---
  public copy(): void {
    if (!this.canvas) return;
    if (typeof this.canvas.copySelectedElements === 'function') {
      this.canvas.copySelectedElements();
    }
  }

  public cut(): void {
    if (!this.canvas) return;
    if (typeof this.canvas.cutSelectedElements === 'function') {
      this.canvas.cutSelectedElements();
      this.syncSelectedElementState();
      this.updateLayers();
      this.notify('changed');
      this.notify('layers-tree-changed');
    }
  }

  public paste(): void {
    if (!this.canvas) return;
    if (typeof this.canvas.pasteElements === 'function') {
      void this.canvas.pasteElements();
      this.afterPaste();
    }
  }

  public pasteInPlace(): void {
    if (!this.canvas || typeof this.canvas.pasteElements !== 'function') return;
    void this.canvas.pasteElements('in_place');
    this.afterPaste();
  }

  public pasteAt(clientX: number, clientY: number): void {
    if (!this.canvas || typeof this.canvas.pasteElements !== 'function') return;
    const svg = this.getSvgContent();
    const ctm = svg?.getScreenCTM();
    if (!svg || !ctm) {
      this.paste();
      return;
    }
    const point = svg.createSVGPoint();
    point.x = clientX;
    point.y = clientY;
    const local = point.matrixTransform(ctm.inverse());
    void this.canvas.pasteElements('point', local.x, local.y);
    this.afterPaste();
  }

  public lockSelection(): void {
    const selected = this.liveSelection();
    selected.forEach((el) => {
      if (!el.id) el.setAttribute('id', this.nextEffectId('nodo'));
    });
    if (selected.length === 0) return;
    const unlock = selected.every((el) => this.isElementLocked(el));
    selected.forEach((el) => {
      const locked = this.isElementLocked(el);
      if (unlock ? locked : !locked) this.toggleNodeLock(el.id);
    });
  }

  private afterPaste(): void {
    this.syncSelectedElementState();
    this.updateLayers();
    this.notify('changed');
    this.notify('layers-tree-changed');
  }

  // --- ADVANCED TRANSFORM & STROKE ---
  public flipHorizontal(): void {
    if (!this.canvas || this.selectedElements.length === 0) return;
    if (typeof this.canvas.flipSelectedElements === 'function') {
      this.canvas.flipSelectedElements(-1, 1);
    }
    this.syncSelectedElementState();
    this.notify('changed');
  }

  public flipVertical(): void {
    if (!this.canvas || this.selectedElements.length === 0) return;
    if (typeof this.canvas.flipSelectedElements === 'function') {
      this.canvas.flipSelectedElements(1, -1);
    }
    this.syncSelectedElementState();
    this.notify('changed');
  }

  public setStrokeLinecap(cap: 'butt' | 'round' | 'square'): void {
    if (!this.canvas || this.selectedElements.length === 0) return;
    this.canvas.changeSelectedAttribute('stroke-linecap', cap);
    this.syncSelectedElementState();
    this.notify('changed');
  }

  public setStrokeLinejoin(join: 'miter' | 'round' | 'bevel'): void {
    if (!this.canvas || this.selectedElements.length === 0) return;
    this.canvas.changeSelectedAttribute('stroke-linejoin', join);
    this.syncSelectedElementState();
    this.notify('changed');
  }

  public expandStroke(): SVGElement | null {
    if (!this.canvas || !this.selectedElements[0]) return null;
    const elem = this.selectedElements[0] as SVGGraphicsElement;
    const width = parseFloat(elem.getAttribute('stroke-width') || '');
    const stroke = elem.getAttribute('stroke') || '';
    if (!(width > 0) || !stroke || stroke === 'none') return null;
    const raw = localPathData(elem);
    const parent = elem.parentNode as Element | null;
    if (!raw || !parent) return null;
    const baked = transformPathData(raw, matrixToAncestor(elem, parent)) || raw;
    const points = openStrokePoints(baked);
    if (!points) return null;
    const cap = (elem.getAttribute('stroke-linecap') || 'butt') as StrokeCap;
    const join = (elem.getAttribute('stroke-linejoin') || 'miter') as StrokeJoin;
    const outlined = outlineOpenStroke(points, width, cap, join);
    if (!outlined) return null;

    const doc = this.canvas.getSvgContent().ownerDocument;
    const path = doc.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', outlined);
    path.setAttribute('fill', stroke);
    path.setAttribute('stroke', 'none');
    path.setAttribute('stroke-width', '0');
    path.setAttribute('id', elem.id || `trazo-${Date.now()}`);
    for (const attr of Array.from(elem.attributes)) {
      if (attr.name.startsWith('data-')) path.setAttribute(attr.name, attr.value);
    }

    const next = elem.nextSibling;
    const batch = new BatchCommand('Contornear trazo');
    batch.addSubCommand(new RemoveElementCommand(elem, next, parent, 'Quitar trazo'));
    elem.remove();
    if (next && next.parentNode === parent) parent.insertBefore(path, next);
    else parent.appendChild(path);
    const inserted = new InsertElementCommand(path, 'Insertar contorno');
    (inserted as { nextSibling: Node | null }).nextSibling = next;
    batch.addSubCommand(inserted);
    this.canvas.addCommandToHistory(batch);
    this.selectOnly([path], true);
    this.canvas.call?.('changed', [path]);
    this.updateLayers();
    this.notify('changed', { elements: [path], state: this.currentSelectedState });
    this.notify('layers-tree-changed');
    return path;
  }

  // --- WIREFRAME MODE ---
  public isWireframe(): boolean {
    const content = this.getSvgContent();
    return content ? content.classList.contains('wireframe') : false;
  }

  public toggleWireframe(): boolean {
    const content = this.getSvgContent();
    if (!content) return false;
    const next = !content.classList.contains('wireframe');
    if (next) {
      content.classList.add('wireframe');
    } else {
      content.classList.remove('wireframe');
    }
    this.notify('wireframe', next);
    return next;
  }

  // --- SEMANTIC LOCKING SYSTEM ---
  public isElementLocked(elem: Element | null): boolean {
    if (!elem) return false;
    let curr: Element | null = elem;
    const svgRoot = this.canvas?.getSvgContent?.();
    while (curr && curr !== svgRoot && curr.tagName !== 'svg') {
      if (curr.getAttribute('data-locked') === 'true' || curr.getAttribute('data-layer-locked') === 'true') {
        return true;
      }
      if (curr.classList?.contains('layer')) {
        const title = curr.querySelector('title')?.textContent;
        const layerObj = this.layers.find((l) => l.name === title);
        if (layerObj?.isLocked) return true;
      }
      curr = curr.parentElement;
    }
    return false;
  }

  public isNodeLocked(nodeId: string): boolean {
    if (!this.canvas) return false;
    const layer = this.layers.find((l) => l.name === nodeId);
    if (layer) return !!layer.isLocked;

    const svgContent = this.canvas.getSvgContent();
    const node = svgContent?.querySelector(`#${CSS.escape(nodeId)}`);
    return this.isElementLocked(node || null);
  }

  public toggleLayerLock(name: string): void {
    const layer = this.layers.find((l) => l.name === name);
    if (!layer || !this.canvas) return;

    layer.isLocked = !layer.isLocked;
    const svgContent = this.canvas.getSvgContent();
    const layerGroups = Array.from(svgContent?.querySelectorAll('g.layer') || []) as SVGGElement[];
    const layerG = layerGroups.find((g) => g.querySelector('title')?.textContent === name);

    if (layerG) {
      if (layer.isLocked) {
        layerG.setAttribute('data-layer-locked', 'true');
        layerG.style.pointerEvents = 'none';
        const toDeselect = this.selectedElements.filter((el) => layerG.contains(el));
        if (toDeselect.length > 0) {
          this.removeFromSelection(toDeselect);
        }
      } else {
        layerG.removeAttribute('data-layer-locked');
        layerG.style.pointerEvents = '';
      }
      const cmd = new ChangeElementCommand(
        layerG,
        { 'data-layer-locked': !layer.isLocked ? 'true' : '' },
        'Toggle Layer Lock'
      );
      this.canvas.addCommandToHistory(cmd);
    }

    this.notify('layers', this.layers);
    this.notify('layers-tree-changed');
  }

  public toggleNodeLock(nodeId: string): void {
    if (!this.canvas) return;
    const layer = this.layers.find((l) => l.name === nodeId);
    if (layer) {
      this.toggleLayerLock(nodeId);
      return;
    }

    const svgContent = this.canvas.getSvgContent();
    if (!svgContent) return;

    const node = svgContent.querySelector(`#${CSS.escape(nodeId)}`) as SVGElement;
    if (!node) return;

    const wasLocked = node.getAttribute('data-locked') === 'true';
    const isLocking = !wasLocked;

    if (isLocking) {
      node.setAttribute('data-locked', 'true');
      node.style.pointerEvents = 'none';
      if (this.selectedElements.some((el) => el.id === nodeId)) {
        this.removeFromSelection([node]);
      }
    } else {
      node.removeAttribute('data-locked');
      node.style.pointerEvents = '';
    }

    const cmd = new ChangeElementCommand(
      node,
      { 'data-locked': wasLocked ? 'true' : '' },
      'Toggle Element Lock'
    );
    this.canvas.addCommandToHistory(cmd);
    this.syncSelectedElementState();
    this.notify('layers-tree-changed');
    this.notify('changed');
  }

  public toggleNodeVisibility(nodeId: string): void {
    if (!this.canvas) return;
    const layer = this.layers.find((l) => l.name === nodeId);
    if (layer) {
      this.toggleLayerVisibility(nodeId);
      this.notify('layers-tree-changed');
      return;
    }

    const svgContent = this.canvas.getSvgContent();
    if (!svgContent) return;

    const node = svgContent.querySelector(`#${CSS.escape(nodeId)}`) as SVGElement;
    if (!node) return;

    const oldDisplay = node.getAttribute('display') || '';
    const isCurrentlyHidden = oldDisplay === 'none';

    if (!isCurrentlyHidden) {
      node.setAttribute('display', 'none');
      if (this.selectedElements.some((el) => el.id === nodeId)) {
        this.removeFromSelection([node]);
      }
    } else {
      node.removeAttribute('display');
    }

    const cmd = new ChangeElementCommand(node, { display: oldDisplay }, 'Toggle Visibility');
    this.canvas.addCommandToHistory(cmd);
    this.syncSelectedElementState();
    this.notify('layers-tree-changed');
    this.notify('changed');
  }

  public renameNode(nodeId: string, newName: string): void {
    if (!this.canvas || !newName.trim()) return;
    const trimmed = newName.trim();
    const svgContent = this.canvas.getSvgContent();
    if (!svgContent) return;

    const layer = this.layers.find((l) => l.name === nodeId);
    if (layer) {
      const drawing = this.canvas.getCurrentDrawing?.();
      if (drawing && typeof drawing.setCurrentLayerName === 'function') {
        drawing.setCurrentLayerName(trimmed, this.canvas.getHistoryReferenceService?.());
      } else {
        const layerGroups = Array.from(svgContent.querySelectorAll('g.layer')) as SVGGElement[];
        const layerG = layerGroups.find((g) => g.querySelector('title')?.textContent === nodeId);
        if (layerG) {
          let titleEl = layerG.querySelector('title') as SVGElement | null;
          if (!titleEl) {
            titleEl = document.createElementNS('http://www.w3.org/2000/svg', 'title') as SVGElement;
            layerG.insertBefore(titleEl, layerG.firstChild);
          }
          const oldText = titleEl.textContent || '';
          titleEl.textContent = trimmed;
          const cmd = new ChangeElementCommand(titleEl, { '#text': oldText }, 'Rename Layer');
          this.canvas.addCommandToHistory(cmd);
        }
      }
      this.updateLayers();
      this.notify('layers', this.layers);
      this.notify('layers-tree-changed');
      return;
    }

    const node = svgContent.querySelector(`#${CSS.escape(nodeId)}`) as SVGElement;
    if (!node) return;

    let titleEl = node.querySelector(':scope > title') as SVGElement | null;
    if (!titleEl) {
      titleEl = document.createElementNS('http://www.w3.org/2000/svg', 'title') as SVGElement;
      node.insertBefore(titleEl, node.firstChild);
    }
    const oldText = titleEl.textContent || '';
    titleEl.textContent = trimmed;
    const cmd = new ChangeElementCommand(titleEl, { '#text': oldText }, 'Rename Element');
    this.canvas.addCommandToHistory(cmd);

    this.notify('layers-tree-changed');
    this.notify('changed');
  }

  public deleteNode(nodeId: string): void {
    if (!this.canvas) return;
    const svgContent = this.canvas.getSvgContent();
    if (!svgContent) return;

    const node = svgContent.querySelector(`#${CSS.escape(nodeId)}`) as SVGElement;
    if (!node) return;

    if (node.classList?.contains('layer')) {
      const title = node.querySelector('title')?.textContent;
      if (title) this.deleteLayer(title);
      return;
    }

    this.selectOnly([node]);
    this.deleteSelection();
    this.notify('layers-tree-changed');
  }

  public reorderNode(sourceId: string, targetId: string, position: 'before' | 'after' | 'inside'): boolean {
    if (!this.canvas) return false;
    const svgContent = this.canvas.getSvgContent();
    if (!svgContent) return false;

    const sourceElem = svgContent.querySelector(`#${CSS.escape(sourceId)}`) as SVGElement;
    const targetElem = svgContent.querySelector(`#${CSS.escape(targetId)}`) as SVGElement;
    if (!sourceElem || !targetElem || sourceElem === targetElem) return false;

    if (sourceElem.contains(targetElem)) return false;

    const oldNextSibling = sourceElem.nextSibling;
    const oldParent = sourceElem.parentNode;
    if (!oldParent) return false;

    if (position === 'inside') {
      targetElem.appendChild(sourceElem);
    } else if (position === 'before') {
      targetElem.parentNode?.insertBefore(sourceElem, targetElem);
    } else if (position === 'after') {
      targetElem.parentNode?.insertBefore(sourceElem, targetElem.nextSibling);
    }

    const cmd = new MoveElementCommand(sourceElem, oldNextSibling, oldParent, 'Reorder in Layers');
    this.canvas.addCommandToHistory(cmd);
    this.canvas.call('changed', [sourceElem]);
    this.syncSelectedElementState();
    this.notify('layers-tree-changed');
    this.notify('changed');
    return true;
  }

  private buildTreeNode(elem: Element, selectedSet: Set<string>, parentId: string | null): SvgTreeNode {
    let id = elem.id;
    if (!id) {
      id = `node-${Math.random().toString(36).substring(2, 9)}`;
      elem.setAttribute('id', id);
    }
    const isLayer = elem.tagName === 'g' && elem.classList.contains('layer');
    const isGroup = elem.tagName === 'g' && !isLayer;

    const titleChild = elem.querySelector(':scope > title');
    let name = titleChild?.textContent?.trim() || '';

    if (!name) {
      if (isLayer) {
        name = elem.getAttribute('data-name') || 'Capa';
      } else if (isGroup) {
        name = `Grupo #${id}`;
      } else {
        const tagMap: Record<string, string> = {
          path: 'Trazo',
          rect: 'Rectángulo',
          circle: 'Círculo',
          ellipse: 'Elipse',
          polygon: 'Polígono',
          text: 'Texto',
          image: 'Imagen',
          line: 'Línea',
        };
        name = `${tagMap[elem.tagName] || elem.tagName} #${id}`;
      }
    }

    let type: SvgTreeNode['type'] = 'element';
    if (isLayer) type = 'layer';
    else if (isGroup) type = 'group';
    else if (elem.getAttribute('data-shape') === 'star') type = 'star';
    else if (elem.getAttribute('data-shape') === 'polygon') type = 'polygon';
    else if (['rect', 'circle', 'ellipse', 'path', 'text', 'image'].includes(elem.tagName)) {
      type = elem.tagName as any;
    }

    const isVisible = elem.getAttribute('display') !== 'none';
    const isLocked = this.isElementLocked(elem);
    const isSelected = selectedSet.has(id);
    const opacity = Math.max(0, Math.min(1, parseFloat(elem.getAttribute('opacity') || '1') || 1));
    const rawBlend = elem instanceof SVGElement ? elem.style.mixBlendMode : '';
    const blendMode = ['multiply', 'screen', 'overlay', 'lighten'].includes(rawBlend) ? rawBlend : 'normal';

    const children: SvgTreeNode[] = [];
    if (isLayer || isGroup) {
      const rawChildren = Array.from(elem.children);
      for (const child of rawChildren) {
        if (['title', 'desc', 'metadata', 'defs'].includes(child.tagName.toLowerCase())) {
          continue;
        }
        children.push(this.buildTreeNode(child, selectedSet, id));
      }
    }

    return {
      id,
      name,
      type,
      tagName: elem.tagName,
      isVisible,
      isLocked,
      isSelected,
      opacity,
      blendMode,
      children,
      parentId,
    };
  }

  public getLayerTree(): SvgTreeNode[] {
    if (!this.canvas) return [];
    const svgContent = this.canvas.getSvgContent();
    if (!svgContent) return [];

    const selectedSet = new Set(this.selectedElements.map((el) => el.id).filter(Boolean));
    const layerGroups = Array.from(svgContent.querySelectorAll('g.layer')) as SVGGElement[];

    return [...layerGroups].reverse().map((lg) => {
      const node = this.buildTreeNode(lg, selectedSet, null);
      node.children = [...node.children].reverse();
      return node;
    });
  }

  // =========================================================================
  // PATH & BÉZIER NODE EDITING (F4.2 Professional Vector Tooling)
  // Single Source of Truth: SVG DOM + svgCanvas.pathActions + SvgCanvas.undoMgr
  // =========================================================================

  public toPathEditMode(elem?: SVGElement): void {
    if (!this.canvas) return;
    let target = elem;
    if (!target) {
      target = (this.selectedElements.find((el) => el.tagName === 'path') || this.selectedElements[0]) as SVGElement;
    }
    if (!target) return;
    if (target.tagName !== 'path') {
      this.convertToPath(target);
      target = this.selectedElements[0] as SVGElement;
    }
    if (!target || target.tagName !== 'path') return;

    if (typeof this.canvas.pathActions?.toEditMode === 'function') {
      this.canvas.pathActions.toEditMode(target);
    } else {
      this.canvas.setMode?.('pathedit');
    }

    const pathObj = this.canvas.getPathObj?.();
    if (pathObj && pathObj.segs && pathObj.segs.length > 1) {
      try {
        pathObj.selectPt?.(1);
      } catch {
        // Fallback
      }
    }

    this.notify('path-edit-mode', true);
    this.notifyPathStateChanged();
    this.notify('changed');
  }

  public exitPathEditMode(): void {
    if (!this.canvas) return;
    const pathObj = this.canvas.getPathObj?.();
    if (pathObj?.elem && typeof this.canvas.pathActions?.toSelectMode === 'function') {
      try {
        this.canvas.pathActions.toSelectMode(pathObj.elem);
      } catch {
        this.canvas.setCurrentMode?.('select');
      }
    } else {
      this.canvas.setCurrentMode?.('select');
      this.canvas.setMode?.('select');
    }
    this.notify('path-edit-mode', false);
    this.notify('mode', 'select');
    this.syncSelectedElementState();
    this.notify('changed');
  }

  public isPathEditMode(): boolean {
    if (!this.canvas) return false;
    const mode = this.canvas.getCurrentMode ? this.canvas.getCurrentMode() : this.canvas.getMode?.();
    return mode === 'pathedit';
  }

  public notifyPathStateChanged(): void {
    const state = this.getPathState();
    this.notify('path-state-changed', state);
    this.notify('path-node-selected', state.currentNode);
  }

  public getPathState(): PathState {
    const defaultState: PathState = {
      isEditing: false,
      elementId: null,
      selectedPoints: [],
      currentNode: null,
      nodesCount: 0,
      isClosed: false,
      nodes: [],
    };

    if (!this.isPathEditMode()) return defaultState;
    const pathObj = this.canvas?.getPathObj?.();
    if (!pathObj || !pathObj.elem) return defaultState;

    const elem = pathObj.elem as SVGPathElement;
    const segs = pathObj.segs || [];
    const selected_pts: number[] = [...(pathObj.selected_pts || [])];
    const nodes: PathNodeInfo[] = [];

    const rawD = (elem.getAttribute('d') || '').trim();
    let isClosed = /[zZ]\s*$/.test(rawD);

    for (let i = 0; i < segs.length; i++) {
      const seg = segs[i];
      if (!seg || !seg.item) continue;
      if (seg.type === 1) {
        isClosed = true;
        continue;
      }
      if (typeof seg.item.x !== 'number' || typeof seg.item.y !== 'number') continue;

      const P = { x: Math.round(seg.item.x * 100) / 100, y: Math.round(seg.item.y * 100) / 100 };
      let handleIn: { x: number; y: number } | null = null;
      let handleOut: { x: number; y: number } | null = null;

      if (seg.type === 6 && typeof seg.item.x2 === 'number' && typeof seg.item.y2 === 'number') {
        handleIn = { x: Math.round(seg.item.x2 * 100) / 100, y: Math.round(seg.item.y2 * 100) / 100 };
      }

      const nextSeg = seg.next;
      if (nextSeg && nextSeg.type === 6 && nextSeg.item && typeof nextSeg.item.x1 === 'number' && typeof nextSeg.item.y1 === 'number') {
        handleOut = { x: Math.round(nextSeg.item.x1 * 100) / 100, y: Math.round(nextSeg.item.y1 * 100) / 100 };
      }

      // Categorize Corner / Smooth / Symmetric
      let nodeType: 'corner' | 'smooth' | 'symmetric' = 'corner';
      if (handleIn && handleOut) {
        const vin = { x: handleIn.x - P.x, y: handleIn.y - P.y };
        const vout = { x: handleOut.x - P.x, y: handleOut.y - P.y };
        const lenIn = Math.hypot(vin.x, vin.y);
        const lenOut = Math.hypot(vout.x, vout.y);

        if (lenIn > 0.5 && lenOut > 0.5) {
          const angIn = Math.atan2(vin.y, vin.x);
          const angOut = Math.atan2(vout.y, vout.x);
          let diff = Math.abs(angIn - angOut);
          while (diff > Math.PI * 2) diff -= Math.PI * 2;
          const collinearDiff = Math.abs(diff - Math.PI);

          // Collinear tolerance ~ 0.15 rad (~8.5 deg)
          if (collinearDiff < 0.15) {
            if (Math.abs(lenIn - lenOut) <= 2.5) {
              nodeType = 'symmetric';
            } else {
              nodeType = 'smooth';
            }
          }
        }
      }

      nodes.push({
        index: seg.index !== undefined ? seg.index : i,
        x: P.x,
        y: P.y,
        type: nodeType,
        segType: seg.type,
        handleIn,
        handleOut,
      });
    }

    const firstSel = selected_pts.length > 0 ? selected_pts[0] : null;
    const currentNode = firstSel !== null ? (nodes.find((n) => n.index === firstSel) || null) : null;

    return {
      isEditing: true,
      elementId: elem.id || null,
      selectedPoints: selected_pts,
      currentNode,
      nodesCount: nodes.length,
      isClosed,
      nodes,
    };
  }

  public selectPathNode(index: number, addToSelection = false): void {
    if (!this.isPathEditMode()) return;
    const pathObj = this.canvas?.getPathObj?.();
    if (!pathObj) return;

    if (!addToSelection) {
      pathObj.clearSelection?.();
      pathObj.selectPt?.(index);
    } else {
      pathObj.addPtsToSelection?.(index);
    }

    this.notifyPathStateChanged();
  }

  public selectPathNodes(indices: number[]): void {
    if (!this.isPathEditMode()) return;
    const pathObj = this.canvas?.getPathObj?.();
    if (!pathObj) return;

    pathObj.clearSelection?.();
    pathObj.addPtsToSelection?.(indices);
    this.notifyPathStateChanged();
  }

  public clearPathNodeSelection(): void {
    if (!this.isPathEditMode()) return;
    const pathObj = this.canvas?.getPathObj?.();
    if (!pathObj) return;

    pathObj.clearSelection?.();
    this.notifyPathStateChanged();
  }

  public movePathNode(dx: number, dy: number): void {
    if (!this.isPathEditMode()) return;
    const pathObj = this.canvas?.getPathObj?.();
    if (!pathObj || !pathObj.selected_pts || pathObj.selected_pts.length === 0) return;

    pathObj.storeD?.();
    for (const ptIdx of pathObj.selected_pts) {
      const seg = pathObj.segs?.[ptIdx];
      if (seg && typeof seg.move === 'function') {
        seg.move(dx, dy);
      }
    }
    pathObj.update?.(true);
    pathObj.endChanges?.('Move path point');

    this.notifyPathStateChanged();
    this.notify('changed');
  }

  public setPathNodePosition(x: number, y: number): void {
    if (!this.isPathEditMode()) return;
    const pathObj = this.canvas?.getPathObj?.();
    if (!pathObj || !pathObj.selected_pts || pathObj.selected_pts.length === 0) return;

    const firstPt = pathObj.selected_pts[0];
    const seg = pathObj.segs?.[firstPt];
    if (!seg || !seg.item) return;

    const dx = x - seg.item.x;
    const dy = y - seg.item.y;
    this.movePathNode(dx, dy);
  }

  public moveHandle(handle: 'in' | 'out', dx: number, dy: number): void {
    if (!this.isPathEditMode()) return;
    const pathObj = this.canvas?.getPathObj?.();
    if (!pathObj || !pathObj.selected_pts || pathObj.selected_pts.length === 0) return;

    const ptIdx = pathObj.selected_pts[0];
    const seg = pathObj.segs?.[ptIdx];
    if (!seg) return;

    pathObj.storeD?.();
    if (handle === 'in') {
      if (seg.type === 6 && seg.item && 'x2' in seg.item) {
        seg.item.x2 += dx;
        seg.item.y2 += dy;
      }
    } else {
      const nextSeg = seg.next;
      if (nextSeg && nextSeg.type === 6 && nextSeg.item && 'x1' in nextSeg.item) {
        nextSeg.item.x1 += dx;
        nextSeg.item.y1 += dy;
      }
    }

    pathObj.update?.(true);
    pathObj.endChanges?.(`Move handle ${handle}`);
    this.notifyPathStateChanged();
    this.notify('changed');
  }

  public setHandlePosition(handle: 'in' | 'out', x: number, y: number): void {
    if (!this.isPathEditMode()) return;
    const pathObj = this.canvas?.getPathObj?.();
    if (!pathObj || !pathObj.selected_pts || pathObj.selected_pts.length === 0) return;

    const ptIdx = pathObj.selected_pts[0];
    const seg = pathObj.segs?.[ptIdx];
    if (!seg) return;

    let curX = 0, curY = 0;
    if (handle === 'in') {
      if (seg.type === 6 && seg.item && 'x2' in seg.item) {
        curX = seg.item.x2; curY = seg.item.y2;
      }
    } else {
      const nextSeg = seg.next;
      if (nextSeg && nextSeg.type === 6 && nextSeg.item && 'x1' in nextSeg.item) {
        curX = nextSeg.item.x1; curY = nextSeg.item.y1;
      }
    }
    this.moveHandle(handle, x - curX, y - curY);
  }

  public addPathNode(index?: number): void {
    if (!this.isPathEditMode()) return;
    const pathObj = this.canvas?.getPathObj?.();
    if (!pathObj) return;

    let targetIdx: number = index !== undefined
      ? index
      : (pathObj.selected_pts?.length ? pathObj.selected_pts[0] : 1);
    if (targetIdx <= 0 || targetIdx >= pathObj.segs.length) {
      targetIdx = Math.max(1, pathObj.segs.length - 1);
    }

    pathObj.storeD?.();
    pathObj.addSeg?.(targetIdx);
    pathObj.init?.().selectPt?.(targetIdx);
    pathObj.endChanges?.('Add path node');

    this.notifyPathStateChanged();
    this.notify('changed');
  }

  public deletePathNode(): void {
    if (!this.isPathEditMode()) return;
    if (typeof this.canvas?.pathActions?.deletePathNode === 'function') {
      this.canvas.pathActions.deletePathNode();
      this.notifyPathStateChanged();
      this.notify('changed');
    }
  }

  public setNodeType(type: 'corner' | 'smooth' | 'symmetric'): void {
    if (!this.isPathEditMode()) return;
    const pathObj = this.canvas?.getPathObj?.();
    if (!pathObj || !pathObj.selected_pts || pathObj.selected_pts.length === 0) return;

    const ptIdx = pathObj.selected_pts[0];
    const seg = pathObj.segs?.[ptIdx];
    if (!seg || !seg.item) return;

    pathObj.storeD?.();

    if (type === 'corner') {
      this.canvas.setLinkControlPoints?.(false);
      pathObj.endChanges?.('Set node type to Corner');
      this.notifyPathStateChanged();
      this.notify('changed');
      return;
    }

    // For Smooth and Symmetric: ensure cubic curve representation on incoming & outgoing segments
    const prevSeg = seg.prev;
    const nextSeg = seg.next;

    if (prevSeg && seg.type !== 6) {
      try {
        pathObj.selectPt?.(ptIdx);
        pathObj.setSegType?.(6);
      } catch { }
    }
    if (nextSeg && nextSeg.type !== 6) {
      try {
        pathObj.selectPt?.(nextSeg.index);
        pathObj.setSegType?.(6);
      } catch { }
    }

    // Now re-fetch segments after setSegType
    const activeSeg = pathObj.segs?.[ptIdx];
    const activeNext = activeSeg?.next;

    const P = { x: activeSeg.item.x, y: activeSeg.item.y };
    let Hin = (activeSeg.type === 6 && 'x2' in activeSeg.item)
      ? { x: activeSeg.item.x2, y: activeSeg.item.y2 }
      : { x: P.x - 30, y: P.y };
    let Hout = (activeNext && activeNext.type === 6 && 'x1' in activeNext.item)
      ? { x: activeNext.item.x1, y: activeNext.item.y1 }
      : { x: P.x + 30, y: P.y };

    const prevPt = prevSeg?.item ? { x: Number(prevSeg.item.x), y: Number(prevSeg.item.y) } : null;
    const nextPt = activeNext?.item ? { x: Number(activeNext.item.x), y: Number(activeNext.item.y) } : null;
    if (prevPt && nextPt && Number.isFinite(prevPt.x) && Number.isFinite(nextPt.x)) {
      const incoming = { x: P.x - prevPt.x, y: P.y - prevPt.y };
      const outgoing = { x: nextPt.x - P.x, y: nextPt.y - P.y };
      const lenChordIn = Math.hypot(incoming.x, incoming.y) || 1;
      const lenChordOut = Math.hypot(outgoing.x, outgoing.y) || 1;
      let tx = incoming.x / lenChordIn + outgoing.x / lenChordOut;
      let ty = incoming.y / lenChordIn + outgoing.y / lenChordOut;
      if (Math.hypot(tx, ty) < 0.15) {
        tx = outgoing.x / lenChordOut;
        ty = outgoing.y / lenChordOut;
      }
      const span = Math.hypot(tx, ty) || 1;
      tx /= span;
      ty /= span;
      const reach = Math.min(lenChordIn, lenChordOut) / 3;
      const reachIn = type === 'symmetric' ? reach : lenChordIn / 3;
      const reachOut = type === 'symmetric' ? reach : lenChordOut / 3;
      Hin = { x: P.x - tx * reachIn, y: P.y - ty * reachIn };
      Hout = { x: P.x + tx * reachOut, y: P.y + ty * reachOut };
      this.canvas.setLinkControlPoints?.(type === 'symmetric');
    } else {
      const vin = { x: Hin.x - P.x, y: Hin.y - P.y };
      let lenIn = Math.hypot(vin.x, vin.y) || 35;
      const vout = { x: Hout.x - P.x, y: Hout.y - P.y };
      let lenOut = Math.hypot(vout.x, vout.y) || 35;
      let angIn = Math.atan2(vin.y, vin.x);
      if (lenIn < 1) {
        angIn = Math.atan2(P.y - (prevSeg?.item?.y || P.y), P.x - (prevSeg?.item?.x || (P.x - 35)));
      }
      if (type === 'symmetric') {
        const avgLen = (lenIn + lenOut) / 2;
        lenIn = avgLen;
        lenOut = avgLen;
        this.canvas.setLinkControlPoints?.(true);
      } else {
        this.canvas.setLinkControlPoints?.(false);
      }
      Hin = { x: P.x + lenIn * Math.cos(angIn), y: P.y + lenIn * Math.sin(angIn) };
      Hout = { x: P.x - lenOut * Math.cos(angIn), y: P.y - lenOut * Math.sin(angIn) };
    }

    if (activeSeg.type === 6) {
      activeSeg.item.x2 = Hin.x;
      activeSeg.item.y2 = Hin.y;
    }
    if (activeNext && activeNext.type === 6) {
      activeNext.item.x1 = Hout.x;
      activeNext.item.y1 = Hout.y;
    }

    pathObj.update?.(true);
    pathObj.selectPt?.(ptIdx);
    pathObj.endChanges?.(`Set node type to ${type === 'symmetric' ? 'Symmetric' : 'Smooth'}`);

    this.notifyPathStateChanged();
    this.notify('changed');
  }

  /** Suaviza el trazado entero: los nodos suaves dejan de marcarse en la curva. Las esquinas claras se quedan. */
  public smoothAllNodes(): void {
    if (!this.isPathEditMode() && !this.editShape()) return;
    const elem = this.canvas?.getPathObj?.()?.elem as SVGPathElement | undefined;
    if (!elem || elem.localName !== 'path') return;
    const next = smoothPathData(elem.getAttribute('d') || '');
    if (!next) return;
    const stayShape = this.currentTool === 'shape';
    this.commitDOnly(elem, next, 'Suavizar curva');
    if (!elem.isConnected) return;
    this.toPathEditMode(elem);
    this.notify('mode', stayShape ? 'shape' : 'pathedit');
  }

  public openPath(): void {
    if (!this.isPathEditMode()) return;
    const pathObj = this.canvas?.getPathObj?.();
    if (!pathObj || !pathObj.elem) return;

    const elem = pathObj.elem as SVGPathElement;
    const rawD = (elem.getAttribute('d') || '').trim();
    if (/[zZ]\s*$/.test(rawD)) {
      pathObj.storeD?.();
      const newD = rawD.replace(/\s*[zZ]\s*$/, '').trim();
      elem.setAttribute('d', newD);
      pathObj.init?.().show?.(true).update?.();
      pathObj.selectPt?.(1);
      pathObj.endChanges?.('Open Path');
      this.notifyPathStateChanged();
      this.notify('changed');
    }
  }

  public closePath(): void {
    if (!this.isPathEditMode()) return;
    const pathObj = this.canvas?.getPathObj?.();
    if (!pathObj || !pathObj.elem) return;

    const elem = pathObj.elem as SVGPathElement;
    const rawD = (elem.getAttribute('d') || '').trim();
    if (!/[zZ]\s*$/.test(rawD)) {
      pathObj.storeD?.();
      const newD = (rawD + ' Z').trim();
      elem.setAttribute('d', newD);
      pathObj.init?.().show?.(true).update?.();
      pathObj.selectPt?.(1);
      pathObj.endChanges?.('Close Path');
      this.notifyPathStateChanged();
      this.notify('changed');
    }
  }

  public toggleOpenClosePath(): void {
    const state = this.getPathState();
    if (state.isClosed) {
      this.openPath();
    } else {
      this.closePath();
    }
  }

  public reversePath(): void {
    if (!this.isPathEditMode()) return;
    const pathObj = this.canvas?.getPathObj?.();
    if (!pathObj || !pathObj.elem) return;

    const elem = pathObj.elem as SVGPathElement;

    // Reverse subpaths in d attribute:
    try {
      const segList = (elem as any).pathSegList;
      if (!segList || segList.numberOfItems < 2) return;

      pathObj.storeD?.();

      const items: any[] = [];
      for (let i = 0; i < segList.numberOfItems; i++) {
        items.push(segList.getItem(i));
      }

      // Group into subpaths
      const subpaths: any[][] = [];
      let currentSub: any[] = [];
      for (const item of items) {
        if (item.pathSegType === 2 && currentSub.length > 0) {
          subpaths.push(currentSub);
          currentSub = [];
        }
        currentSub.push(item);
      }
      if (currentSub.length > 0) subpaths.push(currentSub);

      // Reverse each subpath
      let newD = '';
      for (const sub of subpaths) {
        const isClosed = sub[sub.length - 1]?.pathSegType === 1;
        const workSegs = isClosed ? sub.slice(0, sub.length - 1) : sub.slice();
        if (workSegs.length < 2) continue;

        // Points list: start at workSegs[0] (M), then each subsequent seg gives next endpoint
        const endpoints: { x: number; y: number }[] = [];
        for (let i = 0; i < workSegs.length; i++) {
          const s = workSegs[i];
          const x = typeof s.x === 'number' ? s.x : (s.item?.x ?? 0);
          const y = typeof s.y === 'number' ? s.y : (s.item?.y ?? 0);
          endpoints.push({ x, y });
        }

        // New start is the last endpoint
        const lastIdx = endpoints.length - 1;
        newD += `M ${endpoints[lastIdx].x} ${endpoints[lastIdx].y} `;

        // Traverse backwards
        for (let i = workSegs.length - 1; i >= 1; i--) {
          const seg = workSegs[i];
          const prevPt = endpoints[i - 1];
          if (!prevPt) continue;
          if (seg.pathSegType === 6) {
            const x1 = seg.x1 ?? seg.item?.x1 ?? prevPt.x;
            const y1 = seg.y1 ?? seg.item?.y1 ?? prevPt.y;
            const x2 = seg.x2 ?? seg.item?.x2 ?? seg.x;
            const y2 = seg.y2 ?? seg.item?.y2 ?? seg.y;
            newD += `C ${x2} ${y2} ${x1} ${y1} ${prevPt.x} ${prevPt.y} `;
          } else {
            newD += `L ${prevPt.x} ${prevPt.y} `;
          }
        }

        if (isClosed) {
          newD += 'Z ';
        }
      }

      if (newD.trim()) {
        elem.setAttribute('d', newD.trim());
        pathObj.init?.().show?.(true).update?.();
        pathObj.selectPt?.(1);
        pathObj.endChanges?.('Reverse Path');
      }
    } catch (err) {
      console.error('Error reversing path:', err);
    }

    this.notifyPathStateChanged();
    this.notify('changed');
  }
}

export const svgBridge = SvgCanvasBridge.getInstance();
export const svgAdapter: ISvgEngineAdapter = svgBridge;

