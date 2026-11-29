# TRAXELIA SIGNATURE ICONS 2.0 — PHASE 3A-VR
## FORENSIC RENDERING & INTEGRATION INVESTIGATION REPORT

**Project:** TRAXELIA — Professional Vector Editor  
**Parent Brand:** CreativeCR  
**Mode:** READ-ONLY FORENSIC AUDIT  
**Status:** Completed  
**Root Cause Identified:** Architectural Route/Host Disconnect between React SVG Workspace (`/workspace`) and Rust/WASM Studio Engine (`/studio`).

---

## 1. RESUMEN EJECUTIVO Y CAUSA RAÍZ

### A. La Causa Raíz Principal
El usuario reporta que al abrir y utilizar TRAXELIA, la aplicación continúa mostrando la iconografía convencional anterior en lugar de la nueva familia Signature Icons 2.0.

La investigación forense en tiempo de ejecución (vía Chrome DevTools Protocol y análisis del árbol de componentes) ha revelado la **causa raíz exacta**:

1. **Existe una desconexión arquitectónica de rutas en `App.tsx`:**
   - Cuando el usuario o Tauri inician la aplicación (`/`), se monta `TraxeliaLanding.tsx`.
   - Al pulsar el botón principal *"Explorar TRAXELIA"* o *"Open Editor"*, la función `navigateToEditor()` redirige forzosamente a la ruta **`/studio`**.
   - La ruta **`/studio`** monta `StudioFrame.tsx`, el cual incrusta un `<iframe>` a `/td/index.html`.
   - `/td/index.html` ejecuta el motor compilado en WebAssembly de Rust (`tracedraw_bg.wasm`), renderizando todo el lienzo y su barra de herramientas lateral dentro de un elemento `<canvas id="tracedraw">` mediante `egui/wgpu`.
   - Las herramientas de esa barra **no son elementos SVG del DOM de React**, sino que son dibujadas internamente píxel a píxel por el pintor de Rust (`tracedraw/apps/tracedraw/src/ui/icons.rs`).
   - Por tanto, **el editor que el usuario abre habitualmente (`/studio`) no utiliza en absoluto los componentes React `TraxIcon.tsx` ni `TraxIconPilot.tsx`**.

2. **La integración de React Signature Icons 2.0 quedó confinada a la ruta aislada `/workspace`:**
   - La barra de herramientas React (`TraxeliaWorkspace.tsx`) que contiene los componentes matemáticos SVG rediseñados **sólo se monta al acceder manualmente por URL a `http://localhost:5174/workspace`**.
   - No está vinculada al flujo principal de lanzamiento del editor.

3. **Causa secundaria dentro de `/workspace`:**
   - En la barra de herramientas de `TraxeliaWorkspace.tsx`, de los 12 glifos canónicos autorizados:
     - 10 están montados en la barra principal.
     - 2 (`tool-knife` y `tool-pen`) **no son visibles en la barra principal**; están ocultos dentro de menús desplegables (*flyouts*).
     - 5 de los 15 botones visibles en la barra continúan renderizando glifos legacy planos de trazo simple (`tool-crop`, `shape-polygon`, `dimension-tool`, `tool-table`, `tool-transparency`), diluyendo la percepción de transformación visual general.

---

## 2. MATRIZ DE LOS SEIS ESTADOS DE VERIFICACIÓN

De acuerdo con el mandato de la Fase 3A-VR, se auditan de forma estricta los seis estados de verificación para cada uno de los 12 glifos canónicos:

