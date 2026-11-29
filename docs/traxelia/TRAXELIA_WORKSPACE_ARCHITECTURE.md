# TRAXELIA — Workspace Architecture (Fase C)

Arquitectura visual objetivo. Estado actual → objetivo. Sin menús vacíos ni opciones falsas.

## 5.1 Main Menu — organización actual vs objetivo

| Menú | Estado actual | Objetivo |
|---|---|---|
| Archivo | ✅ completo (nuevo/abrir/recientes/admin/guardar/exportar/imprimir/salir) | Mantener; "Nuevo con plantilla" apunta a Start Center honesto |
| Edición | ✅ undo/redo/cortar/copiar/pegar/duplicar/eliminar/seleccionar todo | + Pegar especial, buscar/reemplazar aquí también |
| Ver | ✅ zoom/fit/sorter/wireframe/encajar | + Cuadrícula, reglas on/off, guías on/off |
| Diseño | ✅ tamaños/color/orientación | + Opciones de documento, sangrado |
| Objeto | ✅ agrupar/booleanas/curvas/powerclip/orden | + Transformar (submenú posición/rotar/escalar/espejo) |
| Efectos | ✅ sombras/mezcla/extrusión/contorno/envolvente/distorsión | Mantener; marcar los que son destructivos vs live |
| Mapas de bits | ⚠️ solo Vectorizar | + Convertir a bitmap, ajustes, modo |
| Texto | ✅ trayectoria/curvas/herramienta | + Propiedades de párrafo, estadísticas |
| Tabla | ⚠️ "Insertar tabla" deshabilitado | Implementar u ocultar el menú completo |
| Herramientas | ⚠️ Personalizar/Opciones deshabilitados | Implementar Opciones (preferencias reales) |
| Ventana | ⚠️ solo Propiedades toggle | + lista de dockers, nuevo/dísponer |
| Ayuda | ✅ Créditos | + Atajos, acerca de |
| **Comprar** | ⚠️ existe — política de producto limpio | **Eliminar o convertir en informativo** (ver Clean Product Policy) |

## 5.2 Property Bar — actual vs objetivo

**Actual:** franja contextual mínima (fuente/tamaño para texto, tamaño página/unidades, doc name, snap). No cambia estructuralmente por tipo de objeto.

**Objetivo (contextual real):**

| Contexto | Contenido |
|---|---|
| Selección + 1 objeto | X/Y, W/H, escala %, rotación, espejo H/V, pivote visible |
| Selección + N objetos | Bbox conjunto, alinear, distribuir, agrupar |
| Rectángulo | esquinas (radio por esquina), proporciones |
| Elipse | ángulo inicio/fin, pie/arco/cuerda toggle |
| Curva/nodos | # nodos, tipo nodo, suavizar, cerrar, unir |
| Texto | fuente, tamaño, peso, estilo, interletraje, ancla |
| Grupo | tipo "Grupo", n hijos, entrar/salir edición |
| Sin selección | tamaño página, unidades, orientación, sangrado |

**Prioridad: ALTA** — es la diferencia más visible frente a CorelDRAW.

## 5.3 Toolbox — actual (correcto)

13 grupos con flyouts, 35+ variantes, TIcon propio, atajos. **Mantener.** Mejora menor: indicador visual de flyout ya existe; revisar orden vs Corel (Selección, Forma, Recortar, Zoom, Mano alzada, …) — ya coincide razonablemente.

## 5.4 Dockers — actual vs objetivo

**Actual:** rail derecho fijo con Propiedades / Capas / Símbolos / Dockers + Buscar y reemplazar flotante.

**Objetivo:**

| Docker | Estado |
|---|---|
| Propiedades | ✅ existe (editor relleno/contorno/texto/transform) |
| Capas/Objetos | ✅ existe |
| Símbolos | ✅ existe |
| Buscar/Reemplazar | ✅ existe (flotante) |
| Alinear/Distribuir | ❌ crear docker dedicado |
| Transformar | ❌ crear docker (posición/rotar/escalar/espejo numérico) |
| Color/Mezclador | ⚠️ popover CMYK; ampliar a docker |
| Efectos | ❌ docker con stack de efectos |
| Acoplamiento | ❌ paneles no movibles aún |

## 5.5 Canvas — actual (sólido)

✅ Página blanca + sangrado + workarea, reglas, guías arrastrables, zoom/marquee, marco orientado, manijas, pivote, indicador de alineación/snap, scrollbars propios, contorno padre en edición de grupo. **Mantener.**

## Decisiones de arquitectura

1. **Property bar contextual** = siguiente pieza de mayor impacto (PAR-003).
2. **Dockers acoplables** = rediseño del rail; posponer tras property bar.
3. **Menú Comprar** = conflicto con política de producto limpio; resolver (eliminar o "Acerca de/licencias" informativo).
4. **Tabla/Personalizar/Opciones deshabilitados** = o se implementan o se ocultan (no dejar items muertos visibles).
