/**
 * Brand Identity Kit Generator for Logo Creator Studio PRO.
 *
 * Generates ready-to-use brand assets from the live SVG logo:
 * - Color Palette extraction (HEX, RGB, HSL)
 * - Web Favicons (16px, 32px, 180px, 512px)
 * - Social Media Dimensions (Instagram, Twitter/X, LinkedIn, YouTube)
 * - Brand Style Guidelines
 */

import { svgBridge } from '../svgEngine/svgCanvasBridge';

export interface ColorSwatch {
  hex: string;
  rgb: string;
  hsl: string;
  count: number;
}

export type BrandPlatform = 'Web' | 'Instagram' | 'Facebook' | 'Twitter/X' | 'LinkedIn' | 'YouTube' | 'TikTok' | 'WhatsApp';

export interface BrandAssetSpec {
  id: string;
  title: string;
  platform: BrandPlatform;
  width: number;
  height: number;
  description: string;
  type: 'square' | 'banner' | 'story';
}

export interface BrandIdentity {
  name: string;
  tagline: string;
  contact: string;
}

export const BRAND_ASSET_SPECS: BrandAssetSpec[] = [
  { id: 'fav-16', title: 'Favicon 16', platform: 'Web', width: 16, height: 16, description: 'Pestaña mínima del navegador', type: 'square' },
  { id: 'fav-32', title: 'Favicon 32', platform: 'Web', width: 32, height: 32, description: 'Icono de pestaña estándar', type: 'square' },
  { id: 'fav-48', title: 'Favicon 48', platform: 'Web', width: 48, height: 48, description: 'Acceso directo de Windows', type: 'square' },
  { id: 'fav-180', title: 'Apple Touch Icon', platform: 'Web', width: 180, height: 180, description: 'Icono de iOS y marcadores', type: 'square' },
  { id: 'fav-192', title: 'Android 192', platform: 'Web', width: 192, height: 192, description: 'Icono de pantalla de inicio', type: 'square' },
  { id: 'fav-512', title: 'PWA 512', platform: 'Web', width: 512, height: 512, description: 'Icono de alta resolución', type: 'square' },
  { id: 'ig-post', title: 'Instagram post', platform: 'Instagram', width: 1080, height: 1080, description: 'Publicación y avatar cuadrado', type: 'square' },
  { id: 'ig-story', title: 'Instagram historia', platform: 'Instagram', width: 1080, height: 1920, description: 'Historia y reel vertical', type: 'story' },
  { id: 'fb-cover', title: 'Facebook portada', platform: 'Facebook', width: 820, height: 312, description: 'Portada de página', type: 'banner' },
  { id: 'x-avatar', title: 'X avatar', platform: 'Twitter/X', width: 400, height: 400, description: 'Avatar de perfil', type: 'square' },
  { id: 'x-header', title: 'X portada', platform: 'Twitter/X', width: 1500, height: 500, description: 'Cabecera de perfil', type: 'banner' },
  { id: 'li-avatar', title: 'LinkedIn logo', platform: 'LinkedIn', width: 400, height: 400, description: 'Logo de empresa', type: 'square' },
  { id: 'li-banner', title: 'LinkedIn portada', platform: 'LinkedIn', width: 1584, height: 396, description: 'Portada de empresa', type: 'banner' },
  { id: 'yt-avatar', title: 'YouTube avatar', platform: 'YouTube', width: 800, height: 800, description: 'Foto del canal', type: 'square' },
  { id: 'yt-banner', title: 'YouTube portada', platform: 'YouTube', width: 2560, height: 1440, description: 'Banner de canal', type: 'banner' },
  { id: 'tt-avatar', title: 'TikTok avatar', platform: 'TikTok', width: 200, height: 200, description: 'Foto de perfil', type: 'square' },
  { id: 'wa-avatar', title: 'WhatsApp foto', platform: 'WhatsApp', width: 640, height: 640, description: 'Foto de perfil de negocio', type: 'square' },
];

function rgbToHsl(r: number, g: number, b: number): string {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = (g - b) / d + (g < b ? 6 : 0); break;
      case g: h = (b - r) / d + 2; break;
      case b: h = (r - g) / d + 4; break;
    }
    h /= 6;
  }
  return `hsl(${Math.round(h * 360)}, ${Math.round(s * 100)}%, ${Math.round(l * 100)}%)`;
}

function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  let cleanHex = hex.replace('#', '').trim();
  if (cleanHex.length === 3) {
    cleanHex = cleanHex.split('').map(c => c + c).join('');
  }
  if (cleanHex.length !== 6) return null;
  const intVal = parseInt(cleanHex, 16);
  if (isNaN(intVal)) return null;
  return {
    r: (intVal >> 16) & 255,
    g: (intVal >> 8) & 255,
    b: intVal & 255
  };
}

/**
 * Extracts all unique colors from SVG content.
 */
