/**
 * TRAXELIA Signature Icons 2.0 — Colección Canónica Rediseñada
 * Marca matriz: CreativeCR (creativecr.es)
 *
 * Transformación Visual Radical:
 * - Lenguaje geométrico inspirado en la T Maestra de TRAXELIA.
 * - Inclinación aerodinámica de velocidad (12°-15° rake).
 * - Planos facetados duales y cortes en espacio negativo.
 * - Vocabulario de precisión vectorial (nodos cian #00D6E6, tiradores magenta #FF3EC7).
 * - Coherencia total con WCAG 2.2 AAA en modo claro y oscuro.
 */

import * as React from 'react';
import type { TraxIconState, TraxThemeMode } from './TraxIconTypes';
import { getTraxTokens } from './TraxIconTokens';
import { resolveOpticalVariant } from './TraxIconVariants';

export interface PilotGlyphProps {
  size?: number;
  state?: TraxIconState;
  theme?: TraxThemeMode;
}

/**
 * 01. Puntero de Selección Aerodinámico (tool-select)
 * Dardo supersónico con doble plano facetado, quilla con ranura negativa
 * e indicador de vértice en ancla cian de precisión.
 */
export const PilotSelect: React.FC<PilotGlyphProps> = ({ state, theme }) => {
  const tokens = getTraxTokens(theme);
  const isSelected = state === 'selected';
  const facetOpacity = theme === 'light' ? 0.16 : 0.28;

  return (
    <>
      {/* Faceta de sombra aerodinámica (ala derecha) */}
      <path
        d="M4.5 3.5 L18.5 12.5 L12.5 13.8 L15.8 20.8 L13.0 21.8 L9.8 14.8 L4.5 3.5 Z"
        fill="currentColor"
        fillOpacity={facetOpacity}
        stroke="none"
      />
      {/* Contorno exterior del dardo */}
      <path
        d="M4.5 3.5 L18.5 12.5 L12.5 13.8 L15.8 20.8 L13.0 21.8 L9.8 14.8 L4.5 17.5 Z"
        strokeLinejoin="round"
      />
      {/* Quilla central con ranura aerodinámica */}
      <path
        d="M4.5 3.5 L10.8 14.2"
        stroke={tokens.nodeControl}
        strokeWidth={1.1}
      />
      {/* Nodo de calibración en el ápice activo */}
      <rect
        x="3.2"
        y="2.2"
        width="2.6"
        height="2.6"
        fill={isSelected ? tokens.selected : tokens.nodeActive}
        stroke="none"
      />
    </>
  );
};

/**
 * 02. Escultura de Nodos y Curvatura Bézier (tool-shape-edit)
 * Curva S de alta tensión con anclas cuadradas, nodo activo en rombo
 * y brazo tangente con tiradores circulares magenta.
 */
export const PilotShapeEdit: React.FC<PilotGlyphProps> = ({ size = 24, theme }) => {
  const tokens = getTraxTokens(theme);
  const variant = resolveOpticalVariant(size);

  return (
    <>
      {/* Trayectoria Bézier tensada */}
      <path
        d="M3.5 19.0 C5.5 11.0 10.5 15.5 13.5 8.5 C15.0 5.0 18.5 4.5 20.5 5.5"
        strokeLinecap="round"
      />
      {/* Brazo tangente con tiradores */}
      {!variant.simplifyHandles && (
        <>
          <line
            x1="8.5"
            y1="12.5"
            x2="17.5"
            y2="5.5"
            stroke={tokens.nodeControl}
            strokeWidth={1.2}
            strokeDasharray="2 1.5"
          />
          <circle cx="8.5" cy="12.5" r={1.6} fill={tokens.special} stroke="none" />
          <circle cx="17.5" cy="5.5" r={1.6} fill={tokens.special} stroke="none" />
        </>
      )}
      {/* Anclas de extremo */}
      <rect x="2.2" y="17.7" width="2.6" height="2.6" fill="currentColor" stroke="none" />
      <rect x="19.2" y="4.2" width="2.6" height="2.6" fill="currentColor" stroke="none" />
      {/* Nodo central activo en rombo de precisión (45°) */}
      <polygon
        points="13.5,6.5 15.5,8.5 13.5,10.5 11.5,8.5"
        fill={tokens.nodeActive}
        stroke="none"
      />
    </>
  );
};

