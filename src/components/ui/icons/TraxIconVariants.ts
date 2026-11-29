/**
 * TRAXELIA Signature Icons 2.0 — Calibración de Variantes Ópticas
 * Marca matriz: CreativeCR (creativecr.es)
 * Fase 1 & 2: Fundamentos y Sistema de Tokens
 */

import type { TraxIconSize, TraxOpticalVariant } from './TraxIconTypes';

export const OPTICAL_VARIANTS: Record<TraxIconSize, TraxOpticalVariant> = {
  16: {
    size: 16,
    strokeWidth: 1.6,
    simplifyHandles: true,
    padding: 1.0,
  },
  20: {
    size: 20,
    strokeWidth: 1.7,
    simplifyHandles: false,
    padding: 1.0,
  },
  24: {
    size: 24,
    strokeWidth: 1.75,
    simplifyHandles: false,
    padding: 1.2,
  },
  32: {
    size: 32,
    strokeWidth: 1.9,
    simplifyHandles: false,
    padding: 1.5,
  },
};

export function resolveOpticalVariant(size: number = 24): TraxOpticalVariant {
  if (size <= 16) return OPTICAL_VARIANTS[16];
  if (size <= 20) return OPTICAL_VARIANTS[20];
  if (size <= 24) return OPTICAL_VARIANTS[24];
  return OPTICAL_VARIANTS[32];
}

