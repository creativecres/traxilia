# TRAXELIA — Plan Maestro: Paridad CorelDRAW y Diferenciación

**Producto:** TRAXELIA — Professional Vector Editor · *Design beyond the lines.*
**Principio:** *Familiar by design. Beyond by innovation.*
**Documento:** plan estratégico de ingeniería — estado real, gaps vs CorelDRAW, evaluación de librerías, arquitectura IA, roadmap por fases.

---

## 0. Estado real del motor (auditoría de código, esta sesión)

### Lo que YA existe y funciona (verificado en navegador)

| Área | Implementado |
|---|---|
| Núcleo vectorial | Modelo documento (page/layers/objects), Bézier cúbicas con nodos `in/out`, transformaciones afines, undo/redo por gestos |
| Selección | Click/Shift/multi, grupos anidados con drill-down (Ctrl+clic), marco orientado, marquesina |
| Manijas | Escala 8 pts → 2º clic → rotación/sesgo con flechas Corel + pivote móvil |
| Precisión | X/Y/W/H/∠/opacidad en Property Bar · **NUEVO: entrada numérica durante drag (SketchUp-style)** |
| Texto | Artístico + párrafo (marcos enlazados), edición inline con caret real, dbl-click editar, texto en trayectoria, drop cap |
| Texto→curvas | opentype.js → glifos reales, Q→C corregido, `meta.letters` → **Ctrl+K separa en letras con huecos intactos** |
| Booleanas | union/subtract/intersect/exclude/divide (clipper2-wasm), combinar Ctrl+L, separar Ctrl+K, unir extremos, cerrar trazado, expandStroke |
| Efectos | Sombra paralela/bloque, silueta, mezcla, extrusión, contorno, envolventes (5 presets), distorsiones (3), PowerClip |
| Color | RGB/CMYK (`cmyk.ts`), estilos relleno/contorno, gotero |
| Docs | Multi-página, Start Center, presets/units/orientación, capas, símbolos (`use`) |
| Export | SVG import/export, PDF (jspdf+svg2pdf), serialización JSON |
| Otros | AutoTrace propio (binario 1 color), guías+snapping, cuchilla, medida, conectores |

### Gaps confirmados vs CorelDRAW (prioridad usuario)

| Gap | Severidad | Nota |
|---|---|---|
| Caret no seguía el clic en texto | ~~ALTA~~ **CORREGIDO** | `getCharNumAtPosition` → caret en el glifo clicado |
| Texto→curvas no separaba letras | ~~ALTA~~ **CORREGIDO** | `meta.letters` → Ctrl+K = 1 figura/letra |
| Dos cuadros al editar texto | ~~ALTA~~ **CORREGIDO** | overlay dibuja el MISMO marco sin manijas; textarea sin borde |
| Sin entrada de grados digitables | ~~MEDIA~~ **CORREGIDO** | `numBuf` en rotate/skew/scale/move + Enter/Esc/Backspace |
| Hit-test DOM vs modelo | PARCIAL | texto usa rect DOM; falta propagar a paths con stroke ancho |
| Menú Texto pobre | ~~ALTA~~ **CORREGIDO (3A.3)** | insertar carácter, buscar/reemplazar, estadísticas, artístico↔párrafo, justify, caps, columnas UI, viñetas, capitular |
| Sin shaping tipográfico real | ALTA | tspans sin kerning/ligaduras/features OT → HarfBuzz |
| AutoTrace 1 color solamente | ALTA | VTracer = multi-color + centerline → paridad PowerTRACE |
| Sin edición de mapa de bits | MEDIA | OpenCV/glfx para recortes, fondos, filtros, upscale |
| Sin importación CDR/AI/PSD/EPS | MEDIA | TraceDraw/PhotoCraft (alpha) + rutas de servicio |
| Sin motor editorial real | BAJA (fase 4) | Postext/Paged.js para revistas/libros |
| IA sin arquitectura BYOK | MEDIA | patrón SocialMedia Studio Pro (user key + admin key) |

