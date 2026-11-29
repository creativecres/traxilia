# TRAXELIA SIGNATURE ICONS 2.0
## MASTER AUDIT & ONE-TO-ONE TRACEDRAW REPLACEMENT SPECIFICATION

**Project:** TRAXELIA — CreativeCR (creativecr.es)  
**System:** Signature Icons 2.0 System Architecture  
**Strategic Principle:** TraceDraw as functional and graphic reference. TRAXELIA as original visual identity.  
**Core Motto:** *Familiar by design. Beyond by innovation.*  
**Status:** Canonical Master Specification Approved  
**Date:** November 2026

---

## 1. EXECUTIVE SUMMARY & DESIGN PHILOSOPHY

TRAXELIA is an original, professional vector graphics design environment engineered to deliver the responsive power, mechanical precision, and workflow predictability expected by veteran CorelDRAW 2026 professionals, while asserting its own geometric visual identity.

### 1.1 The Replacement Rule
This specification establishes a **systematic one-to-one replacement** of every icon, glyph, tool button, menu indicator, property bar control, docker tab, and system cue originating in the TraceDraw vector engine (`tracedraw_bg.wasm`).
- **No Direct Copying / No Simple Recoloring:** TraceDraw provides functional topology and interaction paradigms. TRAXELIA Signature Icons 2.0 supplies an original geometric language.
- **Master T Geometric DNA:** Every glyph is constructed on a 24-unit optical grid (with 16px, 20px, 24px, and 32px variants), featuring aerodynamic speed chamfers, crisp Bézier vertices (`#00D6E6`), control tangents (`#FF3EC7`), and high-contrast structural silhouettes.
- **Authoritative Engine & Modern Shell:** The authoritative vector processing engine remains Rust/WASM, hosted seamlessly inside the high-performance React host shell (`StudioFrame.tsx`) with bidirectional tool activation and dual-theme synchronization.

---

## 2. FORENSIC QUANTITATIVE INVENTORY

An automated forensic audit was conducted across the authoritative TraceDraw source tree (`tracedraw/apps/tracedraw/src`), analyzing `tools.rs`, `ui/icons.rs`, `ui/menu_glyphs.rs`, `ui/propbar.rs`, `ui/bar_items.rs`, `app.rs`, and `theme.rs`.

### 2.1 Quantitative Breakdown

| Category | Metric | TraceDraw Source Reference | Notes & Methodology |
| :--- | :---: | :--- | :--- |
| **1. Total Unique Glyph Designs** | **364** | Full union of unique canonical IDs | Deduplicated across tools, menus, pics, dockers |
| **2. Primary Tool Icons** | **17** | `tools.rs` `GROUPS` (visible root) | Root buttons on lateral toolbox |
| **3. Tool Flyout Variants** | **47** | `tools.rs` `Tool` enum (64 total - 17 root) | Specialized subtools accessible via flyouts |
| **4. Menu Glyphs** | **109** | `ui/menu_glyphs.rs` `enum Glyph` | Action glyphs across 10 top-level menus |
| **5. Context-Menu Glyphs** | **234** | Union of contextual actions & pics | Right-click object, node, text, and canvas menus |
| **6. Panel & Docker Tab Icons** | **44** | `app.rs` `enum DockerTab` | Specialized inspector and docker headers |
| **7. Property Bar Controls** | **147** | `ui/propbar.rs` `enum Pic` + `bar_items.rs` | Context-sensitive controls for active tools/objects |
| **8. System & Navigation Icons** | **8** | Zoom levels, pan hand, fit, fullscreen | Viewport manipulation and system indicators |
| **9. State-Dependent Variants** | **2,184** | 364 glyphs × 6 interactive states | Normal, Hover, Selected, Pressed, Disabled, Focus |
| **10. Total Interface Occurrences** | **364** | Master registration points | Total discrete symbol bindings |

```
Current Implementation Status:
├── Implemented Signature Glyphs (Phase 2 & 3A-UI Spike): 30 glyphs (8.2%)
└── Planned Signature Glyphs (Phased Replacement):      334 glyphs (91.8%)
```

---

## 3. COVERAGE OF THE 18 INTERFACE AREAS

The TRAXELIA editor interface is partitioned into 18 exhaustive functional zones:

