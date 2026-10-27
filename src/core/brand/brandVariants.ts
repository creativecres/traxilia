/**
 * Variantes derivadas del SVG maestro.
 * Cada una es una copia. El lienzo no se duplica ni se modifica.
 */

import type { BrandSystem } from './brandSystem';
import { normalizeHex } from './brandSystem';
import {
  mountSvg,
  outermostByPart,
  partBox,
  readPaint,
  serializeSvg,
  svgSpan,
  translateElement,
  createSvgElement,
  round,
  artworkBox,
} from './brandGeometry';

export type VariantId = 'horizontal' | 'stacked' | 'symbol' | 'wordmark' | 'mono' | 'reversed';

export interface BrandVariant {
  id: VariantId;
  fileName: string;
  label: string;
  svg: string;
  available: boolean;
  reason?: string;
}

const FILES: Record<VariantId, { fileName: string; label: string }> = {
  horizontal: { fileName: 'marca-horizontal.svg', label: 'Horizontal' },
  stacked: { fileName: 'marca-apilado.svg', label: 'Apilado' },
  symbol: { fileName: 'marca-isotipo.svg', label: 'Solo símbolo' },
  wordmark: { fileName: 'marca-nombre.svg', label: 'Solo nombre' },
  mono: { fileName: 'marca-una-tinta.svg', label: 'Una tinta' },
  reversed: { fileName: 'marca-negativo.svg', label: 'Negativo' },
};

const LOCKUPS: VariantId[] = ['horizontal', 'stacked', 'symbol', 'wordmark'];

function missingTags(svg: string): string | null {
  let symbol = false;
  let word = false;
  try {
    const { svg: node, cleanup } = mountSvg(svg);
    symbol = outermostByPart(node, 'symbol').length > 0;
    word = outermostByPart(node, 'wordmark').length > 0;
    cleanup();
  } catch {
    return 'El SVG no se pudo leer.';
  }
  if (symbol && word) return null;
  if (!symbol && !word) return 'Marca el símbolo y el nombre en el original. Esas variantes no se inventan.';
  if (!symbol) return 'Falta marcar el símbolo.';
  return 'Falta marcar el nombre.';
}

function paintSolid(svg: SVGSVGElement, ink: string): void {
  svg.querySelectorAll('*').forEach((el) => {
    for (const name of ['fill', 'stroke', 'stop-color'] as const) {
      const value = readPaint(el, name);
      if (!value || value === 'none' || value.startsWith('url(')) continue;
      if (el.getAttribute(name)) el.setAttribute(name, ink);
      const style = el.getAttribute('style');
      if (style && new RegExp(`${name}\\s*:`, 'i').test(style)) {
        el.setAttribute('style', style.replace(new RegExp(`(${name}\\s*:\\s*)([^;]+)`, 'i'), `$1${ink}`));
      }
    }
  });
}

function paintNegative(svg: SVGSVGElement, ink: string, paper: string): void {
  const inkHex = normalizeHex(ink);
  svg.querySelectorAll('*').forEach((el) => {
    for (const name of ['fill', 'stroke', 'stop-color'] as const) {
      const value = readPaint(el, name);
      const hex = normalizeHex(value);
      if (!hex || !inkHex || hex !== inkHex) continue;
      if (el.getAttribute(name)) el.setAttribute(name, paper);
      const style = el.getAttribute('style');
      if (style && new RegExp(`${name}\\s*:`, 'i').test(style)) {
        el.setAttribute('style', style.replace(new RegExp(`(${name}\\s*:\\s*)([^;]+)`, 'i'), `$1${paper}`));
      }
    }
  });
  const span = svgSpan(svg);
  const viewBox = svg.viewBox?.baseVal;
  const art = artworkBox(svg);
  const rect = createSvgElement('rect');
  rect.setAttribute('data-brand-plate', 'negative');
  if (viewBox && viewBox.width > 0) {
    rect.setAttribute('x', String(viewBox.x));
    rect.setAttribute('y', String(viewBox.y));
    rect.setAttribute('width', String(viewBox.width));
    rect.setAttribute('height', String(viewBox.height));
  } else if (art) {
    rect.setAttribute('x', round(art.x));
    rect.setAttribute('y', round(art.y));
    rect.setAttribute('width', round(art.width));
    rect.setAttribute('height', round(art.height));
  } else {
    rect.setAttribute('x', '0');
    rect.setAttribute('y', '0');
    rect.setAttribute('width', String(span.width));
    rect.setAttribute('height', String(span.height));
  }
  rect.setAttribute('fill', ink);
  const anchor = [...svg.children].find((child) => !['defs', 'title', 'desc', 'metadata'].includes(child.tagName.toLowerCase()));
  if (anchor) svg.insertBefore(rect, anchor);
  else svg.appendChild(rect);
}

function layout(svg: SVGSVGElement, mode: 'horizontal' | 'stacked'): void {
  const word = outermostByPart(svg, 'wordmark');
  const symbolBox = partBox(svg, 'symbol');
  const wordBox = partBox(svg, 'wordmark');
  if (!symbolBox || !wordBox || word.length === 0) return;
  const gap = symbolBox.height * 0.2;
  if (mode === 'horizontal') {
    const dx = symbolBox.x + symbolBox.width + gap - wordBox.x;
    const dy = symbolBox.y + symbolBox.height / 2 - (wordBox.y + wordBox.height / 2);
    word.forEach((el) => translateElement(el, dx, dy));
    return;
  }
  const dx = symbolBox.x + symbolBox.width / 2 - (wordBox.x + wordBox.width / 2);
  const dy = symbolBox.y + symbolBox.height + gap - wordBox.y;
  word.forEach((el) => translateElement(el, dx, dy));
}

function hidePart(svg: SVGSVGElement, part: 'symbol' | 'wordmark'): void {
  outermostByPart(svg, part).forEach((el) => el.setAttribute('display', 'none'));
}

function derive(markup: string, mutate: (svg: SVGSVGElement) => void): string {
  const { svg, cleanup } = mountSvg(markup);
  try {
    mutate(svg);
    return serializeSvg(svg);
  } finally {
    cleanup();
  }
}

export function buildBrandVariants(markup: string, brand: BrandSystem): BrandVariant[] {
  const reason = missingTags(markup);
  const lockupReady = reason === null;
  return (Object.keys(FILES) as VariantId[]).map((id) => {
    const meta = FILES[id];
    if (LOCKUPS.includes(id) && !lockupReady) {
      return { id, ...meta, svg: '', available: false, reason: reason || undefined };
    }
    try {
      const svg = derive(markup, (node) => {
        if (id === 'horizontal') layout(node, 'horizontal');
        if (id === 'stacked') layout(node, 'stacked');
        if (id === 'symbol') hidePart(node, 'wordmark');
        if (id === 'wordmark') hidePart(node, 'symbol');
        if (id === 'mono') paintSolid(node, brand.roles.ink);
        if (id === 'reversed') paintNegative(node, brand.roles.ink, brand.roles.paper);
      });
      return { id, ...meta, svg, available: true };
    } catch (error) {
      return { id, ...meta, svg: '', available: false, reason: error instanceof Error ? error.message : 'No se pudo derivar.' };
    }
  });
}

export function hasBrandTags(markup: string): { symbol: boolean; wordmark: boolean } {
  try {
    const { svg, cleanup } = mountSvg(markup);
    const result = {
      symbol: outermostByPart(svg, 'symbol').length > 0,
      wordmark: outermostByPart(svg, 'wordmark').length > 0,
    };
    cleanup();
    return result;
  } catch {
    return { symbol: false, wordmark: false };
  }
}
