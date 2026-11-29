/**
 * TRAXELIA Signature Icons 2.0 — Bloque 1 / Familia B: Operaciones de Nodos y Trayectorias
 * Marca matriz: CreativeCR (creativecr.es)
 *
 * Implementación matemática sobre retícula 24x24 con geometría adaptativa,
 * respeto a WCAG 2.2 AAA y ADN formal unificado con los glifos canónicos de TRAXELIA.
 *
 * ESTADO: DESIGN ONLY — PENDING VISUAL APPROVAL
 */

import * as React from 'react';
import type { TraxIconState, TraxThemeMode } from './TraxIconTypes';
import { getTraxTokens } from './TraxIconTokens';
import { resolveOpticalVariant } from './TraxIconVariants';

export interface NodeOpGlyphProps {
  size?: number;
  state?: TraxIconState;
  theme?: TraxThemeMode;
}

/**
 * 01. Añadir Nodo (node-add)
 * Curva base suave con nodo central y símbolo '+' de inserción activa.
 */
export const PilotNodeAdd: React.FC<NodeOpGlyphProps> = ({ theme }) => {
  const tokens = getTraxTokens(theme);
  return (
    <>
      {/* Curva de trayectoria base */}
      <path d="M4.0 16.0 C 7.5 10.0, 16.5 10.0, 20.0 16.0" />
      {/* Nodo cuadrangular base en inserción */}
      <rect x="10.8" y="9.8" width="2.4" height="2.4" fill={tokens.selected} stroke="none" />
      {/* Símbolo '+' de precisión en cuadrante superior derecho */}
      <line x1="17.0" y1="3.0" x2="17.0" y2="8.0" stroke={tokens.selected} strokeWidth={1.8} />
      <line x1="14.5" y1="5.5" x2="19.5" y2="5.5" stroke={tokens.selected} strokeWidth={1.8} />
    </>
  );
};

/**
 * 02. Eliminar Nodo (node-delete)
 * Curva base con nodo suprimido y símbolo '−' de supresión en acento magenta.
 */
export const PilotNodeDelete: React.FC<NodeOpGlyphProps> = ({ theme }) => {
  const tokens = getTraxTokens(theme);
  return (
    <>
      {/* Curva de trayectoria base */}
      <path d="M4.0 16.0 C 7.5 10.0, 16.5 10.0, 20.0 16.0" />
      {/* Nodo cuadrangular con contorno atenuado */}
      <rect x="10.8" y="9.8" width="2.4" height="2.4" stroke={tokens.disabled} strokeWidth={1} fill="none" />
      {/* Símbolo '−' de supresión en acento magenta */}
      <line x1="14.5" y1="5.5" x2="19.5" y2="5.5" stroke={tokens.special} strokeWidth={1.8} />
    </>
  );
};

/**
 * 03. Unir Nodos (node-join)
 * Dos extremos de curva discontinuos que convergen con destello cian de fusión.
 */
export const PilotNodeJoin: React.FC<NodeOpGlyphProps> = ({ theme }) => {
  const tokens = getTraxTokens(theme);
  return (
    <>
      {/* Curva izquierda */}
      <path d="M4.0 16.0 C 6.5 12.0, 8.5 12.0, 9.5 12.0" />
      {/* Curva derecha */}
      <path d="M20.0 16.0 C 17.5 12.0, 15.5 12.0, 14.5 12.0" />
      {/* Flechas convergentes de unión */}
      <path d="M7.5 10.0 L9.5 12.0 L7.5 14.0" stroke={tokens.selected} strokeWidth={1.5} />
      <path d="M16.5 10.0 L14.5 12.0 L16.5 14.0" stroke={tokens.selected} strokeWidth={1.5} />
      {/* Punto de anclaje de fusión cian */}
      <circle cx="12.0" cy="12.0" r="1.4" fill={tokens.selected} stroke="none" />
    </>
  );
};

/**
 * 04. Romper / Separar Nodo (node-break)
 * Un nodo escindido en dos terminales independientes con hendidura de ruptura central.
 */
export const PilotNodeBreak: React.FC<NodeOpGlyphProps> = ({ theme }) => {
  const tokens = getTraxTokens(theme);
  return (
    <>
      {/* Curva izquierda con terminal */}
      <path d="M4.0 15.0 C 6.5 12.0, 8.0 12.0, 9.5 12.0" />
      <rect x="8.3" y="10.8" width="2.4" height="2.4" fill={tokens.selected} stroke="none" />
      {/* Curva derecha con terminal */}
      <path d="M14.5 12.0 C 16.0 12.0, 17.5 12.0, 20.0 15.0" />
      <rect x="13.3" y="10.8" width="2.4" height="2.4" fill={tokens.selected} stroke="none" />
      {/* Hendidura de ruptura vertical central */}
      <line x1="12.0" y1="8.5" x2="12.0" y2="15.5" stroke={tokens.special} strokeWidth={1.4} strokeDasharray="1.5 1.5" />
    </>
  );
};