```mermaid
graph TD
    classDef area fill:#0f172a,stroke:#00D6E6,stroke-width:1.5px,color:#f8fafc;
    classDef host fill:#07080d,stroke:#3B82FF,stroke-width:2px,color:#38BDF8;

    HOST["TRAXELIA Unified Editor Host Architecture"]:::host
    
    HOST --> A1["01. Main Toolbar & Tools (64)"]:::area
    HOST --> A2["02. Main Menus & Actions (47)"]:::area
    HOST --> A3["03. Context Menus (Right-Click)"]:::area
    HOST --> A4["04. Property Bar Controls (82)"]:::area
    HOST --> A5["05. Object & Layer Managers (9)"]:::area
    HOST --> A6["06. Properties & Dockers (44)"]:::area
    HOST --> A7["07. Color, Fill & Outline (4)"]:::area
    HOST --> A8["08. Typography Controls (28)"]:::area
    HOST --> A9["09. Vector & Node Ops (22)"]:::area
    HOST --> A10["10. Effects & Transforms (14)"]:::area
    HOST --> A11["11. Bitmap Operations (6)"]:::area
    HOST --> A12["12. Import, Export, Print (3)"]:::area
    HOST --> A13["13. Page, Rulers & Guides (12)"]:::area
    HOST --> A14["14. Navigation & Zoom (8)"]:::area
    HOST --> A15["15. Settings & Preferences (19)"]:::area
    HOST --> A16["16. System States & Alerts"]:::area
    HOST --> A17["17. Canvas Cues & Handles"]:::area
    HOST --> A18["18. Dialogs & Modals (2)"]:::area
```

### Area 01 — Main Toolbar & All Tool Variants (64 Tools)
- **Primary Root Tools (17):** Pick (`V`), Shape (`F10`), Crop, Zoom (`Z`), Freehand (`F5`), Artistic Media, Variable Outline, Rectangle (`F6`), Ellipse (`F7`), Polygon, Text (`F8`), Parallel Dimension, Connector, Drop Shadow, Transparency, Color Eyedropper (`I`), Interactive Fill (`G`).
- **Flyout Subtools (47):** Freeform Pick, Free Transform, Smooth, Smear, Twirl, Attract/Repel, Smudge, Roughen, Knife (`K`), Segment Delete, Eraser, Pan Hand (`H`), 2-Point Line, Bézier, Pen, B-Spline, Polyline, 3-Point Curve, Painterly Brush, Shape Recognition, Live Sketch, 3-Point Rect, 3-Point Ellipse, Star, Spiral, Common Shapes, Action Lines, Graph Paper, Table, Dimensions (Horiz/Vert, Angular, Segment, Callout), Connectors (Right Angle, Rounded, Anchor Edit), Effects (Contour, Blend, Distort, Envelope, Extrude, Block Shadow), Attributes Eyedropper, Area Fill, Mesh Fill, Outline Pen, Outline Color.

### Area 02 — Main Menus & Submenu Actions (47 Glyphs)
- File (New, Open, Save, Save As, Close, Revert, Print, Print Preview, Preflight, Doc Properties, Exit).
- Edit (Undo, Redo, Repeat, Cut, Copy, Paste, Paste Special, Delete, Duplicate, Clone, Select All, Find/Replace, Step & Repeat, Copy Properties).
- View (Full Screen, Rulers, Grid, Guidelines, Snap Off, Snap To).
- Layout (Page Insert, Page Delete, Page Rename, Page Duplicate, Page Orientation, Page Background, Page Size).
- Object (Group, Ungroup, Combine, Break Apart, Convert to Curves, Outline to Object, Join Curves, Perspective, Clear Transforms).

### Area 03 — Context Menus
- Right-click contextual operations: Order (To Front, To Back, In Front, Behind, Reverse Order), Lock/Unlock, PowerClip (Clip Inside, Extract, Edit, Finish), Symbol creation, Duplicate inplace.

### Area 04 — Property Bar Contextual Controls (82 Controls)
- Contextual coordinate fields: X, Y, Width, Height, Scale Lock, Rotation Angle, Horizontal Mirror, Vertical Mirror, Treat as Filled, Duplicate Offsets, Micro/Super Nudge.

