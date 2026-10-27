/**
 * ISvgEngineAdapter - Official Engine Boundary Interface for CreativeCR Logo Creator Studio PRO.
 *
 * All operations triggered from the CreativeCR UI (creation, transformation, styling,
 * grouping, layers, undo/redo, export) MUST pass through this adapter.
 *
 * Direct DOM append operations bypassing the engine are strictly disallowed
 * for operations that belong to document history.
 *
 * Single Source of Truth: The live SVG Content DOM (#svgcontent)
 */

export interface SelectedElementState {
  id: string;
  tagName: string;
  x: number;
  y: number;
  width: number;
  height: number;
  fill: string;
  fillOpacity: number;
  stroke: string;
  strokeWidth: number;
  strokeOpacity: number;
  strokeDashArray: string;
  strokeLinecap: string;
  strokeLinejoin: string;
  opacity: number;
  rotation: number;
  rx?: number;
  ry?: number;
  fontSize?: number;
  fontFamily?: string;
  fontWeight?: string;
  fontStyle?: string;
  letterSpacing?: number;
  textAnchor?: 'start' | 'middle' | 'end';
  textContent?: string;
  isTextOnPath?: boolean;
}

export interface SvgTreeNode {
  id: string;
  name: string;
  type: 'layer' | 'group' | 'rect' | 'circle' | 'ellipse' | 'path' | 'text' | 'image' | 'star' | 'polygon' | 'element';
  tagName: string;
  isVisible: boolean;
  isLocked: boolean;
  isSelected: boolean;
  opacity: number;
  blendMode: string;
  expanded?: boolean;
  children: SvgTreeNode[];
  parentId?: string | null;
}

export interface CanvasLayer {
  name: string;
  isVisible: boolean;
  isLocked: boolean;
}

export interface PathNodeInfo {
  index: number;
  x: number;
  y: number;
  type: 'corner' | 'smooth' | 'symmetric';
  segType: number;
  handleIn?: { x: number; y: number } | null;
  handleOut?: { x: number; y: number } | null;
}

export interface PathState {
  isEditing: boolean;
  elementId: string | null;
  selectedPoints: number[];
  currentNode: PathNodeInfo | null;
  nodesCount: number;
  isClosed: boolean;
  nodes?: PathNodeInfo[];
}

export type AdapterEventListener = (event: string, data?: any) => void;

export interface ISvgEngineAdapter {
  // Lifecycle & Engine Access
  init(container: HTMLElement, config?: any): Promise<any>;
  setCanvasInstance(canvas: any, workarea?: HTMLElement): void;
  isReady(): boolean;
  getCanvas(): any;
  getSvgContent(): SVGSVGElement | null;
  getResolution(): { w: number; h: number };

  // Subscriptions & Reactive Events
  subscribe(listener: AdapterEventListener): () => void;
  notify(event: string, data?: any): void;

  // Tools & Interaction Modes
  setTool(toolName: string): void;
  getCurrentTool(): string;

  // Selections & Multi-Selection
  selectOnly(elements: Element[], showGrips?: boolean): void;
  addToSelection(elements: Element[], showGrips?: boolean): void;
  clearSelection(): void;
  selectAll(): void;
  getSelectedElements(): Element[];
  getSelectedState(): SelectedElementState | null;
  getSelectedElementsCount(): number;
  isMultiSelection(): boolean;
  getMultiSelectionBBox(): { x: number; y: number; width: number; height: number } | null;
  selectNodes(nodeIds: string[], addToExisting?: boolean): void;

  insertStar(points?: number, outerRadius?: number, innerRadius?: number, cx?: number, cy?: number): SVGElement | null;
  insertPolygon(sides?: number, radius?: number, cx?: number, cy?: number): SVGElement | null;
  insertRect(x?: number, y?: number, width?: number, height?: number): SVGElement | null;
  insertPolyline(points: { x: number; y: number }[]): SVGElement | null;
  clientToLayer(clientX: number, clientY: number): { x: number; y: number } | null;
  showCurvePreview(d: string, guides?: string): void;
  commitCurvePreview(closed: boolean): SVGElement | null;
  cancelCurvePreview(): void;
  /** Curva el tramo de la figura que está bajo el puntero. */
  bendSegment(clientX: number, clientY: number, phase: 'down' | 'move' | 'up'): boolean;
  insertShield(x?: number, y?: number, width?: number, height?: number): SVGElement | null;
  insertCircle(cx?: number, cy?: number, radius?: number): SVGElement | null;
  insertText(text: string, x?: number, y?: number): SVGElement | null;
  insertPredefinedShape(shapeD: string, title?: string): SVGElement | null;
  importSvgSnippet(svgContent: string): SVGElement | null;
  /** Inserta los hijos de un SVG como elementos reales en la capa actual, con deshacer. */
  insertSvgGroup(svgContent: string): SVGElement | null;
  /** Marca la selección como símbolo o nombre. Una sola pieza de cada tipo. Deshacer restaura el atributo. */
  tagSelectionAsBrandPart(part: 'symbol' | 'wordmark'): boolean;

