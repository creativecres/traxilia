import { matrixToAncestor } from '../geometry/svgGeometryResolve';
import { marksFromMetadata, pointsFromMetadata } from './SmartGuideEngine';
import { smartGuideRenderer } from './SmartGuideRenderer';
import { resolveSnap, seedAlignmentHold } from './SnapEngine';
import {
  emptyIndex,
  feetNearBox,
  feetNearPoint,
  geometryAxisCandidates,
  geometryPointCandidates,
  indexGeometry,
  staticPointsNear,
} from './SnapGeometry';
import type { Affine, GeomIndex, GeomPoint } from './SnapGeometry';
import type { ResolveSnapInput } from './SnapEngine';
import {
  activeGuides,
  boxBottom,
  boxLeft,
  boxRight,
  boxTop,
  guideAxisCandidates,
  movingEdgeCandidates,
  nodePointCandidates,
  objectAxisCandidates,
  pointGuideCandidates,
  unionBoxes,
} from './SnapTargets';
import type {
  AxisCandidate,
  GuideOrientation,
  GuideRecord,
  SnapBox,
  SnapHold,
  SnapMetadata,
  SnapPoint,
  SnapSettings,
  ScreenScale,
} from './types';
import { DEFAULT_SNAP_SETTINGS, emptyHold } from './types';

const SHAPE_TAGS = new Set(['path', 'rect', 'circle', 'ellipse', 'polygon', 'polyline', 'line', 'text', 'image']);
const SKIP_TAGS = new Set(['defs', 'title', 'desc', 'style', 'script', 'metadata', 'clippath', 'mask']);

type SnapMode = 'select' | 'resize' | 'pathedit' | 'path' | 'guide' | 'idle';

interface CachedNode {
  id: string;
  sourceId: string;
  x: number;
  y: number;
}

export class SnapController {
  settings: SnapSettings = { ...DEFAULT_SNAP_SETTINGS };
  guides: GuideRecord[] = [];
  metadata: SnapMetadata[] = [];
  private canvas: any = null;
  private isLocked: (el: Element) => boolean = () => false;
  private listeners = new Set<() => void>();
  private open = false;
  private mode: SnapMode = 'idle';
  private resizeMode = '';
  private startBox: SnapBox | null = null;
  private startPointer: SnapPoint | null = null;
  private startNode: SnapPoint | null = null;
  private hold: SnapHold = emptyHold();
  private visualHold: SnapHold = emptyHold();
  private visualSuspended = false;
  private targets: { id: string; box: SnapBox }[] = [];
  private nodes: CachedNode[] = [];
  private geom: GeomIndex = emptyIndex();
  private geomKey = '';
  private lastDx = 0;
  private lastDy = 0;
  private moved = false;
  private guideDrag: { id: string | null; orientation: GuideOrientation | null; startPosition: number; pointerStart: { x: number; y: number } } = {
    id: null,
    orientation: null,
    startPosition: 0,
    pointerStart: { x: 0, y: 0 },
  };