export function extractBrandColorPalette(): ColorSwatch[] {
  const svgDoc = svgBridge.canvas?.getSvgContent?.() || document.getElementById('svgcontent');
  if (!svgDoc) return [];

  const colorCounts = new Map<string, number>();

  const processColor = (val: string | null) => {
    if (!val || val === 'none' || val.startsWith('url(') || val === 'transparent') return;
    const clean = val.toUpperCase().trim();
    if (clean.startsWith('#') || clean.startsWith('RGB')) {
      let hex = clean;
      if (clean.startsWith('RGB')) {
        const match = clean.match(/\d+/g);
        if (match && match.length >= 3) {
          const r = parseInt(match[0]);
          const g = parseInt(match[1]);
          const b = parseInt(match[2]);
          hex = `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1).toUpperCase()}`;
        }
      }
      colorCounts.set(hex, (colorCounts.get(hex) || 0) + 1);
    }
  };

  const elements = svgDoc.querySelectorAll('*');
  elements.forEach((el: Element) => {
    processColor(el.getAttribute('fill'));
    processColor(el.getAttribute('stroke'));
    const style = el.getAttribute('style') || '';
    processColor(style.match(/(?:^|;)\s*fill:\s*([^;]+)/i)?.[1] || null);
    processColor(style.match(/(?:^|;)\s*stroke:\s*([^;]+)/i)?.[1] || null);
  });

  const swatches: ColorSwatch[] = [];
  colorCounts.forEach((count, hex) => {
    const rgb = hexToRgb(hex);
    if (rgb) {
      swatches.push({
        hex,
        rgb: `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`,
        hsl: rgbToHsl(rgb.r, rgb.g, rgb.b),
        count
      });
    }
  });

  return swatches.sort((a, b) => b.count - a.count);
}

/**
 * Renders the current logo onto a custom dimension canvas with optional background color
 * and returns the image as a high-resolution PNG data URL.
 */
export async function renderBrandAsset(
  spec: BrandAssetSpec,
  bgColor = '#0c0e17',
  options: { maxEdge?: number; ink?: 'color' | 'black' | 'white' } = {}
): Promise<string> {
  const svgString = svgBridge.getSvgString();
  if (!svgString) return '';

  const img = new Image();
  const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(svgBlob);

  return new Promise<string>((resolve) => {
    img.onload = () => {
      const longest = Math.max(spec.width, spec.height);
      const scaleDown = options.maxEdge && longest > options.maxEdge ? options.maxEdge / longest : 1;
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(spec.width * scaleDown));
      canvas.height = Math.max(1, Math.round(spec.height * scaleDown));
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        URL.revokeObjectURL(url);
        resolve('');
        return;
      }

      const monochrome = options.ink === 'black' || options.ink === 'white';
      if (!monochrome && bgColor !== 'transparent') {
        ctx.fillStyle = bgColor;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }

      const paddingRatio = spec.type === 'square' ? 0.72 : spec.type === 'story' ? 0.42 : 0.6;
      const maxLogoW = canvas.width * paddingRatio;
      const maxLogoH = canvas.height * paddingRatio;
      const scale = Math.min(maxLogoW / img.width, maxLogoH / img.height);

      const drawW = img.width * scale;
      const drawH = img.height * scale;
      const x = (canvas.width - drawW) / 2;
      const y = (canvas.height - drawH) / 2;

      ctx.drawImage(img, x, y, drawW, drawH);
      if (monochrome) {
        ctx.globalCompositeOperation = 'source-in';
        ctx.fillStyle = options.ink === 'black' ? '#111111' : '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.globalCompositeOperation = 'destination-over';
        if (bgColor !== 'transparent') {
          ctx.fillStyle = bgColor;
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
      }
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL('image/png'));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve('');
    };
    img.src = url;
  });
}

/**
 * Downloads a rendered brand asset to user's computer.
 */
export async function downloadBrandManual(identity: BrandIdentity, colors: ColorSwatch[]): Promise<void> {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const name = identity.name.trim() || 'Marca sin nombre';
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.text(name, 16, 22);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(12);
  doc.text(identity.tagline.trim() || 'Manual de identidad', 16, 32);
  doc.setFontSize(10);
  doc.text(identity.contact.trim() || 'Contacto pendiente', 16, 40);
  doc.setFont('helvetica', 'bold');
  doc.text('Paleta', 16, 54);
  doc.setFont('helvetica', 'normal');
  colors.slice(0, 8).forEach((swatch, index) => {
    const y = 62 + index * 12;
    const rgb = hexToRgb(swatch.hex);
    if (rgb) doc.setFillColor(rgb.r, rgb.g, rgb.b);
    doc.rect(16, y - 4, 10, 8, 'F');
    doc.text(`${swatch.hex}   ${swatch.rgb}   ${swatch.hsl}`, 30, y + 2);
  });
  let y = 62 + Math.min(colors.length, 8) * 12 + 10;
  doc.setFont('helvetica', 'bold');
  doc.text('Piezas del kit', 16, y);
  doc.setFont('helvetica', 'normal');
  y += 8;
  BRAND_ASSET_SPECS.forEach((spec) => {
    if (y > 272) {
      doc.addPage();
      y = 20;
    }
    doc.text(`${spec.platform} · ${spec.title} · ${spec.width}×${spec.height} px`, 16, y);
    y += 6;
  });
  if (y > 266) {
    doc.addPage();
    y = 20;
  }
  doc.text('Área de reserva: deja alrededor del símbolo un margen igual a su altura.', 16, y + 8);
  doc.save(`${name.toLowerCase().replace(/\s+/g, '-')}-manual-de-marca.pdf`);
}

export function downloadBrandAsset(dataUrl: string, filename: string): void {
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}
