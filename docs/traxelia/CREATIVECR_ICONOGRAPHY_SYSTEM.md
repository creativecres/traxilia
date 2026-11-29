# CreativeCR Iconography System — TRAXELIA

Sistema propio de iconografía para las herramientas del editor. Implementado en
`src/components/ui/icons/TraxIcon.tsx` (componente `<TIcon name="…" />`).

## Especificación del grid

| Propiedad | Valor |
|---|---|
| viewBox | `0 0 24 24` |
| Trazo | 1.7 unidades, `round` caps/joins |
| Color | `currentColor` — hereda el tema y el estado del botón |
| Relleno | `none` (salvo nodos/macros, marcados con `fill="currentColor"`) |
| Detalle | Máx. ~3 elementos por glifo; legible a 16 px |
| Tamaños de referencia | 16 (toolbox) · 20 (flyout/dockers) · 24 (diálogos) · 32 (promoción) |

Elementos construccionales auxiliares (rectángulo de 3 puntos, elipse de 3 puntos, segmento virtual) usan `stroke-dasharray` fino para distinguir construcción de geometría final — convención compartida con el canvas.

## Lenguaje gráfico

- **Nodos = cuadrados o círculos macizos** `fill="currentColor"` (anclas) vs círculos huecos (manejadores/puntos de control).
- **Curvas reales** en herramientas curvas (shape, pen, bspline, curve3): el icono muestra el tipo de trazo que produce.
- **Flechas vectoriales** para operaciones direccionales (conexión, cota, ifill).
- **La T del icono de texto** replica la construcción de marca (barra curva + vástago) — guiño de identidad.
- **Sin color dependiente:** cada glifo funciona en monocromo (verificado en QA a 16 px).

## Inventario (35 glifos — todos mapeados a herramientas reales)

| Grupo | Iconos |
|---|---|
| Selección | `select` (puntero), `shape` (curva + anclas cuadradas + manejador) |
| Corte | `crop` (esquinas), `knife` (hoja), `eraser` (bloque), `vsd` (curva discontinua + corte) |
| Navegación | `zoom` (lupa+), `hand` (mano) |
| Dibujo | `freehand`, `line`, `pen` (plumín), `polyline`, `bspline` (curva + polígono control), `curve3` (arco + 3 puntos), `smartdraw` (trazo + chispa) |
| Formas | `rect`, `rrect`, `rect3`, `ellipse`, `pie`, `arc`, `chord`, `ellipse3`, `poly`, `star`, `spiral`, `gridpaper`, `shapes` |
| Texto | `text` (T de marca) |
| Medición | `measure`, `measureHV`, `callout`, `connector` |
| Estructura | `table` |
| Color/Relleno | `transparency` (triángulo atenuado), `dropper`, `dropperAttr`, `paint` (cubo+gota), `ifill` (degradado+flecha), `meshfill` (retícula+nodos) |

**Lucide queda reservado** para acciones auxiliares de UI (zoom ±, ajustar, wireframe, modales, chevrones, alineaciones de la barra de contexto) — no define la identidad de las herramientas.

## Estados

El botón padre aplica: `text-muted` (reposo) → `text-primary` (hover) → `accent-cyan` + fondo/ring `color-mix 18%/45%` (activo) → `disabled:opacity-30`. El glifo nunca define su propio color.

## Extensión del sistema

Para añadir una herramienta real nueva: agregar entrada al registro `G` de `TraxIcon.tsx`, respetar grid/stroke, nombrar con el `id` de la herramienta y verificar a 16 px en ambos temas. No crear iconos para funciones que no existan en el engine.
