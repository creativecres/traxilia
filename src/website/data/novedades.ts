// TRAXELIA release notes. Each entry is one published update: a version
// label, an optional date and the changes it shipped, in Spanish.
export interface Novedad {
  version: string;
  date?: string;
  items: string[];
}

export const NOVEDADES: Novedad[] = [
  {
    version: 'En el editor',
    date: 'Actualización en curso',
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
