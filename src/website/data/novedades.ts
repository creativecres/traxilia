// TRAXELIA release notes. Each entry is one published update: a version
// label, an optional date, optional featured highlights and the changes it shipped, in Spanish.
export interface NovedadHighlight {
  tag: string;
  title: string;
  description: string;
}

export interface Novedad {
  version: string;
  badge?: string;
  date?: string;
  highlights?: NovedadHighlight[];
  items: string[];
}

export const NOVEDADES: Novedad[] = [
  {
    version: 'TRAXELIA v1.3.0 — Producción Gráfica, Real-ESRGAN 1-Clic y Web Optimizado',
    badge: 'Última versión',
    date: '30 de noviembre de 2026',
    highlights: [
      {
        tag: 'CutContour + Offset (mm)',
        title: 'Contorno de corte con sangrado configurable',
        description:
          'Define el desplazamiento en milímetros (-10 a +25 mm, +2.0 mm listo para stickers y DTF) o 0 mm para corte exacto, con línea magenta #FF00FF de 0.1 mm en 1 paso deshacible.',
      },
      {
        tag: 'Vector Optimizer Live',
        title: 'Métricas Antes vs. Después en tiempo real',
        description:
          'Visualiza al instante cuántos nodos, rutas, micro-ruido y primitivos redujo Vector Optimizer antes de colocar el vector, conectado directamente a los 8 Controles Inteligentes.',
      },
      {
        tag: 'Real-ESRGAN 1-Clic',
        title: 'Instalador IA bajo demanda en TRAXELIA Desktop',
        description:
          'Instala Real-ESRGAN (~43 MB) y restaura bitmaps borrosos con GPU Vulkan directo desde el panel Mejorar del diálogo de trazado o abre el bitmap en tu editor externo.',
      },
      {
        tag: 'WASM Ligero',
        title: 'Compilación web optimizada con LTO',
        description:
          'Motor compilado con perfil web (opt-level="s", LTO completo y sin información de depuración) para cargas notablemente más rápidas en el navegador.',
      },
    ],
    items: [
      'CutContour con offset en milímetros: campo de desplazamiento directo junto a ✂ CutContour en el diálogo de trazado y acción +2.0 mm (Sticker/DTF) en Command Palette (Ctrl+Shift+P).',
      'Informe Antes vs. Después del Vector Optimizer en tiempo real: muestra la reducción exacta de nodos (-%), trazados, ruido y primitivos ajustados según el perfil unificado.',
      'Botón 1-clic de Real-ESRGAN en TRAXELIA Desktop: puente directo WASM ↔ Tauri para descargar el motor (~43 MB), mejorar bitmaps con GPU Vulkan y abrirlos en editor externo.',
      'Optimización de tamaño WASM con perfil web LTO y strip de símbolos de depuración.',
    ],
  },
  {
    version: 'TRAXELIA v1.2.0 — Productividad Pro, CutContour y Command Palette',
    date: '30 de noviembre de 2026',
    highlights: [
      {
        tag: 'Command Palette',
        title: 'Buscador rápido de comandos (Ctrl+Shift+P)',
        description:
          'Lanza cualquier herramienta, acción de Pathfinder, panel o flujo de trazado desde el teclado con búsqueda difusa bilingüe y tolerancia a errores tipográficos.',
      },
      {
        tag: 'CutContour · Vinilo y DTF',
        title: 'Contorno de Corte en 1 clic (#FF00FF)',
        description:
          'Genera automáticamente un contorno exterior limpio en magenta CutContour (0.1 mm, sin relleno) directo desde el diálogo de trazado o Command Palette.',
      },
      {
        tag: 'Desktop Avanzado',
        title: 'Instalador Real-ESRGAN bajo demanda + Edit Bitmap',
        description:
          'Descarga el paquete Real-ESRGAN desde TRAXELIA Desktop sin inflar el instalador base y abre cualquier mapa de bits en tu editor externo favorito.',
      },
      {
        tag: 'Flujo Completo',
        title: 'Pathfinder, rueda en contornos y texto vertical',
        description:
          'Acceso directo en barra de propiedades a Soldar/Recortar/Intersecar/Boundary, ajuste de grosor con la rueda del mouse, alineación vertical de texto y preservación de efectos al desagrupar.',
      },
    ],
    items: [
      'TRAXELIA Command Palette (Ctrl+Shift+P): paleta de comandos flotante con navegación por teclado, 40+ acciones y búsqueda tolerante a errores tipográficos en español e inglés.',
      'Contorno de Corte (CutContour): botón ✂ CutContour en el diálogo de trazado y en Command Palette para generar líneas de corte exterior (#FF00FF · 0.1 mm) listas para vinilo, DTF y corte láser.',
      'Repetir Último Trazado (1 clic): accesible al instante desde Command Palette y el menú Mapas de bits > Trazar.',
      'Instalación bajo demanda de Real-ESRGAN (`install_realesrgan_pack`) y puente nativo Edit Bitmap (`edit_bitmap_external`) integrados en TRAXELIA Desktop.',
      'Suite completa de precisión verificada: Pathfinder + Boundary en barra de propiedades, grosor de contorno con rueda del mouse, alineación vertical en cajas de texto y preservación de efectos al desagrupar.',
    ],
  },
  {
    version: 'TRAXELIA v1.1.0 — Motor de Vectorización Inteligente',
    date: '30 de noviembre de 2026',
    highlights: [
      {
        tag: 'Vector Optimizer',
        title: 'Geometría limpia lista para producción',
        description:
          'Post-procesamiento automático que elimina nodos redundantes (RDP), micro-ruido y duplicados, unifica colores en CIE Lab ΔE y reconstruye círculos, elipses y rectángulos preservando agujeros y transparencias.',
      },
      {
        tag: 'Smart Image Analysis',
        title: 'Reconocimiento automático en < 20 ms',
        description:
          'Analiza la imagen al instante para detectar si es Logotipo, Ilustración, Line Art o Fotografía y aplica el flujo ideal con 1 clic en «Analizar y Auto-Configurar».',
      },
      {
        tag: '8 Controles + HUD °',
        title: 'Control profesional y rotación exacta',
        description:
          '8 controles unificados (Color, Detalle, Ruido, Suavizado, Nodos, Bordes, Regiones y Transparencia) más un HUD visual en el lienzo que muestra el ángulo exacto en grados (°) al rotar texto u objetos.',
      },
      {
        tag: 'Windows Nativo',
        title: 'Instalador en español, Auto-Updater y Real-ESRGAN',
        description:
          'Instalador Windows 100% offline con fuentes embebidas, actualizaciones automáticas firmadas con Ed25519, asociación .trx/.tdraw y puente nativo para restaurar imágenes con Real-ESRGAN.',
      },
    ],
    items: [
      'Vector Optimizer integrado en TRAXELIA Trace y VTracer: reduce drásticamente la cantidad de nodos y formas innecesarias sin deformar el diseño original.',
      'Smart Image Analysis (< 20 ms): recomienda automáticamente la configuración óptima según el tipo de imagen (Logotipo, Ilustración, Line Art o Fotografía) manteniendo control total para ajustar cada parámetro.',
      '8 Controles Inteligentes Unificados en el diálogo de trazado: Color Intelligence, Detail Preservation, Noise Reduction, Curve Smoothing, Node Optimization, Edge Precision, Region Detection y Transparency Preservation.',
      'HUD visual de rotación en el lienzo (°): al girar texto o cualquier objeto aparece un arco guía cian, pivote magenta y una pastilla flotante con los grados exactos en tiempo real.',
      'Puente nativo Real-ESRGAN en TRAXELIA Desktop: permite restaurar y ampliar imágenes localmente antes de vectorizar cuando el motor está disponible en el equipo.',
      'TRAXELIA Desktop v1.1.0 con Auto-Updater Ed25519: las copias instaladas en Windows detectan nuevas versiones automáticamente, verifican la firma criptográfica y actualizan en 1 clic.',
      'Iconografía oficial TRAXELIA de 4 colores en barra de herramientas, favicon e instalador nativo de Windows.',
    ],
  },
  {
    version: 'v1.0.x — En el editor',
    date: 'Lanzamiento base',
    items: [
      'Patrones paramétricos: Objeto › Patrón crea repeticiones lineales, radiales y en cuadrícula de un símbolo; la disposición se edita en vivo desde el panel de Símbolos y la master editada llega a todas las copias.',
      'Símbolos completos: crear, insertar, renombrar, editar la definición en el sitio (Finalizar/Cancelar), actualizar la master, reemplazar instancias por otro símbolo, duplicar como variante independiente y guardarlos en el Shelf como biblioteca.',
      'ADN de diseño: el panel de Símbolos captura la paleta, los estilos de color, los estilos de objeto y los símbolos del documento como instantánea reutilizable; Aplicar añade lo que falta sin tocar el artwork, en cualquier dibujo.',
      'Motor de contexto: nuevo panel Contexto que sugiere operaciones según la selección (unir trazados abiertos, llevar colores a la paleta del documento, convertir instancias repetidas en patrón); cada sugerencia se aplica como un paso deshacible.',
      'Restricciones: Objeto › Restricciones mantiene relaciones geométricas vivas — centrar en la página, mismo ancho, alto o centro que otro objeto — que el motor re-suelve dentro del mismo paso de deshacer tras cada cambio.',
      'Contornear trazado (Offset Path): Objeto › Contornear trazado engrosa o adelgaza el contorno de los objetos de forma no destructiva — la geometría original sigue editable hasta Convertir a curvas; distancia en mm reales, esquinas mitradas, redondas o cortadas.',
      'Desgarabatar (Roughen): nuevo efecto no destructivo que agita el contorno con ruido suave — cantidad, escala y semilla editables, la geometría original sigue editable.',
      'Aceleración por GPU: los difuminados grandes (sombras y desvanecidos) corren en la tarjeta gráfica cuando el equipo la tiene, con resultado idéntico y respaldo automático en CPU.',
      'Reducir nodos (Reduce Nodes): nuevo efecto no destructivo que elimina los puntos del contorno que se desvían menos que una tolerancia de una línea recta, volviendo a ajustar las curvas suaves — la geometría original sigue editable.',
      'Curvar (Bend): nuevo efecto no destructivo que enrolla el contorno en un arco de ángulo configurable — el material conserva su longitud, grupos enteros se curvan como una sola pieza, la geometría original sigue editable.',
      'Preflight de producción: el panel Contexto revisa el documento y señala trazados abiertos, trazos finos, objetos fuera de página, objetos sin pintar y posibles duplicados, cada uno seleccionable con un clic.',
      'Booleanos completos: además de Unir, Recortar, Intersectar y las diferencias, el menú Objeto › Combinar formas suma Excluir (XOR) y Dividir, con deshacer nativo.',
      'Armonías de color: la paleta del documento genera esquemas Complementaria, Análoga, Triádica, Tetrádica, Complementaria dividida y Monocromática desde el color actual.',
      'Vectorización inteligente: motor VTracer con controles propios (preset, clustering, colores máximos, simplificación) y preparación de fondo.',
    ],
  },
  {
    version: 'Reciente',
    items: [
      'Corrección de nombres y extensiones: se solucionaron problemas donde los nombres de archivos en alfabetos de derecha a izquierda (como hebreo o árabe) ocultaban la extensión.',
      'Preservación de caracteres: las funciones de guardado automático, "Enviar a" y la impresión ahora conservan las letras, acentos y marcas vocálicas originales en lugar de reemplazarlas por guiones bajos.',
      'Tipografía del sistema: la interfaz utiliza fuentes del sistema para idiomas como el hebreo, evitando que los nombres aparezcan como cuadros en el cuadro de diálogo de guardado, las pestañas y la lista de archivos recientes.',
      'Fusión de impresión (Print Merge): se optimizó el comportamiento al solicitar documentos fusionados cuando el archivo resultante sigue abierto y sin modificar.',
    ],
  },
];