---

## 1. Cambios implementados esta sesión (verificados en vivo)

1. **Marco único en edición de texto** — `ToolManager.redrawOverlay` dibuja el mismo polígono punteado de selección pero sin manijas mientras `textEditId` está activo; el textarea queda `border-transparent`. Un solo cuadro, idéntico en selección y edición.
2. **Entrada numérica durante transformaciones** — `numericDragKey`/`applyNumericDrag` en `ToolManager`: durante mover/escalar/rotar/sesgar, dígitos/`Backspace`/`Enter`/`Esc` fijan el valor exacto (° en rotate/skew, % en scale, `dx,dy` o distancia en move). Buffer vacío → vuelve a seguir el puntero. Un gesto = una entrada de historial (`commitGesture`).
3. **Caret en el punto del clic** — `onTextEditRequest` ahora lleva el punto cliente; el workspace usa `getCharNumAtPosition` + `getExtentOfChar` (mitad del glifo → caret después) y remapea índices DOM→textarea por los `\n` de los tspans.
4. **Letras como figuras independientes** — `convertTextToOutlines` guarda `meta.letters` (subpaths por glifo); `breakApart` (Ctrl+K) emite un PathObject por letra con sus contadores. Después: unir letras (Ctrl+L / booleanas), restar, dividir, editar nodos (F10) — el flujo lettering completo.
5. *(Sesión anterior)* Q→C correcto en `dToSubpaths` — sin deformación al convertir.

---

## 2. Gap map — menú Texto de Corel vs TRAXELIA

Corel menú Texto (referencia del video del usuario):

