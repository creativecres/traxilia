/**
 * Sistema de marca de Logo Creator Studio PRO.
 * Vive junto al proyecto: identidad, roles de color, reserva y estilo.
 * El SVG del lienzo sigue siendo el original; esto no es un segundo documento.
 */

import { useEffect, useState } from 'react';

export interface BrandColorRoles {
  primary: string;
  accent: string;
  ink: string;
  paper: string;
}

export interface BrandSystem {
  name: string;
  tagline: string;
  contact: string;
  sector: string;
  tone: string;
  roles: BrandColorRoles;
  rolesLocked: boolean;
  clearSpaceRatio: number;
  minSizePx: number;
  styleId: string;
}

const STORAGE_KEY = 'lcs-brand-system';

export function defaultBrandSystem(): BrandSystem {
  return {
    name: 'Nombre de la marca',
    tagline: 'Eslogan de la marca',
    contact: 'hola@marca.com',
    sector: '',
    tone: '',
    roles: {
      primary: '#0E7490',
      accent: '#F59E0B',
      ink: '#111111',
      paper: '#FFFFFF',
    },
    rolesLocked: false,
    clearSpaceRatio: 1,
    minSizePx: 16,
    styleId: '',
  };
}

export function normalizeHex(input: string | null | undefined): string | null {
  if (!input) return null;
  const raw = input.trim();
  const short = raw.match(/^#([0-9a-f]{3})$/i);
  if (short) {
    const [r, g, b] = short[1].split('');
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  const full = raw.match(/^#([0-9a-f]{6})$/i);
  if (full) return `#${full[1].toUpperCase()}`;
  const rgb = raw.match(/^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})/i);
  if (!rgb) return null;
  const channel = (value: string) => Math.max(0, Math.min(255, parseInt(value, 10))).toString(16).padStart(2, '0');
  return `#${channel(rgb[1])}${channel(rgb[2])}${channel(rgb[3])}`.toUpperCase();
}

export function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const clean = normalizeHex(hex);
  if (!clean) return null;
  const intVal = parseInt(clean.slice(1), 16);
  return { r: (intVal >> 16) & 255, g: (intVal >> 8) & 255, b: intVal & 255 };
}