  attach(canvas: any, hooks?: { isLocked?: (el: Element) => boolean }): void {
    this.canvas = canvas;
    if (hooks?.isLocked) this.isLocked = hooks.isLocked;
    const config = canvas?.getCurConfig?.();
    if (config) {
      config.gridSnapping = this.settings.gridSnap;
      config.snappingStep = this.settings.gridStep;
    }
    canvas.creativeSnap = this.canvasApi();
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  getSettings(): SnapSettings {
    return { ...this.settings };
  }

  getMetadata(): SnapMetadata[] {
    return this.metadata.map((item) => ({ ...item }));
  }

  getScreenScale(): ScreenScale {
    return this.readScale();
  }

  setSnapEnabled(enabled: boolean): void {
    this.settings.snapEnabled = enabled;
    this.emit();
  }

  setGridSnap(enabled: boolean): void {
    this.settings.gridSnap = enabled;
    const config = this.canvas?.getCurConfig?.();
    if (config) {
      config.gridSnapping = enabled;
      config.snappingStep = this.settings.gridStep;
    }
    this.emit();
  }

  setObjectSnap(enabled: boolean): void {
    this.settings.objectSnap = enabled;
    this.emit();
  }

  setNodeSnap(enabled: boolean): void {
    this.settings.nodeSnap = enabled;
    this.emit();
  }

  setGuideSnap(enabled: boolean): void {
    this.settings.guideSnap = enabled;
    this.emit();
  }

  setPixelSnap(enabled: boolean): void {
    this.settings.pixelSnap = enabled;
    this.emit();
  }

  setSmartGuides(enabled: boolean): void {
    this.settings.smartGuides = enabled;
    this.emit();
  }

  addGuide(guide: GuideRecord): void {
    this.guides = this.guides.filter((item) => item.id !== guide.id).concat(guide);
    this.emit();
    this.updateGuideDisplay();
  }

  removeGuide(id: string): void {
    this.guides = this.guides.filter((item) => item.id !== id);
    this.emit();
    this.updateGuideDisplay();
  }

  clearGuides(): void {
    this.guides = [];
    this.emit();
    this.updateGuideDisplay();
  }

  isOpen(): boolean {
    return this.open;
  }

  begin(mode: string): void {
    this.open = true;
    this.mode = mode === 'select' || mode === 'resize' || mode === 'pathedit' || mode === 'path' ? mode : 'idle';
    this.resizeMode = String(this.canvas?.getCurrentResizeMode?.() || '');
    this.hold = emptyHold();
    this.visualHold = emptyHold();
    this.metadata = [];
    smartGuideRenderer.remeasure();
    smartGuideRenderer.setScale(this.readScale());
    smartGuideRenderer.clear();
    this.lastDx = 0;
    this.lastDy = 0;
    this.moved = false;
    this.startPointer = {
      x: Number(this.canvas?.getRStartX?.() ?? 0),
      y: Number(this.canvas?.getRStartY?.() ?? 0),
    };
    this.targets = this.collectTargets();
    this.nodes = this.collectNodes();
    this.ensureGeom(true);
    this.startBox = this.subjectBox();
    this.startNode = this.grabbedNode();
    if (this.mode === 'select' && this.startBox) {
      this.hold = seedAlignmentHold(this.inputFor(this.startBox, null, null, 'object'));
    } else if (this.mode === 'pathedit' && this.startNode) {
      this.hold = seedAlignmentHold(this.inputFor(
        { x: this.startNode.x, y: this.startNode.y, width: 0, height: 0 },
        null,
        null,
        'node',
      ));
    }
  }

  move(x: number, y: number): { dx: number; dy: number } {
    if (!this.startBox || !this.startPointer) {
      return { dx: x - (this.startPointer?.x ?? x), dy: y - (this.startPointer?.y ?? y) };
    }
    const freeDx = x - this.startPointer.x;
    const freeDy = y - this.startPointer.y;
    const free = {
      x: this.startBox.x + freeDx,
      y: this.startBox.y + freeDy,
      width: this.startBox.width,
      height: this.startBox.height,
    };
    const result = resolveSnap(this.inputFor(free, null, null, 'object'));
    this.hold = result.hold;
    this.visualHold = result.visualHold;
    this.metadata = result.metadata;
    this.publishGuides();
    this.lastDx = result.x - this.startBox.x;
    this.lastDy = result.y - this.startBox.y;
    this.moved = true;
    return { dx: this.lastDx, dy: this.lastDy };
  }

  resizeDelta(dx: number, dy: number): { dx: number; dy: number } | null {
    if (!this.startBox || this.mode !== 'resize') return null;
    const movingX = this.resizeMode.includes('e') ? 'right' as const : this.resizeMode.includes('w') ? 'left' as const : null;
    const movingY = this.resizeMode.includes('s') ? 'bottom' as const : this.resizeMode.includes('n') ? 'top' as const : null;
    const free: SnapBox = { ...this.startBox };
    if (movingX === 'right') free.width = this.startBox.width + dx;
    if (movingX === 'left') {
      free.x = this.startBox.x + dx;
      free.width = this.startBox.width - dx;
    }
    if (movingY === 'bottom') free.height = this.startBox.height + dy;
    if (movingY === 'top') {
      free.y = this.startBox.y + dy;
      free.height = this.startBox.height - dy;
    }
    const result = resolveSnap(this.inputFor(free, movingX, movingY, 'object'));
    this.hold = result.hold;
    this.visualHold = result.visualHold;
    this.metadata = result.metadata;
    this.publishGuides();
    let nextDx = dx;
    let nextDy = dy;
    if (movingX === 'right') nextDx = boxRight(result) - boxRight(this.startBox);
    if (movingX === 'left') nextDx = result.x - this.startBox.x;
    if (movingY === 'bottom') nextDy = boxBottom(result) - boxBottom(this.startBox);
    if (movingY === 'top') nextDy = result.y - this.startBox.y;
    this.lastDx = nextDx;
    this.lastDy = nextDy;
    this.moved = true;
    return { dx: nextDx, dy: nextDy };
  }

  snapNodeMouse(gripX: number, gripY: number): { x: number; y: number } | null {
    const path = this.canvas?.getPathObj?.();
    if (!path?.elem || path.dragctrl) return null;
    const local = this.canvas.getPointFromGrip?.({ x: gripX, y: gripY }, path);
    if (!local) return null;
    const root = this.localToRoot(path.elem, local.x, local.y);
    if (!root) return null;
    const result = resolveSnap(this.inputFor(
      { x: root.x, y: root.y, width: 0, height: 0 },
      null,
      null,
      'node',
    ));
    this.hold = result.hold;
    this.visualHold = result.visualHold;
    this.metadata = result.metadata;
    this.publishGuides();
    const back = this.rootToLocal(path.elem, result.x, result.y);
    if (!back) return null;
    const grip = this.canvas.getGripPt?.({ path }, back);
    if (!grip) return null;
    this.moved = true;
    return { x: grip.x, y: grip.y };
  }

  snapDrawPoint(x: number, y: number): { x: number; y: number } {
    const result = resolveSnap(this.inputFor(
      { x, y, width: 0, height: 0 },
      null,
      null,
      'draw',
    ));
    this.hold = result.hold;
    this.visualHold = result.visualHold;
    this.metadata = result.metadata;
    this.publishGuides();
    return { x: result.x, y: result.y };
  }

  shouldSkipHistory(): boolean {
    return this.moved && Math.abs(this.lastDx) < 1e-6 && Math.abs(this.lastDy) < 1e-6;
  }

  nodeUnchanged(): boolean {
    if (!this.startNode) return false;
    const path = this.canvas?.getPathObj?.();
    const index = path?.cur_pt;
    const seg = path?.segs?.[index];
    if (!path?.elem || !seg?.item) return false;
    const root = this.localToRoot(path.elem, Number(seg.item.x) || 0, Number(seg.item.y) || 0);
    if (!root) return false;
    return Math.hypot(root.x - this.startNode.x, root.y - this.startNode.y) < 1e-4;
  }

  allowGuides(): void {
    this.visualSuspended = false;
  }

  hideGuides(): void {
    this.visualSuspended = true;
    smartGuideRenderer.clear();
  }

  updateGuideDisplay(): void {
    if (this.visualSuspended) {
      smartGuideRenderer.clear();
      return;
    }
    const scale = this.readScale();
    const guides = this.guides.filter((guide) => guide.visible && guide.enabled);
    if (guides.length) {
      smartGuideRenderer.setScale(scale);
      smartGuideRenderer.show([], [], guides);
    } else {
      smartGuideRenderer.clear();
    }
  }

  beginGuideDrag(orientation: GuideOrientation, startPosition: number, pointerX: number, pointerY: number): void {
    this.open = true;
    this.mode = 'guide';
    this.guideDrag = {
      id: null,
      orientation,
      startPosition,
      pointerStart: { x: pointerX, y: pointerY },
    };
    smartGuideRenderer.remeasure();
    smartGuideRenderer.setScale(this.readScale());
    smartGuideRenderer.clear();
  }

  beginGuideMove(guideId: string, pointerX: number, pointerY: number): void {
    const guide = this.guides.find((g) => g.id === guideId);
    if (!guide) return;
    this.open = true;
    this.mode = 'guide';
    this.guideDrag = {
      id: guideId,
      orientation: guide.orientation,
      startPosition: guide.position,
      pointerStart: { x: pointerX, y: pointerY },
    };
    smartGuideRenderer.remeasure();
    smartGuideRenderer.setScale(this.readScale());
  }

  moveGuideDrag(pointerX: number, pointerY: number): { position: number; changed: boolean } {
    if (this.mode !== 'guide' || !this.guideDrag.orientation) {
      return { position: 0, changed: false };
    }
    const scale = this.readScale();
    const deltaPointer = this.guideDrag.orientation === 'vertical'
      ? pointerX - this.guideDrag.pointerStart.x
      : pointerY - this.guideDrag.pointerStart.y;
    const deltaDocument = this.guideDrag.orientation === 'vertical'
      ? deltaPointer / scale.x
      : deltaPointer / scale.y;
    const newPosition = this.guideDrag.startPosition + deltaDocument;
    const changed = Math.abs(newPosition - this.guideDrag.startPosition) > 1e-6;

    // Actualizar guía temporalmente para visualización
    if (this.guideDrag.id) {
      const index = this.guides.findIndex((g) => g.id === this.guideDrag.id);
      if (index >= 0) {
        this.guides[index] = { ...this.guides[index], position: newPosition };
      }
    } else {
      // Guía temporal para visualización durante creación
      const tempGuide: GuideRecord = {
        id: 'temp',
        orientation: this.guideDrag.orientation,
        position: newPosition,
        visible: true,
        enabled: true,
      };
      smartGuideRenderer.show([], [], [tempGuide]);
    }

    return { position: newPosition, changed };
  }

  endGuideDrag(): { created: boolean; moved: boolean; deleted: boolean; guide: GuideRecord | null } {
    if (this.mode !== 'guide') {
      return { created: false, moved: false, deleted: false, guide: null };
    }

    const currentGuide = this.guideDrag.id
      ? this.guides.find((g) => g.id === this.guideDrag.id)
      : null;

    let created = false;
    let moved = false;
    let deleted = false;
    let guide: GuideRecord | null = null;

    if (this.guideDrag.id && currentGuide) {
      // Terminar mover guía
      if (Math.abs(currentGuide.position - this.guideDrag.startPosition) > 1e-6) {
        moved = true;
        guide = { ...currentGuide };
      } else {
        // No hubo cambio, restaurar posición original
        const index = this.guides.findIndex((g) => g.id === this.guideDrag.id);
        if (index >= 0) {
          this.guides[index] = { ...this.guides[index], position: this.guideDrag.startPosition };
        }
      }
    } else if (!this.guideDrag.id) {
      // Terminar crear guía
      const newPosition = this.guideDrag.startPosition; // Posición final calculada en moveGuideDrag

      // Determinar si se creó una guía válida (posición dentro del documento)
      const isValid = Math.abs(newPosition - this.guideDrag.startPosition) > 1;

      if (isValid) {
        created = true;
        const newGuide: GuideRecord = {
          id: `guide-${Date.now()}`,
          orientation: this.guideDrag.orientation!,
          position: newPosition,
          visible: true,
          enabled: true,
        };
        this.guides.push(newGuide);
        guide = newGuide;
      }
    }

    this.open = false;
    this.mode = 'idle';
    this.guideDrag = { id: null, orientation: null, startPosition: 0, pointerStart: { x: 0, y: 0 } };
    this.updateGuideDisplay();

    return { created, moved, deleted, guide };
  }

  deleteGuide(guideId: string): void {
    this.removeGuide(guideId);
  }

  end(): void {
    this.open = false;
    this.mode = 'idle';
    this.visualSuspended = false;
    this.visualHold = emptyHold();
    this.targets = [];
    this.nodes = [];
    this.metadata = [];
    this.geom = emptyIndex();
    this.geomKey = '';
    smartGuideRenderer.clear();
  }

  visualBoxOf(elem: Element): SnapBox | null {
    const root = this.rootGroup();
    if (!root) return null;
    return this.visualBox(elem, root);
  }

  private canvasApi() {
    return {
      isOpen: () => this.isOpen(),
      begin: (mode: string) => this.begin(mode),
      move: (x: number, y: number) => this.move(x, y),
      resizeDelta: (dx: number, dy: number) => this.resizeDelta(dx, dy),
      snapNodeMouse: (x: number, y: number) => this.snapNodeMouse(x, y),
      snapDrawPoint: (x: number, y: number) => this.snapDrawPoint(x, y),
      shouldSkipHistory: () => this.shouldSkipHistory(),
      nodeUnchanged: () => this.nodeUnchanged(),
      end: () => this.end(),
      beginGuideDrag: (orientation: string, startPosition: number, pointerX: number, pointerY: number) =>
        this.beginGuideDrag(orientation as 'horizontal' | 'vertical', startPosition, pointerX, pointerY),
      beginGuideMove: (guideId: string, pointerX: number, pointerY: number) =>
        this.beginGuideMove(guideId, pointerX, pointerY),
      moveGuideDrag: (pointerX: number, pointerY: number) =>
        this.moveGuideDrag(pointerX, pointerY),
      endGuideDrag: () => this.endGuideDrag(),
      deleteGuide: (guideId: string) => this.deleteGuide(guideId),
      updateGuideDisplay: () => this.updateGuideDisplay(),
    };
  }

  private publishGuides(): void {
    if (this.visualSuspended || !this.settings.smartGuides) {
      smartGuideRenderer.clear();
      return;
    }
    const scale = this.readScale();
    const marks = marksFromMetadata(this.metadata, scale, true);
    const points = pointsFromMetadata(this.metadata, scale, true);
    const guides = this.guides.filter((guide) => guide.visible && guide.enabled);
    if (marks.length || points.length || guides.length) {
      smartGuideRenderer.setScale(scale);
      smartGuideRenderer.show(marks, points, guides);
    } else {
      smartGuideRenderer.clear();
    }
  }

  private emit(): void {
    this.listeners.forEach((listener) => listener());
  }

  private rootGroup(): SVGGraphicsElement | null {
    const content = this.canvas?.getSvgContent?.() as SVGSVGElement | undefined;
    const group = content?.querySelector?.('g');
    return group instanceof SVGGraphicsElement ? group : null;
  }

  private readScale(): ScreenScale {
    const root = this.rootGroup();
    const ctm = root?.getScreenCTM?.();
    if (!ctm) return { x: 1, y: 1, originX: 0, originY: 0 };
    return {
      x: Math.hypot(ctm.a, ctm.b) || 1,
      y: Math.hypot(ctm.c, ctm.d) || 1,
      originX: ctm.e,
      originY: ctm.f,
    };
  }

  private visualBox(elem: Element, root: SVGGraphicsElement): SnapBox | null {
    const graphic = elem as SVGGraphicsElement;
    if (typeof graphic.getBBox !== 'function' || typeof graphic.getScreenCTM !== 'function') return null;
    let bb: DOMRect;
    try {
      bb = graphic.getBBox();
    } catch {
      return null;
    }
    const ctm = graphic.getScreenCTM();
    const rootCtm = root.getScreenCTM();
    const svg = graphic.ownerSVGElement;
    if (!ctm || !rootCtm || !svg) return null;
    const stroke = graphic.getAttribute('stroke');
    const width = Number(graphic.getAttribute('stroke-width'));
    const pad = stroke && stroke !== 'none' && Number.isFinite(width) && width > 0 ? width / 2 : 0;
    const toRoot = rootCtm.inverse().multiply(ctm);
    const corners = [
      [bb.x - pad, bb.y - pad],
      [bb.x + bb.width + pad, bb.y - pad],
      [bb.x - pad, bb.y + bb.height + pad],
      [bb.x + bb.width + pad, bb.y + bb.height + pad],
    ];
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const [x, y] of corners) {
      const point = svg.createSVGPoint();
      point.x = x;
      point.y = y;
      const mapped = point.matrixTransform(toRoot);
      minX = Math.min(minX, mapped.x);
      minY = Math.min(minY, mapped.y);
      maxX = Math.max(maxX, mapped.x);
      maxY = Math.max(maxY, mapped.y);
    }
    if (!Number.isFinite(minX) || !Number.isFinite(minY)) return null;
    return { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
  }

  private localToRoot(elem: SVGGraphicsElement, x: number, y: number): SnapPoint | null {
    const root = this.rootGroup();
    const ctm = elem.getScreenCTM?.();
    const rootCtm = root?.getScreenCTM?.();
    const svg = elem.ownerSVGElement;
    if (!ctm || !rootCtm || !svg) return null;
    const point = svg.createSVGPoint();
    point.x = x;
    point.y = y;
    const screen = point.matrixTransform(ctm);
    const mapped = screen.matrixTransform(rootCtm.inverse());
    return { x: mapped.x, y: mapped.y };
  }

  private rootToLocal(elem: SVGGraphicsElement, x: number, y: number): SnapPoint | null {
    const root = this.rootGroup();
    const ctm = elem.getScreenCTM?.();
    const rootCtm = root?.getScreenCTM?.();
    const svg = elem.ownerSVGElement;
    if (!ctm || !rootCtm || !svg) return null;
    const point = svg.createSVGPoint();
    point.x = x;
    point.y = y;
    const screen = point.matrixTransform(rootCtm);
    const mapped = screen.matrixTransform(ctm.inverse());
    return { x: mapped.x, y: mapped.y };
  }

  private selectedElements(): Element[] {
    const selected = (this.canvas?.getSelectedElements?.() || []).filter(Boolean) as Element[];
    if (this.mode === 'pathedit') {
      const edited = this.canvas?.getPathObj?.()?.elem as Element | undefined;
      if (edited) return [edited];
    }
    return selected;
  }

  private excluded(elem: Element): boolean {
    return this.selectedElements().some((selected) => selected === elem || selected.contains(elem) || elem.contains(selected));
  }

  private subjectBox(): SnapBox | null {
    const root = this.rootGroup();
    if (!root) return null;
    const boxes = this.selectedElements()
      .map((elem) => this.visualBox(elem, root))
      .filter((box): box is SnapBox => Boolean(box));
    return unionBoxes(boxes);
  }

  private collectTargets(): { id: string; box: SnapBox }[] {
    const root = this.rootGroup();
    const content = this.canvas?.getSvgContent?.() as Element | undefined;
    if (!root || !content) return [];
    const found: Element[] = [];
    const walk = (elem: Element) => {
      const tag = elem.tagName.toLowerCase();
      if (SKIP_TAGS.has(tag) || elem.id === 'selectorParentGroup' || elem.id === 'canvasBackground') return;
      if (SHAPE_TAGS.has(tag)) found.push(elem);
      if (tag === 'g' || tag === 'svg' || tag === 'a') {
        for (const child of [...elem.children]) walk(child);
      }
    };
    walk(content);
    const boxes: { id: string; box: SnapBox }[] = [];
    found.forEach((elem, index) => {
      if (this.excluded(elem) || this.isLocked(elem)) return;
      const box = this.visualBox(elem, root);
      if (!box) return;
      boxes.push({ id: elem.id || `anon-${index}`, box });
    });
    return boxes;
  }

  private anchorsOf(elem: SVGPathElement): { x: number; y: number; index: number }[] {
    const list = (elem as SVGPathElement & { pathSegList?: { numberOfItems: number; getItem: (index: number) => any } }).pathSegList;
    if (!list) return [];
    const out: { x: number; y: number; index: number }[] = [];
    let cx = 0;
    let cy = 0;
    let sx = 0;
    let sy = 0;
    for (let index = 0; index < list.numberOfItems; index += 1) {
      const seg = list.getItem(index) as any;
      const type = seg.pathSegType;
      if (type === 1) {
        cx = sx;
        cy = sy;
        continue;
      }
      let x = cx;
      let y = cy;
      if (type === 12) x = seg.x;
      else if (type === 13) x = cx + seg.x;
      else if (type === 14) y = seg.y;
      else if (type === 15) y = cy + seg.y;
      else if (type % 2 === 0) {
        x = seg.x;
        y = seg.y;
      } else {
        x = cx + (seg.x || 0);
        y = cy + (seg.y || 0);
      }
      if (type === 2 || type === 3) {
        sx = x;
        sy = y;
      }
      cx = x;
      cy = y;
      out.push({ x, y, index });
    }
    return out;
  }

  private collectNodes(): CachedNode[] {
    const content = this.canvas?.getSvgContent?.() as Element | undefined;
    if (!content) return [];
    const edited = this.canvas?.getPathObj?.();
    const skipped = new Set<number>((edited?.selected_pts || []).filter((index: unknown) => Number.isInteger(index)));
    if (Number.isInteger(edited?.cur_pt)) skipped.add(edited.cur_pt);
    const nodes: CachedNode[] = [];
    const paths = [...content.querySelectorAll('path')] as SVGPathElement[];
    for (const elem of paths) {
      if (this.isLocked(elem)) continue;
      if (elem.closest('#selectorParentGroup')) continue;
      const anchors = edited?.elem === elem && edited?.segs
        ? edited.segs.map((seg: any, index: number) => ({
          x: Number(seg?.item?.x),
          y: Number(seg?.item?.y),
          index,
          type: seg?.item?.pathSegType,
        })).filter((anchor: { x: number; y: number; type: number }) => anchor.type !== 1 && Number.isFinite(anchor.x) && Number.isFinite(anchor.y))
        : this.anchorsOf(elem);
      for (const anchor of anchors) {
        if (edited?.elem === elem && skipped.has(anchor.index)) continue;
        if (!Number.isFinite(anchor.x) || !Number.isFinite(anchor.y)) continue;
        const root = this.localToRoot(elem, anchor.x, anchor.y);
        if (!root) continue;
        const sourceId = elem.id || 'path';
        nodes.push({
          id: `node:${sourceId}:${anchor.index}`,
          sourceId,
          x: root.x,
          y: root.y,
        });
      }
    }
    return nodes;
  }

  private grabbedNode(): SnapPoint | null {
    const path = this.canvas?.getPathObj?.();
    const seg = path?.segs?.[path?.cur_pt];
    if (!path?.elem || !seg?.item) return null;
    return this.localToRoot(path.elem, Number(seg.item.x) || 0, Number(seg.item.y) || 0);
  }

  private ensureGeom(force: boolean): void {
    const entries = this.collectGeomEntries();
    const key = entries.map((entry) => `${entry.id}|${entry.d}|${entry.matrix.join(',')}`).join('\n');
    if (!force && key === this.geomKey) return;
    this.geomKey = key;
    this.geom = indexGeometry(entries);
  }

  private collectGeomEntries(): { id: string; d: string; matrix: Affine }[] {
    const root = this.rootGroup();
    const content = this.canvas?.getSvgContent?.() as Element | undefined;
    if (!root || !content) return [];
    const entries: { id: string; d: string; matrix: Affine }[] = [];
    const walk = (elem: Element) => {
      const tag = elem.tagName.toLowerCase();
      if (tag === 'use' || tag === 'defs' || SKIP_TAGS.has(tag)) return;
      if (elem.id === 'selectorParentGroup' || elem.closest('#selectorParentGroup')) return;
      if (tag === 'g' || tag === 'svg' || tag === 'a') {
        for (const child of [...elem.children]) walk(child);
        return;
      }
      if (tag !== 'path' && tag !== 'line') return;
      if (this.excluded(elem) || this.isLocked(elem)) return;
      const d = tag === 'path'
        ? (elem.getAttribute('d') || '')
        : `M${elem.getAttribute('x1') || 0},${elem.getAttribute('y1') || 0} L${elem.getAttribute('x2') || 0},${elem.getAttribute('y2') || 0}`;
      if (!d.trim()) return;
      const graphic = elem as SVGGraphicsElement;
      entries.push({
        id: elem.id || `geom-${entries.length}`,
        d,
        matrix: matrixToAncestor(graphic, root) as Affine,
      });
    };
    walk(content);
    return entries;
  }

  private geomPointsFor(
    box: SnapBox,
    mode: 'object' | 'node' | 'draw',
    movingX: 'left' | 'right' | null,
    movingY: 'top' | 'bottom' | null,
    scale: ScreenScale,
  ): GeomPoint[] {
    if (!this.geom.points.length && !this.geom.segments.length) return [];
    const threshold = this.settings.magnetThresholdCssPx;
    if (mode === 'node') {
      return [
        ...staticPointsNear(this.geom, { x: box.x, y: box.y, width: 0, height: 0 }, scale, threshold),
        ...feetNearPoint(this.geom, { x: box.x, y: box.y }, scale, threshold),
      ];
    }
    if (mode === 'object' && movingX === null && movingY === null) {
      return [
        ...staticPointsNear(this.geom, box, scale, threshold),
        ...feetNearBox(this.geom, box, scale, threshold),
      ];
    }
    return [];
  }

  private inputFor(
    box: SnapBox,
    movingX: 'left' | 'right' | null,
    movingY: 'top' | 'bottom' | null,
    mode: 'object' | 'node' | 'draw',
  ): ResolveSnapInput {
    const guides = activeGuides(this.guides, this.settings.guideSnap && this.settings.snapEnabled);
    const detectObjects = this.settings.objectSnap || this.settings.smartGuides;
    const scaleNow = this.readScale();
    this.ensureGeom(false);
    const geomPoints = this.geomPointsFor(box, mode, movingX, movingY, scaleNow);
    let axisCandidates: AxisCandidate[] = [];
    if (mode === 'object' && movingX === null && movingY === null) {
      axisCandidates = [
        ...(detectObjects ? objectAxisCandidates(box, this.targets) : []),
        ...(detectObjects ? geometryAxisCandidates(box, geomPoints) : []),
        ...guideAxisCandidates(box, guides),
      ];
    } else if (mode === 'object') {
      axisCandidates = [
        ...(detectObjects ? movingEdgeCandidates(box, this.targets, movingX, movingY) : []),
        ...pointGuideCandidates({ x: box.x, y: box.y }, guides, {
          left: movingX === 'left' ? boxLeft(box) : undefined,
          right: movingX === 'right' ? boxRight(box) : undefined,
          top: movingY === 'top' ? boxTop(box) : undefined,
          bottom: movingY === 'bottom' ? boxBottom(box) : undefined,
        }),
      ];
    } else {
      const point = mode === 'node' ? (this.freeNode(box) || { x: box.x, y: box.y }) : { x: box.x, y: box.y };
      axisCandidates = pointGuideCandidates(point, guides, { pointX: point.x, pointY: point.y });
    }
    const point = mode === 'object' ? null : { x: box.x, y: box.y };
    return {
      mode,
      box,
      point,
      axisCandidates,
      pointCandidates: mode === 'node' && this.settings.nodeSnap
        ? [...nodePointCandidates(this.nodes), ...geometryPointCandidates(geomPoints)]
        : [],
      scale: scaleNow,
      snapEnabled: this.settings.snapEnabled,
      gridSnap: this.settings.gridSnap,
      objectSnap: this.settings.objectSnap,
      nodeSnap: this.settings.nodeSnap,
      guideSnap: this.settings.guideSnap,
      smartGuides: this.settings.smartGuides,
      pixelSnap: this.settings.pixelSnap,
      gridStep: this.settings.gridStep,
      gridOriginX: this.settings.gridOriginX,
      gridOriginY: this.settings.gridOriginY,
      thresholdCss: this.settings.magnetThresholdCssPx,
      slackCss: this.settings.releaseSlackCssPx,
      hold: this.hold,
      visualHold: this.visualHold,
      movingX,
      movingY,
    };
  }

  private freeNode(box: SnapBox): SnapPoint {
    return { x: box.x, y: box.y };
  }
}

export const snapController = new SnapController();
