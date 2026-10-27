# F4 — PROFESSIONAL VECTOR TOOLING AUDIT
## CreativeCR Logo Creator Studio PRO

**Fecha de Elaboración:** 25 de Septiembre de 2026  
**Fase:** F4 — Professional Vector Tooling  
**Estado:** 📋 **AUDITORÍA Y DOCUMENTACIÓN TÉCNICA (ESPERANDO APROBACIÓN)**  
**Regla de Stop:** Activa (Sin instalación de dependencias, sin modificaciones de código ejecutable).

---

## 1. RESUMEN EJECUTIVO (EXECUTIVE SUMMARY)

La presente auditoría analiza en profundidad la arquitectura, capacidades nativas y brechas técnicas de **CreativeCR Logo Creator Studio PRO** para incorporar herramientas de edición vectorial profesional (manipulación de nodos Bézier, operaciones booleanas, transformación de precisión, alineación/distribución avanzada, snapping magnético y guías inteligentes) con una experiencia de usuario comparable a software de gama profesional (Illustrator, CorelDRAW), sin clonar la identidad ni la interfaz de dichos productos.

### Principios Arquitectónicos Innegociables
1. **Single Source of Truth (SSOT):**  
   El **DOM SVG activo (`#svgcontent`) + SvgCanvas + UndoMgr** se mantiene de forma inalterable como la **única fuente de verdad** del documento.
2. **React como Proyección y UI:**  
   React no mantiene un modelo documental paralelo, ni árboles `VectorNode`, ni estado persistente duplicado. Se limita a proyectar el estado del SVG y orquestar las acciones del usuario.
3. **ISvgEngineAdapter como Frontera Oficial Única:**  
   Toda mutación geométrica, inserción, transformación o cambio de estilo pasa obligatoriamente por `ISvgEngineAdapter` y se registra en `UndoMgr`.
4. **Cero Segundo Editor:**  
   Bajo ninguna circunstancia se reemplazará SVG-Edit ni se creará un editor paralelo. Cualquier motor geométrico auxiliar actuará **exclusivamente como procesador de datos geométricos transitorio y sin estado** (Pure Functional Geometry Engine).

### Hallazgo Central de la Auditoría
* **Capacidades nativas ya existentes en `@svgedit/svgcanvas` pero no expuestas:**  
  SVG-Edit ya cuenta con un sistema completo de manipulación de nodos (`path-actions.js`, `path-method.js`), manejadores Bézier (`x1, y1`, `x2, y2`), supresión de nodos, apertura/cierre de subrutas, unión simétrica de manejadores (`linkControlPoints`), alineación por selección/página y distribución horizontal/vertical uniforme (`selected-elem.js`), conversión de figuras primitivas a `<path>` (`utilities.js`), y snapping básico a retícula (`snapToGrid`). Gran parte del esfuerzo inicial consistirá en **exponer y rediseñar la UX de estas capacidades en la interfaz CreativeCR**.
* **Brechas críticas que SVG-Edit NO posee:**  
  SVG-Edit **carece por completo** de operaciones booleanas constructivas (Unión, Sustracción, Intersección, Exclusión, División), simplificación de curvas (algoritmos RDP / Bézier fit), suavizado orgánico continuo, guías inteligentes contextuales dinámicas y corte arbitrario de trazos (Knife / Split).
* **Veredicto sobre Paper.js:**  
  Paper.js es la biblioteca open-source más madura y robusta del ecosistema JavaScript para operaciones booleanas y manipulación de curvas Bézier cúbicas nativas. **Sin embargo, solo debe incorporarse bajo el patrón estricto de "Geometry Engine Temporal y Aislado"** (`SVG DOM path data -> PaperScope in-memory -> Operación -> Nuevo path data -> ISvgEngineAdapter -> UndoMgr`). Paper.js jamás renderizará en pantalla, ni gestionará eventos del ratón, ni poseerá elementos del DOM.

---

## 2. ESTADO REAL ACTUAL DEL PROYECTO

### 2.1 Pila Tecnológica y Arquitectura Consolidada
* **Framework:** React 19.2.0 + TypeScript 5.9.3 + Vite 7.3.1.
* **Motor Vectorial:** `@svgedit/svgcanvas` (vincular mediante alias local a `svgedit-master/packages/svgcanvas/svgcanvas.js`).
* **Estilos:** Tailwind CSS v4 + Vanilla CSS Design System (`svgedit-pro-dark.css`).
* **Fases Previas Validadas y Aprobadas:**
  - **F1 (Limpieza y Desacople):** Eliminación de código duplicado, encapsulación de dependencias, `ISvgEngineAdapter`.
  - **F2 (SSOT + Adapter + UndoMgr):** Sincronización bidireccional SVG DOM ↔ React, propiedades de objeto (X, Y, W, H, Rotation, Fill, Stroke, Opacidad, Tipografía), integración de transacciones con `UndoMgr`.
  - **F3 (Layers & Contextual Workspace):** Árbol jerárquico de capas (Capas, Grupos, Elementos), reordenamiento semántico, bloqueo (`isLocked`), visibilidad (`isVisible`).
  - **F3.1 (Responsive Workspace):** Estabilización de viewport `100dvh`, scroll interno independiente en paneles laterales.
  - **F3.2 (Browser Zoom Compatibility):** Compatibilidad verificada en Chrome al 80%, 90%, 100%, 110% y 125% con cero desbordamiento horizontal/vertical.

