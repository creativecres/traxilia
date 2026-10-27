/**
 * Text & Typography Engine for Logo Creator Studio PRO.
 *
 * Provides:
 * 1. Curated Logo Typography Registry (Google Fonts + System Fonts)
 * 2. Dynamic Web Font Loading into DOM
 * 3. Text-on-Path (Curvar texto en paths / arcos circulares)
 * 4. Text-to-Path ("Create Outlines" / Convertir a curvas vectoriales vía opentype.js)
 * 5. Kerning & Letter Spacing Controls
 */

import { parse, type Font } from 'opentype.js';

const outlinedFonts = new Map<string, Font>();

const SYSTEM_FONT_ALIAS: Record<string, string> = {
  arial: 'Inter',
  helvetica: 'Inter',
  'times new roman': 'Cormorant Garamond',
  georgia: 'Cormorant Garamond',
  'courier new': 'Roboto',
};

function weightNumber(weight: string): number {
  if (weight === 'bold') return 700;
  if (weight === 'normal' || weight === '') return 400;
  const parsed = Number(weight);
  return Number.isFinite(parsed) ? parsed : 400;
}

function nearestWeight(target: number, options: number[]): number {
  return options.reduce((best, weight) => (
    Math.abs(weight - target) < Math.abs(best - target) ? weight : best
  ), options[0] || 400);
}

