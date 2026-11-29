/**
 * StudioFrame — el editor de TRAXELIA: la app egui/wgpu compilada a WASM
 * desde tracedraw-main/ y servida en /td/index.html.
 *
 * Iframe aislado: la app egui necesita viewport completo, su propio foco de
 * teclado y su service worker; el chrome React queda fuera. La comunicación
 * con el host (abrir archivos, navegación) va por postMessage a través de
 * studio/bridge.ts.
 */
import React, { useEffect, useRef } from 'react';
import { useThemeStore } from '../store/themeStore';

interface StudioFrameProps {
  onBackToLanding?: () => void;
}

export const StudioFrame: React.FC<StudioFrameProps> = ({ onBackToLanding }) => {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const theme = useThemeStore((s) => s.theme);
  const loadedThemeRef = useRef<string>(theme);

  // Asegurar que las preferencias de TRAXELIA (Modo Oscuro/Claro e Iconos Coloreados)
  // se sincronicen en localStorage y notifiquen al iframe
  useEffect(() => {
    try {
      const key = 'tracedraw.settings';
      const raw = localStorage.getItem(key);
      let s: Record<string, unknown> = {};
      if (raw) {
        try {
          s = JSON.parse(raw);
        } catch {
          s = {};
        }
      }
      s.theme = theme;
      s.colored_icons = true;
      localStorage.setItem(key, JSON.stringify(s));
    } catch {
      // localStorage no disponible o restringido
    }

    if (loadedThemeRef.current !== theme) {
      loadedThemeRef.current = theme;
      try {
        frameRef.current?.contentWindow?.postMessage(
          { type: 'TRAXELIA_SET_THEME', theme },
          '*'
        );
      } catch {
        // iframe not ready
      }
    }
  }, [theme]);

  useEffect(() => {
    const handleMessage = (e: MessageEvent) => {
      if (e.data?.type === 'TRAXELIA_NAVIGATE' && e.data?.route === 'landing') {
        if (onBackToLanding) {
          onBackToLanding();
        }
      }
      if (e.data?.type === 'TRAXELIA_THEME_CHANGED') {
        const next = e.data.theme;
        if (next === 'light' || next === 'dark') {
          loadedThemeRef.current = next;
          const currentTheme = useThemeStore.getState().theme;
          if (currentTheme !== next) {
            useThemeStore.getState().setTheme(next);
          }
        }
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [onBackToLanding]);

  return (
    <iframe
      ref={frameRef}
      src="/td/index.html"
      title="TRAXELIA Studio"
      allow="clipboard-read; clipboard-write"
      style={{
        position: 'fixed',
        inset: 0,
        width: '100%',
        height: '100%',
        border: 'none',
        display: 'block',
        background: theme === 'dark' ? '#07080d' : '#f1f5f9',
      }}
    />
  );
};

export default StudioFrame;
