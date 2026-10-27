/**
 * Banco de pruebas del logo: tamaño mínimo, trazo, contraste y previsualizaciones.
 */

import { contrastLevel, contrastRatio, type BrandSystem, type ContrastLevel } from './brandSystem';
import {
  elementScale,
  mountSvg,
  readPaint,
  readStrokeWidth,
  svgSpan,
} from './brandGeometry';

export interface BrandProofItem {
  id: 'stroke' | 'contrast' | 'tags';
  label: string;
  status: ContrastLevel | 'pass' | 'warn' | 'fail';
  detail: string;
}

export interface BrandProofReport {
  items: BrandProofItem[];
  hasFailures: boolean;
  contrastRatio: number;
}

export function evaluateBrandProofs(markup: string, brand: BrandSystem, tags: { symbol: boolean; wordmark: boolean }): BrandProofReport {
  const ratio = contrastRatio(brand.roles.ink, brand.roles.paper);
  const contrast = contrastLevel(ratio);
  const items: BrandProofItem[] = [
    {
      id: 'contrast',
      label: 'Contraste tinta / papel',
      status: contrast,
      detail: `${ratio.toFixed(2)}:1. Por debajo de 3:1 falla. Entre 3:1 y 4.5:1 avisa.`,
    },
  ];

  const tagStatus = tags.symbol && tags.wordmark ? 'pass' : 'warn';
  items.push({
    id: 'tags',
    label: 'Piezas de la marca',
    status: tagStatus,
    detail: tags.symbol && tags.wordmark
      ? 'Símbolo y nombre están marcados. Las variantes salen del mismo original.'
      : 'Sin esas marcas, horizontal, apilado, símbolo y nombre no se generan.',
  });

  let strokeDetail = `A ${brand.minSizePx} px de ancho, los trazos se mantienen visibles.`;
  let strokeStatus: 'pass' | 'fail' = 'pass';
  try {
    const { svg, cleanup } = mountSvg(markup);
    try {
      const span = svgSpan(svg);
      const scaleToMin = brand.minSizePx / span.width;
      const thin: string[] = [];
      svg.querySelectorAll('*').forEach((el) => {
        const stroke = readPaint(el, 'stroke');
        if (!stroke || stroke === 'none' || stroke.startsWith('url(')) return;
        if (el.getAttribute('display') === 'none') return;
        const width = readStrokeWidth(el) * elementScale(el as SVGGraphicsElement, svg) * scaleToMin;
        if (width < 0.75) {
          thin.push(`${el.id || el.tagName.toLowerCase()} (${width.toFixed(2)} px)`);
        }
      });
      if (thin.length > 0) {
        strokeStatus = 'fail';
        strokeDetail = `${thin.length} ${thin.length === 1 ? 'trazo queda' : 'trazos quedan'} bajo 0.75 px a ${brand.minSizePx} px: ${thin.slice(0, 4).join(', ')}.`;
      }
    } finally {
      cleanup();
    }
  } catch {
    strokeStatus = 'fail';
    strokeDetail = 'No se pudo medir el trazo del SVG.';
  }

  items.unshift({
    id: 'stroke',
    label: `Trazo a ${brand.minSizePx} px`,
    status: strokeStatus,
    detail: strokeDetail,
  });

  return {
    items,
    hasFailures: items.some((item) => item.status === 'fail'),
    contrastRatio: ratio,
  };
}

export async function renderSvgPng(
  markup: string,
  options: { width: number; height?: number; background?: string; mode?: 'color' | 'gray' | 'ink'; ink?: string }
): Promise<string> {
  if (!markup) return '';
  const img = new Image();
  const url = URL.createObjectURL(new Blob([markup], { type: 'image/svg+xml;charset=utf-8' }));
  try {
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('preview'));
      img.src = url;
    });
  } catch {
    URL.revokeObjectURL(url);
    return '';
  }
  const width = Math.max(1, Math.round(options.width));
  const ratio = (img.naturalHeight || img.height || width) / (img.naturalWidth || img.width || width);
  const height = Math.max(1, Math.round(options.height || width * ratio));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  URL.revokeObjectURL(url);
  if (!ctx) return '';
  if (options.background && options.background !== 'transparent') {
    ctx.fillStyle = options.background;
    ctx.fillRect(0, 0, width, height);
  }
  const scale = Math.min(width / (img.naturalWidth || width), height / (img.naturalHeight || height));
  const drawW = (img.naturalWidth || width) * scale;
  const drawH = (img.naturalHeight || height) * scale;
  if (options.mode === 'gray') ctx.filter = 'grayscale(1)';
  ctx.drawImage(img, (width - drawW) / 2, (height - drawH) / 2, drawW, drawH);
  ctx.filter = 'none';
  if (options.mode === 'ink') {
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = options.ink || '#111111';
    ctx.fillRect(0, 0, width, height);
    ctx.globalCompositeOperation = 'destination-over';
    if (options.background && options.background !== 'transparent') {
      ctx.fillStyle = options.background;
      ctx.fillRect(0, 0, width, height);
    }
  }
  return canvas.toDataURL('image/png');
}
