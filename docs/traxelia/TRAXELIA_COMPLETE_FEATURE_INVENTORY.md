# TRAXELIA — Complete Feature Inventory

**Auditoría:** Stage 2C — Complete Professional Editor Experience
**Fecha:** sesión actual · **Fuente:** inspección de código real (`NovaAdapter.ts`, `ToolManager.ts`, `CorelTopChrome.tsx`, `NovaStudioWorkspace.tsx`, `NovaPropertiesPanel.tsx`, `projectDb.ts`, tests Vitest 196/196, E2E CDP)
**Regla:** cada capacidad se cuenta solo si existe código que la respalde. Iconos/entradas de menú sin implementación se marcan `VISUAL ONLY` o `nyi`.

---

## A. Start Center

| Capacidad | Estado | Evidencia |
|---|---|---|
| Pantalla de inicio con identidad TRAXELIA | ✅ IMPLEMENTED | `NovaWelcomeScreen.tsx` — logo, isotipo, tagline, `A CreativeCR Product` |
| Nuevo documento (nombre/unidades/ancho/alto/orientación/páginas) | ✅ IMPLEMENTED | formulario real, conversión px/mm/cm/in a 96 dpi, `engine.addPage()` |
| 9 presets reales (A4, A3, Carta, Oficio, Tabloide, Tarjeta, Logo, Web HD, Historia) | ✅ IMPLEMENTED | verificado E2E (doc 500×300 creado en modelo) |
| Abrir documento (.logopro + .novapro/.json) | ✅ IMPLEMENTED | selector real + `importLogoProFile` + `deserialize` |
| Documentos recientes (projectDb + localStorage) | ✅ IMPLEMENTED | datos reales, miniatura/fecha/tamaño, eliminar de recientes |
| Archivos inválidos/inaccesibles | ✅ IMPLEMENTED | error inline, no pretende abrir |
| Recuperación/autosave | ✅ IMPLEMENTED | `projectDb` + autosave en intervalos (workspace) |
| Temas claro/oscuro desde el inicio | ✅ IMPLEMENTED | `ThemeModeSwitch` en header del Start Center |
| Aprender (atajos reales) | ✅ IMPLEMENTED | 12 entradas verificadas E2E |
| Novedades (capacidades reales Stage 2A–2C) | ✅ IMPLEMENTED | contenido real, no placeholder |
| Plantillas | ⚠️ PARTIAL | estructura + estado vacío honesto; sin catálogo real |
| Preferencias | ❌ NOT IMPLEMENTED | no existe diálogo de preferencias |

## B. Application Shell

| Componente | Estado | Notas |
|---|---|---|
| Barra de título/marca | ✅ | TRAXELIA by CreativeCR + badge Nova en top chrome |
| Barra de menús (10 menús) | ✅ | Archivo, Edición, Ver, Diseño, Objeto, Efectos, Mapas de bits, Texto, Tabla, Herramientas, Ventana, Ayuda + Comprar (ver política) |
| Barra estándar (fila 2) | ✅ | nuevo/abrir/guardar/imprimir/cortar/copiar/pegar/undo/redo/zoom/encajar/exportar |
| Barra de propiedades contextual | ⚠️ PARTIAL | existe franja contextual (fuentes, página, unidades, snap) pero no cambia por tipo de objeto al nivel Corel |
| Toolbox con flyouts agrupados | ✅ | 13 grupos, 35+ variantes, iconografía TIcon propia, tooltips + atajos |
| Canvas + página + sangrado | ✅ | artboard blanco, bleed, workarea |
| Reglas H/V | ✅ | ticks reales; guías arrastrables desde regla |
| Guías | ✅ | creación arrastre, snap, mover/borrar |
| Paleta de colores (rail derecho) | ✅ | 31 colores + ban (sin color) + mezclador CMYK |
| Paleta del documento (inferior) | ✅ | colores del doc, añadir relleno de selección |
| Barra de estado | ✅ | herramienta, cursor X/Y, hint contextual, relleno/trazo, zoom |
| Dockers | ⚠️ PARTIAL | Propiedades / Capas / Símbolos / Dockers (tabs); sin acoplamiento/desacoplamiento |
| Tabs de documentos abiertos | ✅ | multi-documento con pestañas estilo Corel |