### Area 05 — Object & Layer Managers (9 Glyphs)
- Object docker tree icons: Layer Visibility (Eye/Hide), Object Lock (Padlock), Layer Hierarchy (Forward, Backward, In Front, Behind), Master Layer, Search Objects.

### Area 06 — Properties & Document Panels (44 Dockers)
- 44 Specialized Inspector tabs: Properties, Objects, Hints, Transformations, Undo History, Align & Distribute, Shaping, Step and Repeat, Text Inspector, Glyphs Palette, Color Docker, Color Styles, Object Styles, Find & Replace, Scripts, Palettes, Lens, Blend, Contour, Envelope, Extrude, Bevel, Brush Strokes, Bitmap Mask, Object Data, Links, Symbols, Pages, Guidelines, Fonts, Font Sampler, Corners, Join Curves, Fit Text to Path, Coordinates, Vector Mosaic, Picture Mosaic, Shelf, Export, Comments, AI Generate, Effects, Macros, Print Merge.

### Area 07 — Color, Fill & Outline Controls (4 Controls)
- Uniform Fill, Fountain/Gradient Fill, Mesh Fill, Pattern Fill, Outline Pen Dialog, Corner Types (Round, Scallop, Chamfer, Scaling).

### Area 08 — Typography Controls (28 Controls)
- Font selector, Font size, Bold, Italic, Underline, Horizontal Alignment (Left, Center, Right, Full Justify, Force Justify), Vertical Alignment, Bullets, Drop Cap, Text Properties, Edit Text Modal, Text Columns, Tabs, Kerning, Tracking, Baseline Shift, Change Case.

### Area 09 — Vector Operations & Node Editing (22 Controls)
- **Node Editing (12):** Add Node, Delete Node, Join Nodes, Break Curve, Convert to Line, Convert to Curve, Make Cusp, Make Smooth, Make Symmetrical, Reverse Direction, Close Curve, Auto-Reduce Nodes.
- **Boolean & Path Operations (10):** Weld, Trim, Intersect, Simplify, Front Minus Back, Back Minus Front, Combine, Break Apart, Outline Path, Contour Path.

### Area 10 — Effects & Transformations (14 Controls)
- Interactive Blend, Contour Offset, Envelope Editing (Straight, Single Arc, Double Arc, Unconstrained), Distortion (Push/Pull, Zipper, Twister), Extrusion (Depth, Lighting, Bevel), Drop Shadow (Feathering, Opacity), Block Shadow, Lens (Heat Map, Invert, Magnify).

### Area 11 — Bitmap & Image Operations (6 Controls)
- Convert to Bitmap, Quick Trace (Vectorization), Edit Bitmap External, Crop Bitmap, Resample DPI, Straighten Image.

### Area 12 — Import, Export & Printing (3 Controls)
- Vector Import (SVG, CDR, AI, PDF, EPS), Export Multi-Format, Publish to PDF (PDF/X-1a, PDF/X-4), Print Preview, Separation Setup.

### Area 13 — Page, Ruler, Guide & Grid Controls (12 Controls)
- Page Navigation, Add Page Before/After, Page Orientation (Portrait, Landscape), Document Rulers, Dynamic Guidelines, Document Grid, Pixel Grid, Snapping (Snap to Objects, Snap to Page, Snap to Grid, Snap to Guidelines).

### Area 14 — Navigation & Zoom (8 Controls)
- Zoom In (`+`), Zoom Out (`-`), Zoom to Selected (`Shift+F2`), Zoom to Fit (`F4`), Zoom to Page (`Shift+F4`), Zoom to Width, Zoom to Height, Pan Hand (`H`).

### Area 15 — Application Settings & Preferences (19 Controls)
- Tools > Options (General, Workspace, Customization, Command Bars, Shortcuts, Color Management), Window Controls (Cascade, Tile Horizontal, Tile Vertical, New Window, Close All).

### Area 16 — Notifications, Errors, Warnings & System States
- Status Bar readout (coordinates, shape dimension, cursor hint), Preflight error badges, Dirty document asterisk, Software renderer fallback notification, Memory budget warning.

### Area 17 — Empty States & Canvas Cues
- Canvas Origin marker, Page shadow outline, Artboard bleed guides, Node anchor points (unselected square, selected solid), Bézier handle tangent diamonds, Bounding box rotation pivots.

