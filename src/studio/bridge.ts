/**
 * Puente TRAXELIA host <-> editor (iframe /td/index.html).
 *
 * Canales:
 *  - host -> editor  `TRAXELIA_OPEN` {name, bytes}: index.html lo encola en
 *    `tracedrawLaunched`, igual que un archivo lanzado por el SO.
 *  - editor -> host  `TRAXELIA_NAVIGATE` {route}: navegación (StudioFrame).
 */
export interface StudioFile {
  name: string;
  bytes: Uint8Array;
}

/** Envía un archivo al editor: se abre en una pestaña de documento nueva. */
export function openFileInStudio(win: Window | null, file: StudioFile): boolean {
  if (!win) return false;
  try {
    win.postMessage({ type: 'TRAXELIA_OPEN', name: file.name, bytes: file.bytes }, '*');
    return true;
  } catch {
    return false;
  }
}