/**
 * 05. Convertir a Curva (node-to-curve)
 * Segmento recto base que se arquea dinámicamente hacia una curva Bézier con manecillas.
 */
export const PilotNodeToCurve: React.FC<NodeOpGlyphProps> = ({ size = 24, theme }) => {
  const tokens = getTraxTokens(theme);
  const variant = resolveOpticalVariant(size);
  return (
    <>
      {/* Línea recta base fantasma */}
      <line x1="4.0" y1="18.0" x2="20.0" y2="18.0" strokeDasharray="2 2" strokeOpacity={0.4} />
      {/* Curva Bézier arqueada */}
      <path d="M4.0 18.0 C 8.0 7.5, 16.0 7.5, 20.0 18.0" />
      {/* Manecillas tangenciales en la cima */}
      {!variant.simplifyHandles && (
        <>
          <line x1="8.5" y1="9.0" x2="15.5" y2="9.0" stroke={tokens.nodeControl} strokeWidth={1.1} />
          <circle cx="8.5" cy="9.0" r="1.1" fill={tokens.nodeControl} stroke="none" />
          <circle cx="15.5" cy="9.0" r="1.1" fill={tokens.nodeControl} stroke="none" />
        </>
      )}
      {/* Nodos cuadrangulares extremos */}
      <rect x="2.9" y="16.9" width="2.2" height="2.2" fill={tokens.selected} stroke="none" />
      <rect x="18.9" y="16.9" width="2.2" height="2.2" fill={tokens.selected} stroke="none" />
    </>
  );
};

/**
 * 06. Convertir a Línea Recta (node-to-line)
 * Curva arqueada atenuada que se tensa rígidamente en una línea horizontal firme.
 */
export const PilotNodeToLine: React.FC<NodeOpGlyphProps> = ({ theme }) => {
  const tokens = getTraxTokens(theme);
  return (
    <>
      {/* Arco curvo fantasma atenuado */}
      <path d="M4.0 8.0 C 8.0 16.0, 16.0 16.0, 20.0 8.0" strokeDasharray="2 2" strokeOpacity={0.4} />
      {/* Línea recta tensada */}
      <line x1="4.0" y1="12.0" x2="20.0" y2="12.0" strokeWidth={2.0} />
      {/* Nodos de anclaje rectangulares cian */}
      <rect x="2.8" y="10.8" width="2.4" height="2.4" fill={tokens.selected} stroke="none" />
      <rect x="18.8" y="10.8" width="2.4" height="2.4" fill={tokens.selected} stroke="none" />
    </>
  );
};

/**
 * 07. Nodo Cúspide (node-cusp)
 * Quiebre en ángulo angular con dos manecillas asimétricas independientes en V.
 */
export const PilotNodeCusp: React.FC<NodeOpGlyphProps> = ({ size = 24, theme }) => {
  const tokens = getTraxTokens(theme);
  const variant = resolveOpticalVariant(size);
  return (
    <>
      {/* Curva con quiebre angular agudo en la cúspide */}
      <path d="M5.0 18.0 C 8.0 11.0, 10.5 7.5, 12.0 7.5 C 13.5 7.5, 16.0 11.0, 19.0 18.0" />
      {/* Manecillas asimétricas e independientes en V */}
      {!variant.simplifyHandles && (
        <>
          <line x1="12.0" y1="7.5" x2="8.0" y2="4.0" stroke={tokens.nodeControl} strokeWidth={1.2} />
          <circle cx="8.0" cy="4.0" r="1.1" fill={tokens.nodeControl} stroke="none" />
          <line x1="12.0" y1="7.5" x2="16.5" y2="3.5" stroke={tokens.special} strokeWidth={1.2} />
          <circle cx="16.5" cy="3.5" r="1.1" fill={tokens.special} stroke="none" />
        </>
      )}
      {/* Nodo cúspide cuadrangular */}
      <rect x="10.8" y="6.3" width="2.4" height="2.4" fill={tokens.selected} stroke="none" />
    </>
  );
};

/**
 * 08. Nodo Suave (node-smooth)
 * Curva armónica continua con manecillas colineales a 180° de longitudes independientes.
 */