/**
 * 03. Pluma Bézier Técnica (tool-pen)
 * Plumilla de alta ingeniería con cuerpo facetado, ala sombreada,
 * ranura de tinta con orificio cian y vector director emergente.
 */
export const PilotPen: React.FC<PilotGlyphProps> = ({ size = 24, theme }) => {
  const tokens = getTraxTokens(theme);
  const variant = resolveOpticalVariant(size);
  const facetOpacity = theme === 'light' ? 0.14 : 0.24;

  return (
    <>
      {/* Plano facetado lateral (sombra metálica) */}
      <path
        d="M3.5 20.5 L6.5 14.5 L12.5 8.5 L17.5 13.5 L11.5 19.5 Z"
        fill="currentColor"
        fillOpacity={facetOpacity}
        stroke="none"
      />
      {/* Corona del cuerpo superior */}
      <path
        d="M12.5 8.5 L16.5 3.5 L20.5 7.5 L15.5 12.5"
        strokeLinejoin="round"
      />
      {/* Cuerpo principal de la plumilla */}
      <path
        d="M15.5 12.5 L10.5 18.5 L3.5 20.5 L5.5 13.5 L12.5 8.5"
        strokeLinejoin="round"
      />
      {/* Canal de tinta axial */}
      <line
        x1="3.5"
        y1="20.5"
        x2="9.0"
        y2="15.0"
        strokeWidth={1.3}
      />
      {/* Orificio respirador / nodo cian */}
      <circle cx="9.0" cy="15.0" r={1.3} fill={tokens.nodeActive} stroke="none" />
      {/* Vector Bézier emergente hacia el vértice libre */}
      {!variant.simplifyHandles && (
        <>
          <path
            d="M3.5 20.5 C2.0 16.0 3.0 11.5 7.0 9.0"
            stroke={tokens.special}
            strokeWidth={1.0}
            strokeDasharray="2 1.5"
          />
          <circle cx="7.0" cy="9.0" r={1.2} fill={tokens.special} stroke="none" />
        </>
      )}
    </>
  );
};

/**
 * 04. Trazo a Mano Alzada de Alta Frecuencia (tool-freehand)
 * Estilete aerodinámico a 45° que genera una cinta vectorial
 * modulada con nodos de muestreo digital.
 */
export const PilotFreehand: React.FC<PilotGlyphProps> = ({ theme }) => {
  const tokens = getTraxTokens(theme);

  return (
    <>
      {/* Estilete / lápiz de alta precisión */}
      <path
        d="M15.0 9.0 L19.5 4.5 C20.2 3.8 21.2 4.8 20.5 5.5 L16.0 10.0 Z"
        fill="currentColor"
        fillOpacity={theme === 'light' ? 0.2 : 0.35}
        stroke="none"
      />
      <path
        d="M14.0 10.0 L19.0 5.0 L21.0 7.0 L16.0 12.0 L12.5 12.5 Z"
        strokeLinejoin="round"
      />
      {/* Cinta gestual dinámica fluida */}
      <path
        d="M3.5 18.5 C6.5 21.0 7.5 14.0 10.5 14.5 C12.0 14.8 12.5 12.5 12.5 12.5"
        strokeLinecap="round"
      />
      {/* Nodos de muestreo de frecuencia */}
      <rect x="2.5" y="17.5" width="2.2" height="2.2" fill={tokens.nodeControl} stroke="none" />
      <circle cx="7.5" cy="17.0" r={1.3} fill={tokens.special} stroke="none" />
      <circle cx="12.5" cy="12.5" r={1.5} fill={tokens.nodeActive} stroke="none" />
    </>
  );
};

