# TRAXELIA — Color & Typography

## Paleta de marca

| Rol | Token | Oscuro | Claro | Uso |
|---|---|---|---|---|
| Primario / acento | `--color-accent-cyan`, `--color-brand-cyan` | `#00D6E6` | `#0687A0` | Selección, estados activos, caret, firma T |
| Secundario | `--color-accent-blue` | `#3B82FF` | `#2563EB` | Guías estructurales, información |
| Paramétrico / énfasis | `--color-accent-violet` | `#A855F7` | `#9333EA` | Nodos editables, rotación, puntos paramétricos |
| Expresivo | `--color-accent-magenta` | `#FF3EC7` | `#DB1FA8` | Acentos puntuales de comunicación (uso limitado en UI) |
| Grafito marca | `--color-graphite` | `#10151F` | `#10151F` | Placas de icono, textura de marca |

**Regla de convivencia:** el gradiente cian→azul→violeta→magenta pertenece a la *marca* (logotipo, splash, comunicación). La interfaz usa cian + violeta como acentos sobre superficies neutras para no competir con el arte del usuario en el canvas.

## Superficies (tokens existentes, conservados)

Dark: `--color-bg-app #07080d` · `bg-header #0b0d14` · `bg-surface #111420` · `bg-panel #0d0f18` · `bg-panel-header #141826` · `bg-input #141724`.
Light: `bg-app #f1f5f9` · `bg-header/surface #ffffff` · `bg-panel #f8fafc` · `bg-panel-header #f1f5f9`.

Texto: `text-primary`, `text-secondary`, `text-muted` (ya tematizados). Bordes: `border-main`, `border-subtle`.

## Semántica de canvas (ToolManager)

| Elemento | Antes | Ahora |
|---|---|---|
| Selección / marquee / handles | `#48D2C9` | `#00D6E6` |
| Rotación / parámetros / nodos edición | `#F18A42` | `#A855F7` |
| Grafito estructural (stems, guías duras) | `#26383D` | `#10151F` |

## Accesibilidad

- `#00D6E6` sobre `#0d0f18` ≈ 10:1 — cumple AAA para texto grande y elementos de UI.
- En tema claro el acento se oscurece a `#0687A0` (≈ 4.6:1 sobre blanco) — AA para texto.
- Los estados activos nunca dependen solo del color: llevan anillo (`ring`) + fondo `color-mix 18%`.
- El canvas mantiene blanco neutro `#ffffff`: los acentos de marca no tiñen el área de trabajo.

## Tipografía

- **Interfaz:** Inter (system-ui fallback) — ya es la pila del producto.
- **Wordmark:** Inter 800, tracking +2/38pt — componer siempre con la T maestra vectorial.
- **Numérico/cotas:** Inter tabular cuando sea posible.
- No usar el wordmark como fuente de texto: la T solo existe como vector de marca.