export const PilotNodeSmooth: React.FC<NodeOpGlyphProps> = ({ size = 24, theme }) => {
  const tokens = getTraxTokens(theme);
  const variant = resolveOpticalVariant(size);
  return (
    <>
      {/* Curva armónica suave */}
      <path d="M4.0 16.0 C 8.0 8.0, 16.0 8.0, 20.0 16.0" />
      {/* Manecillas colineales continuas horizontales (longitudes desiguales 4px vs 6px) */}
      {!variant.simplifyHandles && (
        <>
          <line x1="7.5" y1="8.5" x2="17.5" y2="8.5" stroke={tokens.nodeControl} strokeWidth={1.2} />
          <circle cx="7.5" cy="8.5" r="1.1" fill={tokens.nodeControl} stroke="none" />
          <circle cx="17.5" cy="8.5" r="1.1" fill={tokens.nodeControl} stroke="none" />
        </>
      )}
      {/* Nodo suave circular */}
      <circle cx="12.0" cy="8.5" r="1.5" fill={tokens.selected} stroke="none" />
    </>
  );
};

/**
 * 09. Nodo Simétrico (node-symmetrical)
 * Manecillas colineales gemelas de idéntica longitud angular y escalar.
 */
export const PilotNodeSymmetrical: React.FC<NodeOpGlyphProps> = ({ size = 24, theme }) => {
  const tokens = getTraxTokens(theme);
  const variant = resolveOpticalVariant(size);
  return (
    <>
      {/* Curva perfectamente simétrica */}
      <path d="M4.0 16.0 C 8.0 8.0, 16.0 8.0, 20.0 16.0" />
      {/* Manecillas colineales gemelas equidistantes (5px a cada lado) */}
      {!variant.simplifyHandles && (
        <>
          <line x1="7.0" y1="8.5" x2="17.0" y2="8.5" stroke={tokens.nodeControl} strokeWidth={1.2} />
          <circle cx="7.0" cy="8.5" r="1.2" fill={tokens.nodeControl} stroke="none" />
          <circle cx="17.0" cy="8.5" r="1.2" fill={tokens.nodeControl} stroke="none" />
          {/* Marcas gemelas de simetría '=' en las manetas */}
          <line x1="9.5" y1="6.8" x2="9.5" y2="10.2" stroke={tokens.special} strokeWidth={0.9} />
          <line x1="14.5" y1="6.8" x2="14.5" y2="10.2" stroke={tokens.special} strokeWidth={0.9} />
        </>
      )}
      {/* Nodo simétrico cuadrangular cian */}
      <rect x="10.8" y="7.3" width="2.4" height="2.4" fill={tokens.selected} stroke="none" />
    </>
  );
};

/**
 * 10. Cerrar Curva (path-close)
 * Contorno abierto en herradura que se sella mediante un segmento recto de cierre.
 */
export const PilotPathClose: React.FC<NodeOpGlyphProps> = ({ theme }) => {
  const tokens = getTraxTokens(theme);
  return (
    <>
      {/* Arco abierto en herradura */}
      <path d="M5.0 8.0 C 5.0 18.0, 19.0 18.0, 19.0 8.0" />
      {/* Segmento de cierre horizontal en cian activo con flecha directriz */}
      <line x1="5.0" y1="8.0" x2="19.0" y2="8.0" stroke={tokens.selected} strokeWidth={1.8} />
      <path d="M15.5 6.0 L18.5 8.0 L15.5 10.0" fill="none" stroke={tokens.selected} strokeWidth={1.5} />
      {/* Nodos en extremos */}
      <rect x="3.8" y="6.8" width="2.4" height="2.4" fill={tokens.selected} stroke="none" />
      <rect x="17.8" y="6.8" width="2.4" height="2.4" fill={tokens.selected} stroke="none" />
    </>
  );
};

/**
 * 11. Abrir Curva (path-open)
 * Contorno cerrado que se abre suprimiendo un segmento con nodos libres.
 */
