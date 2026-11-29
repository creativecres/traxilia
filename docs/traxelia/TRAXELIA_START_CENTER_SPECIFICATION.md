# TRAXELIA — Start Center Specification (Fase D)

Estado: **implementado en Stage 2C** (`NovaWelcomeScreen.tsx`). Esta spec documenta lo construido y lo pendiente.

## Implementado ✅

**Header:** logo TRAXELIA + isotipo T + tagline "DESIGN BEYOND THE LINES." + `A CreativeCR Product` · versión real `v0.0.0-dev` · `ThemeModeSwitch` (claro/oscuro) · botón cerrar.

**Crear documento:** nombre · unidades (px/mm/cm/in, conversión a 96dpi) · ancho/alto · orientación ⇄ · número de páginas (1–99, `engine.addPage()`) · Crear → documento real en NovaEngine → workspace.

**9 presets reales:** A4 · A3 · Carta · Oficio · Tabloide · Tarjeta · Logo · Web HD · Historia (doble clic horizontal → crea directo).

**Abrir:** selector real, `.logopro` + `.novapro`/`.json`; archivos inválidos → error inline honesto.

**Recientes:** projectDb real (miniatura/fecha/tamaño) + historial localStorage · abrir/quitar · sin datos ficticios.

**Tabs:** Recientes · Aprender (12 atajos reales) · Novedades (capacidades Stage 2A–2C reales) · Plantillas (estado vacío honesto).

**Política:** sin publicidad, sin proyectos ficticios, sin acciones falsas, errores inline (no alert).

## Pendiente / spec futuro

| Capacidad | Estado | Nota |
|---|---|---|
| Catálogo de plantillas | ❌ | diseñar `doc.templates` cuando exista motor |
| Preferencias desde Start Center | ❌ | no existe diálogo de preferencias global |
| Localizar archivo en disco | ❌ | no aplicable en web sin File System Access API |
| Miniaturas SVG en recientes | ⚠️ | actual: metadatos; miniatura render pendiente |
| Recuperación explícita de crash | ⚠️ | autosave existe; UI "recuperar sesión" no diferenciada |

## Diseño

- Card central `m-auto` (scroll seguro), max-w ~960px, `overflow-y-auto` en overlay.
- Tokens `studio-*` completos (claro/oscuro verificados).
- `#nova-start-center` root id → selectores E2E aislados del workspace detrás.
