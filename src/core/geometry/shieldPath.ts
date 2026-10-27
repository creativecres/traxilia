/** Escudo de marca: cúspide suave arriba, aristas rectas, hombros redondos y un solo pico abajo. */

type Pt = [number, number];

function fmt(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  return Object.is(rounded, -0) ? '0' : String(rounded);
}

function at(x: number, y: number, width: number, height: number, u: number, v: number): Pt {
  return [x + u * width, y + v * height];
}

function text(point: Pt): string {
  return `${fmt(point[0])} ${fmt(point[1])}`;
}

/**
 * Silueta de insignia: dos aristas superiores rectas que bajan en pendiente
 * suave desde una cresta apenas redondeada hasta los extremos; esquina
 * superior redondeada, costados verticales y convergencia continua hasta la
 * punta inferior redondeada. Diseñado para un marco más alto que ancho
 * (aspecto ~0.72).
 */
export function shieldPath(x: number, y: number, width: number, height: number): string {
  const p = (u: number, v: number) => text(at(x, y, width, height, u, v));
  const L = (u: number, v: number) => `L ${p(u, v)}`;
  const C = (...pts: Pt[]) => `C ${pts.map((q) => p(q[0], q[1])).join(' ')}`;
  return [
    `M ${p(0.46, 0.032)}`,
    L(0.055, 0.16),
    C([0.024, 0.17], [0.01, 0.178], [0.005, 0.215]),
    L(0.004, 0.55),
    C([0.007, 0.69], [0.048, 0.8], [0.115, 0.87]),
    C([0.2, 0.95], [0.32, 0.99], [0.5, 1.0]),
    C([0.68, 0.99], [0.8, 0.95], [0.885, 0.87]),
    C([0.952, 0.8], [0.993, 0.69], [0.996, 0.55]),
    L(0.995, 0.215),
    C([0.99, 0.178], [0.976, 0.17], [0.945, 0.16]),
    L(0.54, 0.032),
    C([0.524, -0.005], [0.476, -0.005], [0.46, 0.032]),
    'Z',
  ].join(' ');
}
