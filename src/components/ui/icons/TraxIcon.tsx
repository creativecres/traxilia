/**
 * TRAXELIA Signature Icons 2.0 — Fachada Maestra Retrocompatible
 * Marca matriz: CreativeCR (creativecr.es)
 * Fase 1 & 2: Fundamentos, Tokens e Integración de Toolbox
 *
 * Expone <TraxIcon name="..." /> preservando el contrato histórico de los 41 glifos
 * legacy y canalizando los 12 glifos canónicos hacia los componentes matemáticos de
 * TRAXELIA Signature Icons 2.0.
 */

import * as React from 'react';
import type { TraxIconProps } from './TraxIconTypes';
import { getTraxColorForState, getTraxTokens } from './TraxIconTokens';
import { resolveOpticalVariant } from './TraxIconVariants';
import {
  PilotSelect,
  PilotShapeEdit,
  PilotPen,
  PilotFreehand,
  PilotRect,
  PilotEllipse,
  PilotText,
  PilotInteractiveFill,
  PilotEyedropper,
  PilotKnife,
  PilotZoom,
} from './TraxIconPilot';
import {
  PilotBooleanWeld,
  PilotBooleanTrim,
  PilotBooleanIntersect,
  PilotBooleanDifference,
  PilotBooleanCombine,
  PilotBooleanBreakApart,
  PilotBooleanSimplify,
  PilotPathOutline,
  PilotPathExpand,
} from './TraxVectorOpsPilot';
import {
  PilotNodeAdd,
  PilotNodeDelete,
  PilotNodeJoin,
  PilotNodeBreak,
  PilotNodeToCurve,
  PilotNodeToLine,
  PilotNodeCusp,
  PilotNodeSmooth,
  PilotNodeSymmetrical,
  PilotPathClose,
  PilotPathOpen,
  PilotPathReverseDirection,
  PilotPathSimplify as PilotPathSimplifyNode,
  PilotPathSmoothAuto,
  PilotPathExtendToMeet,
  PilotPathSplit,
  PilotNodeAlignHorizontal,
  PilotNodeAlignVertical,
} from './TraxNodeOpsPilot';