/**
 * 05. Rectángulo Paramétrico con Esquinas Híbridas (tool-rect)
 * Contorno vectorial con 3 esquinas ortogonales precisas y 1 esquina
 * redondeada paramétrica con vector radial y anclas visibles.
 */
export const PilotRect: React.FC<PilotGlyphProps> = ({ theme }) => {
  const tokens = getTraxTokens(theme);
  const fillAlpha = theme === 'light' ? 0.08 : 0.15;

  return (
    <>
      {/* Masa interior translúcida */}
      <path
        d="M4.5 6.5 L4.5 18.5 L14.5 18.5 C17.3 18.5 19.5 16.3 19.5 13.5 L19.5 6.5 Z"
        fill="currentColor"
        fillOpacity={fillAlpha}
        stroke="none"
      />
      {/* Perímetro con esquina redondeada paramétrica */}
      <path
        d="M4.5 6.5 L4.5 18.5 L14.5 18.5 C17.3 18.5 19.5 16.3 19.5 13.5 L19.5 6.5 Z"
        strokeLinejoin="round"
      />
      {/* Vector radial de redondeo */}
      <line
        x1="14.5"
        y1="13.5"
        x2="19.5"
        y2="13.5"
        stroke={tokens.special}
        strokeWidth={1.0}
        strokeDasharray="1.5 1.5"
      />
      {/* Anclas ortogonales */}
      <rect x="3.3" y="5.3" width="2.4" height="2.4" fill={tokens.nodeControl} stroke="none" />
      <rect x="3.3" y="17.3" width="2.4" height="2.4" fill={tokens.nodeControl} stroke="none" />
      <rect x="18.3" y="5.3" width="2.4" height="2.4" fill={tokens.nodeControl} stroke="none" />
      {/* Nodo de curvatura paramétrica activo */}
      <circle cx="14.5" cy="13.5" r={1.4} fill={tokens.nodeActive} stroke="none" />
      <rect x="18.3" y="12.3" width="2.4" height="2.4" fill={tokens.nodeActive} stroke="none" />
    </>
  );
};

/**
 * 06. Elipse de Precisión con Sector Paramétrico (tool-ellipse)
 * Órbita elíptica con ejes directores conjugados, anclas polares
 * y corte sectorial dinámico de arco/tarta a 60°.
 */
export const PilotEllipse: React.FC<PilotGlyphProps> = ({ theme }) => {
  const tokens = getTraxTokens(theme);
  const fillAlpha = theme === 'light' ? 0.08 : 0.15;

  return (
    <>
      {/* Relleno sectorial que demuestra capacidad de arco paramétrico */}
      <path
        d="M12.0 12.0 L19.5 9.0 A8.5 6.5 0 1 1 15.5 17.5 Z"
        fill="currentColor"
        fillOpacity={fillAlpha}
        stroke="none"
      />
      {/* Arco elíptico continuo */}
      <path
        d="M19.5 9.0 A8.5 6.5 0 1 1 15.5 17.5"
        strokeLinecap="round"
      />
      {/* Radios de sector abierto */}
      <line x1="12.0" y1="12.0" x2="19.5" y2="9.0" stroke={tokens.special} strokeWidth={1.2} />
      <line x1="12.0" y1="12.0" x2="15.5" y2="17.5" stroke={tokens.special} strokeWidth={1.2} />
      {/* Anclas polares ortogonales */}
      <circle cx="12.0" cy="5.5" r={1.3} fill={tokens.nodeControl} stroke="none" />
      <circle cx="3.5" cy="12.0" r={1.3} fill={tokens.nodeControl} stroke="none" />
      {/* Vértice central activo */}
      <circle cx="12.0" cy="12.0" r={1.5} fill={tokens.nodeActive} stroke="none" />
    </>
  );
};

/**
 * 07. Texto Artístico — Auténtica T Maestra de TRAXELIA (tool-text)
 * Icono estandarte con la auténtica geometría de la marca:
 * Travesaño aerodinámico con bisel cinético a 14°, fuste cóncavo
 * con inclinación de 12°, sombra facetada y ancla cian en la base.
 */
