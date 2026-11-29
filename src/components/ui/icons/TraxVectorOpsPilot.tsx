/**
 * TRAXELIA Signature Icons 2.0 — Familia Fase 3A: Operaciones Vectoriales
 * Marca matriz: CreativeCR (creativecr.es)
 *
 * Implementación matemática sobre retícula 24x24 con geometría adaptativa,
 * respeto a WCAG 2.2 AAA y ADN formal unificado con los 12 glifos canónicos.
 */

import * as React from 'react';
import type { TraxIconState, TraxThemeMode } from './TraxIconTypes';
import { getTraxTokens } from './TraxIconTokens';
import { resolveOpticalVariant } from './TraxIconVariants';

export interface VectorOpGlyphProps {
  size?: number;
  state?: TraxIconState;
  theme?: TraxThemeMode;
}

/**
 * 01. Soldar Monolítico (boolean-weld)
 * Fusión de dos cuerpos geométricos en un contorno continuo unificado,
 * con volumen facetado, nodos de soldadura cian y sutura indicativa.
 */
export const PilotBooleanWeld: React.FC<VectorOpGlyphProps> = ({ theme }) => {
  const tokens = getTraxTokens(theme);
  const fillAlpha = theme === 'light' ? 0.12 : 0.22;
  return (
    <>
      <path
        d="M4.0 8.0 C4.0 6.5 5.5 5.0 7.0 5.0 L13.0 5.0 L13.0 9.0 L19.0 9.0 C20.5 9.0 21.5 10.0 21.5 11.5 L21.5 18.5 C21.5 20.0 20.0 21.0 18.5 21.0 L11.0 21.0 C9.5 21.0 9.0 20.0 9.0 18.5 L9.0 15.0 L5.5 15.0 C4.0 15.0 4.0 13.5 4.0 12.0 Z"
        fill="currentColor"
        fillOpacity={fillAlpha}
        stroke="none"
      />
      <path
        d="M4.0 8.0 C4.0 6.5 5.5 5.0 7.0 5.0 L13.0 5.0 L13.0 9.0 L19.0 9.0 C20.5 9.0 21.5 10.0 21.5 11.5 L21.5 18.5 C21.5 20.0 20.0 21.0 18.5 21.0 L11.0 21.0 C9.5 21.0 9.0 20.0 9.0 18.5 L9.0 15.0 L5.5 15.0 C4.0 15.0 4.0 13.5 4.0 12.0 Z"
        strokeLinejoin="round"
      />
      <polygon
        points="13.0,7.6 14.4,9.0 13.0,10.4 11.6,9.0"
        fill={tokens.selected}
        stroke="none"
      />
      <polygon
        points="9.0,13.6 10.4,15.0 9.0,16.4 7.6,15.0"
        fill={tokens.selected}
        stroke="none"
      />
      <line
        x1="9.0"
        y1="9.0"
        x2="13.0"
        y2="15.0"
        stroke={tokens.special}
        strokeWidth={1.0}
        strokeDasharray="1.5 1.5"
      />
    </>
  );
};

/**
 * 02. Recortar (boolean-trim)
 * Forma objetivo con bocado sustraído y forma cortadora superior en trazo punteado guía.
 */
export const PilotBooleanTrim: React.FC<VectorOpGlyphProps> = ({ size = 24, theme }) => {
  const tokens = getTraxTokens(theme);
  const variant = resolveOpticalVariant(size);
  return (
    <>
      {/* Objeto recortado (inferior/fondo) */}
      <path d="M4.0 8.0 L12.0 8.0 L12.0 14.0 L16.0 14.0 L16.0 20.0 L4.0 20.0 Z" />
      {/* Objeto cortador (superior derecho en trazo discontinuo) */}
      <path
        d="M12.0 4.0 L20.0 4.0 L20.0 14.0 L12.0 14.0 Z"
        strokeDasharray={variant.simplifyHandles ? '2 2' : '2.5 2'}
        strokeOpacity={0.7}
      />
      {/* Punto de corte / nodo de impacto cian */}
      <rect x="10.8" y="12.8" width="2.4" height="2.4" fill={tokens.selected} stroke="none" />
    </>
  );
};

/**
 * 03. Intersección (boolean-intersect)
 * Dos formas superpuestas atenuadas con el área común sólida y resaltada en cian eléctrico.
 */