export const PilotPathOpen: React.FC<NodeOpGlyphProps> = ({ theme }) => {
  const tokens = getTraxTokens(theme);
  return (
    <>
      {/* Contorno en U profunda con parte superior abierta */}
      <path d="M5.0 8.0 C 5.0 18.0, 19.0 18.0, 19.0 8.0" />
      {/* Segmento suprimido fantasma en línea punteada */}
      <line x1="5.0" y1="8.0" x2="19.0" y2="8.0" strokeDasharray="2 2" strokeOpacity={0.35} />
      {/* Flechas divergentes de apertura */}
      <path d="M8.5 6.5 L6.5 8.0 L8.5 9.5" stroke={tokens.special} strokeWidth={1.4} />
      <path d="M15.5 6.5 L17.5 8.0 L15.5 9.5" stroke={tokens.special} strokeWidth={1.4} />
      {/* Nodos terminales libres */}
      <circle cx="5.0" cy="8.0" r="1.3" fill={tokens.selected} stroke="none" />
      <circle cx="19.0" cy="8.0" r="1.3" fill={tokens.selected} stroke="none" />
    </>
  );
};

/**
 * 12. Invertir Dirección de Trazado (path-reverse-direction)
 * Curva en S dinámica con flechas de dirección vectorial en 180° opuestos.
 */
export const PilotPathReverseDirection: React.FC<NodeOpGlyphProps> = ({ theme }) => {
  const tokens = getTraxTokens(theme);
  return (
    <>
      {/* Curva sigmoide en S */}
      <path d="M4.0 17.0 C 7.0 8.0, 17.0 16.0, 20.0 7.0" />
      {/* Flecha direccional 1 en extremo inferior */}
      <path d="M3.0 13.5 L4.0 17.0 L7.5 16.5" stroke={tokens.selected} strokeWidth={1.5} />
      {/* Flecha direccional 2 en extremo superior invertida */}
      <path d="M21.0 10.5 L20.0 7.0 L16.5 7.5" stroke={tokens.special} strokeWidth={1.5} />
    </>
  );
};

/**
 * 13. Simplificar Trayectoria (path-simplify)
 * Curva con optimización Ramer-Douglas-Peucker y 3 nodos esenciales limpios.
 */
export const PilotPathSimplify: React.FC<NodeOpGlyphProps> = ({ size = 24, theme }) => {
  const tokens = getTraxTokens(theme);
  const variant = resolveOpticalVariant(size);
  return (
    <>
      {/* Curva Bézier simplificada */}
      <path d="M3.5 17.5 C 7.0 6.5, 17.0 6.5, 20.5 17.5" />
      {/* Manecillas tangenciales en cima */}
      {!variant.simplifyHandles && (
        <>
          <line x1="8.0" y1="8.8" x2="16.0" y2="8.8" stroke={tokens.nodeControl} strokeWidth={1.2} />
          <circle cx="8.0" cy="8.8" r="1.1" fill={tokens.nodeControl} stroke="none" />
          <circle cx="16.0" cy="8.8" r="1.1" fill={tokens.nodeControl} stroke="none" />
        </>
      )}
      {/* Nodos limpios esenciales */}
      <rect x="2.5" y="16.5" width="2.2" height="2.2" fill={tokens.selected} stroke="none" />
      <circle cx="12.0" cy="8.8" r="1.5" fill={tokens.special} stroke="none" />
      <rect x="19.3" y="16.5" width="2.2" height="2.2" fill={tokens.selected} stroke="none" />
    </>
  );
};

/**
 * 14. Suavizado Automático (path-smooth-auto)
 * Trazo quebrado poligonal atenuado que se transforma en una curva fluida mediante varita de ajuste.
 */
export const PilotPathSmoothAuto: React.FC<NodeOpGlyphProps> = ({ theme }) => {
  const tokens = getTraxTokens(theme);
  return (
    <>
      {/* Trazo anguloso poligonal de origen */}
      <path d="M3.5 18.0 L 9.0 8.0 L 15.0 16.0 L 20.5 6.0" strokeDasharray="1.5 1.5" strokeOpacity={0.4} />
      {/* Curva continua fluida interpolada */}
      <path d="M3.5 18.0 C 7.0 8.0, 13.0 16.0, 20.5 6.0" strokeWidth={1.9} />
      {/* Chispa de suavizado paramétrico en esquina superior izquierda */}
      <circle cx="12.0" cy="5.0" r="1.3" fill={tokens.selected} stroke="none" />
      <line x1="12.0" y1="2.5" x2="12.0" y2="7.5" stroke={tokens.selected} strokeWidth={1.1} />
      <line x1="9.5" y1="5.0" x2="14.5" y2="5.0" stroke={tokens.selected} strokeWidth={1.1} />
    </>
  );
};

/**
 * 15. Extender hasta Intersección (path-extend-to-meet)
 * Curva que proyecta su trayectoria mediante línea guía hasta colisionar con una curva receptora.
 */
