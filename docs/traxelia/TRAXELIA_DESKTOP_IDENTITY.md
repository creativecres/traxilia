# TRAXELIA — Desktop & Platform Identity

> **Estado: PREPARACIÓN VISUAL — no existe aplicación de escritorio.**
> Este documento especifica identidad y viabilidad; no afirma disponibilidad en ninguna plataforma.

## Viabilidad técnica (inspección real)

- La app es **PWA** (vite-plugin-pwa, `registerType: 'autoUpdate'`, manifest con iconos 192/512 + SVG). Instalable hoy desde Chrome/Edge en Windows, Linux y macOS como ventana standalone.
- Sin backend obligatorio: IndexedDB local + persistencia de archivos en cliente → empaquetado de escritorio viable con **Tauri** (recomendado: ~3–10 MB, WebView2/WebKit del SO) o **Electron** (más pesado, máxima compatibilidad). No se ha introducido ningún framework (pendiente de autorización).
- Único punto de fricción previsto: recursos WASM (Clipper2) y fuentes — ambos locales, sin problema de packaging.

## Icono de aplicación

Maestro: `public/brand/traxelia/t-appicon.svg` (512, placa grafito `#0D1119→#10151F`, radio 112/512 ≈ squircle, T con gradiente).

| Plataforma | Entregable | Fuente |
|---|---|---|
| Web/PWA | `pwa-192x192.png`, `pwa-512x512.png`, `favicon.svg` | Generados ✓ |
| Windows | `icon.ico` (16/24/32/48/256 PNG-in-ICO) + tile PNG | Especificado — generar con el pipeline cuando se empaquete |
| macOS | `icon.icns` (iconset 16–1024) sobre squircle propio del SO | Especificado — el fondo de placa debe eliminarse para Big Sur+ (el SO aplica la máscara) |
| Linux | PNG 16–512 + entrada `.desktop` con `Icon=traxelia` | Especificado |

Rasterización actual: `scripts/brand/rasterize-icons.cjs` (CDP + canvas — cero dependencias nuevas). Para ICO/ICNS multi-tamaño de producción se recomienda integrar `sharp` o generadores de Tauri/Electron cuando se autorice el empaquetado.

## Instaladores (especificación, no implementados)

| SO | Formato propuesto | Notas |
|---|---|---|
| Windows 10/11 | MSIX (Store) o NSIS `.exe` vía Tauri | Firma de código requerida |
| Linux | AppImage + `.deb` | `.rpm` opcional según demanda |
| macOS | `.dmg` con `.app` firmada + notarizada | ICNS del iconset |

## Comportamiento del icono

- Fondos claros y oscuros: la placa grafito del app icon da contraste en ambos (verificado en raster 16–512).
- Dock/taskbar: la T legible a 24 px gracias a los trazos reforzados (7u/64).
- No usar el wordmark completo como icono de app — solo el isotipo.