export const PilotBooleanIntersect: React.FC<VectorOpGlyphProps> = ({ size = 24, theme }) => {
  const tokens = getTraxTokens(theme);
  const variant = resolveOpticalVariant(size);
  return (
    <>
      {/* Lóbulo exterior izquierdo (fantasma) */}
      <path
        d="M4.0 7.0 L10.0 7.0 L10.0 17.0 L4.0 17.0 Z"
        strokeDasharray={variant.simplifyHandles ? '2 2' : '2 1.5'}
        strokeOpacity={0.5}
      />
      {/* Lóbulo exterior derecho (fantasma) */}
      <path
        d="M14.0 7.0 L20.0 7.0 L20.0 17.0 L14.0 17.0 Z"
        strokeDasharray={variant.simplifyHandles ? '2 2' : '2 1.5'}
        strokeOpacity={0.5}
      />
      {/* Núcleo de intersección resaltado con fill semitransparente */}
      <rect
        x="9.0"
        y="5.0"
        width="6.0"
        height="14.0"
        rx="1.2"
        fill={tokens.selected}
        fillOpacity={0.25}
        stroke={tokens.selected}
        strokeWidth={variant.strokeWidth}
      />
      {/* Nodos de delimitación de intersección */}
      <circle cx="12.0" cy="5.0" r="1.3" fill={tokens.special} stroke="none" />
      <circle cx="12.0" cy="19.0" r="1.3" fill={tokens.special} stroke="none" />
    </>
  );
};

/**
 * 04. Diferencia / Exclusión (boolean-difference)
 * Dos formas solapadas con la zona central común completamente vacía y lóbulos activos.
 */
export const PilotBooleanDifference: React.FC<VectorOpGlyphProps> = ({ theme }) => {
  const tokens = getTraxTokens(theme);
  return (
    <>
      {/* Lóbulo izquierdo activo con bocado */}
      <path
        d="M4.0 6.0 L14.0 6.0 L14.0 10.0 L10.0 10.0 L10.0 16.0 L4.0 16.0 Z"
        fill={tokens.selected}
        fillOpacity={0.15}
      />
      {/* Lóbulo derecho activo con bocado */}
      <path
        d="M14.0 8.0 L20.0 8.0 L20.0 18.0 L10.0 18.0 L10.0 14.0 L14.0 14.0 Z"
        fill={tokens.selected}
        fillOpacity={0.15}
      />
      {/* Eje de exclusión central */}
      <line x1="9.0" y1="9.0" x2="15.0" y2="15.0" stroke={tokens.special} strokeWidth={1.5} />
    </>
  );
};

/**
 * 05. Combinar (boolean-combine)
 * Convierte trazados independientes en un único objeto compuesto (subrutas concéntricas).
 */
export const PilotBooleanCombine: React.FC<VectorOpGlyphProps> = ({ theme }) => {
  const tokens = getTraxTokens(theme);
  return (
    <>
      {/* Contorno exterior */}
      <rect x="4.0" y="4.0" width="16.0" height="16.0" rx="2.5" />
      {/* Subruta interior perforada */}
      <rect
        x="9.0"
        y="9.0"
        width="6.0"
        height="6.0"
        rx="1.2"
        fill={tokens.selected}
        fillOpacity={0.25}
        stroke={tokens.selected}
      />
      {/* Nodos directores de subruta */}
      <rect x="3.0" y="3.0" width="2.2" height="2.2" fill={tokens.selected} stroke="none" />
      <rect x="8.0" y="8.0" width="2.2" height="2.2" fill={tokens.special} stroke="none" />
    </>
  );
};

/**
 * 06. Separar (boolean-break-apart)
 * Acción inversa a Combinar: disocia un trazado compuesto en elementos individuales independientes.
 */
export const PilotBooleanBreakApart: React.FC<VectorOpGlyphProps> = ({ theme }) => {
  const tokens = getTraxTokens(theme);
  return (
    <>
      {/* Bloque izquierdo disociado */}
      <path d="M4.0 6.0 L10.0 6.0 L10.0 18.0 L4.0 18.0 Z" />
      {/* Bloque derecho disociado */}
      <path d="M14.0 6.0 L20.0 6.0 L20.0 18.0 L14.0 18.0 Z" />
      {/* Indicadores vectoriales de divergencia/separación */}
      <path d="M11.5 10.0 L9.5 12.0 L11.5 14.0" stroke={tokens.selected} strokeWidth={1.6} />
      <path d="M12.5 10.0 L14.5 12.0 L12.5 14.0" stroke={tokens.selected} strokeWidth={1.6} />
    </>
  );
};

