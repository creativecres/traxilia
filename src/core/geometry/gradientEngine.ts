/**
 * gradientEngine.ts - Advanced Gradient Engine for Logo Creator Studio PRO.
 *
 * Supports Linear & Radial Gradients in SVG <defs>,
 * angle-to-coordinate calculations, stop manipulation,
 * and luxury logo presets (Gold, Chrome, Neon, Sunset, Luxury Emerald, etc.).
 */

export interface GradientStop {
  id?: string;
  offset: number; // 0 to 100 (%)
  color: string;  // HEX or CSS color
  opacity: number; // 0 to 1
}

export interface GradientData {
  id?: string;
  type: 'linear' | 'radial';
  angle?: number; // 0 to 360 degrees (for linear)
  cx?: number;    // % 0-100 (for radial)
  cy?: number;    // % 0-100 (for radial)
  r?: number;     // % 0-100 (for radial)
  stops: GradientStop[];
}

export interface GradientPreset {
  id: string;
  name: string;
  type: 'linear' | 'radial';
  angle?: number;
  cx?: number;
  cy?: number;
  r?: number;
  stops: GradientStop[];
}

export const LOGO_GRADIENT_PRESETS: GradientPreset[] = [
  {
    id: 'gold-luxury',
    name: 'Oro Real',
    type: 'linear',
    angle: 45,
    stops: [
      { offset: 0, color: '#BF953F', opacity: 1 },
      { offset: 25, color: '#FCF6BA', opacity: 1 },
      { offset: 50, color: '#B38728', opacity: 1 },
      { offset: 75, color: '#FBF5B7', opacity: 1 },
      { offset: 100, color: '#AA771C', opacity: 1 }
    ]
  },
  {
    id: 'silver-chrome',
    name: 'Plata / Cromo',
    type: 'linear',
    angle: 135,
    stops: [
      { offset: 0, color: '#E0E8F0', opacity: 1 },
      { offset: 35, color: '#FFFFFF', opacity: 1 },
      { offset: 65, color: '#94A3B8', opacity: 1 },
      { offset: 100, color: '#475569', opacity: 1 }
    ]
  },
  {
    id: 'bronze-rose',
    name: 'Oro Rosa',
    type: 'linear',
    angle: 45,
    stops: [
      { offset: 0, color: '#F3A183', opacity: 1 },
      { offset: 50, color: '#ECA1AC', opacity: 1 },
      { offset: 100, color: '#C86D7A', opacity: 1 }
    ]
  },
  {
    id: 'neon-cyber',
    name: 'Neón Cyber',
    type: 'linear',
    angle: 90,
    stops: [
      { offset: 0, color: '#00F0FF', opacity: 1 },
      { offset: 50, color: '#3B82F6', opacity: 1 },
      { offset: 100, color: '#A855F7', opacity: 1 }
    ]
  },
  {
    id: 'sunset-glow',
    name: 'Atardecer',
    type: 'linear',
    angle: 45,
    stops: [
      { offset: 0, color: '#FF4E50', opacity: 1 },
      { offset: 100, color: '#F9D423', opacity: 1 }
    ]
  },
  {
    id: 'purple-tech',
    name: 'Púrpura Tech',
    type: 'linear',
    angle: 135,
    stops: [
      { offset: 0, color: '#6366F1', opacity: 1 },
      { offset: 100, color: '#EC4899', opacity: 1 }
    ]
  },
  {
    id: 'emerald-luxury',
    name: 'Esmeralda Pro',
    type: 'linear',
    angle: 60,
    stops: [
      { offset: 0, color: '#059669', opacity: 1 },
      { offset: 50, color: '#10B981', opacity: 1 },
      { offset: 100, color: '#34D399', opacity: 1 }
    ]
  },
  {
    id: 'ocean-depth',
    name: 'Océano Profundo',
    type: 'radial',
    cx: 50,
    cy: 50,
    r: 60,
    stops: [
      { offset: 0, color: '#38BDF8', opacity: 1 },
      { offset: 70, color: '#0284C7', opacity: 1 },
      { offset: 100, color: '#03254C', opacity: 1 }
    ]
  },
  {
    id: 'crimson-fire',
    name: 'Fuego Carmesí',
    type: 'linear',
    angle: 45,
    stops: [
      { offset: 0, color: '#DC2626', opacity: 1 },
      { offset: 50, color: '#F97316', opacity: 1 },
      { offset: 100, color: '#FDE047', opacity: 1 }
    ]
  },
  {
    id: 'dark-carbon',
    name: 'Carbón Mate',
    type: 'linear',
    angle: 180,
    stops: [
      { offset: 0, color: '#27272A', opacity: 1 },
      { offset: 50, color: '#18181B', opacity: 1 },
      { offset: 100, color: '#09090B', opacity: 1 }
    ]
  }
];