| Glifo Canónico | 1. Diseñado | 2. Implementado | 3. Importado | 4. Registrado | 5. Renderizado en `/workspace` | 6. Visible en Editor Real (`/studio`) |
|:---|:---:|:---:|:---:|:---:|:---:|:---:|
| `tool-select` | **SÍ** | **SÍ** (`TraxIconPilot`) | **SÍ** (`TraxIcon`) | **SÍ** (`TOOL_GROUPS`) | **SÍ** (Botón 1) | **NO** (Rust Canvas) |
| `tool-shape-edit` | **SÍ** | **SÍ** (`TraxIconPilot`) | **SÍ** (`TraxIcon`) | **SÍ** (`TOOL_GROUPS`) | **SÍ** (Botón 2) | **NO** (Rust Canvas) |
| `tool-pen` | **SÍ** | **SÍ** (`TraxIconPilot`) | **SÍ** (`TraxIcon`) | **SÍ** (`TOOL_GROUPS` variante) | **NO** (Oculto en Flyout) | **NO** (Rust Canvas) |
| `tool-freehand` | **SÍ** | **SÍ** (`TraxIconPilot`) | **SÍ** (`TraxIcon`) | **SÍ** (`TOOL_GROUPS`) | **SÍ** (Botón 5) | **NO** (Rust Canvas) |
| `tool-rect` | **SÍ** | **SÍ** (`TraxIconPilot`) | **SÍ** (`TraxIcon`) | **SÍ** (`TOOL_GROUPS`) | **SÍ** (Botón 6) | **NO** (Rust Canvas) |
| `tool-ellipse` | **SÍ** | **SÍ** (`TraxIconPilot`) | **SÍ** (`TraxIcon`) | **SÍ** (`TOOL_GROUPS`) | **SÍ** (Botón 7) | **NO** (Rust Canvas) |
| `tool-text` | **SÍ** | **SÍ** (`TraxIconPilot`) | **SÍ** (`TraxIcon`) | **SÍ** (`TOOL_GROUPS`) | **SÍ** (Botón 9) | **NO** (Rust Canvas) |
| `tool-fill-interactive` | **SÍ** | **SÍ** (`TraxIconPilot`) | **SÍ** (`TraxIcon`) | **SÍ** (`TOOL_GROUPS`) | **SÍ** (Botón 15) | **NO** (Rust Canvas) |
| `tool-eyedropper` | **SÍ** | **SÍ** (`TraxIconPilot`) | **SÍ** (`TraxIcon`) | **SÍ** (`TOOL_GROUPS`) | **SÍ** (Botón 14) | **NO** (Rust Canvas) |
| `tool-knife` | **SÍ** | **SÍ** (`TraxIconPilot`) | **SÍ** (`TraxIcon`) | **SÍ** (`TOOL_GROUPS` variante) | **NO** (Oculto en Flyout) | **NO** (Rust Canvas) |
| `tool-zoom` | **SÍ** | **SÍ** (`TraxIconPilot`) | **SÍ** (`TraxIcon`) | **SÍ** (`TOOL_GROUPS`) | **SÍ** (Botón 4) | **NO** (Rust Canvas) |
| `boolean-weld` | **SÍ** | **SÍ** (`TraxIconPilot`) | **SÍ** (`TraxIcon`) | **SÍ** (`TOOL_GROUPS`) | **SÍ** (Botón 10) | **NO** (Rust Canvas) |

---

## 3. AUDITORÍA FORENSE DE LOS 12 GLIFOS EN TIEMPO DE EJECUCIÓN (DOM REAL)

Inspección realizada extrayendo el marcado exacto y estilos calculados vía CDP en `http://127.0.0.1:5174`:

| Herramienta | Glifo Esperado | Componente Renderizado | Marcado SVG / Rutas Reales en el DOM | Diagnóstico en Runtime |
|:---|:---|:---|:---|:---|
| **Selección** | `tool-select` | `<PilotSelect />` vía `<TraxIcon name="tool-select" />` | `<path d="M4.5 3.5 L18.5 12.5... fill-opacity="0.28">` + `<path d="M4.5 3.5 L10.8 14.2">` + `<rect x="3.2" y="2.2" fill="#00D6E6">` | Renderiza geometría Signature activa en `/workspace`. No existe en `/studio`. |
| **Nodos** | `tool-shape-edit` | `<PilotShapeEdit />` vía `<TraxIcon name="tool-shape-edit" />` | `<path d="M3.5 19.0 C5.5 11.0...">` + `<line x1="8.5" y1="12.5"...>` + `<circle fill="#FF3EC7">` + `<polygon fill="#00D6E6">` | Renderiza geometría Signature activa en `/workspace`. No existe en `/studio`. |
| **Pluma Bézier** | `tool-pen` | `<PilotPen />` (sólo en submenú) | `<path d="M3.5 20.5 L6.5 14.5...">` + `<circle cx="9.0" cy="15.0" fill="#00D6E6">` | **DESCONECTADA DE BARRA PRINCIPAL.** Oculta dentro del flyout de `tool-btn-freehand`. |
| **Mano Alzada** | `tool-freehand` | `<PilotFreehand />` vía `<TraxIcon name="tool-freehand" />` | `<path d="M15.0 9.0 L19.5 4.5... fill-opacity="0.35">` + `<path d="M14.0 10.0...">` + `<circle fill="#00D6E6">` | Renderiza geometría Signature activa en `/workspace`. No existe en `/studio`. |
| **Rectángulo** | `tool-rect` | `<PilotRect />` vía `<TraxIcon name="tool-rect" />` | `<path d="M4.5 6.5 L4.5 18.5... fill-opacity="0.15">` + `<line stroke="#FF3EC7">` + `<circle fill="#00D6E6">` | Renderiza geometría Signature activa en `/workspace`. No existe en `/studio`. |
| **Elipse** | `tool-ellipse` | `<PilotEllipse />` vía `<TraxIcon name="tool-ellipse" />` | `<path d="M12.0 12.0 L19.5 9.0 A8.5 6.5 0 1 1 15.5 17.5 Z">` + `<line stroke="#FF3EC7">` + `<circle fill="#00D6E6">` | Renderiza geometría Signature activa en `/workspace`. No existe en `/studio`. |
| **Texto Artístico** | `tool-text` | `<PilotText />` vía `<TraxIcon name="tool-text" />` | `<path d="M12.2 8.5 L14.8 8.5... fill-opacity="0.32">` + `<path d="M3.5 6.2 C3.5 6.2 9.5 4.8 19.8 5.4... (T Maestra)">` + `<circle fill="#00D6E6">` | Renderiza auténtica T Maestra de TRAXELIA en `/workspace`. No existe en `/studio`. |
| **Relleno Interactivo** | `tool-fill-interactive` | `<PilotInteractiveFill />` vía `<TraxIcon name="tool-fill-interactive" />` | `<path d="M12.0 3.8 L19.5 7.8...">` (Prisma 3D) + `<circle fill="#00D6E6">` + `<polygon fill="#FF3EC7">` | Renderiza prisma 3D interactivo en `/workspace`. No existe en `/studio`. |
| **Cuentagotas** | `tool-eyedropper` | `<PilotEyedropper />` vía `<TraxIcon name="tool-eyedropper" />` | `<path d="M12.5 8.0 L16.0 11.5... fill-opacity="0.28">` + `<path d="M3.5 19.5... fill="#00D6E6">` | Renderiza pipeta digital en `/workspace`. No existe en `/studio`. |
| **Cuchillo** | `tool-knife` | `<PilotKnife />` (sólo en submenú) | `<path d="M13.5 11.5 L16.5 13.5...">` + `<line stroke="#FF3EC7">` | **DESCONECTADA DE BARRA PRINCIPAL.** Oculta dentro del flyout de `tool-btn-crop`. El botón principal muestra el glifo legacy `tool-crop`. |
| **Zoom / Lupa** | `tool-zoom` | `<PilotZoom />` vía `<TraxIcon name="tool-zoom" />` | `<circle r="5.5" fill-opacity="0.16">` + `<circle r="7.0">` + `<circle r="5.2">` + 4 retículas HUD `<line stroke="#00D6E6">` + mango mecánico | Renderiza lente HUD técnica en `/workspace`. No existe en `/studio`. |
| **Soldar (Weld)** | `boolean-weld` | `<PilotBooleanWeld />` vía `<TraxIcon name="boolean-weld" />` | `<path d="M4.0 8.0 C4.0 6.5... fill-opacity="0.22">` + 2 rombos de unión `<polygon fill="#00D6E6">` + sutura `<line stroke="#FF3EC7">` | Renderiza fusión monolítica en `/workspace`. No existe en `/studio`. |

---

## 4. EVALUACIÓN FORENSE DE LAS 10 HIPÓTESIS DE FALLO

