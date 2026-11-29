/**
 * TRAXELIA Signature Icons 2.0 — Tipos y Contratos
 * Marca matriz: CreativeCR (creativecr.es)
 * Fase 1 & 2: Fundamentos, Tokens e Integración de Toolbox
 */

export type TraxIconSize = 16 | 20 | 24 | 32;

export type TraxIconState =
  | 'normal'
  | 'hover'
  | 'selected'
  | 'pressed'
  | 'disabled'
  | 'focus';

export type TraxThemeMode = 'dark' | 'light' | 'auto';

export type TraxIconFamily =
  | 'selection'
  | 'drawing'
  | 'node_editing'
  | 'shapes'
  | 'text'
  | 'transforms'
  | 'view'
  | 'color_fill'
  | 'booleans'
  | 'curves'
  | 'effects';

export interface TraxOpticalVariant {
  size: TraxIconSize;
  strokeWidth: number;
  simplifyHandles: boolean;
  padding: number;
}

export interface TraxSemanticTokens {
  base: string;
  stroke: string;
  selected: string;
  hover: string;
  pressed: string;
  disabled: string;
  focusRing: string;
  nodeActive: string;
  nodeControl: string;
  special: string;

  // Expanded Dual Theme Architecture Tokens
  primary: string;
  secondary: string;
  accentActive: string;
  panelBg: string;
  toolbarBg: string;
  border: string;
  separator: string;
  tooltipBg: string;
  selectionSurface: string;

  // TRAXELIA Signature Gradient Triad Tokens
  gradientCyan: string;
  gradientViolet: string;
  gradientMagenta: string;
  gradientCss: string;
  glow: string;
}

export type TraxVectorOpIconName =
  | 'boolean-weld'
  | 'boolean-trim'
  | 'boolean-intersect'
  | 'boolean-difference'
  | 'boolean-exclude'
  | 'boolean-combine'
  | 'path-combine'
  | 'boolean-break-apart'
  | 'path-break-apart'
  | 'boolean-simplify'
  | 'path-outline'
  | 'boolean-contour'
  | 'path-expand'
  | 'path-stroke-to-path';

export type TraxNodeOpIconName =
  | 'node-add'
  | 'node-delete'
  | 'node-join'
  | 'node-break'
  | 'node-to-curve'
  | 'node-to-line'
  | 'node-cusp'
  | 'node-smooth'
  | 'node-symmetrical'
  | 'path-close'
  | 'path-open'
  | 'path-reverse-direction'
  | 'path-simplify'
  | 'path-smooth-auto'
  | 'path-extend-to-meet'
  | 'path-split'
  | 'node-align-horizontal'
  | 'node-align-vertical';

export type TraxSignatureIconName =
  | 'tool-select'
  | 'tool-shape-edit'
  | 'tool-pen'
  | 'tool-freehand'
  | 'tool-rect'
  | 'tool-ellipse'
  | 'tool-text'
  | 'tool-fill-interactive'
  | 'tool-eyedropper'
  | 'tool-knife'
  | 'tool-zoom'
  | TraxVectorOpIconName
  | TraxNodeOpIconName;

export type TraxLegacyIconName =
  | 'select-cursor'
  | 'node-edit'
  | 'shape-polygon'
  | 'dimension-tool'
  | 'tool-eraser'
  | 'tool-bezier'
  | 'tool-contour'
  | 'tool-extrude'
  | 'tool-blend'
  | 'tool-distort'
  | 'tool-mesh'
  | 'tool-connector'
  | 'tool-artistic-media'
  | 'tool-smart-fill'
  | 'tool-transparency'
  | 'tool-shadow'
  | 'tool-envelope'
  | 'tool-block-shadow'
  | 'tool-pan'
  | 'tool-line'
  | 'tool-polyline'
  | 'tool-3point-curve'
  | 'tool-b-spline'
  | 'tool-calligraphy'
  | 'tool-spiral'
  | 'tool-star'
  | 'tool-complex-star'
  | 'tool-graph-paper'
  | 'tool-table'
  | 'tool-ruler'
  | 'tool-guidelines'
  | 'tool-live-sketch'
  | 'tool-smooth'
  | 'tool-smear'
  | 'tool-twirl'
  | 'tool-attract-repel'
  | 'tool-fill'
  | 'tool-crop'
  | 'tool-knife-slice'
  | 'tool-virtual-segment-delete'
  | 'tool-interactive-fill';

export type TraxIconId = TraxSignatureIconName | TraxLegacyIconName;

export interface TraxIconProps {
  name: TraxIconId;
  size?: TraxIconSize | number;
  state?: TraxIconState;
  theme?: TraxThemeMode;
  className?: string;
  title?: string;
  ariaLabel?: string;
}