export const PilotText: React.FC<PilotGlyphProps> = ({ theme }) => {
  const tokens = getTraxTokens(theme);
  const facetOpacity = theme === 'light' ? 0.18 : 0.32;

  return (
    <>
      {/* Faceta de sombra aerodinámica derecha del fuste */}
      <path
        d="M12.2 8.5 L14.8 8.5 L12.5 19.5 L9.5 19.5 Z"
        fill="currentColor"
        fillOpacity={facetOpacity}
        stroke="none"
      />
      {/* Geometría oficial de la T Maestra de TRAXELIA */}
      <path
        d="M3.5 6.2 C3.5 6.2 9.5 4.8 19.8 5.4 C20.8 5.5 21.0 6.8 20.0 7.4 C17.2 9.0 14.8 8.5 14.8 8.5 L12.5 19.5 C12.3 20.5 11.2 21.2 10.0 20.8 C9.0 20.4 8.5 19.3 8.7 18.3 L10.5 8.5 C8.5 8.5 5.5 8.2 3.5 6.2 Z"
        strokeLinejoin="round"
      />
      {/* Ancla cinemática en la aleta superior derecha */}
      <circle cx="19.8" cy="5.4" r={1.4} fill={tokens.selected} stroke="none" />
      {/* Ancla de fijación en la base del fuste */}
      <rect x="9.0" y="18.5" width="2.4" height="2.4" fill={tokens.nodeActive} stroke="none" />
    </>
  );
};

/**
 * 08. Relleno Interactivo / Prisma Gradiente (tool-fill-interactive)
 * Prisma isométrico tridimensional facetado, atravesado por un riel
 * vectorial de gradiente con origen circular, cursor rombo y destino cuadrado.
 */
export const PilotInteractiveFill: React.FC<PilotGlyphProps> = ({ theme }) => {
  const tokens = getTraxTokens(theme);
  const topAlpha = theme === 'light' ? 0.20 : 0.35;
  const sideAlpha = theme === 'light' ? 0.10 : 0.18;

  return (
    <>
      {/* Faceta superior del prisma isométrico */}
      <path
        d="M12.0 3.8 L19.5 7.8 L12.0 11.8 L4.5 7.8 Z"
        fill="currentColor"
        fillOpacity={topAlpha}
        strokeLinejoin="round"
      />
      {/* Faceta frontal izquierda */}
      <path
        d="M4.5 7.8 L12.0 11.8 L12.0 19.8 L4.5 15.8 Z"
        fill="currentColor"
        fillOpacity={sideAlpha}
        strokeLinejoin="round"
      />
      {/* Faceta frontal derecha */}
      <path
        d="M12.0 11.8 L19.5 7.8 L19.5 15.8 L12.0 19.8 Z"
        strokeLinejoin="round"
      />
      {/* Riel director del gradiente con paradas interactivas */}
      <line
        x1="5.5"
        y1="16.5"
        x2="18.5"
        y2="7.0"
        stroke={tokens.nodeControl}
        strokeWidth={1.3}
        strokeDasharray="2 1.5"
      />
      {/* Parada inicial (origen) en cian eléctrico */}
      <circle cx="5.5" cy="16.5" r={2.0} fill={tokens.selected} stroke="none" />
      {/* Deslizador intermedio (midpoint) en rombo magenta */}
      <polygon
        points="12.0,10.2 13.5,11.7 12.0,13.2 10.5,11.7"
        fill={tokens.special}
        stroke="none"
      />
      {/* Parada final (destino) en cuadrado blanco/sólido */}
      <rect x="17.0" y="5.8" width="2.6" height="2.6" fill="currentColor" stroke="none" />
    </>
  );
};

/**
 * 09. Cuentagotas Espectral Digital (tool-eyedropper)
 * Pipeta de laboratorio vectorial inclinada a 45° con bulbo ergonómico,
 * depósito graduado, cono de sección y gota cian suspendida sobre blanco.
 */