const SVG_NS = 'http://www.w3.org/2000/svg';

/**
 * Calculates (x1, y1, x2, y2) percentages from an angle in degrees (0-360).
 * 0° = left to right, 90° = bottom to top, 180° = right to left, 270° = top to bottom.
 */
export function angleToCoordinates(angleDegrees: number = 0): { x1: string; y1: string; x2: string; y2: string } {
  // Normalize angle to 0..360
  const normalized = ((angleDegrees % 360) + 360) % 360;
  const rad = (normalized * Math.PI) / 180;

  // Center is (0.5, 0.5)
  const x1 = Math.round((0.5 - 0.5 * Math.cos(rad)) * 100);
  const y1 = Math.round((0.5 - 0.5 * Math.sin(rad)) * 100);
  const x2 = Math.round((0.5 + 0.5 * Math.cos(rad)) * 100);
  const y2 = Math.round((0.5 + 0.5 * Math.sin(rad)) * 100);

  return {
    x1: `${x1}%`,
    y1: `${y1}%`,
    x2: `${x2}%`,
    y2: `${y2}%`
  };
}

/**
 * Recovers angle in degrees from (x1, y1, x2, y2) percentages.
 */
export function coordinatesToAngle(x1Str: string = '0%', y1Str: string = '0%', x2Str: string = '100%', y2Str: string = '0%'): number {
  const x1 = parseFloat(x1Str) / 100;
  const y1 = parseFloat(y1Str) / 100;
  const x2 = parseFloat(x2Str) / 100;
  const y2 = parseFloat(y2Str) / 100;

  const dx = x2 - x1;
  const dy = y2 - y1;
  let angle = Math.round((Math.atan2(dy, dx) * 180) / Math.PI);
  return ((angle % 360) + 360) % 360;
}

/**
 * Ensures the <defs> element exists in the root SVG element.
 */
export function getOrCreateDefs(svgRoot: SVGSVGElement): SVGDefsElement {
  let defs = svgRoot.querySelector('defs');
  if (!defs) {
    defs = svgRoot.ownerDocument.createElementNS(SVG_NS, 'defs');
    if (svgRoot.firstChild) {
      svgRoot.insertBefore(defs, svgRoot.firstChild);
    } else {
      svgRoot.appendChild(defs);
    }
  }
  return defs as SVGDefsElement;
}

/**
 * Creates or updates an SVG gradient in the document <defs>.
 * Returns the gradient ID (e.g. "lcs-grad-123456").
 */
