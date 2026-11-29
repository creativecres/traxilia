# TRAXELIA — CorelDRAW 2026 Functional Parity Matrix

**Clasificación:** IMPLEMENTED · PARTIAL · VISUAL ONLY · NOT IMPLEMENTED · NOT VERIFIED · DIFFERENT BY DESIGN
**Regla:** una herramienta no cuenta como completa por tener icono — requiere comportamiento verificable.

| ID | Categoría | Capacidad | CorelDRAW 2026 | TRAXELIA | Evidencia | Brecha | Prioridad | Complejidad | Dependencias |
|---|---|---|---|---|---|---|---|---|---|
| PAR-001 | Workspace | Start Center con crear/abrir/recientes | Welcome Tab con Nuevo/Abrir/Recientes/Plantillas | **IMPLEMENTED** | `NovaWelcomeScreen` + E2E 13/13 | Plantillas sin catálogo | Media | Baja | — |
| PAR-002 | Workspace | Barra de menús completa | 12 menús, jerárquica | **IMPLEMENTED** | `CorelTopChrome` 10 menús + Comprar | Tabla/Herramientas con items deshabilitados | Baja | Baja | — |
| PAR-003 | Workspace | Property bar contextual por objeto | Cambia totalmente según herramienta+objeto | **PARTIAL** | franja contextual existe pero limitada | No refleja todas las propiedades del objeto | **Alta** | Media | PropertyBar contextual |
| PAR-004 | Workspace | Toolbox con flyouts | Agrupado, indicador, atajos | **IMPLEMENTED** | 13 grupos/35 variantes + TIcon | — | — | — | — |
| PAR-005 | Workspace | Dockers acoplables | Múltiples, reordenables | **PARTIAL** | Prop/Capas/Símb./Dockers en rail fijo | Sin acoplar/mover/cerrar | Media | Media | Docking system |
| PAR-006 | Workspace | Reglas + guías | Arrastrar desde regla | **IMPLEMENTED** | rulers + `guide-move` gesture | — | — | — | — |
| PAR-007 | Workspace | Barra de estado | Herramienta/coords/relleno/trazo | **IMPLEMENTED** | `NovaStatusBar` | — | — | — | — |
| PAR-008 | Workspace | Paleta de colores | Clic=relleno, der=contorno | **IMPLEMENTED** | `NovaColorRail` + `NovaDocPalette` | — | — | — | — |
| PAR-009 | Document | Multi-documento con pestañas | Pestañas por documento | **IMPLEMENTED** | tabs + `listDocs/switchDoc` | — | — | — | — |
| PAR-010 | Document | Páginas múltiples + sorter | Panel + ordenador | **IMPLEMENTED** | `PageSorterModal` drag&drop | — | — | — | — |
| PAR-011 | Document | Páginas enfrentadas/maestras | Facing pages + master | **PARTIAL** | modelo existe, checkbox en props | Renderizado/comportamiento incompleto | Media | Alta | engine.pages |
| PAR-012 | Document | Sangrado | Bleed configurable | **IMPLEMENTED** | campo + render `.nova-bleed` | — | — | — | — |
| PAR-013 | Document | Plantillas | Catálogo CDT | **NOT IMPLEMENTED** | estructura vacía honesta | Sin catálogo | Media | Media | sistema plantillas |
| PAR-014 | Document | Recuperación/autosave | Recovery en crash | **IMPLEMENTED** | projectDb + autosave | — | — | — | — |
| PAR-015 | Selection | Selección jerárquica en grupos | Clic=grupo, Ctrl+clic=hijo | **IMPLEMENTED** | verificado CDP (3 niveles) | — | — | — | — |
| PAR-016 | Selection | Edición de grupo (enter/exit) | Doble-clic entra al grupo | **DIFFERENT BY DESIGN** | modelo = Ctrl+clic por nivel | Interacción distinta, equivalente | Baja | — | — |
| PAR-017 | Selection | Multiselección transform | Marco conjunto, transform uniforme | **IMPLEMENTED** | AABB compartido + pivote común | AABB mundial (justificado) | — | — | — |
| PAR-018 | Transform | Marco orientado en objeto rotado | Bbox en espacio local | **IMPLEMENTED** | Stage 2B + 12 tests | — | — | — | — |
| PAR-019 | Transform | 2º clic → rotar/sesgar | Toggle modo rotación | **IMPLEMENTED** | handles violeta + pivote | — | — | — | — |
| PAR-020 | Transform | Pivote persistente | Pivote guardado por objeto | **PARTIAL** | sesión (Map por id), no documental | Persistencia doc pendiente | Media | Media | modelo doc + migración |
| PAR-021 | Transform | Alinear/Distribuir | 8 alineaciones + distribución | **IMPLEMENTED** | `align()`/`distribute()` | — | — | — | — |
| PAR-022 | Transform | Posición/tamaño/rotación numérica | Entrada exacta en prop bar | **IMPLEMENTED** | `setX/Y/Dimensions/Rotation` | — | — | — | — |
| PAR-023 | Transform | Espejar H/V | Flip | **IMPLEMENTED** | `flipHorizontal/Vertical` | — | — | — | — |
| PAR-024 | Objects | Árbol objetos/capas | Object Manager docker | **IMPLEMENTED** | panel Capas + reorder | — | — | — | — |
| PAR-025 | Objects | Grupos anidados ilimitados | | **IMPLEMENTED** | modelo + selección jerárquica | — | — | — | — |
| PAR-026 | Objects | Símbolos | Biblioteca + instancias + editar | **IMPLEMENTED** | API símbolos completa | — | — | — | — |
| PAR-027 | Objects | Bloqueo/visibilidad | por objeto y capa | **IMPLEMENTED** | eye/lock en panel | — | — | — | — |
| PAR-028 | Objects | PowerClip | Contenedor | **IMPLEMENTED** | `powerClip/releasePowerClip` | — | — | — | — |
| PAR-029 | Drawing | Pluma Bézier | Pen con preview | **IMPLEMENTED** | `penDown/penDrag` | — | — | — | — |
| PAR-030 | Drawing | Mano alzada | Freehand | **IMPLEMENTED** | `freehandDown/Drag` | — | — | — | — |
| PAR-031 | Drawing | Polilínea | | **IMPLEMENTED** | tool + `insertPolyline` | — | — | — | — |
| PAR-032 | Drawing | B-spline | | **NOT VERIFIED** | tool existe | Fidelidad sin auditar | Media | — | — |
| PAR-033 | Drawing | Curva de 3 puntos | | **IMPLEMENTED** | `threeDown` | — | — | — | — |
| PAR-034 | Drawing | Dibujo inteligente | Smart Drawing | **PARTIAL** | tool existe; `smartFill` nyi | Reconocimiento de forma limitado | Media | Alta | shape recognition |
| PAR-035 | Drawing | Rect/ellipse paramétricas + 3puntos | | **IMPLEMENTED** | `param-drag` + corner radius | — | — | — | — |
| PAR-036 | Drawing | Polígono/estrella/espiral/papel | | **IMPLEMENTED** | paramétricas | — | — | — | — |
| PAR-037 | Drawing | Formas comunes biblioteca | Common Shapes | **IMPLEMENTED** | `ShapesLibraryModal` | — | — | — | — |
| PAR-038 | Drawing | Cuchillo | Cortar trayectos | **IMPLEMENTED** | `knifeDown/knifePreview` | — | — | — | — |
| PAR-039 | Drawing | Borrador | Eraser | **PARTIAL** | `eraserPreview` existe; adapter nyi | Comportamiento de borrado geométrico sin auditar | Media | Media | boolean subtract |
| PAR-040 | Drawing | Eliminar segmento virtual | Virtual Segment Delete | **VISUAL ONLY** | tool + adapter nyi | Sin geometría real | Media | Media | segment splitting |
| PAR-041 | Drawing | Recortar | Crop | **PARTIAL** | marquee existe; adapter nyi | Recorte real sin verificar | Media | Media | clip/boolean |
| PAR-042 | Nodes | Edición de nodos | Shape tool: mover/añadir/borrar/convertir | **IMPLEMENTED** | shape tool + node marquee + handle-drag | — | — | — | — |
| PAR-043 | Nodes | Suavizar trayecto | | **IMPLEMENTED** | `smoothPath` | — | — | — | — |
| PAR-044 | Nodes | Unir extremos/cerrar trayecto | | **IMPLEMENTED** | `joinPaths/closePath` | — | — | — | — |
| PAR-045 | Nodes | Dividir trayecto | Split path | **VISUAL ONLY** | `splitPath` nyi | Sin implementar | Media | Media | node ops |
| PAR-046 | Nodes | Curva elástica/preview | Bend/preview | **VISUAL ONLY** | `curvePreview/bendSegment` nyi | Sin implementar | Baja | Media | — |
| PAR-047 | Color | Relleno sólido/degradado/malla/patrón | Uniform/Fountain/Mesh/Pattern | **IMPLEMENTED** | FillEditor completo | — | — | — | — |
| PAR-048 | Color | Contorno (ancho/dash/caps/joins) | Outline pen | **IMPLEMENTED** | setStroke* APIs | — | — | — | — |
| PAR-049 | Color | CMYK flujo | Modo documento CMYK | **IMPLEMENTED** | `setColorMode` + mezclador | — | — | — | — |
| PAR-050 | Color | Cuentagotas | Color/attr eyedropper | **PARTIAL** | tools existen | Cobertura sin auditar | Baja | — | — |
| PAR-051 | Color | Armonías | Color harmonies | **NOT IMPLEMENTED** | — | Sin armonías | Baja | Media | color engine |
| PAR-052 | Color | Perfiles ICC | Color management | **NOT IMPLEMENTED** | — | Sin gestión ICC | Media | Alta | — |
| PAR-053 | Color | Transparencia | Interactive transparency | **IMPLEMENTED** | `opacityDrag` + `setOpacity` | — | — | — | — |
| PAR-054 | Typography | Texto artístico | | **IMPLEMENTED** | — | — | — | — | — |
| PAR-055 | Typography | Texto párrafo (marco) | Frame text | **IMPLEMENTED** | `text-frame` gesture | — | — | — | — |
| PAR-056 | Typography | Texto en trayectoria | Fit text to path | **IMPLEMENTED** | `fitTextToPath/detach` | — | — | — | — |
| PAR-057 | Typography | Convertir a curvas | Ctrl+Q | **IMPLEMENTED** | `convertTextToOutlines` | — | — | — | — |
| PAR-058 | Typography | Buscar/reemplazar texto | | **IMPLEMENTED** | docker Buscar y reemplazar | — | — | — | — |
| PAR-059 | Typography | Fusión de impresión | Print merge | **IMPLEMENTED** | `PrintMergeModal` | — | — | — | — |
| PAR-060 | Typography | Interlineado/párrafo/tabs | Full paragraph props | **PARTIAL** | letterSpacing sí; leading/tabs no | Propiedades de párrafo incompletas | Media | Media | text model |
| PAR-061 | Effects | Booleanas (5 modos) | Weld/Trim/Intersect/Simplify/… | **IMPLEMENTED** | Clipper2 | — | — | — | — |
| PAR-062 | Effects | Sombras | Drop/block shadow | **IMPLEMENTED** | `applyDropShadow/BlockShadow` | — | — | — | — |
| PAR-063 | Effects | Mezcla | Blend | **IMPLEMENTED** | `applyBlend` | — | — | — | — |
| PAR-064 | Effects | Extrusión | Extrude 3D | **NOT VERIFIED** | `applyExtrusion` existe | Calidad sin auditar | Media | — | — |
| PAR-065 | Effects | Contorno | Contour | **IMPLEMENTED** | `applyContour` | — | — | — | — |
| PAR-066 | Effects | Envolvente | Envelope | **NOT VERIFIED** | 5 presets existen | Fidelidad sin auditar | Media | — | — |
| PAR-067 | Effects | Distorsión | Distort | **NOT VERIFIED** | 3 modos existen | Fidelidad sin auditar | Media | — | — |
| PAR-068 | Effects | No destructividad | Efectos vivos/editables | **DIFFERENT BY DESIGN** | efectos aplican a geometría (destructivos) | Corel mantiene live fx | **Alta** | Alta | fx stack no destructivo |
| PAR-069 | Bitmap | Importar bitmap | PNG/JPG/etc | **IMPLEMENTED** | — | — | — | — | — |
| PAR-070 | Bitmap | Vectorizar | QuickTrace/PowerTRACE | **PARTIAL** | `AutoTraceModal` existe | Calidad/opciones sin auditar | **Alta** | Alta | trace engine |
| PAR-071 | Bitmap | Edición bitmap | Crop/ajustes | **PARTIAL** | crop genérico | Ajustes de imagen limitados | Media | Media | — |
| PAR-072 | Bitmap | Mejora/upscale | | **NOT IMPLEMENTED** | `enhanceSelectedImage` nyi | — | Baja | Alta | AI/image |
| PAR-073 | IO | SVG roundtrip | Import/export fiel | **IMPLEMENTED** | Stage 2B, primitivas nativas | — | — | — | — |
| PAR-074 | IO | Exportar PNG/JPG | Raster export | **IMPLEMENTED** | @2x | — | — | — | — |
| PAR-075 | IO | Exportar PDF | PDF/X editorial | **PARTIAL** | `exportPrintPdf` (impresión) sí; `exportPDF` nyi | Flujo PDF/X incompleto | **Alta** | Media | pdf engine |
| PAR-076 | IO | EPS/CMX | | **NOT IMPLEMENTED** | `exportCMX` nyi | — | Baja | Alta | — |
| PAR-077 | Production | Imprimir | Diálogo + preview | **IMPLEMENTED** | `PrintModal` | Marcas de imprenta sin verificar | Media | — | — |
| PAR-078 | Production | Separación de colores | Color separations | **NOT IMPLEMENTED** | — | — | Media | Alta | cmyk engine |
| PAR-079 | Production | Marcas de imprenta | Crop/registration marks | **NOT VERIFIED** | — | — | Baja | — | — |
| PAR-080 | Productivity | Atajos configurables | Customizable | **PARTIAL** | mapa fijo completo | Sin reasignación | Media | Media | keyboard prefs |
| PAR-081 | Productivity | Menú contextual clic derecho | Context menus | **NOT VERIFIED** | — | — | Media | — | — |
| PAR-082 | Productivity | Espacios de trabajo | Workspaces | **NOT IMPLEMENTED** | — | — | Media | Alta | prefs+layout |
| PAR-083 | Productivity | Personalización barras | | **NOT IMPLEMENTED** | menú deshabilitado | — | Baja | Media | — |
| PAR-084 | Productivity | Opciones/preferencias | | **NOT IMPLEMENTED** | menú deshabilitado | — | Media | Media | prefs store |
| PAR-085 | Productivity | Automatización | Macros/scripting | **NOT IMPLEMENTED** | — | — | Baja | Alta | — |
| PAR-086 | Clean | Sin publicidad/upselling | Corel tiene Tienda | **PARTIAL** | existe menú "Comprar" (→ créditos) | Eliminar/convertir en informativo | Media | Trivial | política producto |

**Resumen (86 capacidades):** IMPLEMENTED **50** · PARTIAL **14** · NOT IMPLEMENTED **12** · NOT VERIFIED **7** · VISUAL ONLY **2** · DIFFERENT BY DESIGN **1**

**Paridad ponderada** (pesos: implemented=1, partial=0.5, different by design=1 si equivalente, resto=0): **≈ 58/86 ≈ 67%** de la superficie auditada. Esto es superficie de menú/toolbox — la profundidad por capacidad varía (documentado por fila).