  // Object Mutations & Transformations
  moveSelection(dx: number, dy: number): void;
  setPosition(x: number, y: number): void;
  setX(x: number): void;
  setY(y: number): void;
  setDimensions(width: number, height: number): void;
  setWidth(width: number): void;
  setHeight(height: number): void;
  setRotation(angle: number): void;
  rotateBy(degrees: number): void;
  smartFill(clientX: number, clientY: number): Promise<SVGElement | null>;
  setCornerRadius(rx: number): void;
  align(alignment: 'left' | 'center' | 'right' | 'top' | 'middle' | 'bottom', relativeTo?: 'page' | 'selected' | 'keyObject', keyElementId?: string): void;
  distribute(axis: 'h' | 'v'): void;
  /**
   * Única entrada de booleana desde la UI.
   * union, subtract, intersect, exclude y divide calculan en TransientGeometryEngine
   * y escriben el SVG solo con un BatchCommand de UndoMgr.
   * A es el objeto al frente. Subtract = A − B. Intersect = A ∩ B.
   * Exclude = (A − B) ∪ (B − A). Divide reparte el solape en paths vivos.
   * Un resultado sin área no muta el DOM ni el historial.
   */
  applyBoolean(operation: 'union' | 'subtract' | 'intersect' | 'exclude' | 'divide'): Promise<SVGElement | null>;
  booleanUnion(): Promise<SVGElement | null>;
  /**
   * Varios `<path>` pasan a un solo path con sus subpaths, de atrás hacia delante.
   * No usa el Boolean Core ni Paper.js. El fill-rule y el estilo salen del path de delante.
   * Un operando que no sea path, o un `d` ilegible, no muta.
   */
  compoundPath(): Promise<SVGElement | null>;
  /**
   * Separa un `<path>` por cada subpath que empieza en M/m, sin reescribir el `d`.
   * Un solo subpath, o un objeto que no sea path, no muta. El estilo, el fill-rule
   * y el transform se copian a cada pieza.
   */
  breakApart(): Promise<SVGElement | null>;
  /**
   * Une dos extremos en un contorno continuo. No es Compound Path.
   * Con la herramienta de nodos, exige exactamente dos extremos.
   * Sin nodos, cierra el único subpath abierto o une dos paths abiertos.
   * Distancia <= 0.001 suelda. Si es mayor, inserta una línea. No mueve la geometría.
   */
  joinPaths(): Promise<SVGElement | null>;
  /**
   * Corta en un nodo interior que ya existe. No inserta nodos ni parte segmentos.
   * Un path abierto queda en dos objetos. Un path cerrado queda en un solo objeto abierto.
   */
  splitPath(): Promise<SVGElement | null>;
  /**
   * Quita nodos dentro de la tolerancia local del d. Por defecto 0.5.
   * Conserva arcos, la familia de cada segmento, los subpaths y el transform.
   * Si no puede quitar nodos, no muta.
   */
  simplifyPath(tolerance?: number): Promise<SVGElement | null>;
  /**
   * Reducir nodos. `amount` va de 1 a 100 y se mide sobre el tamaño del trazado.
   * Quita anclas dentro de esa tolerancia y reorienta las manillas que quedan.
   * Devuelve cuántos trazados cambiaron.
   */
  reduceNodes(amount?: number): Promise<number>;
  /** Entra en los nodos de la figura que está bajo el puntero. */
  editShapeAt(clientX: number, clientY: number): boolean;
  /**
   * Reorienta manillas donde una cúbica entra y otra sale.
   * No es el Smooth de un nodo. No convierte líneas ni arcos.
   * Si no hay un cruce cúbica-cúbica que cambiar, no muta.
   */
  smoothPath(): Promise<SVGElement | null>;
  /**
   * Corta el path con un segmento recto en puntos que todavía no son nodos.
   * Los puntos están en el espacio del padre. No es Split, Divide ni Eraser.
   * Sin cruce válido no muta.
   */
  knife(x1: number, y1: number, x2: number, y2: number): Promise<SVGElement | null>;
  /**
   * Borra la parte del path que cae dentro de la cápsula de un trazo.
   * Los puntos están en el espacio del padre. El radio también.
   * Sin un recorte válido no muta. No es Subtract ni Knife.
   */
  eraser(points: { x: number; y: number }[], radius: number): Promise<SVGElement | null>;
  /** Recorta las figuras al rectángulo de pantalla. Devuelve cuántas cambiaron. */
  crop(left: number, top: number, right: number, bottom: number): Promise<number>;
  /** Elimina el segmento virtual bajo el puntero. */
  deleteVirtualSegment(clientX: number, clientY: number): Promise<boolean>;
  setKeyObjectId(id: string | null): void;
  getKeyObjectId(): string | null;
  flipHorizontal(): void;
  flipVertical(): void;

