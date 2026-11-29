# TRAXELIA — Asset Registry

Registro de activos de marca y sus usos. Maestros siempre SVG.

## public/brand/traxelia/

| Asset | Tipo | Usa | Referenciado por |
|---|---|---|---|
| `t-master.svg` | Maestro | Referencia de construcción + gradiente | Documentación |
| `t-mark.svg` | Isotipo | Identidad en producto | `index.html` (landing), `public/td/licenses/index.html` |
| `t-mark-mono.svg` | Isotipo mono | Una tinta, `currentColor` | Comunicación, futuro impreso |
| `t-appicon.svg` | App icon | Fuente de rasters app | Generación de iconos |
| `traxelia-horizontal.svg` | Wordmark | Fondos oscuros | Comunicación, about |
| `traxelia-horizontal-light.svg` | Wordmark | Fondos claros | Comunicación |
| `traxelia-vertical.svg` | Lockup + tagline | Portadas, splash | Comunicación |
| `traxelia-compact.svg` | Isotipo+placa | Avatares, social | Comunicación |
| `filetypes/file-{trx,svg,pdf,png,jpg}.svg` | Iconos archivo | Identidad de documento | Futura asociación de archivos |

## public/ (rasters generados — NO editar a mano)

| Asset | Tamaño | Generado desde | Consumido por |
|---|---|---|---|
| `favicon.svg` | 64 | Manual (T simplificada) | `index.html`, manifest |
| `favicon-16x16.png` | 16 | `favicon.svg` | `index.html` |
| `favicon-32x32.png` | 32 | `favicon.svg` | `index.html` |
| `favicon.ico` | 16+32+48 | `favicon.svg` | `index.html`, manifest includeAssets |
| `apple-touch-icon.png` | 180 | `t-appicon.svg` | `index.html`, manifest |

## public/brand/landing/

Imágenes webp de la landing (`lucka-hero`, `editor-lion-showcase`,
`lucka-resting-alpha`) — referenciadas por `src/website/` y los meta
`og:`/`twitter:` de `index.html`.

## Nota

Los activos heredados VECTRA (`public/brand/vectra-*.svg`) fueron
retirados del repositorio: el producto vigente es TRAXELIA y ningún
componente los referenciaba.
