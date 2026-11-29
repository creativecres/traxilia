# TRAXELIA — Roadmap BEYOND (v2, con Image Intelligence)

"Familiar by design. Beyond by innovation."

Metodología oficial: **BUILD -> INTEGRATE -> COMPLETE -> EVALUATE -> FIX -> EVOLVE**.

Regla de avance: una fase comienza cuando la anterior tiene una base
funcional verificada en runtime, no cuando compila. No detener el trabajo
por riesgos hipotéticos; no ignorar defectos que comprometan documentos
o impidan trabajar.

## Phase 1 — Professional Foundation — FUNCTIONALLY CONSOLIDATED

Core editor, workspace, tools, selection, text, colors, layers, history,
import/export and stability. Boolean semantic validation DONE: Combine
(Ctrl+L) renders the overlap as an even-odd hole in a single object,
undo restores the sources (`combine_renders_the_overlap_as_an_even_odd_hole`).
Full evidence matrix: `PHASE_1_PROFESSIONAL_FOUNDATION_AUDIT.md` §13.

Consolidado: tema unificado light/dark/system con persistencia, texto
funcional en web (fuentes bundled), herramientas base verificadas,
selección/marquee/resize/undo-redo, fill por paleta, panel de capas,
export SVG, integridad de colores del documento entre temas, builds
limpios y editor estable en runtime.



## Phase 2 — Unified Creative Core

Shared vector engine, geometry, resources, components, symbols, color
intelligence, parametric design and Image Intelligence:

- Motor geométrico compartido entre herramientas.
- Operaciones booleanas no destructivas como ciudadanos del documento
  (validación semántica de Combine cerrada: test de render even-odd).
- Componentes y símbolos vinculados.
- Sistema de color compartido (globales, paletas, bibliotecas):
  paletas/bibliotecas y armonías ya integradas; `ReplaceColor` cierra el
  enlace global de los estilos de color (editar un estilo repinta todos
  sus usos: anidados, contornos, stops, mesh, caracteres).
- Historial de operaciones coherente.
- Objetos reutilizables y variantes.
- Diseño paramétrico: parámetros editables (dimensiones, radio,
  repeticiones, proporciones) sin reconstruir geometría — cubierto por
  los kinds paramétricos del documento (Rect, Ellipse, Polygon, Pattern,
  Spiral, Constraints) y, desde esta iteración, por las common shapes
  paramétricas: `shape.parametric` guarda generador+box+valores, la
  sección Parameters del Properties docker edita cada proporción como %
  del box y regenera la curva en un solo undo step (SetShapeKind +
  SetParametric). 15 formas parametrizadas (flechas, chevron, cross,
  ring, trapezoid, parallelogram); el record cae con cualquier otra
  edición del outline, como los puntos de control de una B-spline.
- **Image Intelligence** (ver `IMAGE_INTELLIGENCE_ARCHITECTURE.md` y
  `IMAGE_INTELLIGENCE_ENGINE_EVALUATION.md`): pipeline nativo
  raster -> preparación -> vectorización -> optimización -> documento.

### Iniciativa: TRAXELIA Image Intelligence

Convertir imágenes raster en recursos mejorados y resultados vectoriales
de calidad profesional, editables dentro del documento nativo.

**Motores candidatos (ninguno sustituye al actual antes de comparar):**

| Motor | Rol candidato | Estado |
|---|---|---|
| TraceDraw (existente) | Vectorización/autotrace nativo | integrado; preview Before/After en vivo; job async por el mismo orquestador (stroke_px por item, Group by color honrado) |
| VTracer | Vectorización multicolor | integrado: adapter contract, salida BezPath nativa, job async con cancelación, preview Before/After propio |
| Real-ESRGAN | Restauración/superresolución raster opcional | integrado en desktop: paquete local instalable (sin descargas silenciosas), runner del sidecar ncnn-vulkan verificado en GPU real, `availability()` honesta (Ready solo instalado, Unsupported en wasm/android) |

**Workspace:** el dialogo de vectorización ya expone el flujo explícito
de 3 etapas (Mejorar -> Vectorizar -> Optimizar) como navegación: etapa
Mejorar con motores locales instalables, modelo y botón Improve; etapa
Vectorizar con motor, ajustes, colores y preview Before/After en vivo;
etapa Optimizar que aplica Reduce Nodes sobre el resultado vectorizado
seleccionado (mismo efecto Decimate live que Object > Reduce Nodes).
Progreso con done/total y cancelación compartidos entre etapas;
historial de provenance (motor, preset, parámetros) visible.

**Arquitectura objetivo (desacoplada):**

