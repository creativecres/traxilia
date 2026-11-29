# TRAXELIA — Logo System

Especificación técnica del sistema de logotipo. Fuente canónica: `public/brand/traxelia/`.

## Construcción

Grid base 64×64 u. Todos los trazos comparten cap redondo y unión redonda.

| Elemento | Path | Trazo | Color |
|---|---|---|---|
| Barra (Bézier) | `M10 15 Q32 9 54 15` | 7u | #00D6E6 o gradiente |
| Vástago | `M32 15 L32 51` | 7u | #00D6E6 o gradiente |
| Nodo barra ×2 | círculo r4 @ (10,15), (54,15) | fill | #00D6E6 |
| Nodo vértice | rombo 10×10 r2 @ (32,51) rot45° | fill | #A855F7 |

**Gradiente oficial (comunicación):**
`#00D6E6 (0%) → #3B82FF (55%) → #A855F7 (100%)`, vector (10,10)→(54,54).

## Variantes por fondo

| Contexto | Variante | Notas |
|---|---|---|
| Fondos oscuros | `t-mark.svg` / `traxelia-horizontal.svg` | Trazo cian puro; nodo violeta |
| Fondos claros | `traxelia-horizontal-light.svg` | Stops oscurecidos (#00A8B8 / #2563EB / #9333EA) para contraste |
| Una tinta | `t-mark-mono.svg` | `currentColor`: hereda el color del contexto |
| App icon | `t-appicon.svg` | Placa `#0D1119→#10151F`, radio 112/512, T con gradiente |
| < 20 px | `favicon.svg` | Sin nodos de barra, trazo reforzado 7.5/64 |
| Avatar/social | `traxelia-compact.svg` | Placa redondeada, isotipo centrado |

## La T en el wordmark

El wordmark compone la T maestra + "RAXELIA" en Inter 800, tracking 2 (38pt en el lienzo de 320×64). La T vectorial **no es una fuente**: es la misma geometría del isotipo, garantizando continuidad de la letra en símbolo, texto, icono y favicon.

## Regeneración

Los derivados raster (favicon.ico, PNGs de aplicación, PWA) se generan desde los SVG maestros con:

```
node scripts/brand/rasterize-icons.cjs   # requiere Chrome con --remote-debugging-port=9222
```

No editar PNGs a mano: modificar el SVG maestro y rasterizar de nuevo.

## Tamaños mínimos

- Isotipo completo (con nodos): ≥ 24 px.
- Favicon simplificado: ≥ 12 px.
- Wordmark: ≥ 96 px ancho.
- App icon: se entrega 512; el sistema rasteriza 16–512.

## Reglas de composición

- Nunca colocar el símbolo sobre imágenes complejas sin placa (`traxelia-compact.svg`).
- El nodo violeta es inseparable del símbolo.
- Espaciado isotipo→wordmark: 10u (en grid 64).
