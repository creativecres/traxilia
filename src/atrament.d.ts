declare module 'atrament' {
  export default class Atrament {
    constructor(canvas: HTMLCanvasElement, options?: { width?: number; height?: number; color?: string });
    weight: number;
    smoothing: number;
    adaptiveStroke: boolean;
    recordStrokes: boolean;
    mode: string;
    color: string;
    pressureLow: number;
    pressureHigh: number;
    beginStroke(x: number, y: number): void;
    draw(x: number, y: number, prevX: number, prevY: number, pressure?: number): { x: number; y: number };
    endStroke(x: number, y: number): void;
    clear(): void;
    destroy(): void;
  }
}