### Area 18 — Dialogs & Modal Tools (2 Controls)
- Barcode Wizard (EAN, UPC, Code 128), QR Code Generator (vCard, URL, Text).

---

## 4. DUAL THEME SYSTEM ARCHITECTURE

TRAXELIA implements a native, dual-theme architecture supporting **Dark Mode** (`#07080D`), **Light Mode** (`#FFFFFF`), and **System Auto**.

### 4.1 Strict Canvas Separation Rule
> [!IMPORTANT]
> **CANVAS ARTWORK INTEGRITY GUARANTEE:**  
> Switching between Light and Dark themes dynamically re-skins 100% of the UI chrome (toolbars, dockers, menus, borders, tooltips, dialogs, status bars).  
> **Under no circumstances does a theme switch alter the vector artwork, fills, strokes, or CMYK/RGB swatches on the document canvas.**  
> The canvas desktop background reflects the user's workspace setting, while the document artboard boundary maintains pure fidelity.

### 4.2 Shared Semantic Token Structure (`TraxIconTokens.ts`)

| Semantic Token | Dark Mode (`#07080D`) | Light Mode (`#FFFFFF`) | WCAG Ratio & Usage |
| :--- | :--- | :--- | :--- |
| `primary` | `#00D6E6` (Cyan Traxelia) | `#0090A8` (Deep Cyan) | > 4.5:1 on light panels |
| `secondary` | `#3B82FF` (Support Blue) | `#2563EB` (Cobalt Blue) | Secondary vector handles |
| `accentActive` | `#00D6E6` | `#0090A8` | Active tool indicator & glow |
| `panelBg` | `#0C0E14` | `#F4F4F4` | Dockers, menus, dialog backgrounds |
| `toolbarBg` | `#07080D` | `#EAEAEA` | Lateral toolbar base |
| `border` | `#1E2330` | `#D8D8D8` | Separators and container outlines |
| `separator` | `#1F2433` | `#E0E0E0` | Subtle internal rule lines |
| `tooltipBg` | `#141924` | `#FFFFFF` | High-contrast contextual callouts |
| `selectionSurface` | `rgba(0, 214, 230, 0.15)` | `rgba(0, 144, 168, 0.15)` | Selected button background fill |
| `disabled` | `rgba(248, 250, 252, 0.28)` | `rgba(11, 18, 32, 0.28)` | Inactive tools/actions |
| `stroke` | `#F8FAFC` | `#0B1220` | Base icon stroke geometry |
| `nodeControl` | `#A855F7` (Violet Traxelia) | `#7E22CE` (Deep Violet) | Bézier tangents & smooth handles |
| `special` | `#FF3EC7` (Magenta Traxelia) | `#DB2777` (Deep Magenta) | Highlighted states & cusp nodes |

### 4.3 Runtime Theme Synchronization Bridge

1. **User Action:** User clicks the `#studio-theme-toggle` button in the React lateral toolbar.
2. **Local Storage Persistence:** Both `traxelia_theme` (`'light' | 'dark'`) and `tracedraw.settings` (`{"theme": "light" | "dark"}`) are updated atomically in browser storage.
3. **DOM Attribute:** `document.documentElement.setAttribute('data-theme', theme)` updates global CSS variables.
4. **PostMessage Protocol:** React dispatches `{ type: 'TRAXELIA_THEME_CHANGE', theme }` to the authoritative WASM iframe.
5. **WASM Execution:** The iframe receives the event, aligns its internal egui theme, and re-paints the UI canvas without touching artwork colors.

---

## 5. MASTER CORRESPONDENCE MATRIX

Below is the representative extract of the 364 one-to-one correspondence mappings (the full JSON database is persisted in `scripts/traxelia_master_correspondence_matrix.json`).

