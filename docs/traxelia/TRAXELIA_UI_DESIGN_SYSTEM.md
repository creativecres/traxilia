# TRAXELIA — UI Design System

## Principio rector

El canvas es protagonista. La identidad cromática vive en los bordes del producto (chrome, iconos, estados activos) y nunca tiñe el lienzo de trabajo ni compite con los colores del diseño del usuario.

## Aplicación del sistema (estado real)

| Superficie | Estado |
|---|---|
| Barra superior (menús) | Rebrand TRAXELIA + isotipo T; tokens ya tematizados |
| Toolbox | Iconografía propia + tokens (ver TOOLBAR_DESIGN) |
| Reglas / esquina | Tokenizadas (`bg-panel`, `border-main`) |
| Barra de contexto | Tokenizada; botones de estado con `color-mix` accent |
| Tabs de documento | Tokenizadas; activa = acento cyan |
| Flyouts de herramientas | Tokenizados + iconos propios |
| Barra de estado | Tokenizada |
| Dockers / propiedades | Ya usaban `studio-*` tokens — sin cambios necesarios |
| Canvas | Selección cyan `#00D6E6`, paramétrico violeta `#A855F7` (ToolManager) |
| Welcome / modales de marca | Rebrand TRAXELIA + nueva tagline |

## Tokens (src/index.css)

Jerarquía: `@theme` (marca) → `:root` oscuro → `[data-theme="light"]`. Nuevo en TRAXELIA:

```
--color-brand-cyan/blue/violet/magenta   paleta oficial
--color-accent-cyan                       #00D6E6 / #0687A0 (claro)
--color-accent-violet                     #A855F7 / #9333EA
--color-accent-magenta                    #FF3EC7 / #DB1FA8
--color-accent-orange                     ALIAS → violet (compat. referencias)
--color-graphite                          #10151F (placas de marca)
```

`--color-accent-orange` se conserva como alias del violeta para no romper referencias existentes; su valor semántico anterior (parámetro editable) pasa a `--color-accent-violet`.

## Densidad y forma

- Radios: `rounded-md` en botones de herramientas y chips; `rounded-lg` en flyouts; `rounded-2xl` en modales.
- Iconos de herramienta: 16 px en botones 32 px (ratio 1:2) — densidad profesional.
- Transiciones: `transition-colors` estándar; sin animaciones decorativas en herramientas.
- Estados activos: siempre color + forma (ring/fondo), nunca solo tono.

## Tipografía de interfaz

Inter en toda la app; jerarquía por peso (400/500/700/800) y tracking en etiquetas de sección (uppercase 10–11px, tracking 0.18em).

## Pendiente (propuesto, no implementado)

- Sistema de espaciado 4px formal (la app ya lo aproxima).
- Elevaciones catalogadas (sombras de flyout/modal) — hoy `shadow-2xl` ad hoc.
- Componente `Tooltip` unificado (hoy `title=` nativo con TOOL_HINTS).
