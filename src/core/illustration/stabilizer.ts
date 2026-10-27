/** El pincel sigue al cursor. Con retraso 0 lo copia; con retraso 1 casi no alcanza el giro. */
export function followCursor(
  brushX: number,
  brushY: number,
  cursorX: number,
  cursorY: number,
  delay: number,
): { x: number; y: number } {
  const amount = Math.min(1, Math.max(0, delay));
  const follow = 1 - amount * 0.92;
  return {
    x: brushX + (cursorX - brushX) * follow,
    y: brushY + (cursorY - brushY) * follow,
  };
}

/** Al soltar, el trazo recorre lo que faltaba hasta el cursor. */
export function finishToCursor(
  brushX: number,
  brushY: number,
  cursorX: number,
  cursorY: number,
  steps = 8,
): { x: number; y: number }[] {
  const out: { x: number; y: number }[] = [];
  for (let i = 1; i <= steps; i += 1) {
    const t = i / steps;
    out.push({
      x: brushX + (cursorX - brushX) * t,
      y: brushY + (cursorY - brushY) * t,
    });
  }
  return out;
}