  // Attributes & Styling
  setFill(color: string): void;
  setStroke(color: string): void;
  applyGradient(target: 'fill' | 'stroke', data: import('../geometry/gradientEngine').GradientData): string | null;
  getGradientData(urlOrId: string): import('../geometry/gradientEngine').GradientData | null;
  setStrokeWidth(width: number): void;
  setOpacity(opacity: number): void;
  setFontFamily(fontFamily: string): void;
  setFontSize(size: number): void;
  setTextContent(text: string): void;
  setLetterSpacing(spacing: number): void;
  setTextAnchor(anchor: 'start' | 'middle' | 'end'): void;
  setFontWeight(weight: string): void;
  setFontStyle(style: 'normal' | 'italic'): void;
  convertTextToOutlines(element?: SVGTextElement): Promise<boolean>;
  curveTextOnArc(side: 'top' | 'bottom', radius?: number): void;
  detachTextFromPath(): void;
  setStrokeDashArray(dash: string): void;
  setStrokeLinecap(cap: 'butt' | 'round' | 'square'): void;
  setStrokeLinejoin(join: 'miter' | 'round' | 'bevel'): void;
  convertToPath(element?: SVGElement): void;
  /** Convierte el trazo abierto seleccionado en un relleno con la misma punta y unión. */
  expandStroke(): SVGElement | null;
  convertSelectionToPath(): void;
  /** Convierte la selección a curvas y entra en la herramienta de forma. */
  editShape(): boolean;
  /** Alinea las manillas de todos los nodos del trazado en edición. */
  smoothAllNodes(): void;

  // Grouping & Stacking
  groupSelection(): void;
  ungroupSelection(): void;
  bringToFront(): void;
  sendToBack(): void;
  moveUp(): void;
  moveDown(): void;
  deleteSelection(): void;
  duplicateSelection(): void;
  powerClip(): boolean;
  releasePowerClip(): boolean;
  applyDropShadow(): boolean;
  applyBlockShadow(): boolean;
  applySilhouette(): boolean;
  applyExtrusion(): boolean;
  applyBlend(): boolean;
  applyDistortion(): boolean;
  applyEnvelope(): boolean;
  clearEffects(): boolean;

  // Path & Bézier Node Editing (F4.2 Professional Vector Tooling)
  toPathEditMode(elem?: SVGElement): void;
  exitPathEditMode(): void;
  isPathEditMode(): boolean;
  getPathState(): PathState;
  selectPathNode(index: number, addToSelection?: boolean): void;
  selectPathNodes(indices: number[]): void;
  clearPathNodeSelection(): void;
  movePathNode(dx: number, dy: number): void;
  setPathNodePosition(x: number, y: number): void;
  moveHandle(handle: 'in' | 'out', dx: number, dy: number): void;
  setHandlePosition(handle: 'in' | 'out', x: number, y: number): void;
  addPathNode(index?: number): void;
  deletePathNode(): void;
  setNodeType(type: 'corner' | 'smooth' | 'symmetric'): void;
  openPath(): void;
  closePath(): void;
  toggleOpenClosePath(): void;
  reversePath(): void;

  // Clipboard & History
  copy(): void;
  paste(): void;
  cut(): void;
  undo(): void;
  redo(): void;
  canUndo(): boolean;
  canRedo(): boolean;

  // Viewport, Wireframe & Zoom
  zoomIn(): void;
  zoomOut(): void;
  setZoom(zoomLevel: number): void;
  resetZoom(): void;
  getZoom(): number;
  toggleWireframe(): boolean;
  isWireframe(): boolean;

  // Hierarchical Layers & Tree Management
  getLayers(): CanvasLayer[];
  getLayerTree(): SvgTreeNode[];
  setCurrentLayer(name: string): void;
  createLayer(name: string): void;
  deleteCurrentLayer(): void;
  toggleLayerVisibility(name: string): void;
  toggleLayerLock(name: string): void;
  reorderNode(sourceId: string, targetId: string, position: 'before' | 'after' | 'inside'): boolean;
  toggleNodeVisibility(nodeId: string): void;
  toggleNodeLock(nodeId: string): void;
  setNodeBlendMode(nodeId: string, mode: string): void;
  renameNode(nodeId: string, newName: string): void;
  deleteNode(nodeId: string): void;
  isNodeLocked(nodeId: string): boolean;

  // Exports
  exportSVG(filename?: string): string;
  exportRaster(format?: 'png' | 'jpeg', scale?: number, filename?: string): Promise<any>;
  exportPDF(filename?: string): Promise<any>;
  exportCMX?(filename?: string): Promise<boolean>;
}
