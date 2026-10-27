/**
 * Client-Side Image to Vector (Auto-Trace) Engine for Logo Creator Studio PRO.
 *
 * Implements high-performance edge detection, contour tracing, and Bézier path
 * fitting to convert raster logos, sketches, and icons into pure SVG vectors.
 */

export interface TraceOptions {
  threshold: number; // 0 - 255 (binary cut)
  invert: boolean;
  smoothing: number; // 0 - 5 (Bézier tension)
  minArea: number; // Minimum pixels to filter out noise / speckles
  fillColor?: string;
}

export interface TraceResult {
  pathData: string;
  width: number;
  height: number;
  nodesCount: number;
}

/**
 * Traces a raster image and outputs SVG path data.
 */
export async function traceImageToSvg(
  imageSource: HTMLImageElement | string,
  options: TraceOptions
): Promise<TraceResult> {
  let img: HTMLImageElement;
  if (typeof imageSource === 'string') {
    img = new Image();
    img.crossOrigin = 'anonymous';
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = (e) => reject(e);
      img.src = imageSource;
    });
  } else {
    img = imageSource;
  }

  const width = Math.min(img.naturalWidth || img.width || 400, 1200);
  const height = Math.min(img.naturalHeight || img.height || 400, 1200);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not get 2D canvas context');
  }

  ctx.drawImage(img, 0, 0, width, height);
  const imgData = ctx.getImageData(0, 0, width, height);
  const data = imgData.data;

  // 1. Create binary mask
  const mask = new Uint8Array(width * height);
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const a = data[i + 3];

    // Grayscale luminance
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    const isDark = a > 50 && lum < options.threshold;
    const pixelIndex = i / 4;

    mask[pixelIndex] = options.invert ? (isDark ? 0 : 1) : (isDark ? 1 : 0);
  }

  // 2. Marching Squares Boundary Contour Extraction
  const paths: string[] = [];
  const visited = new Uint8Array(width * height);
  let totalNodes = 0;

  // Directions for Moore Neighborhood: Right, Down-Right, Down, Down-Left, Left, Up-Left, Up, Up-Right
  const dx = [1, 1, 0, -1, -1, -1, 0, 1];
  const dy = [0, 1, 1, 1, 0, -1, -1, -1];

  for (let y = 1; y < height - 1; y += 2) {
    for (let x = 1; x < width - 1; x += 2) {
      const idx = y * width + x;
      if (mask[idx] === 1 && visited[idx] === 0) {
        // Find if this is an edge pixel (adjacent to 0)
        let isEdge = false;
        for (let k = 0; k < 8; k += 2) {
          const nx = x + dx[k];
          const ny = y + dy[k];
          if (nx >= 0 && nx < width && ny >= 0 && ny < height && mask[ny * width + nx] === 0) {
            isEdge = true;
            break;
          }
        }

        if (isEdge) {
          // Trace contour
          const contour: { x: number; y: number }[] = [];
          let cx = x;
          let cy = y;
          let dir = 0;
          let steps = 0;
          const maxSteps = width * height;

          while (steps < maxSteps) {
            contour.push({ x: cx, y: cy });
            visited[cy * width + cx] = 1;

            // Search next boundary pixel clockwise
            let found = false;
            for (let i = 0; i < 8; i++) {
              const checkDir = (dir + i) % 8;
              const tx = cx + dx[checkDir];
              const ty = cy + dy[checkDir];
              if (tx >= 0 && tx < width && ty >= 0 && ty < height && mask[ty * width + tx] === 1) {
                cx = tx;
                cy = ty;
                dir = (checkDir + 5) % 8; // Backtrack direction
                found = true;
                break;
              }
            }

            if (!found || (cx === x && cy === y && contour.length > 2)) {
              break;
            }
            steps++;
          }

          // Filter by min area / perimeter
          if (contour.length >= options.minArea) {
            // Simplify & fit smooth Bézier curves
            const pathString = contourToSmoothBezier(contour, options.smoothing);
            if (pathString) {
              paths.push(pathString);
              totalNodes += contour.length;
            }
          }
        }
      }
    }
  }

  const finalPathData = paths.join(' ');
  return {
    pathData: finalPathData,
    width,
    height,
    nodesCount: totalNodes
  };
}

/**
 * Converts a sequence of 2D points into a smooth SVG Bézier path string with Catmull-Rom interpolation.
 */
function contourToSmoothBezier(points: { x: number; y: number }[], smoothing = 2): string {
  if (points.length < 3) return '';

  // Downsample if dense to optimize vector complexity
  const step = Math.max(1, Math.min(smoothing * 2, 6));
  const sampled: { x: number; y: number }[] = [];
  for (let i = 0; i < points.length; i += step) {
    sampled.push(points[i]);
  }
  if (sampled.length < 3) return '';

  const n = sampled.length;
  let d = `M ${sampled[0].x.toFixed(1)} ${sampled[0].y.toFixed(1)}`;

  for (let i = 0; i < n; i++) {
    const p0 = sampled[(i - 1 + n) % n];
    const p1 = sampled[i];
    const p2 = sampled[(i + 1) % n];
    const p3 = sampled[(i + 2) % n];

    // Control points using Catmull-Rom tension
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;

    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)} ${cp2x.toFixed(1)} ${cp2y.toFixed(1)} ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }

  d += ' Z';
  return d;
}
