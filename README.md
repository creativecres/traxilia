# TRAXELIA — Professional Vector Editor

*Design beyond the lines.* — A CreativeCR product.

TRAXELIA es un editor de gráficos vectoriales profesional que corre en el
navegador (WASM) y como aplicación nativa de escritorio (Windows).

## Estructura

| Ruta | Qué es |
|---|---|
| `src/website/` | Landing page (ruta `/`) |
| `src/studio/` | Shell del editor: iframe a `/td/` + puente postMessage (ruta `/studio`) |
| `public/td/` | Editor empaquetado: WASM + bindings generados desde `tracedraw-main` |
| `tracedraw-main/` | Fuente del motor de edición (Rust/egui/wgpu, ver `tracedraw-main/AGENTS.md`) |
| `scripts/release-windows.ps1` | Generador de releases Windows (portable zip + instalador Inno Setup) |
| `vendor/` | Herramientas de build: `binaryen` (wasm-opt) y `wasm-bindgen` |
| `docs/traxelia/` | Documentación del producto y plan maestro |

## Desarrollo

```bash
npm install
npm run dev        # Vite dev server en :5174
npm run build      # typecheck + bundle a dist/
npm run lint
```

El editor WASM se construye aparte desde `tracedraw-main/`:

```powershell
cd tracedraw-main
$env:TRACEDRAW_WEB_FONTS = "$PWD\webfonts"
cargo build -p tracedraw --target wasm32-unknown-unknown --profile web
# bindings: vendor/wasm-bindgen-0.2.129/wasm-bindgen.exe
# optimización: vendor/binaryen-version_124/bin/wasm-opt.exe -Os
# deploy: copiar tracedraw.js / tracedraw_bg.wasm a public/td/ y bump sw.js BUILD
```

## Release Windows

```powershell
npm run release:win            # build + portable zip en dist/
.\scripts\release-windows.ps1 -Installer   # + instalador si Inno Setup 6 está instalado
```

## Licencias

TRAXELIA está construido sobre el motor open-source TraceDraw
(MIT/Apache-2.0) y otras librerías permisivas. Créditos completos dentro
del editor: **Ayuda > Licencias**, y en `/td/licenses/` para la versión web.
Ver `THIRD_PARTY_NOTICES.md`.
