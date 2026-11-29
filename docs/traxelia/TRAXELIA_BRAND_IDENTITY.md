# TRAXELIA — Brand Identity

**TRAXELIA** · Professional Vector Editor · *Design beyond the lines.*
A CreativeCR Product.

## Posicionamiento

| Atributo | Valor |
|---|---|
| Nombre | TRAXELIA |
| Categoría | Professional Vector Editor |
| Marca matriz | CreativeCR (CreativeCR.es) |
| Motor | Nova (tecnología CreativeCR) |
| Tagline | Design beyond the lines. |

### Personalidad de marca

- **Creativa** — libertad de trazo, curvas orgánicas.
- **Tecnológica** — motor propio, precisión matemática.
- **Precisa** — nodos, snapping, geometría exacta.
- **Moderna** — superficies limpias, densidad profesional.
- **Profesional** — herramienta de producción, no juguete.
- **Expresiva** — gradiente cian→violeta como firma cromática.

El producto no imita a CorelDRAW ni a Illustrator: su lenguaje es el de CreativeCR — trazo continuo + nodos editables + paleta espectral cian/azul/violeta/magenta.

## Concepto del símbolo: la T vectorial

La **T de TRAXELIA** se construye como un objeto del propio editor:

- **Barra superior** = curva Bézier (arco ascendente sutil, `Q 32 9`), no una línea recta. Representa el trazo libre controlado.
- **Vástago** = segmento vertical terminado en **nodo editable** (rombo violeta) — el punto que el usuario manipula.
- **Extremos de la barra** = nodos circulares cian — los puntos de control del trazo.

Resultado: un monograma que *es* un path editable. La marca comunica el producto sin texto auxiliar.

### Geometría maestra (viewBox 64)

```
Barra:   M10 15 Q32 9 54 15        stroke 7, caps round
Vástago: M32 15 L32 51             stroke 7, caps round
Nodos:   círculos r4 en (10,15) y (54,15)  — cian #00D6E6
Vértice: rombo 10×10 r2 rotado 45° en (32,51) — violeta #A855F7
```

**Continuidad de la T:** la misma construcción se reutiliza en el isotipo (`t-mark.svg`), la T inicial del wordmark (`traxelia-horizontal.svg`), el app icon (`t-appicon.svg`), el favicon (`favicon.svg`, versión simplificada reforzada) y el icono de documento `.trx`. Archivo maestro: `public/brand/traxelia/t-master.svg`.

## Versiones oficiales

| Archivo | Uso |
|---|---|
| `t-master.svg` | Fuente canónica con gradiente — referencia de construcción |
| `t-mark.svg` | Isotipo principal (color sólido + nodo violeta) — UI del producto |
| `t-mark-mono.svg` | Monocromo `currentColor` — una tinta, impresión, grabado |
| `t-appicon.svg` | Icono de aplicación sobre placa grafito (512) |
| `traxelia-horizontal.svg` | Wordmark horizontal, fondos oscuros |
| `traxelia-horizontal-light.svg` | Wordmark horizontal, fondos claros |
| `traxelia-vertical.svg` | Lockup vertical con tagline |
| `traxelia-compact.svg` | Isotipo sobre placa — avatares, superficies pequeñas |

## Área de seguridad y tamaños mínimos

- **Área de seguridad:** ¼ de la altura del símbolo a cada lado (16u en el grid de 64).
- **Mínimo isotipo:** 16 px digital / 4 mm impresión — usar la variante favicon (sin nodos de barra).
- **Mínimo wordmark:** 96 px de ancho.
- **Proporción horizontal:** isotipo : wordmark = 1 : 4 de ancho.

## Usos incorrectos

- No deformar, rotar ni escalar por separado la barra y el vástago.
- No usar el gradiente de comunicación sobre fondos saturados.
- No sustituir la T por una fuente cuando se requiera el símbolo.
- No eliminar el nodo violeta: es el rasgo distintivo.
- No aplicar la versión colorida como dependencia del logotipo principal (la principal es monocromática-capaz).

## Voz

Español neutro en producto (heredado), inglés técnico admisible en materiales de marca. Tono: directo, técnico, sin jerga de marketing. El tagline se usa solo en lockup vertical y portadas.
