/** Malla de color: cada pixel mezcla las esquinas de la cuadrícula. */

function hex(color: string): [number, number, number] {
  const raw = color.trim();
  const match = /^#([0-9a-fA-F]{6})$/.exec(raw);
  if (!match) return [255, 122, 26];
  return [
    Number.parseInt(match[1].slice(0, 2), 16),
    Number.parseInt(match[1].slice(2, 4), 16),
    Number.parseInt(match[1].slice(4, 6), 16),
  ];
}

export function lerpColor(from: string, to: string, t: number): string {
  const a = hex(from);
  const b = hex(to);
  const mix = (left: number, right: number) => Math.round(left + (right - left) * t);
  return `#${[mix(a[0], b[0]), mix(a[1], b[1]), mix(a[2], b[2])].map((n) => n.toString(16).padStart(2, '0')).join('')}`;
}

/** cols × rows celdas. colors tiene (cols+1) × (rows+1) esquinas, fila a fila. */
export function meshPng(width: number, height: number, cols: number, rows: number, colors: string[]): string {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(8, Math.min(512, Math.round(width)));
  canvas.height = Math.max(8, Math.min(512, Math.round(height)));
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  const image = ctx.createImageData(canvas.width, canvas.height);
  const across = cols + 1;
  for (let y = 0; y < canvas.height; y += 1) {
    const gy = (y / Math.max(1, canvas.height - 1)) * rows;
    const row = Math.min(rows - 1, Math.floor(gy));
    const ty = gy - row;
    for (let x = 0; x < canvas.width; x += 1) {
      const gx = (x / Math.max(1, canvas.width - 1)) * cols;
      const col = Math.min(cols - 1, Math.floor(gx));
      const tx = gx - col;
      const c00 = hex(colors[row * across + col] || '#FF7A1A');
      const c10 = hex(colors[row * across + col + 1] || '#FF7A1A');
      const c01 = hex(colors[(row + 1) * across + col] || '#1B2838');
      const c11 = hex(colors[(row + 1) * across + col + 1] || '#1B2838');
      const mix = (i: number) => (c00[i] * (1 - tx) + c10[i] * tx) * (1 - ty) + (c01[i] * (1 - tx) + c11[i] * tx) * ty;
      const offset = (y * canvas.width + x) * 4;
      image.data[offset] = mix(0);
      image.data[offset + 1] = mix(1);
      image.data[offset + 2] = mix(2);
      image.data[offset + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  return canvas.toDataURL('image/png');
}

export function meshCorners(cols: number, rows: number, from: string, to: string): string[] {
  const colors: string[] = [];
  for (let row = 0; row <= rows; row += 1) {
    for (let col = 0; col <= cols; col += 1) {
      colors.push(lerpColor(from, to, (col / cols + row / rows) / 2));
    }
  }
  return colors;
}

export function fountainVector(angle: number): { x1: number; y1: number; x2: number; y2: number } {
  const rad = (angle * Math.PI) / 180;
  const dx = Math.cos(rad) / 2;
  const dy = Math.sin(rad) / 2;
  return { x1: 0.5 - dx, y1: 0.5 - dy, x2: 0.5 + dx, y2: 0.5 + dy };
}