```
TRAXELIA UI nativa (previews, controles, comparación)
        |
Creative Orchestrator  (pipeline, cancelación, progreso)
        |
Image Preparation Pipeline (normalización, restauración opcional)
        |
Engine Adapters: TraceDraw | VTracer | Real-ESRGAN
        |
TRAXELIA Vector Optimizer (colores, curvas, nodos, transparencia)
        |
Native Document Integration (resultado editable, original intacto)
```

- La UI, controles y experiencia son propios de TRAXELIA; las interfaces
  de los motores nunca aparecen al usuario.
- Los motores se sustituyen sin rediseñar la experiencia.
- No crear aplicaciones independientes ni un segundo modelo de documento.
- No modificar el panel «Generar con IA».

**Experiencia requerida:** comparación original/resultado, restauración
opcional previa, selección de motor y perfil, control de colores,
simplificación de curvas/nodos, preservación de transparencia,
previsualización antes de aplicar, cancelación y progreso, historial,
resultado insertado como contenido editable del documento. El original
permanece intacto y el resultado es descartable.

**Ejecución:**

- BUILD: auditar implementación actual de TraceDraw; revisar modelo de
  documento y representación de imágenes; prototipos aislados de
  VTracer y Real-ESRGAN (sin tocar producción).
- INTEGRATE: contratos de adaptadores, orquestador, pipeline,
  compatibilidad con el documento actual.
- COMPLETE: UI nativa Image Intelligence + preview + aplicación.
- EVALUATE: conjunto común de imágenes; medir fidelidad, nodos, curvas,
  regiones, editabilidad, tiempo y memoria por motor.
- FIX: corregir defectos demostrados y rendimiento.
- EVOLVE: seleccionar motores/perfiles según resultados; incorporar lo
  aprobado al roadmap.

**Requisitos offline y distribución:**

- Procesamiento esencial local; sin APIs remotas ni conexión permanente.
- Instalación/gestión local de motores y modelos; informar tamaño de
  descargas; no descargas silenciosas; fallback CPU cuando aplique.
- Nada de inferencia pesada en el hilo del renderer.
- Cancelación, límites de memoria, manejo de errores.
- Verificar licencias de código, dependencias y pesos antes de distribuir.

## Phase 3 — Intelligent Design & Production

- Design DNA: sistema de reglas de diseño reutilizables (paletas de
  marca, colores globales, tipografías, espaciados, componentes,
  variantes).
- Smart Geometry: simetría, alineación inteligente, tangencias,
  restricciones, relaciones entre objetos.
- Color Intelligence: RGB/CMYK/Lab, colores globales, perfiles ICC,
  preparación de impresión.
- Context Engine: capa contextual (documento, selección, propiedades,
  operación actual) para asistencia pertinente. NO es un chatbot ni
  duplica «Generar con IA».
- Preflight y preparación para producción (sangrías, contornos de corte,
  grosor mínimo, detección de trazados abiertos/duplicados), optimización
  de diseño.

## Phase 4 — Creative Ecosystem

Auditada contra `features.md` (189 items "works"):

- Interoperabilidad de formatos y herramientas CreativeCR: cubierta por
  el soporte de formatos existente (.cdr .ai .eps .psd .pdf .emf .wmf
  .plt .hpgl .dxf .svg + raster, export SVG/PDF/PNG/JPG/TIFF/.tdraw).
  Interop específica CreativeCR requiere spec de las otras herramientas.
- Bibliotecas compartidas: cubierta — Shelf (objetos/colores entre
  dibujos, persistente, con biblioteca de símbolos), palette libraries
  (.tdpal/.xml/.gpl/.ase/.aco/.json), font library folders. Abierto:
  bibliotecas online hospedadas (feed JSON descargable) si se quiere
  catálogo compartido entre usuarios.
- Workspaces adaptables por actividad: cubierto — Standard, Minimal,
  Compact, Drawing, Publishing, Touch (1.4x, gestos) + import/export
  .tdws + layout de barras/dockers persistente.
- Sincronización/colaboración cuando corresponda: abierto por diseño —
  el roadmap lo pospone explícitamente; requiere spec (compartir
  documentos, shelf o workspaces entre instancias).

## Reglas de alcance y gobierno

- No detener Phase 1B por riesgos hipotéticos.
- No introducir un segundo motor de documentos.
- No reemplazar TraceDraw sin evidencia comparativa.
- No modificar el panel «Generar con IA».
- No convertir motores externos en aplicaciones visibles.
- No realizar rebuilds generales sin necesidad demostrada.
- Resolver BLOCKER/CRITICAL que comprometan datos o impidan trabajar.
- Registrar defectos no bloqueantes para evaluación integral.
- No confundir build exitoso con funcionalidad terminada.
- No avanzar de fase únicamente porque compila.