## C. Document System

| Capacidad | Estado |
|---|---|
| Crear / abrir / guardar / guardar como | ✅ (.logopro nativo + .novapro compat) |
| Cerrar / cerrar todo / renombrar / duplicar doc | ✅ (menú Archivo → Administración) |
| Multi-documento con pestañas | ✅ |
| Recientes con datos reales | ✅ |
| Páginas múltiples + ordenador de páginas | ✅ addPage/removePage/duplicatePage/movePage + drag&drop thumbnails |
| Tamaños de página / orientación / unidades | ✅ presets + transacciones |
| Páginas enfrentadas / maestras | ⚠️ modelo existe (`masterLayers`, checkbox) — comportamiento incompleto |
| Sangrado (bleed) | ✅ campo en Propiedades de documento |
| CMYK/RGB modo documento | ✅ `setColorMode`, mezclador CMYK |
| Autoguardado + recuperación | ✅ projectDb |
| Descartar cambios | ✅ |
| Plantillas de documento | ❌ sin catálogo |

## D. Editing System

| Capacidad | Estado |
|---|---|
| Selección simple / clic = ancestro tope | ✅ (Stage 2C) |
| Multiselección (Shift, marquee) + AABB | ✅ |
| Selección jerárquica Ctrl+clic descendente | ✅ (verificado CDP grupos anidados) |
| Transformaciones: mover/escalar/rotar/sesgar con marco orientado | ✅ (Stage 2B) |
| Pivote arrastrable con snap a 9 anclas + persistencia en sesión | ✅ (Stage 2C) |
| Alinear (8 modos, a página/selección/key object) | ✅ `align()` |
| Distribuir H/V | ✅ `distribute()` |
| Orden (al frente/fondo/subir/bajar) | ✅ |
| Agrupar/desagrupar (anidados reales) | ✅ |
| Duplicar (Ctrl+D) / clonar | ✅ duplicar ✅ / clonado con enlace = símbolos |
| Bloqueo / visibilidad por objeto | ✅ panel + modelo |
| Cortar/copiar/pegar/eliminar | ✅ |
| Undo/Redo transaccional por gesto | ✅ |

## E. Object Management

| Capacidad | Estado |
|---|---|
| Árbol de objetos (panel Capas) | ✅ con eye/lock, selección desde panel |
| Capas (crear/borrar/renombrar/activa) | ✅ |
| Capas maestras | ⚠️ PARTIAL (modelo existe, vista distinguida) |
| Grupos/subgrupos anidados | ✅ |
| Orden de apilamiento | ✅ |
| Edición contextual (indicador padre al editar hijo) | ✅ Stage 2C |
| Símbolos (crear/insertar/editar/detach/listar) | ✅ `listSymbols`, `beginEditSymbol`, `detachSelectedSymbol` |
| Renombrar objetos | ✅ `renameObject` |
| Reordenar en árbol (before/after/inside) | ✅ `reorderNode` |
| Blend modes por nodo | ⚠️ `setNodeBlendMode` existe — profundidad sin verificar |

## F. Drawing Tools (toolbox real)

