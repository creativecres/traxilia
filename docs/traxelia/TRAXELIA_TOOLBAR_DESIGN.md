# TRAXELIA — Toolbar Design

## Estado implementado

La toolbox vertical (izquierda) conserva toda su funcionalidad y se ha re-matizado al sistema CreativeCR:

- **Iconografía propia:** los 35 glifos del CreativeCR Iconography System sustituyen a Lucide en todas las herramientas y sus variantes de flyout.
- **Tokens de tema:** eliminados los hex hardcodeados (`#14161a`, `white/*`, `cyan-*`) — ahora `--color-bg-panel`, `--color-border-main`, `--color-text-*`, `--color-accent-cyan` con `color-mix` para fondos/ring del estado activo. La barra respeta tema claro y oscuro.
- **Botones:** 32×32, `rounded-md`, indicador `▾` de variantes sobre placa de panel, tooltips con nombre + atajo existentes.

## Organización (sin cambios funcionales)

| Grupo | Contenido | Flyouts |
|---|---|---|
| Selección | select, shape | — |
| Corte | crop | knife, eraser, vsd |
| Navegación | zoom | hand |
| Dibujo | freehand | line, pen, polyline, bspline, curve3, smartdraw |
| Rectángulos | rect | rrect, rect3 |
| Elipses | ellipse | pie, arc, chord, ellipse3 |
| Formas | poly | star, spiral, gridpaper, shapes |
| Texto | text | — |
| Medición | measure | measureHV, callout, connector |
| Utilidades | table, transparency, dropper, ifill | dropperAttr, paint, meshfill |
| Vista (pie) | zoom±, fit, wireframe | — |

## Progressive disclosure (propuesta, no implementada)

El mandato pide evaluar tres niveles sin limitar capacidades:

- **Básico** (propuesto): select, shape, zoom/hand, freehand+pen, rect, ellipse, text, dropper. Resto bajo flyouts existentes — la estructura actual ya lo permite reordenando `TOOL_GROUPS`, sin cambios de engine.
- **Profesional** (= estado actual): grupos completos con flyouts.
- **Experto** (propuesto): misma barra + tooltips con `TOOL_HINTS` expandidos y barra de contexto completa.

Decisión: no se implementa conmutador de nivel en esta etapa — requiere una preferencia de usuario nueva (comportamiento). Documentado como propuesta en el informe.

## Verificación

- Estado activo: anillo + tinta cyan `#00D6E6` (ver `docs/traxelia/qa/05-toolbox-dark-pen.png`).
- Flyout de variantes con iconos propios (`qa/06-flyout.png`).
- Legibilidad 16 px en ambos temas (`qa/03-toolbox.png`, `qa/05`).
- Ninguna herramienta eliminada ni ocultada; comportamiento intacto (158/158 tests, E2E 7/7).
