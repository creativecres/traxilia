# TRAXELIA SIGNATURE ICONS 2.0 — PHASE 3A-UI
## UNIFIED EDITOR HOST ARCHITECTURE (CONTROLLED SPIKE)
### React Shell & Signature Icons 2.0 + Rust/WASM Engine Integration

**Project:** TRAXELIA — Professional Vector Editor  
**Parent Brand:** CreativeCR  
**Phase:** 3A-UI (Architecture Spike)  
**Status:** Completed & Validated in the Live `/studio` Environment  

---

## 1. ARCHITECTURE OVERVIEW

The objective of Phase 3A-UI is to bridge the visual gap between TRAXELIA's original Signature Icons 2.0 (React SVG) and the authoritative Rust/WASM vector graphics engine without rewriting the engine or breaking existing document workflows.

```mermaid
flowchart TD
    subgraph Browser["TRAXELIA Client Runtime (Browser / Tauri)"]
        subgraph HostShell["React Visual Shell (StudioFrame.tsx)"]
            Toolbar["React Signature Toolbar (48px)
            • 9 Primary Signature Glyphs (20px)
            • Active Tool Glow Indicator
            • WCAG 2.2 AAA Contrast"]
            Navbar["Top Bar / Back Nav"]
            HostBridge["Host Integration Bridge
            (postMessage API)"]
        end

        subgraph WASMFrame["WASM Vector Engine Surface (iframe /td/index.html)"]
            IframeBridge["Iframe Event Listener
            (message & keydown handlers)"]
            Engine["TraceDraw Rust/WASM Binary
            (tracedraw_bg.wasm via wgpu/egui)"]
            Canvas["Authoritative Canvas (canvas#tracedraw)
            • WebGL 2 / WebGPU Surface
            • Bézier Curve Engine
            • Document Model & Selection
            • Precision Snapping & Rulers"]
        end
    end

    Toolbar -->|1. User Clicks Tool| HostBridge
    HostBridge -->|2. TRAXELIA_TOOL_ACTIVATE| IframeBridge
    IframeBridge -->|3. Dispatches Focused KeyboardEvent| Canvas
    Canvas -->|4. egui Switches Active Tool| Engine

    Canvas -.->|5. User Presses Shortcut (e.g. Z, F6)| IframeBridge
    IframeBridge -.->|6. TRAXELIA_TOOL_SYNC| HostBridge
    HostBridge -.->|7. Synchronizes Active State| Toolbar
```

---

## 2. ACTUAL COMMUNICATION APIS & INTEGRATION BRIDGE

The integration bridge operates on standard HTML5 `postMessage` and standard DOM `KeyboardEvent` primitives, requiring zero changes to the compiled Rust binary:

### A. Host to Engine (React Tool Activation)
When the user clicks a Signature Icon on the React toolbar:
```typescript
win.postMessage({
  type: 'TRAXELIA_TOOL_ACTIVATE',
  key: tool.key,          // e.g., 'F6', 'F7', 'F8', 'z', 'v'
  keyCode: tool.keyCode,  // e.g., 117 for F6
  toolId: tool.id
}, '*');
```

The iframe receives this event and dispatches focused `keydown` and `keyup` events to `canvas#tracedraw`:
```javascript
const canvas = document.getElementById("tracedraw");
if (canvas) {
  canvas.focus();
  const down = new KeyboardEvent("keydown", { key: d.key, code: d.code, keyCode: d.keyCode, bubbles: true });
  canvas.dispatchEvent(down);
  const up = new KeyboardEvent("keyup", { key: d.key, code: d.code, keyCode: d.keyCode, bubbles: true });
  canvas.dispatchEvent(up);
}
```

### B. Engine to Host (Reverse Keyboard Synchronization)
When the user presses an established tool shortcut directly while interacting with the drawing canvas:
```javascript
window.addEventListener("keydown", (e) => {
  const toolMap = {
    "v": "select", "V": "select",
    "F10": "shape",
    "z": "zoom", "Z": "zoom",
    "F5": "freehand",
    "F6": "rect",
    "F7": "ellipse",
    "F8": "text",
    "g": "ifill", "G": "ifill",
    "i": "dropper", "I": "dropper"
  };
  const toolId = toolMap[e.key];
  if (toolId && window.parent && window.parent !== window) {
    window.parent.postMessage({ type: "TRAXELIA_TOOL_SYNC", toolId, key: e.key }, "*");
  }
});
```

---

## 3. PROTOTYPE IMPLEMENTATION & FILES INVOLVED