| TraceDraw Symbol ID | Source Type | TRAXELIA Canonical ID | Functional Meaning | Interface Location | Status |
| :--- | :--- | :--- | :--- | :--- | :---: |
| `Tool::Pick` | Toolbox | `tool-select` | Primary marquee & object selection | 01. Main Toolbar | **Implemented** |
| `Tool::Shape` | Toolbox | `tool-shape-edit` | Node editing & Bézier manipulation | 01. Main Toolbar | **Implemented** |
| `Tool::Pen` | Toolbox | `tool-pen` | Precise Bézier pen path tool | 01. Main Toolbar | **Implemented** |
| `Tool::Freehand` | Toolbox | `tool-freehand` | Freeform sketch & vector curve | 01. Main Toolbar | **Implemented** |
| `Tool::Rectangle` | Toolbox | `tool-rect` | Parametric rounded rectangle | 01. Main Toolbar | **Implemented** |
| `Tool::Ellipse` | Toolbox | `tool-ellipse` | Orbital ellipse, arc, and pie | 01. Main Toolbar | **Implemented** |
| `Tool::Text` | Toolbox | `tool-text` | Artistic & paragraph text (Master T) | 01. Main Toolbar | **Implemented** |
| `Tool::InteractiveFill` | Toolbox | `tool-fill-interactive` | Gradient, fountain & vector fill | 01. Main Toolbar | **Implemented** |
| `Tool::ColorEyedropper` | Toolbox | `tool-eyedropper` | Spectral color sampling & apply | 01. Main Toolbar | **Implemented** |
| `Tool::Knife` | Toolbox | `tool-knife` | Vector path slicing & knife | 01. Main Toolbar | **Implemented** |
| `Tool::Zoom` | Toolbox | `tool-zoom` | Dynamic optical zoom tool | 01. Main Toolbar | **Implemented** |
| `Pic::Weld` | PropBar/Shaping | `boolean-weld` | Boolean union of closed curves | 09. Vector & Node Ops | **Implemented** |
| `Pic::Trim` | PropBar/Shaping | `boolean-trim` | Subtract target from source | 09. Vector & Node Ops | **Implemented** |
| `Pic::Intersect` | PropBar/Shaping | `boolean-intersect` | Boolean intersection of curves | 09. Vector & Node Ops | **Implemented** |
| `Pic::Simplify` | PropBar/Shaping | `boolean-simplify` | Overlapping shape simplification | 09. Vector & Node Ops | **Implemented** |
| `Pic::FrontMinusBack` | PropBar/Shaping | `boolean-difference` | Front minus back subtraction | 09. Vector & Node Ops | **Implemented** |
| `Pic::BackMinusFront` | PropBar/Shaping | `boolean-exclude` | Back minus front exclusion | 09. Vector & Node Ops | **Implemented** |
| `Pic::Combine` | PropBar/Menu | `path-combine` | Combine into multi-path curve | 09. Vector & Node Ops | **Implemented** |
| `Pic::BreakApart` | PropBar/Menu | `path-break-apart` | Split compound into subpaths | 09. Vector & Node Ops | **Implemented** |
| `Pic::AddNode` | PropBar/Node | `node-add` | Insert vertex on segment | 09. Vector & Node Ops | **Implemented** |
| `Pic::DeleteNode` | PropBar/Node | `node-delete` | Remove vertex and heal curve | 09. Vector & Node Ops | **Implemented** |
| `Pic::JoinNodes` | PropBar/Node | `node-join` | Fuse two endpoints together | 09. Vector & Node Ops | **Implemented** |
| `Pic::BreakCurve` | PropBar/Node | `node-break` | Split path at selected vertex | 09. Vector & Node Ops | **Implemented** |
| `Pic::ToLine` | PropBar/Node | `node-to-line` | Convert curve segment to straight | 09. Vector & Node Ops | **Implemented** |
| `Pic::ToCurve` | PropBar/Node | `node-to-curve` | Convert linear segment to Bézier | 09. Vector & Node Ops | **Implemented** |
| `Pic::NodeCusp` | PropBar/Node | `node-cusp` | Independent angle tangent node | 09. Vector & Node Ops | **Implemented** |
| `Pic::NodeSmooth` | PropBar/Node | `node-smooth` | Collinear continuous tangent node | 09. Vector & Node Ops | **Implemented** |
| `Pic::NodeSymmetrical`| PropBar/Node | `node-symmetrical` | Equal length collinear tangent node | 09. Vector & Node Ops | **Implemented** |
| `Pic::CloseCurve` | PropBar/Node | `path-close` | Connect terminal nodes with line | 09. Vector & Node Ops | **Implemented** |
| `Pic::ReverseDirection`| PropBar/Node | `path-reverse-direction`| Invert winding order of curve | 09. Vector & Node Ops | **Implemented** |
| `Tool::FreeformPick` | Toolbox | `tool-freeform-pick` | Lasso selection of objects | 01. Main Toolbar | *Planned* |
| `Tool::FreeTransform` | Toolbox | `tool-free-transform` | Interactive scale, skew, rotate | 01. Main Toolbar | *Planned* |
| `Tool::Smooth` | Toolbox | `tool-smooth` | Interactive curve smoothing brush | 01. Main Toolbar | *Planned* |
| `Tool::Eraser` | Toolbox | `tool-eraser` | Eraser tool for vector paths | 01. Main Toolbar | *Planned* |
| `Tool::Bezier` | Toolbox | `tool-bezier` | Point-by-point Bézier drawing | 01. Main Toolbar | *Planned* |
| `Tool::Polygon` | Toolbox | `tool-polygon` | Regular polygon and multi-point | 01. Main Toolbar | *Planned* |
| `Tool::Star` | Toolbox | `tool-star` | Complex and standard star generator | 01. Main Toolbar | *Planned* |
| `Tool::DropShadow` | Toolbox | `tool-shadow` | Gaussian drop shadow effect tool | 01. Main Toolbar | *Planned* |
| `Tool::Transparency` | Toolbox | `tool-transparency` | Vector transparency gradient tool | 01. Main Toolbar | *Planned* |
| `DockerTab::Objects` | App Docker | `docker-objects` | Object hierarchy & layer tree | 06. Properties & Dockers | *Planned* |
| `DockerTab::Transformations`| App Docker | `docker-transformations`| Numeric transform inspector | 06. Properties & Dockers | *Planned* |
| `DockerTab::AlignDistribute`| App Docker | `docker-align-distribute`| Alignment & distribution panel | 06. Properties & Dockers | *Planned* |
| `Action::New` | StdBar | `file-new` | Create blank vector document | 02. Main Menus | *Planned* |
| `Action::Save` | StdBar | `file-save` | Save document to disk/storage | 02. Main Menus | *Planned* |
| `Action::Import` | StdBar | `file-import` | Import external vector/bitmap | 12. Import, Export, Print | *Planned* |
| `Action::Export` | StdBar | `file-export` | Export artboard to formats | 12. Import, Export, Print | *Planned* |

