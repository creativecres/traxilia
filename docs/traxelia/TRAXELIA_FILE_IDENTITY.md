# TRAXELIA — File Identity

## Formato nativo

**Estado real:** el formato nativo de documento existente es **`.logopro`** (serialización propia, validada en `src/core/storage/projectDb.ts`). Permanece **sin cambios** — la compatibilidad con documentos existentes es absoluta.

**`.trx` = propuesta de futura extensión**, no implementada. Recomendación: cuando se adopte, tratarla como *alias* del mismo contenedor (detección por contenido, no por extensión) para que `.logopro` y `.trx` abran indistintamente. No afirmar compatibilidad `.trx` hasta implementarlo.

## Iconos de archivo (maestros SVG)

`public/brand/traxelia/filetypes/`:

| Archivo | Asociación | Estado |
|---|---|---|
| `file-trx.svg` | Documento nativo (placa oscura + T + banda TRX) | Diseñado — pendiente de formato real |
| `file-svg.svg` | SVG import/export | Diseñado (soportado en producto) |
| `file-pdf.svg` | PDF export | Diseñado (soportado) |
| `file-png.svg` | PNG export | Diseñado (soportado) |
| `file-jpg.svg` | JPG export | Diseñado (soportado) |

Construcción: documento 48×60 con esquina plegada; el nativo usa placa grafito + isotipo + etiqueta; los genéricos usan contorno neutro + mini-T cian + etiqueta del formato. **EPS:** no se incluye icono — el formato no está soportado en el producto actual.

## Asociación de archivos (futuro escritorio)

- Windows: `ProgID=Traxelia.Document` → `.trx`/`.logopro`, icono `file-trx` como ICO.
- macOS: `UTType` exportado `es.creativecr.traxelia` conforme a `public.data`.
- Linux: `xdg-mime` + `traxelia-trx.svg` en icon theme.
- PWA: `file_handlers` en el manifest web (propuesta — permite abrir `.trx`/`.logopro`/`.svg` desde el explorador de archivos del SO).

## Regla de compatibilidad

Nunca romper la lectura de `.logopro`. Cualquier evolución de formato llevará detección por firma de contenido antes que por extensión.