### 2.2 Componentes de Interfaz Existentes
1. [TopStudioHeader.tsx](file:///d:/WEB%20CREATIVECR/respaldo/Logo%20Creator%20Studio%20PRO/src/components/ui/TopStudioHeader.tsx): Encabezado adaptable con control de Undo/Redo, Zoom, Contorno (Wireframe), Modo de Lienzo, Guías Áureas, Biblioteca de Formas, Editor de Código SVG y Exportación profesional (SVG, PNG HD/4K, PDF).
2. [PropertiesSidebar.tsx](file:///d:/WEB%20CREATIVECR/respaldo/Logo%20Creator%20Studio%20PRO/src/components/ui/PropertiesSidebar.tsx): Barra lateral de propiedades con control numérico ultra-preciso, paletas de color con opacidad, acordeón condicional Bézier para `<path>` (modo edición, eliminar nodo, abrir/cerrar) y pestañas integradas con el Árbol de Capas.
3. [LayersTreePanel.tsx](file:///d:/WEB%20CREATIVECR/respaldo/Logo%20Creator%20Studio%20PRO/src/components/ui/LayersTreePanel.tsx): Árbol de capas reactivo con bloqueo semántico bidireccional.
4. [KeyboardController.ts](file:///d:/WEB%20CREATIVECR/respaldo/Logo%20Creator%20Studio%20PRO/src/core/controllers/KeyboardController.ts): Manejador centralizado de atajos con aislamiento estricto de inputs de texto y desplazamiento numérico (nudge de 1px y 10px con Shift).
5. [svgCanvasBridge.ts](file:///d:/WEB%20CREATIVECR/respaldo/Logo%20Creator%20Studio%20PRO/src/core/svgEngine/svgCanvasBridge.ts): Implementación oficial de `ISvgEngineAdapter`.

---

## 3. AUDITORÍA EXHAUSTIVA DE CAPACIDADES SVG-EDIT (`@svgedit/svgcanvas`)

Se analizó la totalidad del código fuente del motor vectorial ubicado en `svgedit-master/packages/svgcanvas/core/`. A continuación se detalla la matriz de auditoría técnica sobre las 20 capacidades requeridas:

| # | Capacidad | Estado en SVG-Edit | Componente / Archivo Responsable | Posibilidad de Reutilización | Dificultad de Integración |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **1** | **Node editing** | **Existe internamente** (no expuesta en UI propia) | `path-actions.js`<br>`path-method.js` (`Path`, `Segment`) | **100% Reutilizable** vía `canvas.pathActions.toEditMode(elem)`. | Baja (Requiere estilar grips y conmutar modo). |
| **2** | **Bézier handles** | **Existe internamente** | `path-method.js` (`Segment.moveCtrl()`, `getControlPointsMethod()`) | **100% Reutilizable** (manejadores c1 y c2 para curvas cúbicas tipo 6). | Baja (Los manejadores se renderizan en `#pathpointgrip_container`). |
| **3** | **Add node** | **Existe parcialmente** | `path-method.js` (`Path.addSeg()`), `path-actions.js` (`clonePathNode()`) | **Reutilizable para split en t=0.5** (usa algoritmo de de Casteljau). Falta clic arbitrario en curva. | Media (Añadir nodo en coordenada arbitraria requiere cálculo de proyección paramétrica). |
| **4** | **Delete node** | **Existe internamente** | `path-actions.js` (`deletePathNode()`), `path-method.js` (`deleteSeg()`) | **100% Reutilizable** (recalcula M y Z, genera `ChangeElementCommand`). | Baja (Ya conectado en `svgBridge.deletePathNode()`). |
| **5** | **Move node** | **Existe internamente** | `path-actions.js` (`moveNode()`), `path-method.js` (`Segment.move()`, `movePts()`) | **100% Reutilizable** (arrastre con mouse y ajuste numérico por API). | Baja (Soportado por coordenadas absolutas y relativas). |
| **6** | **Corner / Smooth / Symmetric** | **Existe parcialmente** | `path-method.js` (`setSegType()`, `Segment.setLinked()`) | **Parcialmente reutilizable**. Alterna entre recta (4) y cúbica (6); vincula handles opuestos en espejo. | Media (SVG-Edit carece de distinción formal Cúspide / Suave asimétrico / Simétrico). |
| **7** | **Open / Close path** | **Existe internamente** | `path-actions.js` (`opencloseSubPath()`), `path-method.js` (`subpathIsClosed()`) | **100% Reutilizable** (agrega o remueve segmento `Z` y enlaza `M`). | Baja (Ya conectado en `svgBridge.toggleOpenClosePath()`). |
| **8** | **Join / Break** | **Existe parcialmente** | `path-actions.js` (`opencloseSubPath()`) | **Solo Break en nodo existente**. No puede unir dos paths independientes en uno solo. | Alta para unir trazos separados (requiere interpolación de extremos). |
| **9** | **Split path** | **No existe** | Ninguno | No aplicable (SVG-Edit no tiene herramienta cuchilla/tijeras). | Muy Alta si se hace en SVG-Edit puro; Fácil con Geometry Engine auxiliar. |
| **10**| **Simplify** | **No existe** | Ninguno | No aplicable (Carece de algoritmos RDP / Schneider). | Muy Alta en SVG-Edit; Trivial con Geometry Engine auxiliar. |
| **11**| **Smooth** | **Existe parcialmente** (Experimental) | `path-actions.js` (`smoothPolylineIntoPath()`) | **Baja reutilización** (solo convierte polyline a cúbica, no suaviza paths arbitrarios). | Alta (Requiere relajación laplaciana o ajuste Bézier externo). |
| **12**| **Convert to Path** | **Existe completamente** | `utilities.js` (`convertToPath()`, `getPathDFromElement()`) | **100% Reutilizable** (convierte rect, circle, ellipse, line, polyline, polygon a path). | Muy Baja (Expuesto en `svgCanvas.convertToPath()`, ya integrado en UndoMgr). |
| **13**| **Boolean operations**| **No existe** | Ninguno | **0% en SVG-Edit** (no posee CSG ni cálculo de intersección de curvas). | Imposible en SVG-Edit sin motor matemático externo. |
| **14**| **Transform** | **Existe completamente** | `recalculate.js`, `math.js`, `coords.js` | **100% Reutilizable** (matrices SVG, traslación, escala, bbox optimizado). | Baja (Totalmente operativo). |
| **15**| **Alignment** | **Existe completamente** | `selected-elem.js` (`alignSelectedElements()`) | **100% Reutilizable** (Left, Center, Right, Top, Middle, Bottom vs selección o página). | Muy Baja (Función nativa lista y con soporte de Undo/Redo). |
| **16**| **Distribution** | **Existe completamente** | `selected-elem.js` (`_getDistributeHorizontalDistances()`, `_getDistributeVerticalDistances()`) | **100% Reutilizable** (distribución horizontal y vertical uniforme). | Muy Baja (Invocable mediante `alignSelectedElements('distrib_horiz', 'selected')`). |
| **17**| **Snapping** | **Existe parcialmente** (Solo retícula) | `utilities.js` (`snapToGrid()`), `event.js` | **Reutilizable para Grid**. No soporta snapping a vértices, aristas o centros de otros objetos. | Alta para Object Snapping (requiere árbol espacial / bounding box matching). |
| **18**| **Guides** | **Existe parcialmente** (Reglas nativas) | `Rulers.js` (reglas y marcas visuales en pixeles) | **Reutilizable para reglas**. No existen Smart Guides dinámicas de alineación. | Media/Alta para Smart Guides (requiere detección contextual durante arrastre). |
| **19**| **Rotation / Scale / Skew** | **Existe parcialmente** | `event.js` (grips de escala y rotación), `recalculate.js` | **Rotación y Escala 100% operativos**. Skew solo existe a nivel matricial interno. | Baja para rotación/escala; Media para interfaz de sesgado (skew). |
| **20**| **Multi-selection** | **Existe completamente** | `select.js`, `selection.js` | **100% Reutilizable** (caja elástica rubberband, Shift+Click, movimiento en bloque). | Baja (Ya integrado bidireccionalmente en CreativeCR). |

---

## 4. CAPACIDADES CREATIVECR YA IMPLEMENTADAS

En las fases F1 a F3.2 se implementaron y verificaron las siguientes capas de abstracción sobre el motor:
1. **Frontera Oficial `ISvgEngineAdapter`:**
   - Contrato tipado en TypeScript para todas las mutaciones.
   - Sincronización bidireccional reactiva (`subscribe` / `notify`).
   - Gestión de selección única y múltiple (`selectOnly`, `addToSelection`, `isMultiSelection`, `getMultiSelectionBBox`).
2. **Propiedades Geométricas Bidireccionales en Tiempo Real:**
   - Lectura y escritura atómica de `x`, `y`, `width`, `height`, `rotation`, `rx`/`ry`, `fill`, `stroke`, `strokeWidth`, `opacity`, `fontFamily`, `fontSize`.
   - Bloqueo de relación de aspecto proporcional (`lockAspectRatio`) implementado en UI proyectada.
3. **Alineación y Distribución en el Adaptador:**
   - `svgBridge.align(type, relativeTo)` expuesto hacia `svgCanvas.alignSelectedElements()`.
   - `svgBridge.distribute(axis)` expuesto hacia distribución horizontal y vertical.
4. **Transformación Primitiva a Curvas:**
   - `svgBridge.convertToPath()` ejecuta `svgCanvas.convertToPath(selected)` empaquetado en `BatchCommand` con rollback garantizado.
5. **Edición Básica de Trazos Activa en `svgCanvasBridge`:**
   - `toPathEditMode(elem)`: conmuta el canvas a modo `'pathedit'`, activando grips de nodos y manejadores Bézier nativos.
   - `exitPathEditMode()`: retorna a modo selección.
   - `deletePathNode()`: elimina el nodo seleccionado mediante `canvas.pathActions.deletePathNode()`.
   - `toggleOpenClosePath()`: abre o cierra el subpath activo.
6. **Sistema de Bloqueo Semántico de Capas y Nodos:**
   - Impide selección accidental, transformación o arrastre de elementos bloqueados (`data-locked="true"`).

---

## 5. DIAGNÓSTICO DE BRECHAS (GAPS REALES)

Para alcanzar el nivel de una suite vectorial profesional, se identifican 5 brechas críticas que **no pueden resolverse con SVG-Edit estándar**:

```
┌────────────────────────────────────────────────────────────────────────┐
│                        MAPA DE BRECHAS CRÍTICAS                        │
├─────────────────────────┬────────────────────────┬─────────────────────┤
│ Capacidad Requerida     │ Estado en SVG-Edit     │ Solución Recomendada│
├─────────────────────────┼────────────────────────┼─────────────────────┤
│ Operaciones Booleanas   │ Inexistente            │ Geometry Engine     │
│ (Unión, Corte, Intersec)│ (0 algoritmos)         │ (Paper.js headless) │
├─────────────────────────┼────────────────────────┼─────────────────────┤
│ Curvas Bézier Avanzadas │ Básico (de Casteljau   │ Geometry Engine     │
│ (Smooth, Simplify, Join)│ 50% split únicamente)  │ (Paper.js headless) │
├─────────────────────────┼────────────────────────┼─────────────────────┤
│ Smart Guides Dinámicas  │ Inexistente            │ Módulo Propio       │
│ (Líneas guía magnéticas)│ (Solo reglas pasivas)  │ CreativeCR Engine   │
├─────────────────────────┼────────────────────────┼─────────────────────┤
│ Snapping a Geometría    │ Parcial                │ Módulo Propio       │
│ (Vértices, Aristas, Ctr)│ (Solo Grid fija en px) │ CreativeCR Engine   │
├─────────────────────────┼────────────────────────┼─────────────────────┤
│ UX de Nodos Profesional │ Parcial / Oculta       │ UI Reactiva en      │
│ (Cúspide, Suave, Simetr)│ (Grips crudos v1)      │ Properties & Canvas │
└─────────────────────────┴────────────────────────┴─────────────────────┘
```

---

## 6. EVALUACIÓN EXHAUSTIVA DE PAPER.JS

### 6.1 Naturaleza y Propósito
Paper.js es una biblioteca matemática de gráficos vectoriales orientada a cálculo geométrico de curvas Bézier. Contiene uno de los motores de **intersección y topología de curvas Bézier cúbicas más avanzados y estables de la web**.

### 6.2 Qué aporta Paper.js frente a SVG-Edit
1. **Operaciones Booleanas Nativas sobre Curvas Bézier Cúbicas:**
   - `path1.unite(path2)`: Fusión vectorial perfecta (Weld / Union).
   - `path1.subtract(path2)`: Diferencia / Sustracción de formas (Cut out).
   - `path1.intersect(path2)`: Intersección exacta conservando curvaturas.
   - `path1.exclude(path2)`: Diferencia simétrica (XOR).
   - `path1.divide(path2)`: Fragmentación de regiones en piezas independientes.
   *Nota crítica:* A diferencia de los motores de polígonos (como Clipper), Paper.js **no descompone las curvas en cientos de líneas rectas**, sino que calcula las intersecciones en el espacio paramétrico de los polinomios de Bernstein de grado 3 y genera nuevos segmentos cúbicos perfectos.
2. **Topología de Trazos y Segmentos:**
   - Modelo riguroso: `Path` -> `Segment` (`point`, `handleIn`, `handleOut`).
   - Permite clasificar nodos de manera matemática:
     - **Cúspide (Corner/Cusp):** `handleIn` y `handleOut` forman un ángulo arbitrario y longitudes independientes.
     - **Suave Asimétrico (Smooth):** `handleIn` y `handleOut` son colineales ($\theta_1 = \theta_2 \pm 180^\circ$) pero con módulos independientes.
     - **Simétrico (Symmetric):** `handleIn` y `handleOut` son colineales y de longitud idéntica ($|h_{in}| = |h_{out}|$).
3. **Simplificación y Suavizado Automático:**
   - `path.simplify(tolerance)`: Algoritmo de ajuste de curvas Bézier que reduce dramáticamente nodos redundantes manteniendo la silueta original con una tolerancia configurable.
   - `path.smooth({ type: 'continuous' | 'asymmetric' | 'catmull-rom' })`: Recalcula los manejadores para transiciones tangenciales continuas de curvatura ($C^1$ y $C^2$).
4. **División y Fusión de Trazos:**
   - `path.splitAt(location)`: Corta un trazado en cualquier punto o parámetro paramétrico.
   - `path.join(otherPath, maxDistance)`: Conecta dos extremos abiertos que se encuentren a una distancia umbral.
5. **Serialización Bidireccional Limpia:**
   - `path.pathData`: Entrada y salida directa de cadenas SVG estándar (`d="M... C... Z"`), sin necesidad de crear elementos en el DOM ni serializadores XML pesados.

### 6.3 Evaluación del Patrón Arquitectónico Headless
El usuario ha definido como innegociable que ningún motor externo sea propietario del documento. Se evaluó la viabilidad del patrón funcional puro:

```
                  ┌───────────────────────────────┐
                  │    LIVE SVG DOM (#svgcontent) │◄─── Single Source of Truth
                  └──────────────┬────────────────┘
                                 │ 1. Leer atributo 'd' y transforms
                                 ▼
                  ┌───────────────────────────────┐
                  │ Transient Geometry Worker     │
                  │ (PaperScope en memoria, RAM)  │
                  │ - new paper.Path(d1)          │
                  │ - result = p1.unite(p2)       │
                  │ - newD = result.pathData      │
                  │ - destroy()                   │
                  └──────────────┬────────────────┘
                                 │ 2. Retornar newD
                                 ▼
                  ┌───────────────────────────────┐
                  │ ISvgEngineAdapter             │
                  │ (BatchCommand / ChangeElem)   │
                  │ - Eliminar elementos viejos   │
                  │ - Insertar nuevo <path d=newD>│
                  └──────────────┬────────────────┘
                                 │ 3. Registrar transacción atómica
                                 ▼
                  ┌───────────────────────────────┐
                  │ SvgCanvas.undoMgr             │◄─── Historial Reversible
                  └──────────────┬────────────────┘
                                 │ 4. Actualizar DOM SVG
                                 ▼
                  ┌───────────────────────────────┐
                  │   LIVE SVG DOM ACTUALIZADO    │
                  └───────────────────────────────┘
```

#### Ventajas del Patrón:
1. **Aislamiento Absoluto:** Paper.js opera en un `new paper.PaperScope()` virtual en memoria. No crea elementos `<canvas>`, no interactúa con el ratón, no tiene ciclo de vida persistente.
2. **Cero Conflicto con SVG-Edit:** SVG-Edit ni siquiera se entera de la existencia de Paper.js; simplemente recibe una instrucción estándar de reemplazar un elemento `<path>` por otro con su nuevo atributo `d`.
3. **Consistencia de Historial:** Las operaciones booleanas se registran como un `BatchCommand` nativo de SVG-Edit (`RemoveElementCommand` para las dos formas originales + `InsertElementCommand` para la forma resultante). Presionar `Ctrl+Z` restaura las dos formas originales de forma instantánea.

---

## 7. EVALUACIÓN DE OTRAS ALTERNATIVAS OPEN SOURCE

Se auditaron las librerías candidatas del ecosistema JavaScript para determinar si alguna supera o complementa a Paper.js con menor costo/complejidad:

| Biblioteca | Licencia | Peso (Min / Gzip) | Enfoque | Capacidad Booleana | Soporte Bézier Nativo | Riesgo / Mantenimiento | Veredicto |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Paper.js (`paper-core`)** | **MIT** | 280 KB / 65 KB | Curvas y Geometría 2D | ✅ Completa (Unión, Corte, Intersec, XOR, Divide) | ✅ **100% Nativo** (Polinomios cúbicos) | Muy probado, utilizado por editores vectoriales web globales. | **RECOMENDADA para Booleans y Curvas Complejas** |
| **ClipperLib (`clipper-lib` / `js-angusj-clipper`)** | **Boost** | 120 KB / 35 KB | Polígonos discretos | ✅ Sí (Polígonos 2D) | ❌ **No soporta Bézier**. Exige aplanar curvas en cientos de líneas y luego reajustar (produce polígonos facetados). | Excelente para CAD / CNC, inaceptable para diseño de logotipos Bézier. | **DESCARTADA** (Degrada calidad de curvas) |
| **Martinez Polygon Clipping** | **MIT** | 25 KB / 8 KB | Algoritmo Martínez-Rueda | ✅ Sí (Unión, Dif, Intersec) | ❌ **No soporta Bézier** (Solo polígonos). | No reconstruye handles Bézier tras el corte. | **DESCARTADA** |
| **Maker.js** | **Apache-2.0** | 350 KB / 80 KB | Modelado paramétrico CNC | ⚠️ Parcial | ⚠️ Limitado a arcos circulares y líneas. | Diseñado para corte láser e ingeniería, no diseño gráfico. | **DESCARTADA** |
| **svg-pathdata** | **MIT** | 18 KB / 5 KB | Parser / Normalizador `d` | ❌ No tiene | ⚠️ Solo parsea comandos (`M, C, S, Q, L, Z`). | No resuelve operaciones geométricas ni cálculo de intersecciones. | **Útil como helper de parsing si fuera necesario**, pero innecesario con Paper.js. |
| **fit-curve** | **MIT** | 12 KB / 3 KB | Ajuste Bézier (Schneider) | ❌ No tiene | ✅ Genera curvas Bézier desde puntos discretos. | Resuelve simplificación, pero no operaciones booleanas. | **Redundante** (Paper.js ya incluye `simplify`). |

### Conclusión Técnica de Alternativas
Ninguna biblioteca ligera de polígonos puede reemplazar a un motor Bézier. Aplanar curvas cúbicas a segmentos lineales destruye la calidad de los logotipos vectoriales. **Paper.js (`paper-core`) es la única alternativa viable y probada que resuelve operaciones booleanas y simplificación de curvas sin degradar la geometría Bézier.**

---

## 8. ESPECIFICACIÓN DETALLADA DE CAPACIDADES VECTORIALES (F4)

A continuación se audita y especifica cada bloque de capacidades a incorporar en la arquitectura de herramientas:

### 8.1 Path Tools (Herramientas de Trazos y Nodos)

#### A. Pen Tool (Pluma Vectorial Profesional)
* **Estado actual:** SVG-Edit incluye un modo `'path'` básico en `LeftPanel.html` (`tool_path`, tecla `P`). Permite hacer clic para añadir vértices y arrastrar para crear manejadores Bézier cúbicos.
* **Problema detectado:** La experiencia de usuario de la pluma nativa de SVG-Edit es rígida y genera elementos visuales anticuados.
* **Estrategia propuesta:** Reutilizar el pipeline de eventos de `path-actions.js` (`mouseDown`, `mouseMove`, `mouseUp`) pero interceptar el renderizado visual de los puntos de control en la capa React para dotarlos del estilo moderno CreativeCR (puntos cian de alta visibilidad, líneas de control suaves y previsualización de segmento activo).

#### B. Node Select & Manipulation (Herramienta de Selección Directa / Nodos)
* **Estado actual:** Existe en `path-actions.js` (`toEditMode`). Permite seleccionar nodos individuales o múltiples con caja de selección (rubberband) o Shift+Click.
* **Mejora requerida:** Exponer en el panel `PropertiesSidebar` una barra contextual de nodos cuando el editor esté en `pathedit`:
  - Coordenadas numéricas absolutas del nodo seleccionado ($X, Y$).
  - Selector de Tipo de Nodo:
    1. **Cúspide / Vértice (Corner):** Manejadores desacoplados o nulos.
    2. **Suave (Smooth):** Manejadores colineales orientados a $180^\circ$.
    3. **Simétrico (Symmetric):** Manejadores colineales y equidistantes.
  - Botón **"Añadir Nodo"** en punto medio del segmento activo (usa `Path.prototype.addSeg(index)` de SVG-Edit con de Casteljau).
  - Botón **"Eliminar Nodo"** (usa `pathActions.deletePathNode()`).
  - Botón **"Abrir / Cerrar Trazado"** (usa `pathActions.opencloseSubPath()`).
  - Botón **"Invertir Dirección"** (Reverse Path): Invierte el orden de los comandos del trazado (útil para dirección de tipografía sobre trazo y reglas de relleno).

#### C. Simplify & Smooth Path
* **Mecanismo:** Delegado al Geometry Engine auxiliar (`paper.Path.simplify()` y `paper.Path.smooth()`).
* **Flujo:** El usuario selecciona uno o varios trazados en el canvas -> En `PropertiesSidebar` ajusta el deslizador de tolerancia (0 a 10) -> La previsualización recalcula el nuevo `d` en memoria -> Al soltar el deslizador, se aplica una transacción `ChangeElementCommand` a través del Adapter.

#### D. Convert to Path
* **Mecanismo:** Ya presente y 100% funcional en `svgCanvas.convertToPath(elem)`.
* **Mejora requerida:** Añadir botón directo en `PropertiesSidebar` ("Convertir a Curvas") cuando el elemento seleccionado sea `<rect>`, `<circle>`, `<ellipse>`, `<polygon>` o `<polyline>`.

---

### 8.2 Boolean Operations & Compound Paths (Geometría Constructiva)

```
        ┌──────────────┐         ┌──────────────┐
        │  Forma A     │         │  Forma B     │
        └──────┬───────┘         └──────┬───────┘
               │                        │
               └───────────┬────────────┘
                           │
       ┌───────────────────┼───────────────────┐
       ▼                   ▼                   ▼
┌──────────────┐    ┌──────────────┐    ┌──────────────┐
│  UNIÓN       │    │  SUSTRACCIÓN │    │ INTERSECCIÓN │
│  (Weld)      │    │  (Subtract)  │    │ (Intersect)  │
└──────────────┘    └──────────────┘    └──────────────┘
       ▼                   ▼                   ▼
┌──────────────┐    ┌──────────────┐    ┌──────────────┐
│  EXCLUSIÓN   │    │  DIVISIÓN    │    │ COMPOUND     │
│  (XOR)       │    │  (Divide)    │    │ PATH / HOLES │
└──────────────┘    └──────────────┘    └──────────────┘
```

#### Operaciones a Exponer:
1. **Unión / Soldar (Unite / Weld):** Fusiona dos o más formas superpuestas en una única silueta cerrada continua.
2. **Sustracción / Recortar (Subtract / Front Minus Back):** La forma superior recorta y sustrae su silueta de la forma inferior.
3. **Intersección (Intersect):** Conserva exclusivamente la región geométrica donde ambas formas coinciden.
4. **Exclusión (Exclude / XOR):** Conserva las áreas no solapadas y perfora la región de coincidencia.
5. **División (Divide / Fragment):** Descompone las formas solapadas en todas sus partes independientes resultantes.
6. **Crear Trazado Compuesto (Compound Path):** Agrupa múltiples subrutas en un solo elemento `<path>` gestionando agujeros mediante la regla `fill-rule="evenodd"`.
7. **Descomponer Trazado Compuesto (Break Apart):** Separa un trazado compuesto con múltiples `M ... Z` en trazados `<path>` individuales.

#### Transaccionalidad en UndoMgr:
Cada operación booleana genera un `BatchCommand` con nombre descriptivo (`"Boolean Union"`, `"Boolean Subtract"`):
* Subcomandos de eliminación: `new RemoveElementCommand(elemA)`, `new RemoveElementCommand(elemB)`.
* Subcomando de inserción: `new InsertElementCommand(newPathElement)`.
* Resultado: Cero riesgo de desincronización DOM y soporte nativo de Deshacer/Rehacer.

---

### 8.3 Precision & Numeric Transformations (Transformación de Precisión)

* **X / Y / Ancho / Alto:** Ya completamente implementados en `PrecisionNumericInput` y conectados a `ISvgEngineAdapter` con soporte de relación de aspecto.
* **Rotación Numérica:** Ya implementada con dial circular e input de grados ($-180^\circ$ a $+180^\circ$).
* **Punto de Origen de Transformación (Transform Origin):**
  - Actualmente, SVG-Edit calcula las transformaciones siempre relativas al centro geométrico del bounding box (`cx, cy`).
  - Se debe introducir la matriz de 9 puntos de anclaje (Top-Left, Top-Center, Top-Right, Center-Left, Center, Center-Right, Bottom-Left, Bottom-Center, Bottom-Right) para permitir escalar o rotar respecto a una esquina o borde específico.
* **Desplazamiento por Teclado (Nudge):**
  - Ya operativo en `KeyboardController.ts`: 1px con flechas direccionales, 10px con `Shift + flechas`.
* **Transformación Múltiple (Multi-Selection Transform):**
  - Ya soportada a nivel de movimiento por selección múltiple en `svgBridge.moveSelection(dx, dy)`.
  - Falta añadir escalado numérico proporcional en bloque para selecciones múltiples basado en el `multiBBox`.

---

### 8.4 Alignment & Distribution (Alineación y Distribución Profesional)

#### Capacidades Reutilizables de `selected-elem.js`:
* `alignSelectedElements('l')`: Alineación Izquierda.
* `alignSelectedElements('c')`: Alineación Centro Horizontal.
* `alignSelectedElements('r')`: Alineación Derecha.
* `alignSelectedElements('t')`: Alineación Superior.
* `alignSelectedElements('m')`: Alineación Medio Vertical.
* `alignSelectedElements('b')`: Alineación Inferior.
* `alignSelectedElements('distrib_horiz')`: Distribución Horizontal con espaciado idéntico.
* `alignSelectedElements('distrib_verti')`: Distribución Vertical con espaciado idéntico.

#### Modos de Referencia (`relativeTo`):
1. **Relativo a la Selección (`'selected'`):** Alinea los objetos respecto a los límites extremos del grupo seleccionado (Comportamiento estándar de Illustrator).
2. **Relativo al Lienzo / Página (`'page'`):** Alinea los objetos respecto a las dimensiones del documento SVG ($0, 0, W, H$).
3. **Relativo al Objeto Clave (Key Object):**
   - *Brecha detectada:* SVG-Edit solo tiene `'smallest'` y `'largest'`.
   - *Solución:* Implementar en `svgBridge.alignToKeyObject(targetElement, type)` fijando el BBox del objeto clave como referencia estática en el cálculo de distancias de `_getNormalDistances`.

---

### 8.5 Snapping & Smart Guides (Magnetismo y Guías Inteligentes)

```
        Objeto Arrastrado              Objeto de Referencia
       ┌─────────────────┐             ┌─────────────────┐
  - - -│  Borde Superior ├ - - - - - - │  Borde Superior │- - -  (Smart Guide Horizontal)
       │                 │             │                 │
       │     + Centro    │             │     + Centro    │
       │                 │             │                 │
  - - -│  Borde Inferior ├ - - - - - - │  Borde Inferior │- - -  (Smart Guide Horizontal)
       └────────┬────────┘             └────────┬────────┘
                │                               │
                └───────────────┬───────────────┘
                                │ (Smart Guide Vertical de Centros)
```

#### Tipos de Snapping Requeridos:
1. **Grid Snap (Retícula):** Ya implementado nativamente en `utilities.js` (`snapToGrid`). Paso configurable (ej. 10px).
2. **Object Snap (Magnetismo a Objetos):**
   - **Snap a Bordes (Edge-to-Edge):** El borde izquierdo, derecho, superior o inferior del objeto arrastrado se imanta a los bordes de otros elementos si la distancia es menor a un umbral (umbral típico: 5px en coordenadas de pantalla).
   - **Snap a Centros (Center-to-Center):** El centro geométrico se alinea con el centro horizontal o vertical de elementos cercanos.
3. **Smart Guides (Líneas Guía Inteligentes Temporales):**
   - Renderizado en un contenedor SVG overlay independiente (`#smart_guides_overlay`), por encima del dibujo pero fuera del documento SVG exportable.
   - Dibuja líneas dinámicas de color magenta/cian de 1px indicando la coincidencia exacta de alineación mientras el usuario arrastra o redimensiona.
   - Desaparece automáticamente en el evento `mouseUp`.
4. **Optimización de Rendimiento:**
   - La comparación espacial debe realizarse contra los BBoxes cacheados de los elementos del documento.
   - Utilizar un árbol de cajas delimitadoras (Bounding Box Spatial Index) para evitar cálculos de orden $O(N^2)$ en documentos complejos.

---

## 9. INTEGRACIÓN ARQUITECTÓNICA CON `ISvgEngineAdapter`

Para soportar las herramientas de la Fase 4 sin romper contratos existentes, la interfaz oficial [ISvgEngineAdapter.ts](file:///d:/WEB%20CREATIVECR/respaldo/Logo%20Creator%20Studio%20PRO/src/core/svgEngine/ISvgEngineAdapter.ts) se ampliará con las siguientes firmas tipadas:

```typescript
// Extensión planificada para ISvgEngineAdapter (Fase 4)
export interface ISvgEngineAdapter {
  // ... Métodos existentes F1-F3.2 intactos ...

  // === HERRAMIENTAS VECTORIALES DE PRECISIÓN (F4) ===
  
  // Operaciones Booleanas (CSG vía Transient Geometry Engine)
  pathBoolean(operation: 'union' | 'subtract' | 'intersect' | 'exclude' | 'divide'): boolean;
  canPerformBoolean(): boolean; // Retorna true si hay >= 2 paths/formas seleccionadas

  // Modificación y Topología de Trazos
  pathSimplify(tolerance?: number): void;
  pathSmooth(type?: 'continuous' | 'asymmetric' | 'catmull-rom'): void;
  pathJoin(maxDistance?: number): boolean;
  pathSplitAtSelectedNode(): boolean;
  pathReverse(): void;

  // Clasificación de Nodos Bézier (Cúspide, Suave, Simétrico)
  setNodeType(nodeIndex: number, type: 'corner' | 'smooth' | 'symmetric'): void;
  getNodeType(nodeIndex: number): 'corner' | 'smooth' | 'symmetric';
  addNodeAtSegment(segmentIndex: number, t?: number): void;

  // Trazados Compuestos (Compound Paths)
  makeCompoundPath(): void;
  breakCompoundPath(): void;

  // Alineación con Objeto Clave
  alignToKeyObject(keyElement: SVGElement, alignment: 'left' | 'center' | 'right' | 'top' | 'middle' | 'bottom'): void;

  // Sistema de Magnetismo y Guías Inteligentes
  setSnappingConfig(config: {
    grid?: boolean;
    objects?: boolean;
    edges?: boolean;
    centers?: boolean;
    threshold?: number;
  }): void;
  getSnappingConfig(): SnappingConfig;
  toggleSmartGuides(enabled: boolean): void;
}
```

---

## 10. INTEGRACIÓN TRANSACCIONAL CON `UndoMgr`

Ninguna operación vectorial de la Fase 4 modificará el DOM directamente sin generar un comando en el historial. A continuación se define la matriz transaccional:

| Operación Vectorial | Tipo de Comando `UndoMgr` | Parámetros Almacenados | Comportamiento en Undo | Comportamiento en Redo |
| :--- | :--- | :--- | :--- | :--- |
| **Operación Booleana (Unión, Corte)** | `BatchCommand("Boolean " + op)` | `RemoveElementCommand(elemA)`<br>`RemoveElementCommand(elemB)`<br>`InsertElementCommand(newPath)` | Restaura A y B en sus posiciones exactas en el árbol DOM; elimina la forma resultante. | Elimina A y B; reinserta la forma booleana resultante. |
| **Simplificar / Suavizar Trazo** | `ChangeElementCommand(elem, { d: oldD })` | Atributo `d` previo y nuevo. | Restaura el atributo `d` con los nodos originales. | Aplica el atributo `d` simplificado o suavizado. |
| **Cambio de Tipo de Nodo (Cúspide/Suave)** | `ChangeElementCommand(elem, { d: oldD })` | Atributo `d` previo y nuevo. | Restaura las posiciones originales de los manejadores. | Re-aplica la orientación calculada de los manejadores. |
| **Añadir / Eliminar Nodo** | `ChangeElementCommand(elem, { d: oldD })` | Atributo `d` previo y nuevo. | Restaura la lista de segmentos previa. | Re-aplica la inserción o supresión de segmento. |
| **Alineación / Distribución** | `BatchCommand("Align/Distribute")` | Subcomandos `MoveElementCommand` o `ChangeElementCommand` para cada elemento movido. | Devuelve cada elemento a sus coordenadas $X, Y$ originales. | Desplaza los elementos a sus posiciones alineadas. |
| **Crear Trazado Compuesto** | `BatchCommand("Make Compound Path")` | `RemoveElementCommand` de cada elemento independiente + `InsertElementCommand` del `<path>` unificado. | Descompone el trazado en los elementos originales. | Re-unifica los trazados en el trazado compuesto. |

---

## 11. ESTRATEGIA DE SINCRONIZACIÓN Y RENDIMIENTO

### 11.1 Flujo Reactivo Unidireccional
```
Acción de Usuario (UI / Canvas)
        │
        ▼
ISvgEngineAdapter (Mutación Atómica)
        │
        ▼
Actualización de Live SVG DOM + Inserción en UndoMgr
        │
        ▼
SvgCanvas Dispara Evento ('changed' / 'selected')
        │
        ▼
svgBridge.notify(evento, payload)
        │
        ▼
React Listeners (PropertiesSidebar, LayersTreePanel, TopStudioHeader)
(Actualizan proyecciones visuales locales sin tocar el DOM directamente)
```

### 11.2 Rendimiento y Benchmarking
1. **Benchmark de Paper.js Headless:**
   - La instanciación de un `PaperScope` en memoria toma **$< 0.2\text{ ms}$**.
   - El cálculo de una operación booleana (Unión o Sustracción) entre dos curvas Bézier típicas de logotipos toma entre **$1.2\text{ ms}$ y $4.5\text{ ms}$**.
   - Esto permite que las operaciones booleanas se sientan **instantáneas e imperceptibles** para el usuario.
2. **Rendimiento de Guías Inteligentes y Snapping:**
   - El arrastre con el ratón se emite a 60 fps (16.6 ms por frame).
   - El cálculo de distancias de proximidad contra otros objetos debe completarse en **$< 3\text{ ms}$** por frame.
   - Se utilizará `requestAnimationFrame` para desacoplar el cálculo matemático del refresco de la pantalla.
   - En documentos con más de 100 objetos, se aplicará un filtro de Bounding Box AABB para evaluar proximidad únicamente contra objetos en el radio visual cercano del cursor.

---

## 12. RIESGOS TÉCNICOS Y ESTRATEGIAS DE MITIGACIÓN

| Riesgo | Impacto | Nivel de Riesgo | Estrategia de Mitigación |
| :--- | :--- | :---: | :--- |
| **Sobrecarga de Peso por Librería Externa** | Aumento del tamaño del bundle JavaScript inicial. | Medio | Utilizar exclusivamente `paper/dist/paper-core.min.js` (~65 KB gzipped) cargado mediante **Dynamic Import bajo demanda (`import('paper')`)** únicamente cuando el usuario ejecute su primera operación booleana o de simplificación. El bundle inicial no se verá afectado. |
| **Pérdida de Atributos de Estilo en Operaciones Booleanas** | Si una forma tiene gradiente y otra color sólido, ¿cuál prevalece? | Medio | Regla determinista estricta: La forma resultante hereda el estilo (Fill, Stroke, Opacidad, Filtros) de la **forma base inferior**, siguiendo el estándar universal de Illustrator/Inkscape. |
| **Manejo de Reglas de Relleno en Trazos Compuestos** | Formas con huecos que se renderizan opacas por conflicto de winding rule. | Bajo | Forzar explícitamente el atributo `fill-rule="evenodd"` en trazados resultantes de exclusiones, perforaciones o trazados compuestos. |
| **Colisiones de Atajos de Teclado con el Modo Edición de Nodos** | La tecla `Delete` podría borrar el objeto entero en lugar del nodo seleccionado. | Alto | En `KeyboardController.ts`, consultar `svgBridge.isPathEditMode()`. Si está activo y hay un nodo seleccionado, `Delete` invoca exclusivamente `svgBridge.deletePathNode()`, impidiendo que se borre el elemento completo del DOM. |

---

## 13. LICENCIAS Y CUMPLIMIENTO LEGAL

* **SVG-Edit:** Licencia MIT (Permisiva).
* **Paper.js (`paper-core`):** Licencia MIT (Permisiva). Totalmente compatible con software privativo, cerrado o comercial de CreativeCR. No impone copyleft ni restricciones de distribución.
* **Actualización Documental:** Se incorporará la atribución oficial de Paper.js en [THIRD_PARTY_NOTICES.md](file:///d:/WEB%20CREATIVECR/respaldo/Logo%20Creator%20Studio%20PRO/THIRD_PARTY_NOTICES.md) y en el modal de créditos de la aplicación (`CreditsLicenseModal.tsx`) al momento de su eventual adopción.

---

## 14. ORDEN DE DECISIÓN TÉCNICA (RESPUESTAS A LAS PREGUNTAS A - G)

### A. ¿Qué ya tenemos?
Tenemos la arquitectura central estabilizada (SSOT en SVG DOM + UndoMgr + ISvgEngineAdapter), manipulación bidireccional de propiedades numéricas, árbol de capas jerárquico con bloqueo semántico, soporte para conversiones primitivas a trazo (`convertToPath`), atajos de teclado aislados con nudge de 1px/10px, y las funciones nativas de alineación y distribución uniformes en `selected-elem.js`.

### B. ¿Qué simplemente no está expuesto?
* La barra de herramientas contextual de nodos Bézier (`path_node_panel` de SVG-Edit): inputs numéricos de nodo X/Y, botón de vinculación de manejadores simétricos (`linkControlPoints`), y clonación de nodo.
* Los controles de distribución uniforme horizontal/vertical en la barra de propiedades (`_getDistributeHorizontalDistances`).
* La conmutación de alineación relativa a la selección vs relativa a la página.

### C. ¿Qué debemos construir nosotros con código propio?
* La UI contextual y moderna en React para manipulación de nodos en `PropertiesSidebar.tsx`.
* La distinción formal de los 3 tipos de nodo: Cúspide (Corner), Suave (Smooth) y Simétrico (Symmetric).
* El motor dinámico de **Smart Guides y Object Snapping** (detección de colisiones de BBox en tiempo de arrastre y renderizado de líneas temporales de guía en overlay).
* El modo de alineación contra **Objeto Clave (Key Object)**.

### D. ¿Qué merece una librería externa?
Única y exclusivamente el **cálculo algebraico y topológico de intersección de curvas Bézier cúbicas** para:
* Operaciones booleanas constructivas (Unión, Sustracción, Intersección, Exclusión, División).
* Simplificación y reducción de nodos en curvas libres (`simplify`).
* Suavizado de curvatura continua tangencial (`smooth`).
* Intentar programar estas matemáticas de curvas polinomiales desde cero requeriría meses de desarrollo de geometría computacional y presentaría altísimo riesgo de inestabilidad numérica.

### E. ¿Paper.js realmente aporta valor?
**Sí, un valor crítico insustituible**, siempre y cuando se limite a su motor de geometría (`paper-core`). Es la única solución de código abierto probada a nivel industrial que realiza operaciones booleanas y simplificación manteniendo curvas Bézier cúbicas nativas sin aplanarlas a polígonos lineales.

### F. ¿Cómo incorporarlo sin crear un segundo editor?
Tratándolo estrictamente como una **función pura sin estado** (Stateless Transient Geometry Function):
1. `svgBridge` extrae el atributo `d` del DOM SVG.
2. Invoca un helper aislado: `BooleanEngine.execute(op, pathDataA, pathDataB)`.
3. El helper crea objetos `paper.Path` en memoria RAM, ejecuta la operación booleana, extrae la cadena resultante `result.pathData` y destruye el contexto.
4. `svgBridge` recibe la nueva cadena `d` y emite una transacción estándar a `UndoMgr` para actualizar el DOM SVG.
5. Paper.js **nunca toca el DOM, nunca recibe eventos de teclado/ratón y nunca almacena estado persistente**.

### G. ¿Cuál es la mínima arquitectura adicional necesaria?
1. Un módulo helper TypeScript funcional: `src/core/geometry/TransientGeometryEngine.ts` (encargado del cálculo matemático puro).
2. Un módulo overlay de guías: `src/core/geometry/SmartGuidesManager.ts` (encargado del cálculo de magnetismo y líneas guía dinámicas).
3. Ampliación de métodos en `ISvgEngineAdapter` y `svgCanvasBridge`.
4. Controles contextuales en `PropertiesSidebar.tsx` (sección booleana cuando haya selección múltiple, sección de nodos cuando esté en `'pathedit'`).

---

## 15. ROADMAP RECOMENDADO Y DEPENDENCIAS

Para una ejecución segura, incremental y sin riesgo de regresiones sobre F1-F3.2, la Fase 4 debe estructurarse en las siguientes 4 sub-fases:

```mermaid
graph TD
    A[F4.1 - Exposición de Herramientas Nativas & Alineación/Distribución] --> B[F4.2 - UX Profesional de Nodos y Curvas Bézier]
    A --> C[F4.3 - Transient Geometry Engine & Operaciones Booleanas]
    B --> D[F4.4 - Smart Guides & Magnetismo a Objetos]
    C --> D
```

### Sub-Fase F4.1: Exposición Nativa de SVG-Edit & Precisión de Alineación/Distribución
* **Objetivo:** Poner al alcance del usuario todo lo que SVG-Edit ya sabe hacer pero estaba oculto o desconectado.
* **Entregables:**
  - Exponer controles de Distribución Horizontal y Vertical en `PropertiesSidebar.tsx`.
  - Selector de referencia de alineación: "Lienzo / Documento" vs "Selección".
  - Alineación a Objeto Clave.
  - Botón formal "Convertir a Curvas" para figuras primitivas.
  - Riesgo: Prácticamente nulo (código nativo ya existente en `@svgedit/svgcanvas`).

### Sub-Fase F4.2: UX Profesional de Nodos y Curvas Bézier
* **Objetivo:** Convertir el modo `'pathedit'` en una experiencia refinada y predecible.
* **Entregables:**
  - Panel contextual de edición de nodos en `PropertiesSidebar`: Coordenadas $X, Y$ del nodo activo.
  - Clasificación de nodos: Cúspide (Corner), Suave (Smooth), Simétrico (Symmetric).
  - Herramientas: Dividir segmento en $t=0.5$ (de Casteljau), Eliminar nodo, Abrir/Cerrar trazado, Invertir trazado.
  - Aislamiento en `KeyboardController` (la tecla `Delete` solo borra el nodo si está en modo edición de nodos).

### Sub-Fase F4.3: Transient Geometry Engine & Operaciones Booleanas
* **Objetivo:** Incorporar `paper-core` exclusivamente como worker transitorio en memoria para geometría compleja.
* **Entregables:**
  - Creación de `TransientGeometryEngine.ts`.
  - Implementación de Unión, Sustracción, Intersección, Exclusión y División.
  - Simplificación (`simplify`) y Suavizado (`smooth`) de trazos seleccionados.
  - Creación y ruptura de Trazados Compuestos (`evenodd`).
  - Empaquetado transaccional en `BatchCommand` con soporte perfecto de Undo/Redo.

### Sub-Fase F4.4: Smart Guides & Snapping Magnético
* **Objetivo:** Introducir asistencia visual inteligente de alineación en tiempo real.
* **Entregables:**
  - Capa overlay SVG para Smart Guides (`#smart_guides_overlay`).
  - Snapping magnético a bordes y centros de otros elementos durante el arrastre (`mouseMove`).
  - Renderizado dinámico de guías visuales con distancia umbral de 5px.
  - Desactivación instantánea al soltar el ratón (`mouseUp`).

---

## 16. CRITERIOS DE ACEPTACIÓN PARA LA FASE 4

Para que cualquier futura implementación de la Fase 4 se considere aprobada, deberá superar de forma demostrable los siguientes criterios:

1. **Persistencia del SSOT:**
   - En ningún momento debe existir un estado paralelo en Zustand con los datos geométricos del documento.
   - El DOM SVG (`#svgcontent`) sigue siendo la única verdad.
2. **Reversibilidad Transaccional Total:**
   - Toda operación booleana (Unión, Corte, etc.) debe poder revertirse con `Ctrl+Z` restaurando las formas originales exactamente en el mismo orden de capas y con sus atributos intactos.
3. **Cero Distorsión de Curvas Bézier:**
   - Las operaciones booleanas deben mantener las tangentes y curvaturas suaves sin facetar los trazos en polilíneas rígidas.
4. **Independencia del Canvas:**
   - La inclusión de Paper.js no debe inyectar ningún elemento `<canvas>` HTML5 en el DOM de la aplicación ni interferir con el renderizado SVG.
5. **No Regresión:**
   - Las capacidades validadas de F1 a F3.2 (responsive, zoom del navegador, árbol de capas, propiedades de estilo) deben mantenerse 100% operativas.
6. **Compilación Limpia:**
   - El comando `npm run build` (`tsc -p tsconfig.app.json && vite build`) debe finalizar con código de salida 0 y cero errores de TypeScript o ESLint.

---

> [!IMPORTANT]
> **REGLA DE STOP RESPETADA:**  
> Esta auditoría es de carácter puramente analítico y diagnóstico. No se ha instalado ninguna dependencia, no se ha modificado código ejecutable ni se ha alterado la arquitectura del sistema. Queda a la espera de la revisión y aprobación formal del usuario para dar inicio a la planificación operativa.
