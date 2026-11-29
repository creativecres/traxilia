# TRAXELIA — Tool Functionality Catalog (Fase E)

Catálogo por herramienta del toolbox. Estado real de implementación.

| Tool | Atajo | Implementación | Comportamiento esperado (Corel) | Estado |
|---|---|---|---|---|
| Selección | V | `selectDown` + gestures completos | clic=tope, Ctrl=hijo, Shift=+sel, marquee, transform | ✅ IMPLEMENTED |
| Forma (nodos) | F10 | `shapeDown`, node-move, handle-drag, node-marquee | mover/añadir/convertir nodos | ✅ IMPLEMENTED |
| Recortar | — | `crop` marquee gesture + adapter `crop()` nyi | recortar al área | ⚠️ PARTIAL |
| Cuchillo | K | `knifeDown`, `knifePreview` | cortar trayectos por línea | ✅ IMPLEMENTED |
| Borrador | — | `eraserPts`, `eraserPreview`; adapter nyi | borrar trazando | ⚠️ PARTIAL |
| Eliminar segmento virtual | — | adapter nyi | borrar segmentos entre intersecciones | ❌ VISUAL ONLY |
| Zoom | Z | `zoom-marquee`, `zoomAt` | zoom a área | ✅ IMPLEMENTED |
| Mano | H | pan gesture | navegar | ✅ IMPLEMENTED |
| Mano alzada | F5 | `freehandDown/Drag` | dibujo libre | ✅ IMPLEMENTED |
| Línea 2 puntos | — | create gesture | segmento recto | ✅ IMPLEMENTED |
| Pluma Bézier | B | `penDown/penDrag` + preview | Bézier por clics | ✅ IMPLEMENTED |
| Polilínea | — | create gesture + insertPolyline | segmentos + curvas | ✅ IMPLEMENTED |
| B-spline | — | create gesture | curva B-spline | ⚠️ NOT VERIFIED |
| Curva de 3 puntos | — | `threeDown`, tp1/tp2 | arco por 3 puntos | ✅ IMPLEMENTED |
| Dibujo inteligente | — | tool existe; `smartFill` nyi | reconocer forma libre | ⚠️ PARTIAL |
| Rectángulo | F6 | create + `setCornerRadius` | con esquinas paramétricas | ✅ IMPLEMENTED |
| Rect. redondeado | — | create + radius | | ✅ IMPLEMENTED |
| Rect. 3 puntos | — | `threeDown` | | ✅ IMPLEMENTED |
| Elipse | F7 | create + `param-drag` | ángulos paramétricos | ✅ IMPLEMENTED |
| Pie / Arco / Cuerda | — | param-drag | variantes sector | ✅ IMPLEMENTED |
| Elipse 3 puntos | — | `threeDown` | | ✅ IMPLEMENTED |
| Polígono | Y | param-drag | N lados | ✅ IMPLEMENTED |
| Estrella | — | param-drag | puntas + ratio | ✅ IMPLEMENTED |
| Espiral | — | param-drag | simétrica/logarítmica | ✅ IMPLEMENTED |
| Papel gráfico | — | param-drag | retícula | ✅ IMPLEMENTED |
| Formas comunes | — | `insertPredefinedShape` + biblioteca | biblioteca de glifos | ✅ IMPLEMENTED |
| Texto | F8 | tool + `text-frame` | artístico + párrafo | ✅ IMPLEMENTED |
| Cota paralela / H-V | — | `measureDown/Preview` | dimensiones | ✅ IMPLEMENTED |
| Nota (callout) | — | `connectorPreview` | llamada 3 puntos | ✅ IMPLEMENTED |
| Conexión | — | `connectorPreview` | línea conectora | ✅ IMPLEMENTED |
| Tabla | — | tool + `setTableSpec`; menú insertar deshabilitado | rejilla editable | ⚠️ VISUAL ONLY |
| Transparencia | — | `opacityDrag` | transparencia interactiva | ✅ IMPLEMENTED |
| Cuentagotas color | — | tool existe | muestrear color | ⚠️ PARTIAL |
| Cuentagotas atributos | — | tool existe | muestrear atributos | ⚠️ NOT VERIFIED |
| Pintar (aplicar muestra) | — | tool existe | aplicar muestra | ⚠️ NOT VERIFIED |
| Relleno interactivo | — | `ifillDown/ifillDrag` | degradado interactivo | ✅ IMPLEMENTED |
| Relleno de malla | — | mesh + `param` | malla de color | ✅ IMPLEMENTED |

## Módulos del programa (Fase E — orden técnico)

1. **Document & Workspace** — property bar contextual, dockers, preferencias. *(primero — fundación UX)*
2. **Selection & Transformation** — ✅ completo Stage 2B/2C.
3. **Vector Drawing** — B-spline fidelity, smartdraw, vsd.
4. **Node Editing** — splitPath, curvePreview, elastic.
5. **Object & Layer Management** — ✅ base sólida; master/facing pages.
6. **Color & Fill** — armonías, ICC, cuentagotas depth.
7. **Typography** — interlineado/párrafo/tabs.
8. **Effects** — auditar extrusión/envolvente/distorsión; stack no destructivo.
9. **Bitmap & Vectorization** — autotrace depth, ajustes.
10. **Import & Export** — PDF editorial, EPS.
11. **Print & Production** — separaciones, marcas.
12. **Productivity & Customization** — workspaces, reasignación atajos.