1. **¿La barra visible todavía importa glifos legacy?**  
   **SÍ.** En `TraxeliaWorkspace.tsx`, 5 botones principales de la barra siguen apuntando directamente a identificadores del diccionario legacy de `TraxIcon.tsx`:
   - `tool-btn-crop` -> `tool-crop` (`<path d="M6 2v14a2 2 0 0 0 2 2h14M2 6h14a2 2 0 0 1 2 2v14" />`)
   - `tool-btn-poly` -> `shape-polygon` (`<polygon points="12,3 21,9 18,19 6,19 3,9" />`)
   - `tool-btn-measure` -> `dimension-tool` (`<path d="M4 6v12M20 6v12M4 12h16" />`)
   - `tool-btn-table` -> `tool-table` (`<rect x="3" y="4" width="18" height="16" />`)
   - `tool-btn-transparency` -> `tool-transparency` (`<rect x="3" y="3" width="18" height="18" />`)

2. **¿Existe una segunda barra o implementación de workspace activa?**  
   **SÍ. Esta es la causa de la discrepancia percibida por el usuario.**  
   Existen **DOS entornos de editor completamente distintos**:
   - **Entorno A (`/studio`):** Es el editor WASM real (`StudioFrame` -> `/td/index.html` -> `tracedraw_bg.wasm`). Este es el que se abre al navegar desde la landing page o en producción. Sus iconos están codificados en Rust (`ui/icons.rs`) y se dibujan en un `<canvas>`.
   - **Entorno B (`/workspace`):** Es el workspace mock en React (`TraxeliaWorkspace.tsx`). Este es el que contiene `TraxIcon.tsx` y los 12 glifos canónicos rediseñados.

3. **¿Los componentes de iconos actualizados están referenciados?**  
   **SÍ, pero únicamente en `TraxeliaWorkspace.tsx`** y en los showcases de prueba (`TraxVectorOpsShowcase.tsx`, `TraxNodeOpsShowcase.tsx`).

4. **¿Existen reglas CSS que oculten o alteren la nueva geometría?**  
   **NO.** Los estilos calculados del DOM confirman `display: inline`, `visibility: visible`, `fill: none`, `stroke: rgb(248, 250, 252)` o `rgb(0, 214, 230)`, y los rellenos translúcidos (`fill-opacity: 0.15` a `0.35`) se renderizan fielmente.

5. **¿Un fallback está renderizando iconos legacy en lugar de los canónicos?**  
   **NO para los 10 glifos presentes en `TOOL_GROUPS`.** Sin embargo, para `tool-knife` y `tool-pen`, el botón principal renderiza `tool-crop` (legacy) y `tool-freehand` (firma), dejando los glifos de corte y pluma relegados al submenú emergente.

6. **¿Se está sirviendo un build desactualizado de Vite?**  
   **NO.** Vite HMR está activo en el puerto 5174 y refleja inmediatamente las modificaciones en `TraxIconPilot.tsx`.

7. **¿El Service Worker o caché del navegador está reteniendo assets anteriores?**  
   **NO en `/workspace`.** Sin embargo, en `/td/index.html` existe un Service Worker dedicado (`public/td/sw.js`) con manifiesto `public/td/manifest.webmanifest` que cachea fuertemente `tracedraw_bg.wasm` y `tracedraw.js`.

8. **¿Web y Tauri utilizan diferentes puntos de entrada?**  
   **NO.** `src-tauri/tauri.conf.json` apunta a `devUrl: "http://localhost:5174"` y `frontendDist: "../dist"`. Ambos cargan `src/main.tsx` -> `src/App.tsx`. Por tanto, en Tauri el usuario también es conducido a `/studio` (WASM canvas) al iniciar el editor.

9. **¿La captura del usuario corresponde al mismo entorno auditado?**  
   **NO en cuanto a ruta.** La captura del usuario corresponde a la vista del editor WASM activo (`/studio` o `/td/index.html`), mientras que los reportes de las fases anteriores evaluaban la ruta de integración React (`/workspace`).

10. **¿La configuración de herramientas mapea los IDs esperados a los componentes correctos?**  
    **PARCIALMENTE.** En `TOOL_GROUPS`:
    - `crop` se asignó como botón primario con icono `tool-crop` (legacy), mientras `tool-knife` quedó como variante secundaria.
    - `freehand` se asignó como botón primario con icono `tool-freehand`, mientras `tool-pen` quedó como variante secundaria.

---

## 5. EVIDENCIA FORENSE VISUAL Y ENLACES DIRECTOS

Se han capturado y archivado las pruebas directas correspondientes a los tres estados del sistema en tiempo de ejecución:

1. **Ruta del Editor Activo (`/studio` — WASM Canvas):**  
   [forensic_01_studio_route.png](file:///C:/Users/Mario%20Garcia%20Salazar/.gemini/antigravity/brain/2efc7d5f-214f-4d04-ae10-6aa229afb36d/forensic_01_studio_route.png)  
   *Muestra la aplicación real en `/studio` ejecutando TraceDraw WASM. Se aprecia que la barra de herramientas izquierda está renderizada en el canvas mediante el motor de Rust.*

2. **Detalle de la Barra en `/studio`:**  
   [forensic_studio_left_toolbar.png](file:///C:/Users/Mario%20Garcia%20Salazar/.gemini/antigravity/brain/2efc7d5f-214f-4d04-ae10-6aa229afb36d/forensic_studio_left_toolbar.png)  
   *Detalle ampliado de los iconos dibujados por WebGL/WebGPU en el canvas (estilo Rust convencional).*

3. **Ruta React Workspace (`/workspace` — TraxeliaWorkspace):**  
   [forensic_workspace_full.png](file:///C:/Users/Mario%20Garcia%20Salazar/.gemini/antigravity/brain/2efc7d5f-214f-4d04-ae10-6aa229afb36d/forensic_workspace_full.png)  
   *Muestra la barra React con los 10 glifos Signature Icons 2.0 y la T Maestra de TRAXELIA activa.*

4. **Detalle de la Barra en `/workspace`:**  
   [forensic_workspace_toolbar.png](file:///C:/Users/Mario%20Garcia%20Salazar/.gemini/antigravity/brain/2efc7d5f-214f-4d04-ae10-6aa229afb36d/forensic_workspace_toolbar.png)  
   *Detalle 2x Retina de los SVGs reales inyectados en el DOM.*

5. **Submenús Ocultos de Cuchillo y Pluma:**  
   - [forensic_flyout_knife.png](file:///C:/Users/Mario%20Garcia%20Salazar/.gemini/antigravity/brain/2efc7d5f-214f-4d04-ae10-6aa229afb36d/forensic_flyout_knife.png) (`tool-knife` visible sólo al pasar el ratón).
   - [forensic_flyout_pen.png](file:///C:/Users/Mario%20Garcia%20Salazar/.gemini/antigravity/brain/2efc7d5f-214f-4d04-ae10-6aa229afb36d/forensic_flyout_pen.png) (`tool-pen` visible sólo al pasar el ratón).

---

## 6. DIAGNÓSTICO TÉCNICO Y CORRECCIÓN MÍNIMA REQUERIDA (PROPUESTA)

*Nota: Conforme a las restricciones de la Fase 3A-VR (Modo de sólo lectura), ninguna de estas correcciones ha sido aplicada.*

Para que el usuario perciba de manera inmediata y definitiva la transformación visual en la aplicación en ejecución:

### Opción A — Unificación del Host del Editor en React (`TraxeliaWorkspace`)
Modificar `App.tsx` para que la ruta principal del editor conecte la barra React con el lienzo WASM:
1. En lugar de incrustar `/td/index.html` a pantalla completa en `/studio`, montar `TraxeliaWorkspace` como contenedor anfitrión, alojando en su interior el `<canvas id="tracedraw">` o el iframe WASM como su área de trabajo central.
2. De esta forma, la barra visible siempre será la barra React `TraxeliaWorkspace` con los componentes `TraxIcon.tsx`.
3. Promover `tool-pen` y `tool-knife` a botones visibles de primer nivel en `TOOL_GROUPS` de `TraxeliaWorkspace.tsx`.

### Opción B — Redirección del Enrutador Principal
En `App.tsx`:
1. Actualizar `navigateToEditor()` para que navegue directamente a `/workspace`:
   ```ts
   const navigateToEditor = () => {
     window.history.pushState({}, '', '/workspace');
     setRoute('workspace');
     window.scrollTo({ top: 0, behavior: 'instant' });
   };
   ```
2. Dejar `/studio` como ruta de depuración pura del motor WASM desacoplado.

---

**Fin del Informe Forense Fase 3A-VR.**  
*Queda a la espera de instrucciones y autorización del responsable del producto para proceder con la solución técnica definitiva.*