export const PilotEyedropper: React.FC<PilotGlyphProps> = ({ theme }) => {
  const tokens = getTraxTokens(theme);
  const facetOpacity = theme === 'light' ? 0.15 : 0.28;

  return (
    <>
      {/* Sombra facetada del cilindro */}
      <path
        d="M12.5 8.0 L16.0 11.5 L10.5 17.0 L7.0 13.5 Z"
        fill="currentColor"
        fillOpacity={facetOpacity}
        stroke="none"
      />
      {/* Bulbo de succión ergonómico */}
      <path
        d="M16.5 4.5 C15.5 3.5 14.0 4.0 13.5 5.0 L12.5 6.0 L18.0 11.5 L19.0 10.5 C20.0 9.5 20.5 8.0 19.5 7.0 Z"
        strokeLinejoin="round"
      />
      {/* Cilindro calibrado */}
      <path
        d="M12.5 6.0 L7.5 11.0 C7.0 11.5 6.5 12.5 6.5 13.0 L5.0 17.5 L9.5 16.0 C10.0 16.0 11.0 15.5 11.5 15.0 L18.0 8.5"
        strokeLinejoin="round"
      />
      {/* Marcas de graduación micrométrica */}
      <line x1="11.5" y1="9.5" x2="13.5" y2="11.5" stroke={tokens.nodeControl} strokeWidth={1.0} />
      <line x1="9.5" y1="11.5" x2="11.5" y2="13.5" stroke={tokens.nodeControl} strokeWidth={1.0} />
      {/* Gota espectral suspendida */}
      <path
        d="M3.5 19.5 C3.5 18.0 5.0 18.0 5.0 18.0 C5.0 18.0 6.5 18.0 6.5 19.5 C6.5 20.5 5.8 21.2 5.0 21.2 C4.2 21.2 3.5 20.5 3.5 19.5 Z"
        fill={tokens.selected}
        stroke="none"
      />
    </>
  );
};

/**
 * 10. Cuchillo Quirúrgico Vectorial (tool-knife)
 * Bisturí técnico con mango ranurado, hoja trapezoidal de 30°
 * y trazo seccionado en dos contornos con línea de corte magenta.
 */
export const PilotKnife: React.FC<PilotGlyphProps> = ({ theme }) => {
  const tokens = getTraxTokens(theme);
  const bladeAlpha = theme === 'light' ? 0.20 : 0.35;

  return (
    <>
      {/* Mango técnico del bisturí */}
      <path
        d="M13.5 11.5 L19.0 6.0 C19.8 5.2 21.0 5.8 21.5 6.8 L22.0 8.0 L16.5 13.5 Z"
        strokeLinejoin="round"
      />
      {/* Hoja de corte de acero al carbono */}
      <path
        d="M13.5 11.5 L16.5 13.5 L11.0 19.0 L5.5 20.0 L7.5 16.0 Z"
        fill="currentColor"
        fillOpacity={bladeAlpha}
        strokeLinejoin="round"
      />
      {/* Ranura ergonómica del mango */}
      <line x1="16.5" y1="9.0" x2="19.0" y2="11.5" stroke={tokens.nodeControl} strokeWidth={1.0} />
      {/* Línea de incisión quirúrgica magenta */}
      <line
        x1="2.5"
        y1="21.5"
        x2="6.5"
        y2="17.5"
        stroke={tokens.special}
        strokeWidth={1.8}
        strokeLinecap="round"
      />
      {/* Contorno vectorial bifurcado por el corte */}
      <path
        d="M2.5 16.5 C3.5 16.5 4.5 17.0 5.5 18.0"
        stroke={tokens.nodeActive}
        strokeWidth={1.2}
      />
      <path
        d="M6.5 19.0 C7.5 20.0 8.5 20.5 10.0 20.5"
        stroke={tokens.nodeActive}
        strokeWidth={1.2}
      />
    </>
  );
};

/**
 * 11. Lente Óptica HUD de Alta Resolución (tool-zoom)
 * Visor técnico con doble anillo concéntrico, arco de reflexión
 * aerodinámico, retícula cruzada con apertura central y mango mecánico facetado.
 */