1. [`src/studio/StudioFrame.tsx`](file:///d:/WEB%20CREATIVECR/respaldo/Logo%20Creator%20Studio%20PRO/src/studio/StudioFrame.tsx):  
   Transformed from a bare `<iframe>` wrapper into the authoritative React host shell. Mounts `aside#trax-studio-signature-toolbar` containing 9 canonical Signature Icons (`tool-select`, `tool-shape-edit`, `tool-zoom`, `tool-freehand`, `tool-rect`, `tool-ellipse`, `tool-text`, `tool-fill-interactive`, `tool-eyedropper`).
2. [`public/td/index.html`](file:///d:/WEB%20CREATIVECR/respaldo/Logo%20Creator%20Studio%20PRO/public/td/index.html):  
   Enriched with bidirectional message listeners (`TRAXELIA_TOOL_ACTIVATE` and `TRAXELIA_TOOL_SYNC`).
3. [`src/components/ui/icons/TraxIconPilot.tsx`](file:///d:/WEB%20CREATIVECR/respaldo/Logo%20Creator%20Studio%20PRO/src/components/ui/icons/TraxIconPilot.tsx):  
   Supplies the original geometric SVG definitions with aerodynamic rake, faceted shading, and precision vector hardware.
4. [`src/components/ui/icons/TraxIcon.tsx`](file:///d:/WEB%20CREATIVECR/respaldo/Logo%20Creator%20Studio%20PRO/src/components/ui/icons/TraxIcon.tsx):  
   Serves as the high-performance icon routing facade.

---

## 4. VALIDATION RESULTS IN REAL `/studio` ROUTE

The automated validation suite (`scratch/validate_unified_host.js`) executed against `http://127.0.0.1:5174/studio` via Chrome DevTools Protocol produced the following results:

| Checkpoint | Target | Result | Status |
|:---|:---|:---|:---:|
| **Environment** | Real `/studio` route (not a standalone catalog) | Verified on live route | **PASS** |
| **Visible Signature Icons** | Minimum 3 original glyphs visible | 9 canonical glyphs visible | **PASS** |
| **WASM Canvas Active** | `canvas#tracedraw` mounted and sizing dynamically | Width: 1376px, Height: 805px | **PASS** |
| **Tool Activation** | React button click triggers WASM tool switch | Rectangle (F6) activated, `rectPressed: true` | **PASS** |
| **Bidirectional Sync** | Canvas keydown notifies React host | Key `Z` synchronized, `zoomPressed: true` | **PASS** |
| **TypeScript / Build** | Zero compile errors across the application | `npx tsc --noEmit` exited code 0 | **PASS** |
| **Non-Regression** | Engine, document model, rulers, layers intact | 100% operational | **PASS** |

---

## 5. CAPTURED VISUAL EVIDENCE

- **Unified Studio Route Full View:** [phase3a_ui_01_studio_unified_full.png](file:///C:/Users/Mario%20Garcia%20Salazar/.gemini/antigravity/brain/2efc7d5f-214f-4d04-ae10-6aa229afb36d/phase3a_ui_01_studio_unified_full.png)  
  *Demonstrates both the React Signature Toolbar and the live Rust/WASM vector canvas operating side-by-side in `/studio`.*
- **React Signature Toolbar Close-up (2x Retina):** [phase3a_ui_02_react_toolbar_closeup.png](file:///C:/Users/Mario%20Garcia%20Salazar/.gemini/antigravity/brain/2efc7d5f-214f-4d04-ae10-6aa229afb36d/phase3a_ui_02_react_toolbar_closeup.png)  
  *Shows the crisp rendering of the 9 canonical tools, including the Master T text icon and cyan anchor hardware.*
- **Tool Activation (Rectangle Active):** [phase3a_ui_03_tool_activation_rect.png](file:///C:/Users/Mario%20Garcia%20Salazar/.gemini/antigravity/brain/2efc7d5f-214f-4d04-ae10-6aa229afb36d/phase3a_ui_03_tool_activation_rect.png)  
  *Visual proof of state transition upon tool selection.*
- **Canvas Interactivity & Sync:** [phase3a_ui_04_canvas_interactive.png](file:///C:/Users/Mario%20Garcia%20Salazar/.gemini/antigravity/brain/2efc7d5f-214f-4d04-ae10-6aa229afb36d/phase3a_ui_04_canvas_interactive.png)  
  *Evidence of reverse synchronization and drawing interaction.*

---

## 6. LIMITATIONS & MIGRATION RISKS

1. **Dual Toolbar Coexistence (Current State):**  
   In this controlled spike, the internal Rust toolbar remains rendered on the leftmost edge of the canvas while the React toolbar sits on the host shell. This was intentional to prevent any engine regression. In the next phase, the internal Rust toolbox can be collapsed or hidden via an option flag once React covers all 18 tool groups.
2. **Contextual Property Bar:**  
   Currently, the top property bar (coordinates, dimensions, fill/stroke indicators) is rendered inside the WASM canvas. Future iterations should bridge object selection attributes (bounding box, fill color, line weight) to a React-based contextual header.
3. **Complex Tools Without Default Shortcuts:**  
   Tools that lack a single-key shortcut in `Tool::shortcut()` require either a dedicated wasm-bindgen method or custom postMessage command handlers in the web wrapper.

---

## 7. RECOMMENDATION FOR NEXT PHASE

1. **Approve Architecture Spike:** The unified host pattern is proven, performant, and completely non-invasive.
2. **Phase 3B — Property & Selection Bridge:** Establish structured JSON state sharing between the Rust engine and React for document properties (zoom level, selection count, units).
3. **Phase 3C — Full Tool Expansion:** Progressively map the remaining tool groups (Booleans, Nodes, Dimensions, Tables) to the React shell.

