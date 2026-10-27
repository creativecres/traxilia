import type { PathSegment } from '../document/types';

export interface ParametricOptions {
    sides: number;
    rotationStep: number;
    strokeWidth: number;
    radialCopies: number;
    booleanMode: 'union' | 'subtract' | 'intersect';
}

/**
 * Genera un polígono regular centrado.
 */
export const generatePolygonPath = (cx: number, cy: number, radius: number, sides: number): PathSegment[] => {
    const segments: PathSegment[] = [];
    const angleStep = (Math.PI * 2) / sides;

    for (let i = 0; i < sides; i++) {
        const angle = i * angleStep - Math.PI / 2;
        const x = cx + radius * Math.cos(angle);
        const y = cy + radius * Math.sin(angle);

        if (i === 0) {
            segments.push({ type: 'M', points: [{ x, y }] });
        } else {
            segments.push({ type: 'L', points: [{ x, y }] });
        }
    }
    segments.push({ type: 'Z', points: [] });
    return segments;
};

/**
 * Convierte PathSegments a un string de datos SVG 'd'
 */
export const segmentsToD = (segments: PathSegment[]): string => {
    return segments.map(s => {
        const pts = s.points.map(p => `${p.x},${p.y}`).join(' ');
        return `${s.type}${pts}`;
    }).join(' ');
};

/**
 * Generador de SVG para el motor paramétrico
 */
export const generateParametricSVG = (opts: ParametricOptions): string => {
    const size = 500;
    const center = size / 2;
    const radius = 180;

    const polySegments = generatePolygonPath(center, center, radius, opts.sides);
    const d = segmentsToD(polySegments);

    const copies = [];
    for (let i = 0; i < opts.radialCopies; i++) {
        const rotation = i * opts.rotationStep;
        copies.push(`
      <path 
        d="${d}" 
        transform="rotate(${rotation}, ${center}, ${center})" 
      />`);
    }

    // Lógica de Boolean Mode usando fill-rule y clipPath/mask según el modo
    let content = '';
    if (opts.booleanMode === 'union') {
        content = `<g fill="black" stroke="black" stroke-width="${opts.strokeWidth}">${copies.join('')}</g>`;
    } else if (opts.booleanMode === 'subtract') {
        // Usamos evenodd para simular sustracción en áreas superpuestas
        content = `<path d="${copies.map(c => {
            const match = c.match(/d="([^"]+)"/);
            return match ? match[1] : '';
        }).join(' ')}" fill="black" fill-rule="evenodd" stroke="black" stroke-width="${opts.strokeWidth}" />`;
    } else {
        // Intersect es más complejo en SVG puro sin librerías pesadas, 
        // pero podemos usar una cadena de clipPaths. Para el motor paramétrico, 
        // usaremos una máscara recursiva o group-clipping.
        content = `
      <defs>
        <mask id="intersectMask">
          <rect width="100%" height="100%" fill="white" />
          ${copies.map((c, i) => i > 0 ? c.replace('<path', `<path fill="black"`) : '').join('')}
        </mask>
      </defs>
      <g mask="url(#intersectMask)">
        ${copies[0]}
      </g>`;
    }

    return `
<svg width="100%" height="100%" viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet">
  <rect width="100%" height="100%" fill="white" />
  <g transform="translate(0,0)">
    ${content}
  </g>
</svg>`.trim();
};