function channelLuminance(value: number): number {
  const s = value / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

export function relativeLuminance(hex: string): number {
  const rgb = hexToRgb(hex);
  if (!rgb) return 0;
  return 0.2126 * channelLuminance(rgb.r) + 0.7152 * channelLuminance(rgb.g) + 0.0722 * channelLuminance(rgb.b);
}

export function contrastRatio(a: string, b: string): number {
  const l1 = relativeLuminance(a);
  const l2 = relativeLuminance(b);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

export type ContrastLevel = 'pass' | 'warn' | 'fail';

export function contrastLevel(ratio: number): ContrastLevel {
  if (ratio < 3) return 'fail';
  if (ratio < 4.5) return 'warn';
  return 'pass';
}

function saturation(hex: string): number {
  const rgb = hexToRgb(hex);
  if (!rgb) return 0;
  const r = rgb.r / 255;
  const g = rgb.g / 255;
  const b = rgb.b / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  if (max === min) return 0;
  const l = (max + min) / 2;
  return (max - min) / (l > 0.5 ? 2 - max - min : max + min);
}

export function inferColorRoles(swatches: { hex: string; count: number }[]): BrandColorRoles {
  const fallback = defaultBrandSystem().roles;
  const parsed = swatches
    .map((swatch) => ({ hex: normalizeHex(swatch.hex), count: swatch.count }))
    .filter((swatch): swatch is { hex: string; count: number } => Boolean(swatch.hex));
  if (parsed.length === 0) return fallback;

  const chromatic = parsed
    .filter((swatch) => {
      const lum = relativeLuminance(swatch.hex);
      return saturation(swatch.hex) >= 0.12 && lum > 0.08 && lum < 0.94;
    })
    .sort((a, b) => b.count - a.count);
  const byLight = [...parsed].sort((a, b) => relativeLuminance(a.hex) - relativeLuminance(b.hex));
  const darkest = byLight[0]?.hex || fallback.ink;
  const lightest = byLight[byLight.length - 1]?.hex || fallback.paper;
  return {
    primary: chromatic[0]?.hex || darkest,
    accent: chromatic[1]?.hex || chromatic[0]?.hex || fallback.accent,
    ink: relativeLuminance(darkest) > 0.35 ? fallback.ink : darkest,
    paper: relativeLuminance(lightest) < 0.75 ? fallback.paper : lightest,
  };
}

export function normalizeBrandSystem(value: unknown): BrandSystem {
  const base = defaultBrandSystem();
  if (!value || typeof value !== 'object') return base;
  const raw = value as Partial<BrandSystem>;
  const roles = raw.roles || base.roles;
  const ratio = Number(raw.clearSpaceRatio);
  const minSize = Number(raw.minSizePx);
  return {
    name: typeof raw.name === 'string' && raw.name.trim() ? raw.name : base.name,
    tagline: typeof raw.tagline === 'string' ? raw.tagline : base.tagline,
    contact: typeof raw.contact === 'string' ? raw.contact : base.contact,
    sector: typeof raw.sector === 'string' ? raw.sector : '',
    tone: typeof raw.tone === 'string' ? raw.tone : '',
    roles: {
      primary: normalizeHex(roles.primary) || base.roles.primary,
      accent: normalizeHex(roles.accent) || base.roles.accent,
      ink: normalizeHex(roles.ink) || base.roles.ink,
      paper: normalizeHex(roles.paper) || base.roles.paper,
    },
    rolesLocked: Boolean(raw.rolesLocked),
    clearSpaceRatio: Number.isFinite(ratio) ? Math.min(3, Math.max(0.25, ratio)) : base.clearSpaceRatio,
    minSizePx: Number.isFinite(minSize) ? Math.min(256, Math.max(8, Math.round(minSize))) : base.minSizePx,
    styleId: typeof raw.styleId === 'string' ? raw.styleId : '',
  };
}

export function buildLogoPrompt(brand: BrandSystem): string {
  const sector = brand.sector.trim() || 'un negocio';
  const tone = brand.tone.trim() || 'claro y contemporáneo';
  return [
    `Logotipo vectorial plano para ${sector}.`,
    `Tono: ${tone}.`,
    `Usa solo estos colores: ${brand.roles.primary} y ${brand.roles.accent}.`,
    'Pocas formas, sin degradado, sin maqueta, sin letras, símbolo centrado, con espacio libre alrededor.',
  ].join(' ');
}

let current = loadStoredBrand();
let currentProjectId: string | null = null;
const listeners = new Set<() => void>();

function loadStoredBrand(): BrandSystem {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultBrandSystem();
    return normalizeBrandSystem(JSON.parse(raw));
  } catch {
    return defaultBrandSystem();
  }
}

function persistBrand(next: BrandSystem) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    /* el proyecto .logopro sigue siendo la copia durable */
  }
}

export function getBrandSystem(): BrandSystem {
  return current;
}

export function getCurrentProjectId(): string | null {
  return currentProjectId;
}

export function setCurrentProjectId(id: string | null): void {
  currentProjectId = id;
}

export function setBrandSystem(next: BrandSystem): void {
  current = normalizeBrandSystem(next);
  persistBrand(current);
  listeners.forEach((listener) => listener());
}

export function updateBrandSystem(partial: Partial<Omit<BrandSystem, 'roles'>> & { roles?: Partial<BrandColorRoles> }): void {
  setBrandSystem({
    ...current,
    ...partial,
    roles: { ...current.roles, ...(partial.roles || {}) },
  });
}

export function subscribeBrand(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useBrandSystem(): BrandSystem {
  const [brand, setBrand] = useState(current);
  useEffect(() => subscribeBrand(() => setBrand(getBrandSystem())), []);
  return brand;
}
