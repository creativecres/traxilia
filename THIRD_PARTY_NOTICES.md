# THIRD-PARTY SOFTWARE NOTICES AND INFORMATION
## TRAXELIA by CreativeCR

This document lists the third-party open-source software included in or
used by **TRAXELIA — Professional Vector Editor**, with their licenses.

---

### Editing engine

**TraceDraw** — the open-source vector-editing engine TRAXELIA is built on.

- Repository: https://github.com/tracedraw/tracedraw
- License: MIT OR Apache-2.0
- Copyright © 2026 TraceDraw members and contributors
- Full per-dependency attribution: `tracedraw-main/ATTRIBUTION.md`
- In-product credits: Help > Licenses, and `public/td/licenses/` on the web

Notable engine dependencies (see the in-product Licenses dialog for the
complete list): egui/eframe, wgpu/glow/winit, tiny-skia/peniko/vello,
rustybuzz/harfrust/skrifa/fontations/fontdb, unicode-bidi/icu4x, lopdf,
usvg/resvg/roxmltree/svgtypes, image/png/zune-jpeg/gif/tiff/image-webp,
rqrr, wasm-bindgen/js-sys/web-sys, rfd, serde/toml, Boa, Liberation/Noto/
Selawik/TeX Gyre/DejaVu fonts, wooorm/dictionaries.

### Web shell (landing + studio host)

| Package | License | Use |
|---|---|---|
| react / react-dom | MIT | UI framework |
| zustand | MIT | state (theme) |
| lucide-react | ISC | icons |
| tailwindcss | MIT | styling |
| vite, @vitejs/plugin-react, vite-plugin-pwa | MIT | build tooling |
| typescript, eslint, postcss | Apache-2.0 / MIT | build tooling |

All components ship under permissive licenses (MIT, Apache-2.0, BSD-3,
ISC, MPL-2.0, SIL OFL 1.1, Unicode-DFS-2016): commercial distribution,
modification and closed-source use are allowed. No GPL/AGPL code is
integrated into the product.

License texts ship with the product:
`public/td/licenses/LICENSE-MIT.txt` and
`public/td/licenses/LICENSE-APACHE.txt`.