export function createOrUpdateGradient(svgRoot: SVGSVGElement, data: GradientData): string {
  const defs = getOrCreateDefs(svgRoot);
  const id = data.id || `lcs-grad-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

  // Check if gradient already exists with this ID
  let gradElem = defs.querySelector(`#${id}`) as SVGGradientElement | null;
  const expectedTag = data.type === 'radial' ? 'radialGradient' : 'linearGradient';

  if (gradElem && gradElem.tagName.toLowerCase() !== expectedTag.toLowerCase()) {
    gradElem.remove();
    gradElem = null;
  }

  if (!gradElem) {
    gradElem = svgRoot.ownerDocument.createElementNS(SVG_NS, expectedTag) as SVGGradientElement;
    gradElem.setAttribute('id', id);
    defs.appendChild(gradElem);
  }

  // Clear existing stops
  while (gradElem.firstChild) {
    gradElem.removeChild(gradElem.firstChild);
  }

  // Set geometry
  if (data.type === 'radial') {
    gradElem.setAttribute('cx', `${data.cx ?? 50}%`);
    gradElem.setAttribute('cy', `${data.cy ?? 50}%`);
    gradElem.setAttribute('r', `${data.r ?? 50}%`);
    gradElem.removeAttribute('x1');
    gradElem.removeAttribute('y1');
    gradElem.removeAttribute('x2');
    gradElem.removeAttribute('y2');
  } else {
    const coords = angleToCoordinates(data.angle ?? 0);
    gradElem.setAttribute('x1', coords.x1);
    gradElem.setAttribute('y1', coords.y1);
    gradElem.setAttribute('x2', coords.x2);
    gradElem.setAttribute('y2', coords.y2);
    gradElem.removeAttribute('cx');
    gradElem.removeAttribute('cy');
    gradElem.removeAttribute('r');
  }

  // Sort stops by offset ascending
  const sortedStops = [...data.stops].sort((a, b) => a.offset - b.offset);

  // Append stops
  sortedStops.forEach((stop) => {
    const stopElem = svgRoot.ownerDocument.createElementNS(SVG_NS, 'stop');
    stopElem.setAttribute('offset', `${Math.max(0, Math.min(100, stop.offset))}%`);
    stopElem.setAttribute('stop-color', stop.color);
    if (stop.opacity !== undefined && stop.opacity < 1) {
      stopElem.setAttribute('stop-opacity', stop.opacity.toString());
    }
    gradElem!.appendChild(stopElem);
  });

  return id;
}

/**
 * Extracts GradientData from a gradient ID or 'url(#id)' reference.
 */
export function parseGradientFromDefs(svgRoot: SVGSVGElement, urlOrId: string): GradientData | null {
  if (!urlOrId) return null;
  const cleanId = urlOrId.replace(/^url\(#?/, '').replace(/\)$/, '');
  const defs = svgRoot.querySelector('defs');
  if (!defs) return null;

  const gradElem = defs.querySelector(`#${cleanId}`) as SVGGradientElement | null;
  if (!gradElem) return null;

  const tagName = gradElem.tagName.toLowerCase();
  const isRadial = tagName === 'radialgradient';

  const stopElems = Array.from(gradElem.querySelectorAll('stop'));
  const stops: GradientStop[] = stopElems.map((st, i) => {
    const offsetRaw = st.getAttribute('offset') || '0';
    const offset = offsetRaw.endsWith('%') ? parseFloat(offsetRaw) : parseFloat(offsetRaw) * 100;
    const color = st.getAttribute('stop-color') || '#ffffff';
    const opacityRaw = st.getAttribute('stop-opacity');
    const opacity = opacityRaw !== null ? parseFloat(opacityRaw) : 1;
    return {
      id: `stop-${i}`,
      offset: isNaN(offset) ? 0 : offset,
      color,
      opacity: isNaN(opacity) ? 1 : opacity
    };
  });

  if (isRadial) {
    const cx = parseFloat(gradElem.getAttribute('cx') || '50');
    const cy = parseFloat(gradElem.getAttribute('cy') || '50');
    const r = parseFloat(gradElem.getAttribute('r') || '50');
    return {
      id: cleanId,
      type: 'radial',
      cx: isNaN(cx) ? 50 : cx,
      cy: isNaN(cy) ? 50 : cy,
      r: isNaN(r) ? 50 : r,
      stops: stops.length > 0 ? stops : [{ offset: 0, color: '#00F0FF', opacity: 1 }, { offset: 100, color: '#3B82F6', opacity: 1 }]
    };
  } else {
    const x1 = gradElem.getAttribute('x1') || '0%';
    const y1 = gradElem.getAttribute('y1') || '0%';
    const x2 = gradElem.getAttribute('x2') || '100%';
    const y2 = gradElem.getAttribute('y2') || '0%';
    const angle = coordinatesToAngle(x1, y1, x2, y2);
    return {
      id: cleanId,
      type: 'linear',
      angle,
      stops: stops.length > 0 ? stops : [{ offset: 0, color: '#00F0FF', opacity: 1 }, { offset: 100, color: '#3B82F6', opacity: 1 }]
    };
  }
}