export const PilotZoom: React.FC<PilotGlyphProps> = ({ theme }) => {
  const tokens = getTraxTokens(theme);
  const lensAlpha = theme === 'light' ? 0.08 : 0.16;

  return (
    <>
      {/* Lente óptica interior translúcida */}
      <circle
        cx="10.5"
        cy="10.5"
        r="5.5"
        fill="currentColor"
        fillOpacity={lensAlpha}
        stroke="none"
      />
      {/* Anillo exterior de la montura */}
      <circle cx="10.5" cy="10.5" r="7.0" strokeLinejoin="round" />
      {/* Bisel concéntrico interior */}
      <circle cx="10.5" cy="10.5" r="5.2" strokeWidth={0.9} strokeOpacity={0.6} />
      {/* Destello / reflejo aerodinámico */}
      <path
        d="M6.5 8.0 C7.8 6.2 10.0 5.5 12.5 6.0"
        stroke="currentColor"
        strokeWidth={1.2}
        strokeLinecap="round"
      />
      {/* Retícula HUD transversal de precisión */}
      <line x1="10.5" y1="4.0" x2="10.5" y2="7.0" stroke={tokens.nodeActive} strokeWidth={1.2} />
      <line x1="10.5" y1="14.0" x2="10.5" y2="17.0" stroke={tokens.nodeActive} strokeWidth={1.2} />
      <line x1="4.0" y1="10.5" x2="7.0" y2="10.5" stroke={tokens.nodeActive} strokeWidth={1.2} />
      <line x1="14.0" y1="10.5" x2="17.0" y2="10.5" stroke={tokens.nodeActive} strokeWidth={1.2} />
      {/* Mango mecánico facetado con tope biselado */}
      <path
        d="M15.5 15.5 L19.8 19.8 C20.5 20.5 20.5 21.5 19.8 22.2 L19.2 22.8 C18.5 23.5 17.5 23.5 16.8 22.8 L12.5 18.5"
        strokeLinejoin="round"
      />
      <line x1="16.0" y1="17.0" x2="18.5" y2="19.5" stroke={tokens.nodeControl} strokeWidth={1.0} />
    </>
  );
};

/**
 * 12. Operación Booleana: Soldar Monolítico (boolean-weld)
 * Fusión de dos cuerpos geométricos en un contorno continuo unificado,
 * con volumen facetado, nodos de soldadura cian y sutura indicativa.
 */
export const PilotBooleanWeld: React.FC<PilotGlyphProps> = ({ theme }) => {
  const tokens = getTraxTokens(theme);
  const fillAlpha = theme === 'light' ? 0.12 : 0.22;

  return (
    <>
      {/* Masa fusionada monolítica */}
      <path
        d="M4.0 8.0 C4.0 6.5 5.5 5.0 7.0 5.0 L13.0 5.0 L13.0 9.0 L19.0 9.0 C20.5 9.0 21.5 10.0 21.5 11.5 L21.5 18.5 C21.5 20.0 20.0 21.0 18.5 21.0 L11.0 21.0 C9.5 21.0 9.0 20.0 9.0 18.5 L9.0 15.0 L5.5 15.0 C4.0 15.0 4.0 13.5 4.0 12.0 Z"
        fill="currentColor"
        fillOpacity={fillAlpha}
        stroke="none"
      />
      {/* Perímetro continuo exterior unificado */}
      <path
        d="M4.0 8.0 C4.0 6.5 5.5 5.0 7.0 5.0 L13.0 5.0 L13.0 9.0 L19.0 9.0 C20.5 9.0 21.5 10.0 21.5 11.5 L21.5 18.5 C21.5 20.0 20.0 21.0 18.5 21.0 L11.0 21.0 C9.5 21.0 9.0 20.0 9.0 18.5 L9.0 15.0 L5.5 15.0 C4.0 15.0 4.0 13.5 4.0 12.0 Z"
        strokeLinejoin="round"
      />
      {/* Nodos de fusión en las esquinas reentrantes de unión */}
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
      {/* Sutura interna indicadora de fusión molecular */}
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