export const PilotPathExtendToMeet: React.FC<NodeOpGlyphProps> = ({ theme }) => {
  const tokens = getTraxTokens(theme);
  return (
    <>
      {/* Curva origen */}
      <path d="M4.0 18.0 C 7.0 15.0, 8.5 13.0, 10.0 11.5" />
      {/* Extensión proyectada discontinua */}
      <line x1="10.0" y1="11.5" x2="16.0" y2="6.0" stroke={tokens.selected} strokeDasharray="2 1.5" strokeWidth={1.5} />
      {/* Curva destino interceptora */}
      <path d="M12.0 4.0 C 15.0 6.0, 18.0 9.0, 20.0 14.0" strokeWidth={1.8} />
      {/* Mira de colisión en el punto de encuentro */}
      <circle cx="16.0" cy="6.0" r="1.8" stroke={tokens.special} strokeWidth={1.2} fill="none" />
    </>
  );
};

/**
 * 16. Dividir Trayectoria (path-split)
 * Curva continua bisecada por una línea de corte transversal en el nodo seleccionado.
 */
export const PilotPathSplit: React.FC<NodeOpGlyphProps> = ({ theme }) => {
  const tokens = getTraxTokens(theme);
  return (
    <>
      {/* Segmento izquierdo */}
      <path d="M4.0 15.0 C 7.0 11.0, 9.5 11.0, 11.0 11.0" />
      {/* Segmento derecho */}
      <path d="M13.0 11.0 C 14.5 11.0, 17.0 11.0, 20.0 15.0" />
      {/* Cuchilla de corte transversal inclinada */}
      <line x1="14.0" y1="6.0" x2="10.0" y2="16.0" stroke={tokens.special} strokeWidth={1.8} />
      {/* Nodos resultantes escindidos */}
      <circle cx="10.5" cy="11.0" r="1.2" fill={tokens.selected} stroke="none" />
      <circle cx="13.5" cy="11.0" r="1.2" fill={tokens.selected} stroke="none" />
    </>
  );
};

/**
 * 17. Alinear Nodos Horizontalmente (node-align-horizontal)
 * Eje horizontal central cian con 3 nodos vectoriales ajustados sobre la misma cota Y.
 */
export const PilotNodeAlignHorizontal: React.FC<NodeOpGlyphProps> = ({ theme }) => {
  const tokens = getTraxTokens(theme);
  return (
    <>
      {/* Eje de alineación horizontal discontinuo */}
      <line x1="3.0" y1="12.0" x2="21.0" y2="12.0" stroke={tokens.selected} strokeWidth={1.4} strokeDasharray="2.5 1.5" />
      {/* Tres nodos alineados sobre la cota horizontal */}
      <rect x="4.8" y="10.8" width="2.4" height="2.4" fill={tokens.selected} stroke="none" />
      <rect x="10.8" y="10.8" width="2.4" height="2.4" fill={tokens.special} stroke="none" />
      <rect x="16.8" y="10.8" width="2.4" height="2.4" fill={tokens.selected} stroke="none" />
      {/* Flechas indicadoras de atracción vertical hacia el eje */}
      <path d="M6.0 6.5 L6.0 9.0" stroke={tokens.selected} strokeWidth={1.3} />
      <path d="M18.0 17.5 L18.0 15.0" stroke={tokens.selected} strokeWidth={1.3} />
    </>
  );
};

/**
 * 18. Alinear Nodos Verticalmente (node-align-vertical)
 * Eje vertical central cian con 3 nodos vectoriales ajustados sobre la misma cota X.
 */
export const PilotNodeAlignVertical: React.FC<NodeOpGlyphProps> = ({ theme }) => {
  const tokens = getTraxTokens(theme);
  return (
    <>
      {/* Eje de alineación vertical discontinuo */}
      <line x1="12.0" y1="3.0" x2="12.0" y2="21.0" stroke={tokens.selected} strokeWidth={1.4} strokeDasharray="2.5 1.5" />
      {/* Tres nodos alineados sobre la cota vertical */}
      <rect x="10.8" y="4.8" width="2.4" height="2.4" fill={tokens.selected} stroke="none" />
      <rect x="10.8" y="10.8" width="2.4" height="2.4" fill={tokens.special} stroke="none" />
      <rect x="10.8" y="16.8" width="2.4" height="2.4" fill={tokens.selected} stroke="none" />
      {/* Flechas indicadoras de atracción horizontal hacia el eje */}
      <path d="M6.5 6.0 L9.0 6.0" stroke={tokens.selected} strokeWidth={1.3} />
      <path d="M17.5 18.0 L15.0 18.0" stroke={tokens.selected} strokeWidth={1.3} />
    </>
  );
};

