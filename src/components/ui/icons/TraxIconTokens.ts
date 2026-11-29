/**
 * TRAXELIA Signature Icons 2.0 — Sistema de Tokens Semánticos
 * Marca matriz: CreativeCR (creativecr.es)
 * Fase 1 & 2: Fundamentos y Sistema de Tokens
 *
 * Paleta Oficial:
 * - Cian Primario: #00D6E6
 * - Azul Soporte: #3B82FF
 * - Violeta Acento: #A855F7
 * - Magenta Destacado: #FF3EC7
 */

import type { TraxIconState, TraxSemanticTokens, TraxThemeMode } from './TraxIconTypes';

export const TRAX_TOKENS_DARK: TraxSemanticTokens = {
  base: '#07080D',
  stroke: '#F8FAFC',
  selected: '#00D6E6', // Cian TRAXELIA
  hover: '#38BDF8',
  pressed: '#0284C7',
  disabled: 'rgba(248, 250, 252, 0.28)',
  focusRing: '#00D6E6',
  nodeActive: '#00D6E6',
  nodeControl: '#A855F7', // Violeta TRAXELIA
  special: '#FF3EC7',     // Magenta TRAXELIA

  // Expanded Dual Theme Architecture Tokens
  primary: '#00D6E6',
  secondary: '#3B82FF',
  accentActive: '#00D6E6',
  panelBg: '#0C0E14',
  toolbarBg: '#07080D',
  border: '#1E2330',
  separator: '#1F2433',
  tooltipBg: '#141924',
  selectionSurface: 'rgba(0, 214, 230, 0.15)',

  // TRAXELIA Signature Gradient Triad Tokens (Dark Mode)
  gradientCyan: '#00D6E6',
  gradientViolet: '#A855F7',
  gradientMagenta: '#FF3EC7',
  gradientCss: 'linear-gradient(135deg, #00D6E6 0%, #A855F7 50%, #FF3EC7 100%)',
  glow: '0 0 12px rgba(0, 214, 230, 0.45)',
};

export const TRAX_TOKENS_LIGHT: TraxSemanticTokens = {
  base: '#FFFFFF',
  stroke: '#0B1220',
  selected: '#0090A8', // Cian calibrado para contraste WCAG sobre fondos claros (> 4.5:1)
  hover: '#0284C7',
  pressed: '#0369A1',
  disabled: 'rgba(11, 18, 32, 0.28)',
  focusRing: '#0090A8',
  nodeActive: '#0090A8',
  nodeControl: '#7E22CE', // Violeta profundo para modo claro
  special: '#DB2777',     // Magenta equilibrado

  // Expanded Dual Theme Architecture Tokens
  primary: '#0090A8',
  secondary: '#2563EB',
  accentActive: '#0090A8',
  panelBg: '#F4F4F4',
  toolbarBg: '#EAEAEA',
  border: '#D8D8D8',
  separator: '#E0E0E0',
  tooltipBg: '#FFFFFF',
  selectionSurface: 'rgba(0, 144, 168, 0.15)',

  // TRAXELIA Signature Gradient Triad Tokens (Light Mode - WCAG Calibrated)
  gradientCyan: '#0090A8',
  gradientViolet: '#7E22CE',
  gradientMagenta: '#DB2777',
  gradientCss: 'linear-gradient(135deg, #0090A8 0%, #7E22CE 50%, #DB2777 100%)',
  glow: '0 0 8px rgba(0, 144, 168, 0.35)',
};

export function getTraxTokens(theme: TraxThemeMode = 'dark'): TraxSemanticTokens {
  if (theme === 'light') return TRAX_TOKENS_LIGHT;
  if (theme === 'auto') {
    if (typeof window !== 'undefined' && window.matchMedia) {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      return prefersDark ? TRAX_TOKENS_DARK : TRAX_TOKENS_LIGHT;
    }
  }
  return TRAX_TOKENS_DARK;
}

export function getTraxColorForState(
  state: TraxIconState = 'normal',
  theme: TraxThemeMode = 'dark'
): string {
  const tokens = getTraxTokens(theme);
  switch (state) {
    case 'hover':
      return tokens.hover;
    case 'selected':
      return tokens.selected;
    case 'pressed':
      return tokens.pressed;
    case 'disabled':
      return tokens.disabled;
    case 'focus':
      return tokens.focusRing;
    case 'normal':
    default:
      return tokens.stroke;
  }
}