| Herramienta | Estado | Detalle |
|---|---|---|
| Selección (V) | ✅ | completa |
| Forma/nodos (F10) | ✅ | edición de nodos, handles, marquee de nodos |
| Recortar | ⚠️ PARTIAL | `crop` gesture existe (marquee); adapter `crop()` nyi |
| Cuchillo (K) | ✅ | `knifeDown/knifePreview` implementado |
| Borrador | ⚠️ PARTIAL | `eraserPts/eraserPreview` existe; adapter `eraser()` nyi |
| Eliminar segmento virtual | ❌ VISUAL ONLY | tool + adapter `deleteVirtualSegment()` nyi |
| Zoom (Z) / Mano (H) | ✅ | marquee + navegación |
| Mano alzada (F5) | ✅ | `freehandDown/Drag` |
| Línea 2 puntos | ✅ | |
| Pluma Bézier (B) | ✅ | `penDown/penDrag` con preview |
| Polilínea | ✅ | |
| B-spline | ⚠️ | tool existe; fidelidad matemática no auditada |
| Curva de 3 puntos | ✅ | `threeDown/tp1/tp2` |
| Dibujo inteligente | ⚠️ PARTIAL | tool existe; `smartFill()` nyi en adapter |
| Rectángulo (F6) / redondeado / 3 puntos | ✅ | + `setCornerRadius` |
| Elipse (F7) / Pie / Arco / Cuerda / 3 puntos | ✅ | paramétricas (`param-drag`) |
| Polígono (Y) / Estrella / Espiral / Papel gráfico | ✅ | paramétricas |
| Formas comunes | ✅ | biblioteca + `insertPredefinedShape` |
| Texto (F8) | ✅ | artístico; frame de párrafo (`text-frame` gesture) |
| Cota paralela / H-V | ✅ | `measureDown/Preview` |
| Nota (callout) / Conexión | ✅ | `connectorPreview` |
| Tabla | ⚠️ VISUAL ONLY | tool + `setTableSpec` existen; menú Insertar tabla deshabilitado |
| Transparencia | ✅ | `opacityDrag` |
| Cuentagotas / atributos / Pintar | ⚠️ PARTIAL | tool existe; alcance no auditado |
| Relleno interactivo / Malla | ✅ | `ifillDown/ifillDrag`, mesh fills |

## G. Color & Appearance

| Capacidad | Estado |
|---|---|
| Relleno sólido / ninguno | ✅ |
| Contorno (color/ancho/dash/linecap/linejoin) | ✅ |
| Degradados lineales/radiales con paradas | ✅ editor + gradientes SVG import/export |
| Relleno de malla (mesh) | ✅ editor de rejilla |
| Patrones | ✅ NOVA_PATTERNS + href |
| Transparencia/opacidad | ✅ `setOpacity` + tool interactiva |
| Paleta 31 colores + mezclador CMYK | ✅ |
| Cuentagotas | ⚠️ PARTIAL |
| CMYK↔RGB documento | ✅ |
| Perfiles de color ICC | ❌ NOT IMPLEMENTED |
| Armonías de color | ❌ NOT IMPLEMENTED |
| Convertir contorno en objeto | ✅ `expandStroke` |

## H. Typography

| Capacidad | Estado |
|---|---|
| Texto artístico (clic) | ✅ |
| Texto de párrafo (marco arrastrable) | ✅ `text-frame` |
| Fuentes (Google Fonts + carga dinámica) | ✅ `FONT_OPTIONS`, `ensureFontLoaded` |
| Tamaño/peso/estilo/interletraje/ancla | ✅ |
| Alineación | ✅ textAnchor |
| Texto sobre trayectoria + separar | ✅ `fitTextToPath/detach` |
| Texto en arco (preset) | ✅ `curveTextOnArc` |
| Convertir a curvas (Ctrl+Q) | ✅ `convertTextToOutlines` |
| Buscar y reemplazar texto | ✅ docker funcional |
| Estilos de texto predefinidos | ✅ Título/Subtítulo/Cuerpo/Nota |
| Espaciado de línea/párrafo completo | ⚠️ PARTIAL |
| Fusión de impresión (campos) | ✅ `PrintMergeModal` |

## I. Effects & Advanced Editing