// ============================================================================
// DICCIONARIO LEGACY (41 Glifos originales preservados sin regresión)
// ============================================================================
const LEGACY_GLYPHS: Record<string, React.ReactNode> = {
  'select-cursor': <path d="M4 3l12 12-5 1 4 7-2 1-4-7-5 4V3z" />,
  'node-edit': (
    <>
      <path d="M4 18c4-8 10-8 16 0" />
      <rect x="3" y="17" width="2" height="2" fill="currentColor" />
      <rect x="19" y="17" width="2" height="2" fill="currentColor" />
      <circle cx="12" cy="10" r="1.5" />
    </>
  ),
  'tool-crop': <path d="M6 2v14a2 2 0 0 0 2 2h14M2 6h14a2 2 0 0 1 2 2v14" />,
  'tool-knife-slice': <path d="m14 4-9 9 3 3 9-9zM3 21l3-3M18 8l3-3" />,
  'tool-eraser': <path d="m7 15 5 5h8v-4l-8-8zM14 3l6 6-5 5-6-6z" />,
  'tool-virtual-segment-delete': (
    <>
      <path d="M4 12h16M12 4v16" strokeDasharray="2 2" />
      <circle cx="12" cy="12" r="3" fill="none" />
      <path d="m10 10 4 4m0-4-4 4" />
    </>
  ),
  'tool-pan': <path d="M18 11V6a2 2 0 0 0-4 0v5M14 10V4a2 2 0 0 0-4 0v7M10 10.5V6a2 2 0 0 0-4 0v8a7 7 0 0 0 14 0v-2a2 2 0 0 0-2-2z" />,
  'tool-line': <line x1="4" y1="20" x2="20" y2="4" />,
  'tool-bezier': (
    <>
      <path d="M4 20C8 8 16 8 20 20" />
      <circle cx="8" cy="11" r="1.5" />
      <circle cx="16" cy="11" r="1.5" />
      <path d="M4 20l4-9M20 20l-4-9" strokeDasharray="1 2" strokeWidth={1} />
    </>
  ),
  'tool-polyline': <path d="M3 18l6-10 6 7 6-11" />,
  'tool-3point-curve': <path d="M4 19c2-9 12-11 16-1M12 9v2" strokeDasharray="1 1" />,
  'tool-b-spline': <path d="M3 17c3-3 5-11 9-11s6 8 9 5" strokeDasharray="3 1" />,
  'tool-smart-fill': (
    <>
      <path d="M4 4h9v9H4z" />
      <path d="m14 14 6 6M17 14l3 3" />
    </>
  ),
  'shape-polygon': <polygon points="12,3 21,9 18,19 6,19 3,9" />,
  'tool-star': <polygon points="12,2 15,9 22,9 16.5,14 18.5,21 12,17 5.5,21 7.5,14 2,9 9,9" />,
  'tool-complex-star': (
    <>
      <polygon points="12,2 15,9 22,9 16.5,14 18.5,21 12,17 5.5,21 7.5,14 2,9 9,9" />
      <polygon points="12,5 14,10 19,10 15,13 17,18 12,15 7,18 9,13 5,10 10,10" strokeDasharray="1 1" />
    </>
  ),
  'tool-spiral': <path d="M12 12a2 2 0 1 0 2 2 4 4 0 1 0-4-4 6 6 0 1 0 6 6 8 8 0 1 0-8-8" />,
  'tool-graph-paper': (
    <>
      <rect x="3" y="3" width="18" height="18" />
      <path d="M9 3v18M15 3v18M3 9h18M3 15h18" strokeWidth={1} />
    </>
  ),
  'dimension-tool': (
    <>
      <path d="M4 6v12M20 6v12M4 12h16" />
      <path d="M6 10l-2 2 2 2M18 10l2 2-2 2" fill="currentColor" />
    </>
  ),
  'tool-connector': <path d="M4 6h6v12h10M4 6a2 2 0 1 0 0-.01M20 18a2 2 0 1 0 0-.01" />,
  'tool-table': (
    <>
      <rect x="3" y="4" width="18" height="16" rx="1" />
      <line x1="3" y1="9" x2="21" y2="9" />
      <line x1="9" y1="4" x2="9" y2="20" />
    </>
  ),
  'tool-transparency': (
    <>
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <path d="M3 9h6V3M9 15h6V9M15 21h6v-6" fill="currentColor" fillOpacity={0.25} />
    </>
  ),
  'tool-fill': (
    <>
      <path d="M19 11 11 3 3 11l8 8z" />
      <path d="m5 13 8-8" />
      <path d="M19 15a4 4 0 0 1-4 4 4 4 0 0 1-4-4c0-3 4-7 4-7s4 4 4 7z" fill="currentColor" />
    </>
  ),
  'tool-contour': (
    <>
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <rect x="6" y="6" width="12" height="12" rx="1" strokeDasharray="2 2" />
      <rect x="9" y="9" width="6" height="6" fill="currentColor" fillOpacity={0.2} />
    </>
  ),
  'tool-blend': (
    <>
      <circle cx="6" cy="6" r="3" />
      <circle cx="12" cy="12" r="2.5" strokeDasharray="1 1" />
      <circle cx="18" cy="18" r="3" />
      <path d="M6 6l12 12" strokeWidth={1} strokeDasharray="2 2" />
    </>
  ),
  'tool-distort': <path d="M4 12c4-8 4 8 8 0s4 8 8 0M4 16c4-8 4 8 8 0s4 8 8 0" />,
  'tool-envelope': (
    <>
      <rect x="4" y="6" width="16" height="12" rx="2" strokeDasharray="2 2" />
      <path d="M4 6c4 3 8 3 12 0M4 18c4-3 8-3 12 0" />
      <circle cx="12" cy="7.5" r="1" fill="currentColor" />
      <circle cx="12" cy="16.5" r="1" fill="currentColor" />
    </>
  ),
  'tool-extrude': (
    <>
      <rect x="4" y="8" width="10" height="10" />
      <path d="M14 8l5-4v10l-5 4zM4 8l5-4h10" />
    </>
  ),
  'tool-block-shadow': (
    <>
      <rect x="4" y="4" width="10" height="10" />
      <path d="M14 6l6 6v8h-8l-4-4h6z" fill="currentColor" fillOpacity={0.3} />
    </>
  ),
  'tool-ruler': <path d="M3 7h18v10H3zM7 7v4M11 7v3M15 7v4M19 7v3" />,
  'tool-guidelines': <path d="M2 12h20M12 2v20" strokeDasharray="4 2" />,
  'tool-live-sketch': <path d="M3 18c3-4 6-2 9-6s6-2 9-6M4 20c3-4 6-2 9-6" strokeWidth={1} opacity={0.6} />,
  'tool-calligraphy': <path d="m5 19 3 2 13-13-3-2zM3 21l3-1-2-2z" fill="currentColor" fillOpacity={0.2} />,
  'tool-artistic-media': <path d="M4 20c2-6 6-12 10-14s5 2 6 5-4 5-7 5-5 3-6 4z" fill="currentColor" fillOpacity={0.2} />,
  'tool-mesh': (
    <>
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <path d="M3 12c6-3 12 3 18 0M12 3c-3 6 3 12 0 18" strokeWidth={1} />
      <circle cx="12" cy="12" r="1.5" fill="currentColor" />
    </>
  ),
  'tool-smooth': <path d="M4 16c6-10 10-10 16 0" strokeWidth={2.2} strokeLinecap="round" />,
  'tool-smear': <path d="M4 12c4 0 6 6 8 6s4-6 8-6" />,
  'tool-twirl': <path d="M12 4a8 8 0 1 0 8 8c0-3-2-5-5-5s-4 2-4 4 1 2 2 2" />,
  'tool-attract-repel': (
    <>
      <circle cx="12" cy="12" r="7" />
      <path d="M12 8v8M8 12h8" />
    </>
  ),
};