---

## 6. PHASED PRODUCTION ROLLOUT PLAN

```mermaid
flowchart LR
    P3A["Phase 3A: Pilot & Architecture\n• 30 Implemented Glyphs\n• Unified Host Spike\n• Dual Theme Tokens"] --> P3B["Phase 3B: Standard Toolbar & Navigation\n• File, Edit, Print Actions\n• Zoom, Pan, View Controls\n• 35 Glyphs"]
    P3B --> P3C["Phase 3C: Property Bar & Align\n• Contextual Coordinates\n• Align & Distribute Glyphs\n• 65 Glyphs"]
    P3C --> P3D["Phase 3D: Dockers & Typography\n• 44 Docker Tabs\n• Text Formatting Suite\n• 72 Glyphs"]
    P3D --> P3E["Phase 3E: Effects, Bitmaps & System\n• Bitmap Tracing\n• Distortion & 3D Extrusion\n• System States (162 Glyphs)"]
```

1. **Phase 3A (Current Status: Delivered & Validated):**
   - 30 Original Signature Icons implemented and active in the unified editor architecture.
   - Dual theme tokens fully expanded in `TraxIconTokens.ts` and `TraxIconTypes.ts`.
   - React lateral toolbar host operational with live bidirectional WASM synchronization.
2. **Phase 3B (Next Milestone — Standard Toolbar & Navigation):**
   - File, Edit, View, Import, Export, and Zoom command icons.
3. **Phase 3C (Property Bar & Alignment):**
   - Contextual object controls, mirror, rotate, corner styles, and alignment matrix.
4. **Phase 3D (Dockers & Typography):**
   - 44 Docker tab headers and complete Corel-grade typography controls.
5. **Phase 3E (Effects, Bitmaps, System States & Dialogs):**
   - Complex vector effects, bitmap tracing, preflight warning badges, and dialog glyphs.