/**
 * 07. Simplificar (boolean-simplify)
 * Curva Bézier fluida con reducción inteligente de nodos y manecillas tangenciales limpias.
 */
export const PilotBooleanSimplify: React.FC<VectorOpGlyphProps> = ({ size = 24, theme }) => {
  const tokens = getTraxTokens(theme);
  const variant = resolveOpticalVariant(size);
  return (
    <>
      {/* Curva simplificada armónica */}
      <path d="M3.5 18.0 C 7.0 6.5, 17.0 6.5, 20.5 18.0" />
      {/* Manecillas tangenciales en el nodo central (solo en 20px+) */}
      {!variant.simplifyHandles && (
        <>
          <line x1="8.0" y1="8.8" x2="16.0" y2="8.8" stroke={tokens.nodeControl} strokeWidth={1.2} />
          <circle cx="8.0" cy="8.8" r="1.1" fill={tokens.nodeControl} stroke="none" />
          <circle cx="16.0" cy="8.8" r="1.1" fill={tokens.nodeControl} stroke="none" />
        </>
      )}
      {/* Nodos simplificados esenciales */}
      <rect x="2.5" y="17.0" width="2.2" height="2.2" fill={tokens.selected} stroke="none" />
      <circle cx="12.0" cy="8.8" r="1.5" fill={tokens.special} stroke="none" />
      <rect x="19.3" y="17.0" width="2.2" height="2.2" fill={tokens.selected} stroke="none" />
    </>
  );
};

/**
 * 08. Contorno (path-outline)
 * Expansión concéntrica paralela equidistante alrededor de una forma básica.
 */
export const PilotPathOutline: React.FC<VectorOpGlyphProps> = ({ size = 24, theme }) => {
  const tokens = getTraxTokens(theme);
  const variant = resolveOpticalVariant(size);
  return (
    <>
      {/* Forma central original */}
      <rect x="7.0" y="8.5" width="10.0" height="7.0" rx="1.5" />
      {/* Contorno exterior offset en línea discontinua */}
      <rect
        x="3.5"
        y="5.0"
        width="17.0"
        height="14.0"
        rx="3.0"
        stroke={tokens.selected}
        strokeDasharray={variant.simplifyHandles ? '2.5 2' : '3 1.8'}
      />
      {/* Vector radial de offset */}
      <line x1="17.0" y1="12.0" x2="20.5" y2="12.0" stroke={tokens.special} strokeWidth={1.5} />
    </>
  );
};

/**
 * 09. Expandir Trazado (path-expand)
 * Convierte un trazo lineal abierto en un objeto vectorial cerrado de relleno con doble contorno.
 */
export const PilotPathExpand: React.FC<VectorOpGlyphProps> = ({ size = 24, theme }) => {
  const tokens = getTraxTokens(theme);
  const variant = resolveOpticalVariant(size);
  return (
    <>
      {/* Eje central original del trazo (línea axial discontinua) */}
      {!variant.simplifyHandles && (
        <path
          d="M4.0 16.0 C 8.0 9.0, 16.0 9.0, 20.0 16.0"
          strokeDasharray="2 2"
          strokeOpacity={0.6}
          strokeWidth={1.1}
        />
      )}
      {/* Polígono cerrado generado por la expansión del contorno */}
      <path
        d="M4.0 13.5 C 8.0 6.5, 16.0 6.5, 20.0 13.5 L 20.0 18.5 C 16.0 11.5, 8.0 11.5, 4.0 18.5 Z"
        fill={tokens.selected}
        fillOpacity={0.18}
      />
      {/* Nodos en las cuatro esquinas de la cinta vectorial expandida */}
      <rect x="2.9" y="12.4" width="2.2" height="2.2" fill={tokens.selected} stroke="none" />
      <rect x="2.9" y="17.4" width="2.2" height="2.2" fill={tokens.selected} stroke="none" />
      <rect x="18.9" y="12.4" width="2.2" height="2.2" fill={tokens.special} stroke="none" />
      <rect x="18.9" y="17.4" width="2.2" height="2.2" fill={tokens.special} stroke="none" />
    </>
  );
};