/**
 * Asigna el color oficial de la paleta TRAXELIA por familia funcional de herramienta:
 * - Cian (#00D6E6): Selección, navegación, corte y medición
 * - Azul (#3B82FF): Dibujo vectorial, curvas y edición de nodos
 * - Violeta (#A855F7): Formas geométricas, booleanos y operaciones de ruta
 * - Magenta (#FF3EC7): Texto, rellenos, color, efectos y herramientas artísticas
 */
function resolveTraxFamilyColor(name: string, tokens: ReturnType<typeof getTraxTokens>): string {
  const n = name.toLowerCase();
  if (
    n.includes('text') ||
    n.includes('fill') ||
    n.includes('eyedropper') ||
    n.includes('dropper') ||
    n.includes('mesh') ||
    n.includes('transparency') ||
    n.includes('artistic') ||
    n.includes('calligraphy') ||
    n.includes('smooth') ||
    n.includes('smear') ||
    n.includes('twirl') ||
    n.includes('attract') ||
    n.includes('shadow') ||
    n.includes('blend') ||
    n.includes('envelope') ||
    n.includes('extrude')
  ) {
    return tokens.gradientMagenta;
  }
  if (
    n.includes('rect') ||
    n.includes('ellipse') ||
    n.includes('poly') ||
    n.includes('star') ||
    n.includes('spiral') ||
    n.includes('shape') ||
    n.includes('boolean') ||
    n.includes('path-') ||
    n.includes('table') ||
    n.includes('grid') ||
    n.includes('contour')
  ) {
    return tokens.gradientViolet;
  }
  if (
    n.includes('pen') ||
    n.includes('freehand') ||
    n.includes('bezier') ||
    n.includes('bspline') ||
    n.includes('curve') ||
    n.includes('line') ||
    n.includes('sketch') ||
    n.includes('node-') ||
    n.includes('connector')
  ) {
    return tokens.secondary;
  }
  return tokens.gradientCyan;
}

