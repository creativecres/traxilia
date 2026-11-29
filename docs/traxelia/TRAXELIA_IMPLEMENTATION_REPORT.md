# TRAXELIA — Implementation Report

Evolución de identidad VECTRA → TRAXELIA sobre el proyecto existente. Alcance: identidad visual, iconografía, tematización del chrome, assets de plataforma. Motor Nova, geometría y funcionalidad intactos.

## Estado inicial

- Marca VECTRA: 5 SVGs en `public/brand/`, tokens cyan `#48D2C9`/naranja `#F18A42`, strings en ~8 archivos.
- Toolbox con iconos Lucide genéricos y colores hardcodeados (`#14161a`, `white/*`, `cyan-*`).
- Formato nativo `.logopro`; PWA funcional.

## Decisiones de diseño

1. **La T como path editable** — barra = curva Bézier, vértice = nodo rombo violeta. La marca *es* el producto.
2. **Continuidad de la T** — una sola geometría maestra (`t-master.svg`) alimenta isotipo, wordmark, app icon y favicon.
3. **Paleta espectral reservada a marca** — el gradiente cian→magenta vive en logotipo/comunicación; la UI usa cian + violeta como acentos sobre neutros, protegiendo la neutralidad del canvas.
4. **Semántica de acentos heredada** — cyan = selección/interacción, violeta = paramétrico/editable (sustituye al naranja VECTRA en todo el motor visual).
5. **Iconografía propia con lenguaje de nodos** — anclas macizas, manejadores huecos, construcción discontinua.
6. **Tokenización antes que maquillaje** — se eliminaron los hex hardcodeados del workspace, no solo los del logo.

## Implementado

- Sistema de marca completo: 8 SVGs maestros + favicon simplificado (misma T).
- `TraxIcon`: 35 glifos originales, grid 24, stroke 1.7, currentColor.
- Toolbox: iconografía propia + estado activo `color-mix` + tematización completa (claro/oscuro).
- Tokens TRAXELIA en `index.css` (marca + acentos, ambos temas); colores de canvas en `ToolManager`, `SmartGuideRenderer`, `gradientEngine`, `AutoTraceModal`.
- Rebrand integral: top chrome, welcome, créditos, menú móvil, proyectos, `index.html`, manifest PWA, mensaje de formato.
- Assets de plataforma: favicon.svg/16/32/ico, apple-touch-icon 180, PWA 192/512 — generados con pipeline propio `scripts/brand/rasterize-icons.cjs` (CDP, sin dependencias nuevas).
- Iconos de archivo `file-{trx,svg,pdf,png,jpg}.svg` (especificación de identidad).
- QA visual: 7 capturas en `docs/traxelia/qa/` (ambos temas, flyout, estado activo, topbar).

## Diseñado pero no implementado

- App icon ICO/ICNS multi-tamaño de producción (especificado; el `.ico` actual contiene 16/32/48 del favicon).
- Asociación de archivos `.trx` y `file_handlers` en manifest.
- Niveles progressive disclosure (Básico/Pro/Experto) — propuesta documentada.
- Wordmark vectorial completo (hoy T vectorial + texto Inter; convertir letras a curvas es un paso de refinamiento futuro).

## No verificado / limitaciones

- `t-appicon.svg` usa placa propia; en macOS Big Sur+ se recomienda dejar que el SO aplique la máscara squircle (ajustar entonces).
- Legibilidad de glifos verificada a 16 px; tamaños 20/32 pendientes de revisión fina por glifo.
- El icono `text` replica la T de marca — si el equipo prefiere una T tipográfica neutra, es un cambio de un glifo.

## Verificación de no-regresión

| Check | Resultado |
|---|---|
| `tsc --noEmit` | 0 errores |
| `vitest run` | 158/158 |
| `vite build` | PASS (~12.4s, mismas advertencias no bloqueantes de siempre) |
| Chrome real | Tema claro + oscuro capturados; activo cyan; flyout con variantes propias |
| Funcionalidad | Sin cambios de comportamiento; ninguna herramienta eliminada |
| Deploy / commits | Ninguno |

## Archivos modificados

- `src/index.css` — tokens de marca + acentos (dark/light).
- `src/components/canvas/NovaStudioWorkspace.tsx` — `TIcon`, limpieza de imports Lucide, tokenización completa del chrome.
- `src/components/ui/icons/TraxIcon.tsx` — **nuevo**.
- `src/components/ui/CorelTopChrome.tsx`, `NovaWelcomeScreen.tsx`, `CreditsLicenseModal.tsx`, `MobileMenuSheet.tsx`, `ProjectsModal.tsx` — rebrand.
- `src/core/engine/ToolManager.ts`, `src/core/snapping/SmartGuideRenderer.ts`, `src/core/geometry/gradientEngine.ts`, `src/components/ui/AutoTraceModal.tsx` — nuevos colores de canvas (solo valores hex, sin lógica).
- `src/core/storage/projectDb.ts` — texto del mensaje de formato.
- `index.html`, `vite.config.ts` — metadatos, enlaces de icono, manifest, includeAssets.
- `public/` — `favicon.svg` + rasters regenerados; `public/brand/traxelia/` — **nuevo**.
- `scripts/brand/` — pipeline de rasterización y QA (nuevo).

## Recomendaciones para la siguiente fase

1. Revisión humana de los 35 glifos a tamaño real de uso (algunos detalles finos — ej. `bspline` discontinuo — pueden simplificarse más).
2. Convertir las letras del wordmark a curvas para un logotipo 100 % vectorial.
3. Conmutador progressive disclosure si el equipo valida la propuesta.
4. Cuando se autorice escritorio: Tauri + generación ICO/ICNS con el mismo pipeline.
5. Decidir el destino de los assets `vectra-*.svg` heredados.
