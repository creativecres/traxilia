# TRAXELIA — Functional Gap Analysis (Fase A/B síntesis)

Brechas que impiden flujos de trabajo profesionales, ordenadas por impacto.

## Brechas CRÍTICAS (bloquean flujo profesional)

| Gap | Descripción | Impacto |
|---|---|---|
| **G-01 Property bar contextual** | No refleja propiedades del objeto seleccionado al nivel Corel | El usuario no puede editar X/Y/W/H/rotación por objeto de forma visible — depende del docker |
| **G-02 Efectos no destructivos** | Efectos (sombra, envolvente, etc.) aplican a geometría directamente | No se pueden editar/reordenar efectos; Corel los mantiene vivos |
| **G-03 PDF editorial** | `exportPDF` nyi; solo `exportPrintPdf` para impresión | Sin exportación PDF estándar no hay flujo editorial completo |
| **G-04 Vectorización** | `AutoTraceModal` existe; calidad/opciones sin verificar | Flujo bitmap→vector central en logo design sin auditar |

## Brechas ALTAS

| Gap | Descripción |
|---|---|
| G-05 Preferencias/Opciones | No existe sistema de preferencias (menú deshabilitado) |
| G-06 Dockers acoplables | Rail fijo; sin mover/cerrar/apilar |
| G-07 Párrafo tipográfico | Sin interlineado, tabs, sangrías de párrafo completas |
| G-08 Páginas enfrentadas/maestras | Modelo existe; comportamiento incompleto |
| G-09 Autotrace opciones | Monocromo/multicolor/ilustración sin verificar |

## Brechas MEDIAS

| Gap | Descripción |
|---|---|
| G-10 Tabla | tool existe; menú insertar deshabilitado — implementar u ocultar |
| G-11 Recortar/Borrador | gestures existen; adapter nyi — auditar geometría resultante |
| G-12 Espacios de trabajo | sin layouts guardables |
| G-13 Atajos reasignables | mapa fijo |
| G-14 Menú contextual | cobertura clic derecho sin verificar |
| G-15 Separación de colores | no implementada |
| G-16 Plantillas | estructura sin catálogo |
| G-17 Menú "Comprar" | conflicto política limpio — resolver |

## Brechas BAJAS

| Gap | Descripción |
|---|---|
| G-18 vsd | Eliminar segmento virtual (nyi) |
| G-19 splitPath / curvePreview / bendSegment | nyi en adapter |
| G-20 smartFill / enhanceSelectedImage | nyi |
| G-21 EPS/CMX export | nyi |
| G-22 Armonías color / ICC | no implementado |
| G-23 Automatización | no implementada |

## Capacidades distintas por diseño (documentadas, no brechas)

- **Edición de grupo** = Ctrl+clic por nivel (vs doble-clic Corel) — equivalente funcional, interacción distinta.
- **Efectos destructivos** = decisión actual del modelo; migrar a live-fx requiere stack de efectos (ver G-02).
- **Pivote en sesión** = persistencia documental pospuesta por riesgo de migración (spec lista).

## nyi() en NovaAdapter (deuda técnica)

`curvePreview(×2)`, `bendSegment`, `smartFill`, `splitPath`, `knife`, `eraser`, `crop`, `deleteVirtualSegment`, `exportPDF`, `exportCMX`, `enhanceSelectedImage`, `preset fallback` — 14 stubs. La mayoría son API programática legacy; las tools interactivas SÍ funcionan vía ToolManager.