function fontFileUrls(family: string, weight: string, style: string): string[] {
  const clean = family.split(',')[0].replace(/['"]/g, '').trim();
  const aliased = SYSTEM_FONT_ALIAS[clean.toLowerCase()] || clean;
  const fontDef = LOGO_FONT_REGISTRY.find((font) => (
    font.name.toLowerCase() === aliased.toLowerCase()
    || font.googleFontFamily.toLowerCase() === aliased.toLowerCase()
  ));
  const slug = (fontDef?.googleFontFamily || aliased).toLowerCase().replace(/\s+/g, '-');
  const numeric = nearestWeight(weightNumber(weight), fontDef?.weights?.length ? fontDef.weights : [400, 700]);
  const italic = style === 'italic' ? 'italic' : 'normal';
  const urls = [
    `https://cdn.jsdelivr.net/fontsource/fonts/${slug}@latest/latin-${numeric}-${italic}.ttf`,
  ];
  if (italic === 'italic') {
    urls.push(`https://cdn.jsdelivr.net/fontsource/fonts/${slug}@latest/latin-${numeric}-normal.ttf`);
  }
  if (fontDef?.ttfUrl) urls.push(fontDef.ttfUrl);
  urls.push('https://cdn.jsdelivr.net/fontsource/fonts/inter@latest/latin-700-normal.ttf');
  return [...new Set(urls)];
}

async function loadOutlineFont(family: string, weight: string, style: string): Promise<Font> {
  let lastError: unknown = null;
  for (const url of fontFileUrls(family, weight, style)) {
    const cached = outlinedFonts.get(url);
    if (cached) return cached;
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const font = parse(await response.arrayBuffer());
      outlinedFonts.set(url, font);
      return font;
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError instanceof Error ? lastError : new Error('No se pudo cargar la fuente');
}

export interface FontDescriptor {
  id: string;
  name: string;
  category: 'Sans-Serif' | 'Serif' | 'Display' | 'Script' | 'Futuristic' | 'Vintage';
  googleFontFamily: string;
  weights: number[];
  sampleText?: string;
  ttfUrl?: string;
}

export const LOGO_FONT_REGISTRY: FontDescriptor[] = [
  // Modern / Sans-Serif
  {
    id: 'inter',
    name: 'Inter',
    category: 'Sans-Serif',
    googleFontFamily: 'Inter',
    weights: [300, 400, 600, 700, 800, 900],
    sampleText: 'MODERN STUDIO',
    ttfUrl: 'https://cdn.jsdelivr.net/fontsource/fonts/inter@latest/latin-700-normal.ttf'
  },
  {
    id: 'montserrat',
    name: 'Montserrat',
    category: 'Sans-Serif',
    googleFontFamily: 'Montserrat',
    weights: [300, 400, 600, 700, 800, 900],
    sampleText: 'GLOBAL CORP',
    ttfUrl: 'https://cdn.jsdelivr.net/fontsource/fonts/montserrat@latest/latin-700-normal.ttf'
  },
  {
    id: 'poppins',
    name: 'Poppins',
    category: 'Sans-Serif',
    googleFontFamily: 'Poppins',
    weights: [300, 400, 600, 700, 800],
    sampleText: 'CREATIVE HUB',
    ttfUrl: 'https://cdn.jsdelivr.net/fontsource/fonts/poppins@latest/latin-700-normal.ttf'
  },
  {
    id: 'roboto',
    name: 'Roboto',
    category: 'Sans-Serif',
    googleFontFamily: 'Roboto',
    weights: [300, 400, 500, 700, 900],
    sampleText: 'TECH VISION',
    ttfUrl: 'https://cdn.jsdelivr.net/fontsource/fonts/roboto@latest/latin-700-normal.ttf'
  },

  // Luxury / Serif
  {
    id: 'playfair-display',
    name: 'Playfair Display',
    category: 'Serif',
    googleFontFamily: 'Playfair Display',
    weights: [400, 600, 700, 900],
    sampleText: 'HAUTE COUTURE',
    ttfUrl: 'https://cdn.jsdelivr.net/fontsource/fonts/playfair-display@latest/latin-700-normal.ttf'
  },
  {
    id: 'cinzel',
    name: 'Cinzel',
    category: 'Serif',
    googleFontFamily: 'Cinzel',
    weights: [400, 600, 700, 800, 900],
    sampleText: 'ROYAL HERITAGE',
    ttfUrl: 'https://cdn.jsdelivr.net/fontsource/fonts/cinzel@latest/latin-700-normal.ttf'
  },
  {
    id: 'cormorant-garamond',
    name: 'Cormorant Garamond',
    category: 'Serif',
    googleFontFamily: 'Cormorant Garamond',
    weights: [400, 600, 700],
    sampleText: 'ESTATE & VINES',
    ttfUrl: 'https://cdn.jsdelivr.net/fontsource/fonts/cormorant-garamond@latest/latin-700-normal.ttf'
  },

  // Display / Bold Logos
  {
    id: 'bebas-neue',
    name: 'Bebas Neue',
    category: 'Display',
    googleFontFamily: 'Bebas Neue',
    weights: [400],
    sampleText: 'URBAN ATHLETICS',
    ttfUrl: 'https://cdn.jsdelivr.net/fontsource/fonts/bebas-neue@latest/latin-400-normal.ttf'
  },
  {
    id: 'oswald',
    name: 'Oswald',
    category: 'Display',
    googleFontFamily: 'Oswald',
    weights: [400, 600, 700],
    sampleText: 'POWER BRAND',
    ttfUrl: 'https://cdn.jsdelivr.net/fontsource/fonts/oswald@latest/latin-700-normal.ttf'
  },
  {
    id: 'anton',
    name: 'Anton',
    category: 'Display',
    googleFontFamily: 'Anton',
    weights: [400],
    sampleText: 'STRIKE FORCE',
    ttfUrl: 'https://cdn.jsdelivr.net/fontsource/fonts/anton@latest/latin-400-normal.ttf'
  },
  {
    id: 'righteous',
    name: 'Righteous',
    category: 'Display',
    googleFontFamily: 'Righteous',
    weights: [400],
    sampleText: 'NEO RETRO',
    ttfUrl: 'https://cdn.jsdelivr.net/fontsource/fonts/righteous@latest/latin-400-normal.ttf'
  },

  // Futuristic / Tech
  {
    id: 'orbitron',
    name: 'Orbitron',
    category: 'Futuristic',
    googleFontFamily: 'Orbitron',
    weights: [400, 600, 700, 900],
    sampleText: 'CYBER DYNAMICS',
    ttfUrl: 'https://cdn.jsdelivr.net/fontsource/fonts/orbitron@latest/latin-700-normal.ttf'
  },
  {
    id: 'space-grotesk',
    name: 'Space Grotesk',
    category: 'Futuristic',
    googleFontFamily: 'Space Grotesk',
    weights: [400, 600, 700],
    sampleText: 'SYNAPSE LABS',
    ttfUrl: 'https://cdn.jsdelivr.net/fontsource/fonts/space-grotesk@latest/latin-700-normal.ttf'
  },
  {
    id: 'syne',
    name: 'Syne',
    category: 'Futuristic',
    googleFontFamily: 'Syne',
    weights: [600, 700, 800],
    sampleText: 'AVANT GARDE',
    ttfUrl: 'https://cdn.jsdelivr.net/fontsource/fonts/syne@latest/latin-700-normal.ttf'
  },

  // Script / Signature
  {
    id: 'pacifico',
    name: 'Pacifico',
    category: 'Script',
    googleFontFamily: 'Pacifico',
    weights: [400],
    sampleText: 'Handmade Coffee',
    ttfUrl: 'https://cdn.jsdelivr.net/fontsource/fonts/pacifico@latest/latin-400-normal.ttf'
  },
  {
    id: 'dancing-script',
    name: 'Dancing Script',
    category: 'Script',
    googleFontFamily: 'Dancing Script',
    weights: [500, 700],
    sampleText: 'Artisan Bakery',
    ttfUrl: 'https://cdn.jsdelivr.net/fontsource/fonts/dancing-script@latest/latin-700-normal.ttf'
  },
  {
    id: 'great-vibes',
    name: 'Great Vibes',
    category: 'Script',
    googleFontFamily: 'Great Vibes',
    weights: [400],
    sampleText: 'Luxury Bridal',
    ttfUrl: 'https://cdn.jsdelivr.net/fontsource/fonts/great-vibes@latest/latin-400-normal.ttf'
  }
];

const loadedWebFonts = new Set<string>();

/**
 * Dynamically injects Google Font link into document head so canvas and UI render instantly.
 */
export function ensureWebFontLoaded(fontFamily: string): void {
  const cleanFamily = fontFamily.split(',')[0].replace(/['"]/g, '').trim();
  if (loadedWebFonts.has(cleanFamily)) return;

  const fontDef = LOGO_FONT_REGISTRY.find(
    f => f.name.toLowerCase() === cleanFamily.toLowerCase() || f.googleFontFamily.toLowerCase() === cleanFamily.toLowerCase()
  );

  const googleName = fontDef ? fontDef.googleFontFamily : cleanFamily;
  const linkId = `gfont-${googleName.toLowerCase().replace(/\s+/g, '-')}`;

  if (!document.getElementById(linkId)) {
    const link = document.createElement('link');
    link.id = linkId;
    link.rel = 'stylesheet';
    link.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(googleName)}:ital,wght@0,300..900;1,300..900&display=swap`;
    document.head.appendChild(link);
    loadedWebFonts.add(cleanFamily);
  }
}

/**
 * Text-on-Path: Mount text element onto an existing or generated path element.
 */
export interface MountTextOnPathOptions {
  startOffset?: string | number; // e.g. "50%" or 0
  align?: 'start' | 'middle' | 'end';
}

export function mountTextOnPath(
  textElem: SVGTextElement,
  pathElem: SVGGeometryElement,
  options: MountTextOnPathOptions = {}
): SVGTextPathElement {
  // Ensure path has an id
  let pathId = pathElem.getAttribute('id');
  if (!pathId) {
    pathId = `curved-path-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    pathElem.setAttribute('id', pathId);
  }

  // Extract text string
  const content = textElem.textContent || '';

  // Clear existing content inside text
  while (textElem.firstChild) {
    textElem.removeChild(textElem.firstChild);
  }

  // Create textPath
  const textPath = textElem.ownerDocument.createElementNS('http://www.w3.org/2000/svg', 'textPath') as SVGTextPathElement;
  textPath.setAttribute('href', `#${pathId}`);
  textPath.setAttributeNS('http://www.w3.org/1999/xlink', 'xlink:href', `#${pathId}`);
  textPath.setAttribute('startOffset', String(options.startOffset ?? '50%'));
  textPath.textContent = content;

  if (options.align) {
    textElem.setAttribute('text-anchor', options.align);
  } else {
    textElem.setAttribute('text-anchor', 'middle');
  }

  // Remove fixed x/y to let textPath dictate coordinate flow
  textElem.removeAttribute('x');
  textElem.removeAttribute('y');

  textElem.appendChild(textPath);
  return textPath;
}

/**
 * Creates a circular arc path specifically for badge/seal logos:
 * Side 'top' creates a smile/cup arc (or upper badge).
 * Side 'bottom' creates an inverted lower arc for bottom text badges.
 */
export function createArcGuidePath(
  svgDoc: Document,
  defs: SVGDefsElement,
  cx: number,
  cy: number,
  radius: number,
  side: 'top' | 'bottom' = 'top'
): SVGPathElement {
  const pathId = `arc-guide-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  const path = svgDoc.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('id', pathId);
  path.setAttribute('fill', 'none');
  path.setAttribute('stroke', 'none');

  let d = '';
  if (side === 'top') {
    // Upper arc sweeping over the top from left to right
    const startX = cx - radius;
    const startY = cy;
    const endX = cx + radius;
    const endY = cy;
    d = `M ${startX} ${startY} A ${radius} ${radius} 0 0 1 ${endX} ${endY}`;
  } else {
    // Lower arc sweeping under the bottom from left to right
    const startX = cx - radius;
    const startY = cy;
    const endX = cx + radius;
    const endY = cy;
    d = `M ${startX} ${startY} A ${radius} ${radius} 0 0 0 ${endX} ${endY}`;
  }

  path.setAttribute('d', d);
  defs.appendChild(path);
  return path;
}

/**
 * Detach text from <textPath> back to standard coordinate text.
 */
export function detachTextFromPath(textElem: SVGTextElement): void {
  const textPath = textElem.querySelector('textPath');
  if (!textPath) return;

  const textContent = textPath.textContent || '';
  const bbox = (textElem as any).getBBox?.() || { x: 100, y: 100 };

  while (textElem.firstChild) {
    textElem.removeChild(textElem.firstChild);
  }

  textElem.setAttribute('x', String(bbox.x));
  textElem.setAttribute('y', String(bbox.y + 20));
  textElem.setAttribute('text-anchor', 'start');
  textElem.textContent = textContent;
}

type LaidGlyph = { glyph: ReturnType<Font['charToGlyph']>; x: number };

/** Dibuja cada letra por su glifo. Las ligaduras de Inter usan una tabla que el lector no soporta y abortan toda la conversión. */
function layoutLine(font: Font, line: string, fontSize: number, letterSpacing: number): { glyphs: LaidGlyph[]; width: number } {
  const scale = fontSize / (font.unitsPerEm || 1000);
  const glyphs = Array.from(line).map((char) => font.charToGlyph(char));
  const placed: LaidGlyph[] = [];
  let pen = 0;
  let kerning = true;
  glyphs.forEach((glyph, index) => {
    placed.push({ glyph, x: pen });
    pen += (glyph.advanceWidth || 0) * scale;
    const next = glyphs[index + 1];
    if (!next) return;
    if (kerning) {
      try {
        pen += font.getKerningValue(glyph, next) * scale;
      } catch {
        kerning = false;
      }
    }
    pen += letterSpacing;
  });
  return { glyphs: placed, width: pen };
}

function glyphOutlines(
  font: Font,
  content: string,
  x: number,
  y: number,
  fontSize: number,
  letterSpacing: number,
  anchor: string,
): string[] {
  const lines = content.replace(/\r/g, '').split('\n');
  const lineHeight = fontSize * 1.2;
  const paths: string[] = [];
  lines.forEach((line, index) => {
    const laid = layoutLine(font, line, fontSize, letterSpacing);
    let origin = x;
    if (anchor === 'middle') origin -= laid.width / 2;
    else if (anchor === 'end') origin -= laid.width;
    const baseline = y + index * lineHeight;
    laid.glyphs.forEach(({ glyph, x: glyphX }) => {
      const data = glyph.getPath(origin + glyphX, baseline, fontSize).toPathData(2);
      if (data) paths.push(data);
    });
  });
  return paths;
}

function copyPaint(from: SVGTextElement, to: SVGElement): void {
  const painted = (name: 'fill' | 'stroke' | 'stroke-width' | 'opacity') => (
    from.getAttribute(name) || from.style.getPropertyValue(name)
  );
  (['fill', 'stroke', 'stroke-width', 'opacity'] as const).forEach((name) => {
    const value = painted(name);
    if (value) to.setAttribute(name, value);
  });
  if (!to.getAttribute('fill')) to.setAttribute('fill', '#111827');
}

/**
 * Convierte un texto en un grupo con un trazado por letra.
 * Desagrupar separa esas letras. Los huecos de cada letra siguen en su trazado.
 */
export async function convertTextToOutlines(textElem: SVGTextElement): Promise<SVGGElement> {
  const content = textElem.textContent || '';
  const fontFamilyAttr = textElem.getAttribute('font-family') || textElem.style.fontFamily || 'Inter';
  const cleanFamily = fontFamilyAttr.split(',')[0].replace(/['"]/g, '').trim();
  const fontSize = parseFloat(textElem.getAttribute('font-size') || textElem.style.fontSize || '32');
  const letterSpacing = parseFloat(textElem.getAttribute('letter-spacing') || '0');
  const fontWeight = textElem.getAttribute('font-weight') || textElem.style.fontWeight || '400';
  const fontStyle = textElem.getAttribute('font-style') || textElem.style.fontStyle || 'normal';

  const textAnchor = textElem.getAttribute('text-anchor') || 'start';
  const x = parseFloat(textElem.getAttribute('x') || '0');
  const y = parseFloat(textElem.getAttribute('y') || '0');

  const font = await loadOutlineFont(cleanFamily, fontWeight, fontStyle);
  const letters = glyphOutlines(font, content, x, y, fontSize, letterSpacing, textAnchor);

  const svgDoc = textElem.ownerDocument;
  const stamp = Date.now();
  const group = svgDoc.createElementNS('http://www.w3.org/2000/svg', 'g');
  group.setAttribute('id', `text-outline-${stamp}`);
  group.setAttribute('data-text-outline', 'true');
  const transform = textElem.getAttribute('transform');
  const filter = textElem.getAttribute('filter');
  if (transform) group.setAttribute('transform', transform);
  if (filter) group.setAttribute('filter', filter);

  letters.forEach((data, index) => {
    const letter = svgDoc.createElementNS('http://www.w3.org/2000/svg', 'path');
    letter.setAttribute('id', `text-outline-${stamp}-${index}`);
    letter.setAttribute('d', data);
    letter.setAttribute('fill-rule', 'nonzero');
    copyPaint(textElem, letter);
    group.appendChild(letter);
  });

  return group;
}

/**
 * Pasa a curvas todos los textos de una copia SVG.
 * El lienzo vivo no se toca: el nodo recibido no es el del documento maestro.
 */
export async function outlineTextsInSvg(markup: string): Promise<string> {
  const parsed = new DOMParser().parseFromString(markup, 'image/svg+xml');
  if (parsed.querySelector('parsererror')) return markup;
  const svg = document.importNode(parsed.documentElement, true) as unknown as SVGSVGElement;
  const host = document.createElement('div');
  host.style.cssText = 'position:fixed;left:-14000px;top:0;opacity:0;pointer-events:none;';
  host.appendChild(svg);
  document.body.appendChild(host);
  try {
    const texts = [...svg.querySelectorAll('text')];
    for (const text of texts) {
      if (!(text.textContent || '').trim()) continue;
      const outlined = await convertTextToOutlines(text as SVGTextElement);
      text.replaceWith(outlined);
    }
    return new XMLSerializer().serializeToString(svg);
  } finally {
    host.remove();
  }
}