// ============================================================================
// COMPONENTE PRINCIPAL (FACHADA TRAXICON)
// ============================================================================
export const TraxIcon: React.FC<TraxIconProps> = ({
  name,
  size = 24,
  state = 'normal',
  theme = 'auto',
  className = '',
  title,
  ariaLabel,
}) => {
  const variant = resolveOpticalVariant(Number(size));
  const tokens = getTraxTokens(theme);
  const stateStroke = getTraxColorForState(state, theme);
  const familyColor = resolveTraxFamilyColor(name, tokens);
  const isSelected = state === 'selected';
  const isDisabled = state === 'disabled';
  const autoId = React.useId ? React.useId().replace(/:/g, '') : 'trax-g';
  const gradId = `trax-sig-grad-${name}-${autoId}`;
  const effectiveStroke = isSelected
    ? `url(#${gradId})`
    : isDisabled
      ? stateStroke
      : state === 'hover' || state === 'pressed'
        ? tokens.gradientCyan
        : familyColor;

  const commonProps = {
    size: Number(size),
    state,
    theme,
  };

  // Renderizador de glifo
  const renderGlyph = () => {
    switch (name) {
      // 12 Glifos canónicos de TRAXELIA Signature Icons 2.0
      case 'tool-select':
        return <PilotSelect {...commonProps} />;
      case 'tool-shape-edit':
        return <PilotShapeEdit {...commonProps} />;
      case 'tool-pen':
        return <PilotPen {...commonProps} />;
      case 'tool-freehand':
        return <PilotFreehand {...commonProps} />;
      case 'tool-rect':
        return <PilotRect {...commonProps} />;
      case 'tool-ellipse':
        return <PilotEllipse {...commonProps} />;
      case 'tool-text':
        return <PilotText {...commonProps} />;
      case 'tool-fill-interactive':
      case 'tool-interactive-fill':
        return <PilotInteractiveFill {...commonProps} />;
      case 'tool-eyedropper':
        return <PilotEyedropper {...commonProps} />;
      case 'tool-knife':
        return <PilotKnife {...commonProps} />;
      case 'tool-zoom':
        return <PilotZoom {...commonProps} />;
      case 'boolean-weld':
        return <PilotBooleanWeld {...commonProps} />;
      case 'boolean-trim':
        return <PilotBooleanTrim {...commonProps} />;
      case 'boolean-intersect':
        return <PilotBooleanIntersect {...commonProps} />;
      case 'boolean-difference':
      case 'boolean-exclude':
        return <PilotBooleanDifference {...commonProps} />;
      case 'boolean-combine':
      case 'path-combine':
        return <PilotBooleanCombine {...commonProps} />;
      case 'boolean-break-apart':
      case 'path-break-apart':
        return <PilotBooleanBreakApart {...commonProps} />;
      case 'boolean-simplify':
        return <PilotBooleanSimplify {...commonProps} />;
      case 'path-simplify':
        return <PilotPathSimplifyNode {...commonProps} />;
      case 'path-outline':
      case 'boolean-contour':
        return <PilotPathOutline {...commonProps} />;
      case 'path-expand':
      case 'path-stroke-to-path':
        return <PilotPathExpand {...commonProps} />;

      // Bloque 1 / Familia B: Operaciones de Nodos y Trayectorias (18 Glifos)
      case 'node-add':
        return <PilotNodeAdd {...commonProps} />;
      case 'node-delete':
        return <PilotNodeDelete {...commonProps} />;
      case 'node-join':
        return <PilotNodeJoin {...commonProps} />;
      case 'node-break':
        return <PilotNodeBreak {...commonProps} />;
      case 'node-to-curve':
        return <PilotNodeToCurve {...commonProps} />;
      case 'node-to-line':
        return <PilotNodeToLine {...commonProps} />;
      case 'node-cusp':
        return <PilotNodeCusp {...commonProps} />;
      case 'node-smooth':
        return <PilotNodeSmooth {...commonProps} />;
      case 'node-symmetrical':
        return <PilotNodeSymmetrical {...commonProps} />;
      case 'path-close':
        return <PilotPathClose {...commonProps} />;
      case 'path-open':
        return <PilotPathOpen {...commonProps} />;
      case 'path-reverse-direction':
        return <PilotPathReverseDirection {...commonProps} />;
      case 'path-smooth-auto':
        return <PilotPathSmoothAuto {...commonProps} />;
      case 'path-extend-to-meet':
        return <PilotPathExtendToMeet {...commonProps} />;
      case 'path-split':
        return <PilotPathSplit {...commonProps} />;
      case 'node-align-horizontal':
        return <PilotNodeAlignHorizontal {...commonProps} />;
      case 'node-align-vertical':
        return <PilotNodeAlignVertical {...commonProps} />;

      // Fallbacks a glifos legacy
      default:
        return LEGACY_GLYPHS[name] || <circle cx="12" cy="12" r="8" />;
    }
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={effectiveStroke}
      strokeWidth={variant.strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`trax-icon trax-icon-${name} ${isSelected ? 'trax-icon-selected' : ''} ${className}`}
      style={isSelected ? { filter: `drop-shadow(0 0 2.5px ${tokens.gradientCyan}66)` } : undefined}
      role="img"
      aria-label={ariaLabel || title || name}
    >
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={tokens.gradientCyan} />
          <stop offset="35%" stopColor={tokens.secondary} />
          <stop offset="70%" stopColor={tokens.gradientViolet} />
          <stop offset="100%" stopColor={tokens.gradientMagenta} />
        </linearGradient>
      </defs>
      {title && <title>{title}</title>}
      {renderGlyph()}
    </svg>
  );
};

export default TraxIcon;