| Opción Corel | TRAXELIA hoy | Acción |
|---|---|---|
| Editar texto / herramienta texto | ✅ F8, dbl-click | hecho |
| Texto artístico / de párrafo | ✅ ambos + marcos enlazados | hecho |
| Adaptar texto a trayectoria | ✅ `fitTextToPath` | hecho |
| Convertir a curvas | ✅ Ctrl+Q (con meta.letters) | hecho |
| Insertar carácter especial | ✅ bloques Unicode (modal) | ampliar: glifos del cmap de la fuente vía opentype.js (3B) |
| Formato de texto (fuente/tamaño/interlineado/tracking) | ✅ completo | interlineado numérico, tracking, caps (AA/aa/Tt/Vs) en barra |
| Párrafo: alineación completa (justificar) | ✅ justify real | `textLength`/`lengthAdjust=spacing`, última línea libre |
| Columnas en marco | ✅ UI en Property Bar | COL + ESP + flujo col→col |
| Tabulaciones/sangrías/viñetas | ✅ viñetas •/N + capitular | pendiente: tab stops y sangrías (Stage 4) |
| Estadísticas de texto | ✅ modal | objetos/marcos/caracteres/palabras/líneas |
| Texto no rompible / campo de texto | ❌ | campos dinámicos (fecha, página #) |
| Ortografía | ❌ | opcional: API nativa `spellcheck` ya ON en textarea |
| Buscar y reemplazar texto | ✅ modal | reemplazo en todos los runs del documento |
| Codificación/idioma | n/a | idioma para hyphenation |

**Regla de arquitectura (acordada con el usuario):** ninguna herramienta aislada — toda operación pasa por `engine.transact`/`beginGesture`+`commitGesture`, mismo modelo de selección, misma Property Bar contextual, mismo historial. La entrada numérica (`numBuf`) ya es compartida por los 4 drags de transformación — extenderla a creación de formas y nodos en fases siguientes.

---

## 3. Evaluación de librerías (licencias verificadas)

### 3.1 Núcleo vectorial y geometría

| Lib | Licencia | Veredicto |
|---|---|---|
| **paper-core** (ya en deps) | MIT | Mantener disponible para ops de path que falten (offset de curvas, intersecciones path×path finas). Clipper2 ya cubre booleanos/offsetting. |
| **Fabric.js** | MIT | NO sustituir el motor Nova — nuestro modelo documento+historial ya es superior para CAD-UX. Reutilizable solo como referencia de interacción. |
| **Clipper2-wasm** (ya en deps) | Boost/MIT | ✅ pilar actual de booleanas y offsets. Mantener. |
| **resvg** (resvg-js/WASM) | Apache 2.0 | Rasterizar SVG a PNG/JPEG de alta fidelidad para exportar y thumbnails — mejor que canvas 2D (fuentes correctas). Fase 3B. |
| **Vello** | Apache 2.0 | Render GPU/WebGPU — opción futura de renderer acelerado cuando el DOM SVG quede corto (miles de nodos). Evaluar en Stage 5; NO bloquea. |

### 3.2 Vectorización (PowerTRACE equivalente) — diferenciador clave

| Lib | Licencia | Veredicto |
|---|---|---|
| **VTracer** (visioncortex, WASM `vtracer` en npm) | MIT | **ADOPTAR.** Polygon+cluster trace multi-color, centerline mode, O(n·colors). Reemplaza el motor binario actual. UI: presets rápido/detalles/logo/foto como Corel PowerTRACE. |
| Motor propio actual | — | Conservar como modo "binario rápido" (ya funciona). |
| Replicate/cloud | BYOK | Modo "IA" premium sobre la misma UI (ver §6). |

### 3.3 Tipografía profesional (núcleo del reporte del usuario)

| Lib | Licencia | Veredicto |
|---|---|---|
| **opentype.js** (ya en deps) | MIT | Mantener para outlines/fuentes. Ampliar uso: panel de glifos, métricas reales para caret por-cluster, kerning tabla GPOS limitado. |
| **harfbuzzjs** (WASM) | MIT (HarfBuzz) | **ADOPTAR.** Shaping real: ligaduras, kerning completo, scripts complejos, features `liga/kern/smcp/onum`. Texto artístico se renderiza por glyph runs → salto de calidad tipográfica = paridad Corel y más. |
| **cosmic-text** | Apache/MIT | Rust/WASM posible pero duplica HarfBuzz+fallback; evaluar solo si adoptamos stack Rust amplio. |
| **Parley** | Apache 2.0 | Mismo caso: editor rich-text Rust; nuestro modelo de runs ya cubre la necesidad a corto plazo. Referencia, no dependencia. |

### 3.4 Maquetación editorial (revistas/libros)

| Lib | Licencia | Veredicto |
|---|---|---|
| **Postext** | MIT | **ADOPTAR para layout de párrafo.** Justificación Knuth–Plass, columnas, floats alrededor de formas (wrap-around) — es exactamente "texto que bordea imagen" de Corel. JS puro, integrable en `renderer.paragraphLayout`. |
| **Paged.js** | MIT | Motor de paginación CSS para documentos largos/export print (headers, footers, page numbers). Opción Stage 4 para modo "documento editorial". |
| **Typst** | Apache 2.0 | Compilador Rust→WASM posible pero pesado (~10MB) y markup-driven, no WYSIWYG. Referencia; export opcional `.typ` más adelante. |
| **Vivliostyle** | AGPL-3.0 | ❌ **NO integrar en código cerrado** — AGPL contamina el producto comercial. Solo como servicio externo opcional si el usuario lo instala. |
| **Scribus** | GPL | Referencia de arquitectura (frames, master pages, CMYK prepress) — NO integrar. |

### 3.5 Mapa de bits / fotografía

| Lib | Licencia | Veredicto |
|---|---|---|
| **OpenCV.js (WASM)** | Apache 2.0 | **ADOPTAR selectivamente.** GrabCut → "quitar fondo" (supera a Corel), filtros, histograma, detección de bordes para tracer mejorado. Cargar WASM on-demand (~8MB). |
| **glfx.js** | MIT | Filtros GPU en vivo sobre imágenes embebidas (brillo/contraste/curvas/nitidez/viñeta) — preview instantáneo tipo Corel PHOTO-PAINT ligero. |
| **libvips** | LGPL-2.1+ | Solo vía WASM (wasm-vips) para batch/export — LGPL dinámico admisible pero añade peso; evaluar tras OpenCV. |
| **Real-ESRGAN / upscalers** ("regran") | BSD | **Diferenciador:** upscale ×2/×4 de bitmaps dentro del doc — onnxruntime-web + modelo Real-ESRGAN compacto en WASM, u opción cloud BYOK. Corel lo cobra aparte (AfterShot). |
| **darktable** | GPL | Referencia de pipeline RAW — no integrar. |

### 3.6 Formatos de terceros (interoperabilidad)

| Lib | Licencia | Veredicto |
|---|---|---|
| **TraceDraw** | MIT/Apache (alpha) | **ADOPTADO como proveedor de formatos** — shim WASM `traxelia-convert` sobre sus crates `cdr`/`io`/`core`: import CDR/CMX/PDF/AI/EPS/PS/PSD/EMF/WMF/PLT/DXF → SVG → `importSvgSnippet` (objetos nativos) y export SVG→`.cdr` real. Ver §5 Stage 5. |
| **PhotoCraft** (PSD/PSB) | MIT/Apache (alpha) | PSD ya cubierto por TraceDraw (`tracedraw-io::psd`); PhotoCraft solo si el lector de TraceDraw falla en archivos reales. |
| **Poppler** | GPL-2.0 | No necesario: PDF import cubierto por `tracedraw-io::pdf_import` (lopdf, MIT) en el shim WASM. |
| **Inkscape CLI** | GPL | Innecesario como dependencia — los formatos AI/EPS ya entran por el shim. |
| **AI/EPS** | — | Resuelto vía shim TraceDraw (`eps_import` para PS, `pdf_import` para AI moderno). |

**Matriz de riesgo legal:** MIT/Apache/BSD/Boost → libre uso comercial. LGPL → solo dinámico/servicio. GPL/AGPL → exclusión o herramienta externa instalada por el usuario. Vivliostyle y Scribus quedan como referencia, nunca código.

---

## 4. Arquitectura IA (patrón SocialMedia Studio Pro)

```
Usuario final                    Administrador (CreativeCR)
   │                                    │
   ├─ BYOK: su API key en               ├─ Master key en env/Netlify function
   │   localStorage (nunca en repo,     │   (replicateProxy existente ya apunta
   │   nunca se sube)                   │    a /.netlify/functions/replicate-logo)
   └─ si no hay key → usa admin key     └─ límites/plan por usuario si se quiere
```

- `replicateClient.ts`/`replicateProxy.ts` ya existen → extender a un **AI Service Provider** genérico: `getApiKey()` → userKey ?? adminKey; UI de settings para pegar key (guardada local, cifrado opcional).
- Capacidades IA planeadas (tras madurar el núcleo — orden del usuario): vectorización IA fotográfica, quitar fondo (GrabCut local + IA remota), upscale, generación de imágenes para fondos, sugerencia de paletas/variantes de logo.
- **Ninguna dependencia obligatoria:** todo lo IA degrada a funciones locales (tracer propio, GrabCut OpenCV, upscale WASM).

---

## 5. Roadmap por fases (alineado al proceso stage-gate existente)

### Stage 3A.3 — Texto Corel completo (esta sesión) ✅
- [x] Caret en punto de clic · letras separables · marco único · entrada ° numérica
- [x] Property Bar texto completa: interlineado (también artístico), tracking, caps (AA/aa/Tt/Vs), justify, COL/ESP/CAP, viñetas •/N
- [x] Insertar carácter: modal con bloques Unicode → caret o append; ampliar a cmap opentype en 3B
- [x] Buscar/reemplazar + Estadísticas de texto (modal `TextExtrasModal`, `findTextMatches`/`findReplaceText`/`textStatistics` ya en adapter)
- [x] Artístico↔párrafo (`makeParagraphText`/`makeArtisticText`), columnas UI + justify real via `textLength` spacing
- [ ] Baseline shift por selección de caracteres (requiere rich selection en el editor inline — Stage 3B con shaping)
- [ ] Tab stops y sangrías de párrafo (Stage 4)

### Stage 3B — Shaping y vectorización
- [~] Shaping: features OT por `font-feature-settings` (liga/kern/smcp/onum/frac…) — Chrome hace shaping nativo; HarfBuzz-WASM solo si se requiere caret por cluster o conversión con features
- [x] VTracer multi-color (`@neplex/vectorizer` MIT, WASM ~11MB en Worker propio — el pool del paquete rompía con workers anidados; pool desactivado); presets logo/foto/detalles; inserta grupo seleccionado "Vectorizado"; E2E verificado
- [x] Export PNG/SVG fiel a fuentes: `@font-face` con woff2 embebido (data-URL) en el SVG → raster canvas usa la fuente real; también corrige el download extra de tmp.svg que hacía exportRaster
- [ ] VTracer centerline mode + comparador antes/después + presets completos PowerTRACE
- [ ] resvg-WASM solo si el raster del navegador sigue perdiendo detalles (hoy cubierto por embebido de fuentes)

### Stage 4 — Mapas de bits y precisión
- [x] Ajustes no destructivos de bitmap: `ImageObject.adjustments` → `<filter>` SVG en defs (brillo/contraste/saturación/tono/grises/sepia/invertir/blur + sombra en la misma cadena). Popover FX en Property Bar con sliders gesto = 1 undo. Sin glfx.js: primitivas SVG se exportan/rasterizan nativas
- [ ] OpenCV-WASM on-demand: quitar fondo (GrabCut), recortes por máscara
- [ ] Upscale WASM (Real-ESRGAN compacto) — diferenciador marketing
- [ ] Entrada numérica extendida: creación de formas, posición de nodos, guías

### Stage 5 — Interoperabilidad + PIVOT: TraceDraw como editor base

**Decisión actualizada (aprobada por el usuario, 2026-11):** el usuario
reportó el canvas Nova no funcional (herramientas, click derecho, import de
formatos) y pidió usar **TraceDraw como clon/base completa**: "quiero usar
tracedraw como clon y usar todas sus opciones su motor en fin todo". TraceDraw
es ahora **el editor principal** de TRAXELIA; el motor Nova queda para el
shim de interoperabilidad y extras propios (VTracer, IA BYOK, .novapro).

**Stage 5B — Editor TraceDraw embebido (en curso):**

- [x] Build `tracedraw-main` (checkout en el repo) `--profile web` wasm32
  → wasm-bindgen 0.2.129 → `public/td/` (`tracedraw.js` + `tracedraw_bg.wasm` 46MB)
- [x] Fuentes embebidas: `TRACEDRAW_WEB_FONTS` con 16 TTF (Liberation×12,
  DejaVu×2, Noto Devanagari/Bengali) en `tracedraw-main/webfonts/` —
  build.rs las `include_bytes!`; sin ellas la UI salía en gris (0 faces)
- [x] Font folder `public/td/fonts/` (100 familias, ~123MB, `web/font_folder.py`)
  para tipografía de documentos on-demand
- [x] `index.html` rebranded: splash TRAXELIA + "Powered by TraceDraw" +
  disclaimer independencia Corel; `sw.js` cache por `VERSION-BUILD`
  (bump `BUILD` en cada redeploy o sirve wasm viejo)
- [x] Ruta `/studio` → `src/studio/StudioFrame.tsx` iframe a `/td/index.html`
- [x] Smoke test navegador (CDP): UI español completa, nuevo doc (diálogo
  Corel: preajustes/CMYK/resolución), F6 rectángulo + property bar,
  right-click menú completo (PowerClip, símbolos, orden, estilos),
  abrir DXF (3 objetos, pestaña propia), PDF → diálogo Importar PDF
  (texto/curvas) + diálogo fuentes faltantes con sustitución
- [x] Rebranding profundo: wordmark TRAXELIA (TRA + X gradiente + ELIA),
  título de ventana, welcome, About (atribución al motor solo en contexto
  legal), export metadata (AI/EPS/PDF/HTML Creator→TRAXELIA), packaging
  windows/macOS/Linux/Android, i18n 18 idiomas. Diálogo web notice
  desactivado (sin enlaces Store/repo de terceros)
- [x] Licencias: `Dialog::Licenses` en Ayuda > Licenses and credits con
  créditos por proyecto + página `public/td/licenses/`; About enlaza ahí
- [x] Volver a landing: botón de marca en barra superior (postMessage
  `TRAXELIA_NAVIGATE` → StudioFrame) + File > Back to TRAXELIA (go_home)
- [x] Puente TRAXELIA↔editor (`src/studio/bridge.ts`): `TRAXELIA_CONVERT`
  (editor→host) / `TRAXELIA_OPEN` (host→editor, encola en
  `tracedrawLaunched`). `.novapro` interceptado en `open_path` (wasm) y en
  launchQueue → host convierte NovaAdapter→SVG → abre en pestaña
- [x] Optimización: `wasm-opt -Os` (binaryen v124 en `vendor/`): 68.6→56.1MB
- [x] Validación archivos reales del usuario: .cdr×3 (v17-22, bitmap, vector),
  .ai×2 (423KB + 19MB, PDF-based, multi-página, PowerClip), .eps×2
  (incl. header binario DOS) — 7/7 abren y son editables
- [x] Desktop Windows: `cargo build -p tracedraw --release` → exe 86MB
  nativo (Vulkan/wgpu, 773 fuentes sistema, español) verificado corriendo;
  updates retargetados a `creativecr.es/api/traxelia/…` (silencioso hasta
  tener endpoint); community/support de terceros eliminados del menú Ayuda
- [x] Generador de releases Windows: `scripts/release-windows.ps1`
  (lee versión del workspace, `cargo build -p tracedraw -p tracedraw-cli
  --release`, stagea portable con TRAXELIA.exe + cli + licencias +
  ATTRIBUTION, zip con sha256; `-Installer` corre ISCC si está instalado,
  `-SkipBuild` reusa binarios). Salida en `dist/`
- [ ] Instalador Inno Setup (`packaging/windows/tracedraw.iss` ya rebranded,
  publisher→creativecr.es, output `traxelia-*-setup.exe`) — requiere ISCC
  instalado; el generador lo invoca con `-Installer`
- [x] Limpieza total del proyecto (decisión del usuario: solo existe TRAXELIA):
  eliminado el editor heredado `/editor` y todo el motor Nova (`src/core`,
  `src/components`, `src/store/{document,page}Store`, `src/editor`), el puente
  `.novapro` completo (bridge.ts, intercept en app.rs/web.rs/index.html,
  `status.host_converting` en 18 idiomas), shim `vendor/traxelia-convert`,
  `netlify/` + función replicate, `server/`, `tests/` (suite del motor viejo),
  ~120 iconos sueltos + `images/`+`extensions/`+`wasm/`+`testdata/` en
  `public/`, assets `brand/vectra-*`, docs de la era VECTRA/Logo Creator,
  reportes F*.md raíz y artefactos de prueba. package.json → `traxelia@0.39.0`
  con deps podadas (react/zustand/lucide + toolchain). `npm install` -126
  paquetes, `tsc` y `eslint` limpios.
- [x] Enlaces upstream retirados del producto: help manual →
  `creativecr.es/traxelia/help/` (pendiente publicar el mirror de docs),
  reporte de crash y de `.cdr` ilegible → `creativecr.es`, QR por defecto →
  `creativecr.es`, `Application.Name` del scripting → `TRAXELIA`
- [ ] Documentación de usuario: publicar el mirror del manual bajo
  `creativecr.es/traxelia/help/` (los temas de ayuda ya apuntan ahí)
- [ ] macOS/Linux/Android: mismo código, requieren sus toolchains

**Extras que quedaron REDUNDANTES al adoptar el motor TraceDraw:**

- VTracer → el motor trae trazador propio (`trace.rs`, 9 presets,
  contorno + centro = PowerTRACE; menú Mapas de bits > Quick Trace etc.)
- Shim `traxelia-convert` → el motor lee/escribe los 17 formatos nativo;
  el vendor crate queda solo para el editor Nova clásico (/editor)
- IA BYOK → ya integrada (`ai.rs`: Anthropic + OpenAI-compatible +
  presets Gemini/local, prompt bar "Generar con IA", AI Draw/Generate/
  Remove Background, header browser-direct incluido)

**Stage 5A — Shim de formatos (RETIRADO en la limpieza: pertenecía al editor Nova eliminado):**

- [x] `vendor/traxelia-convert` — crate shim (`convert_to_svg`/`page_count`/`svg_to_cdr`) sobre `tracedraw-cdr`/`tracedraw-io`/`tracedraw-core`, MIT/Apache, licencias en `vendor/traxelia-convert/licenses/`
- [x] WASM 8.5MB + glue wasm-bindgen en `src/core/convert/pkg` — worker dedicado `tracedraw.worker.ts` + `tracedrawEngine.ts` (mismo patrón VTracer: on-demand, reqId, cancelar=terminar worker)
- [x] `onImport` acepta `.cdr/.cdt/.cdrt/.cmx/.ai/.eps/.ps/.prn/.pdf/.psd/.psb/.emf/.wmf/.plt/.hpgl/.hgl/.dxf` → SVG → `importSvgSnippet` → objetos nativos; `.svg` ahora entra **editable** (antes imagen embebida)
- [x] Export en menú Exportar para (experimental): **.cdr** (ZIP PK real, v16), **PDF** (`%PDF-`), **EPS** (`%!PS`), **DXF**, **PSD** — vía `svg_to_format`; EMF/WMF/PLT disponibles en el shim por si hacen falta
- [x] Multi-página: cada página del archivo externo → página Nova (`addPage` por pág. >1, vuelta a pág. 1) — como abre Corel
- [x] Feature flag: `localStorage 'traxelia:td-off'='1'` desactiva
- [x] Verificado en navegador: DXF→3 paths nativos (nodo movido, fill, undo) · EPS→grupo con fills preservados · PDF devanagari 1 página/59 elementos · SVG→CDR/PDF/EPS roundtrip host y browser
- [ ] Validación con archivos reales del usuario (.cdr/.ai de producción) — alpha upstream; expectativa: geometría+estilos, efectos complejos degradan

### Stage 6 — Editorial + IA
- [ ] Postext layout (justify/hyphens/floats) o Paged.js para docs largos
- [ ] AI Service Provider BYOK + admin key; UI de ajustes
- [ ] Vello renderer opcional si DOM SVG topa performance

**STOP explícito del usuario:** sin deploy, sin commit, sin merge, sin PDF export final sin autorización.

---

## 6. Diferenciadores sobre CorelDRAW (síntesis)

1. **Entrada numérica universal en gesto** (SketchUp-style) — Corel no la tiene en drags.
2. **Vectorización multi-color + IA opcional en la misma UI** — PowerTRACE cobra upgrade; nosotros local + BYOK.
3. **Quitar fondo integrado** (GrabCut) — Corel requiere PHOTO-PAINT aparte.
4. **Upscale dentro del doc** — no existe en Corel.
5. **Editorial ligero:** columnas/justify/marcos enlazados sin bloat de InDesign.
6. **Formatos abiertos nativos:** JSON propio + SVG primero; export PDF real.
7. **BYOK IA** — privacidad: las keys del usuario no salen de su máquina.
8. **Web/PWA:** cero instalación, multi-plataforma — Corel es desktop pesado.

---

## 7. Notas del video de referencia

No puedo reproducir el mp4 (`chrome_jDOb7JY7wj.mp4`). El gap map de §2 se basa en el menú Texto de CorelDRAW 2024/2026 documentado; si alguna opción del video difiere, márcala y la integro al plan.