| Capacidad | Estado |
|---|---|
| Booleanas: unión/recorte/intersección/exclusión/división | ✅ Clipper2 |
| Combinar/separar (compound) | ✅ `compoundPath/breakApart` |
| Unir extremos / cerrar trayecto | ✅ |
| PowerClip dentro/extraer | ✅ |
| Sombra paralela / bloque / silueta | ✅ adapter methods |
| Mezcla (blend entre 2 objetos) | ✅ `applyBlend` |
| Extrusión | ⚠️ `applyExtrusion` existe — calidad no auditada |
| Contorno (contour) | ✅ `applyContour` |
| Envolventes (arco/arco inv./doble/inflar/bandera) | ⚠️ implementadas — fidelidad no auditada |
| Distorsiones (torcedura/cremallera/empujar) | ⚠️ implementadas — fidelidad no auditada |
| Lentes (lens en meta) | ⚠️ existe en modelo |
| Quitar efectos | ✅ `clearEffects` |
| No-destructividad | ⚠️ efectos son destructivos (aplican a geometría) — diseño distinto a Corel |

## J. Bitmap & Vectorization

| Capacidad | Estado |
|---|---|
| Importar PNG/JPG/WebP/GIF | ✅ `onAcquire`/import |
| Vectorizar mapa de bits | ⚠️ `AutoTraceModal` existe — resultados no auditados en esta sesión |
| Vectorización monocromo/multicolor/ilustración | ⚠️ sin verificar niveles |
| Recorte de bitmap | ⚠️ crop genérico |
| Mejora de imagen (escala ×4) | ❌ `enhanceSelectedImage` nyi |
| Gestión de bitmaps embebidos | ⚠️ PARTIAL |

## K. Import & Export

| Formato | Estado |
|---|---|
| SVG import (rect/ellipse/circle/path/line/poly/g/text/transforms/gradientes) | ✅ Stage 2B roundtrip |
| SVG export limpio (sin chrome interno) | ✅ `exportClone` |
| .logopro nativo | ✅ |
| .novapro compat | ✅ |
| PNG/JPG export @2x | ✅ raster |
| PDF | ⚠️ `exportPrintPdf` existe (impresión); `exportPDF` nyi — flujo editorial incompleto |
| EPS/CMX | ❌ `exportCMX` nyi |
| Portapapeles SVG / Web Share | ✅ |
| Integridad documental (idempotencia roundtrip) | ✅ testeado |

## L. Production

| Capacidad | Estado |
|---|---|
| Imprimir (diálogo + Ctrl+P) | ✅ `PrintModal` |
| Presentación preliminar | ✅ `printPreview` |
| Fusión de impresión | ✅ |
| CMYK flujo | ✅ modo doc + mezclador |
| Sangrado | ✅ |
| Separación de colores | ❌ NOT IMPLEMENTED |
| Marcas de imprenta/crop marks | ❌ sin verificar en PrintModal |

## M. Productivity

| Capacidad | Estado |
|---|---|
| Atajos de teclado (30+ mapeados reales) | ✅ `KeyboardController` |
| Menús contextuales (clic derecho) | ⚠️ sin verificar cobertura |
| Buscar y reemplazar | ✅ |
| Undo/Redo | ✅ |
| Multi-documento | ✅ |
| Snap (guías/objetos/nodos) | ✅ `snapController` |
| Wireframe | ✅ `toggleWireframe` |
| Espacios de trabajo personalizables | ❌ NOT IMPLEMENTED |
| Personalización de barras | ❌ menú deshabilitado |
| Opciones/preferencias | ❌ menú deshabilitado |
| Automatización/scripting | ❌ NOT IMPLEMENTED |

---

**Resumen cuantitativo (inventariado):** ~190 capacidades listadas → IMPLEMENTED ~120 · PARTIAL ~30 · VISUAL ONLY ~3 · NOT IMPLEMENTED ~12 · NOT VERIFIED ~25. Desglose por categoría en la matriz de paridad.
