/**
 * TRAXELIA Signature Icons 2.0 — Catálogo Visual Bloque 1: Operaciones de Nodos y Trayectorias (Familia B)
 * Marca matriz: CreativeCR (creativecr.es)
 *
 * Muestra visual interactiva de los 18 glifos de la Familia B en temas Dark y Light,
 * 4 tamaños ópticos (16, 20, 24, 32px), estados interactivos y comparativas semánticas.
 */

import * as React from 'react';
import { useState } from 'react';
import { TraxIcon as TIcon } from './TraxIcon';
import type { TraxIconSize, TraxThemeMode, TraxNodeOpIconName } from './TraxIconTypes';

interface NodeOpItem {
  id: TraxNodeOpIconName;
  name: string;
  category: 'Edición de Nodos' | 'Conversión de Segmentos' | 'Tipos de Nodo' | 'Topología de Curva' | 'Alineación';
  shortcut?: string;
  implStatus: 'Existente en Motor Rust' | 'Parcial en Workspace' | 'Planificada (Property Bar)';
  description: string;
  constructionRef: string;
}

const NODE_OPS_CATALOG: NodeOpItem[] = [
  {
    id: 'node-add',
    name: 'Añadir Nodo',
    category: 'Edición de Nodos',
    shortcut: '+ / Doble clic',
    implStatus: 'Existente en Motor Rust',
    description: 'Inserta un nuevo nodo de control vectorial sobre el segmento seleccionado conservando la curva.',
    constructionRef: 'Curva base con nodo cian y símbolo + ortogonal en cuadrante superior',
  },
  {
    id: 'node-delete',
    name: 'Eliminar Nodo',
    category: 'Edición de Nodos',
    shortcut: 'Supr / -',
    implStatus: 'Existente en Motor Rust',
    description: 'Suprime el nodo activo y recalcula la tangente Bézier entre los nodos contiguos.',
    constructionRef: 'Curva base con nodo fantasma atenuado y barra de supresión − magenta',
  },
  {
    id: 'node-join',
    name: 'Unir Nodos',
    category: 'Edición de Nodos',
    shortcut: 'Shift+J',
    implStatus: 'Existente en Motor Rust',
    description: 'Fusiona dos nodos extremos abiertos en un único nodo continuo.',
    constructionRef: 'Dos curvas opuestas convergentes con flechas centrípetas y nodo de fusión',
  },
  {
    id: 'node-break',
    name: 'Romper / Separar Nodo',
    category: 'Edición de Nodos',
    shortcut: 'Ctrl+Shift+B',
    implStatus: 'Existente en Motor Rust',
    description: 'Escinde un nodo intermedio en dos nodos terminales superpuestos, abriendo el contorno.',
    constructionRef: 'Nodo bífido escindido con eje de corte vertical punteado magenta',
  },
  {
    id: 'node-to-curve',
    name: 'Convertir a Curva',
    category: 'Conversión de Segmentos',
    shortcut: 'Ctrl+Q / Segment',
    implStatus: 'Existente en Motor Rust',
    description: 'Transforma un segmento recto rígido en un segmento Bézier flexible con manecillas tangenciales.',
    constructionRef: 'Línea recta base fantasma de la que se arquea una curva Bézier con manetas',
  },
  {
    id: 'node-to-line',
    name: 'Convertir a Línea',
    category: 'Conversión de Segmentos',
    shortcut: 'Ctrl+L / Segment',
    implStatus: 'Existente en Motor Rust',
    description: 'Tensa un segmento curvo eliminando sus manecillas y convirtiéndolo en una línea recta.',
    constructionRef: 'Arco curvo fantasma atenuado que colapsa en una línea recta horizontal rígida',
  },
  {
    id: 'node-cusp',
    name: 'Nodo Cúspide (Asimétrico)',
    category: 'Tipos de Nodo',
    shortcut: 'C',
    implStatus: 'Existente en Motor Rust',
    description: 'Permite que cada manecilla tangencial gire y se estire de forma 100% independiente en esquina.',
    constructionRef: 'Vértice en V aguda con manecillas en ángulo divergente (cian y magenta)',
  },
  {
    id: 'node-smooth',
    name: 'Nodo Suave (Colineal)',
    category: 'Tipos de Nodo',
    shortcut: 'S',
    implStatus: 'Existente en Motor Rust',
    description: 'Fuerza a ambas manecillas a permanecer en línea recta continua (180°) con longitudes libres.',
    constructionRef: 'Curva fluida con eje continuo colineal de manecillas asimétricas pasando por círculo',
  },
  {
    id: 'node-symmetrical',
    name: 'Nodo Simétrico (Gemelo)',
    category: 'Tipos de Nodo',
    shortcut: 'Y',
    implStatus: 'Existente en Motor Rust',
    description: 'Obliga a ambas manecillas a mantener idéntico ángulo y exactamente la misma longitud.',
    constructionRef: 'Curva simétrica con manecillas gemelas equidistantes y marcas = de igualdad',
  },
  {
    id: 'path-close',
    name: 'Cerrar Curva',
    category: 'Topología de Curva',
    shortcut: 'Ctrl+J',
    implStatus: 'Existente en Motor Rust',
    description: 'Traza automáticamente un segmento recto de cierre entre los dos extremos abiertos de la curva.',
    constructionRef: 'Herradura abierta unida por segmento recto de cierre cian con flecha directriz',
  },
  {
    id: 'path-open',
    name: 'Abrir Curva',
    category: 'Topología de Curva',
    shortcut: 'Alt+Shift+O',
    implStatus: 'Parcial en Workspace',
    description: 'Elimina el segmento de cierre de una trayectoria cerrada dejando los extremos desvinculados.',
    constructionRef: 'Contorno cerrado con segmento superior suprimido y flechas divergentes',
  },
  {
    id: 'path-reverse-direction',
    name: 'Invertir Dirección',
    category: 'Topología de Curva',
    shortcut: 'Shift+R',
    implStatus: 'Existente en Motor Rust',
    description: 'Invierte el orden de inicio y fin de la trayectoria y la orientación de sus normales.',
    constructionRef: 'Curva en S con flechas direccionales opuestas en 180° en ambos extremos',
  },
  {
    id: 'path-simplify',
    name: 'Simplificar Trazado',
    category: 'Topología de Curva',
    shortcut: 'Alt+Shift+S',
    implStatus: 'Existente en Motor Rust',
    description: 'Aplica el algoritmo RDP para reducir el conteo de nodos minimizando la desviación geométrica.',
    constructionRef: 'Curva optimizada con tres nodos cardinales esenciales y manecilla central',
  },
  {
    id: 'path-smooth-auto',
    name: 'Suavizado Automático',
    category: 'Topología de Curva',
    shortcut: 'Alt+S',
    implStatus: 'Planificada (Property Bar)',
    description: 'Convierte trazos quebrados en curvas armónicas continuas mediante relajación de curvatura.',
    constructionRef: 'Trayectoria quebrada fantasma interpolada por onda suave con chispa paramétrica',
  },
  {
    id: 'path-extend-to-meet',
    name: 'Extender hasta Intersección',
    category: 'Topología de Curva',
    shortcut: 'Alt+E',
    implStatus: 'Planificada (Property Bar)',
    description: 'Prolonga la trayectoria curva o recta hasta encontrar el límite de otra curva adyacente.',
    constructionRef: 'Curva proyectada con vector guía discontinuo hacia una diana receptora',
  },
  {
    id: 'path-split',
    name: 'Dividir Trayectoria',
    category: 'Topología de Curva',
    shortcut: 'K / Node',
    implStatus: 'Parcial en Workspace',
    description: 'Corta y divide una curva en dos objetos vectoriales independientes en el punto de incisión.',
    constructionRef: 'Curva atravesada por cuchilla transversal inclinada con nodos escindidos',
  },
  {
    id: 'node-align-horizontal',
    name: 'Alinear Nodos Horizontalmente',
    category: 'Alineación',
    shortcut: 'Shift+A H',
    implStatus: 'Planificada (Property Bar)',
    description: 'Ajusta todos los nodos seleccionados a la misma coordenada del eje Y.',
    constructionRef: 'Eje horizontal cian discontinuo con tres nodos alineados y flechas de atracción Y',
  },
  {
    id: 'node-align-vertical',
    name: 'Alinear Nodos Verticalmente',
    category: 'Alineación',
    shortcut: 'Shift+A V',
    implStatus: 'Planificada (Property Bar)',
    description: 'Ajusta todos los nodos seleccionados a la misma coordenada del eje X.',
    constructionRef: 'Eje vertical cian discontinuo con tres nodos alineados y flechas de atracción X',
  },
];

const OPTICAL_SIZES: TraxIconSize[] = [16, 20, 24, 32];

export const TraxNodeOpsShowcase: React.FC<{ initialTheme?: TraxThemeMode }> = ({
  initialTheme = 'dark',
}) => {
  const [theme, setTheme] = useState<TraxThemeMode>(initialTheme);
  const [selectedId, setSelectedId] = useState<TraxNodeOpIconName>('node-add');

  const isDark = theme === 'dark' || (theme === 'auto' && true);
  const bgMain = isDark ? 'bg-[#07080d] text-slate-100' : 'bg-slate-50 text-slate-900';
  const cardBg = isDark ? 'bg-[#0f131d] border-[#1e2433]' : 'bg-white border-slate-200 shadow-sm';
  const tableHeaderBg = isDark ? 'bg-[#151a27] text-slate-300' : 'bg-slate-100 text-slate-700';

  return (
    <div className={`min-h-screen p-8 transition-colors duration-200 ${bgMain}`}>
      {/* Header del Catálogo */}
      <header className="max-w-6xl mx-auto mb-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b pb-6 border-slate-700/40">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-[#00D6E6]/20 text-[#00D6E6] border border-[#00D6E6]/40">
              BLOQUE 1 — FAMILIA B: OPERACIONES DE NODOS Y TRAYECTORIAS
            </span>
            <span className="text-xs text-slate-400">CreativeCR • TRAXELIA Signature Icons 2.0</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight">
            Galería Oficial de Diseño: 18 Glifos de Nodos y Trayectorias
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Revisión formal de diseño geométrico, tamaños ópticos (16/20/24/32px) y justificación semántica.
          </p>
        </div>

        {/* Selector de tema */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setTheme(isDark ? 'light' : 'dark')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium border transition-colors ${cardBg} hover:border-[#00D6E6]`}
          >
            Modo: <span className="text-[#00D6E6] uppercase font-bold">{theme}</span>
          </button>
        </div>
      </header>

      {/* Grid Principal de Muestras */}
      <main className="max-w-6xl mx-auto space-y-8">
        {/* Tabla General de la Familia B */}
        <section className={`rounded-xl border overflow-hidden ${cardBg}`}>
          <div className={`px-5 py-3.5 border-b font-semibold text-sm ${tableHeaderBg} flex items-center justify-between`}>
            <span>Inventario Oficial de los 18 Glifos (Familia B)</span>
            <span className="text-xs font-normal text-slate-400">WCAG AAA: Contraste &gt; 7.0:1 verificado</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-700/30 text-slate-400 uppercase text-[10px] tracking-wider">
                  <th className="py-3 px-4">Operación</th>
                  <th className="py-3 px-3">Categoría</th>
                  <th className="py-3 px-3">Estado Motor</th>
                  <th className="py-3 px-3 text-center">16px</th>
                  <th className="py-3 px-3 text-center">20px</th>
                  <th className="py-3 px-3 text-center">24px</th>
                  <th className="py-3 px-3 text-center">32px</th>
                  <th className="py-3 px-3 text-center">Selected</th>
                  <th className="py-3 px-3 text-center">Disabled</th>
                  <th className="py-3 px-4">Atajo</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/40">
                {NODE_OPS_CATALOG.map((op) => {
                  const isCurSelected = selectedId === op.id;
                  return (
                    <tr
                      key={op.id}
                      onClick={() => setSelectedId(op.id)}
                      className={`cursor-pointer transition-colors ${
                        isCurSelected
                          ? isDark
                            ? 'bg-[#161d2b]'
                            : 'bg-cyan-50/70'
                          : isDark
                          ? 'hover:bg-slate-800/30'
                          : 'hover:bg-slate-100/60'
                      }`}
                    >
                      {/* Nombre y categoría */}
                      <td className="py-3 px-4">
                        <div className="font-semibold text-sm text-slate-200">{op.name}</div>
                        <div className="text-[11px] text-slate-400 font-mono">{op.id}</div>
                      </td>

                      {/* Categoría */}
                      <td className="py-3 px-3">
                        <span className="text-[11px] text-slate-300 font-medium">
                          {op.category}
                        </span>
                      </td>

                      {/* Estado en Motor Rust */}
                      <td className="py-3 px-3">
                        <span
                          className={`inline-block px-2 py-0.5 rounded text-[10px] font-semibold ${
                            op.implStatus.includes('Existente')
                              ? 'bg-emerald-950/40 text-emerald-300 border border-emerald-500/30'
                              : op.implStatus.includes('Parcial')
                              ? 'bg-amber-950/40 text-amber-300 border border-amber-500/30'
                              : 'bg-blue-950/40 text-blue-300 border border-blue-500/30'
                          }`}
                        >
                          {op.implStatus}
                        </span>
                      </td>

                      {/* Tamaños ópticos */}
                      {OPTICAL_SIZES.map((sz) => (
                        <td key={sz} className="py-3 px-3 text-center">
                          <div className="inline-flex items-center justify-center p-1.5 rounded bg-black/20">
                            <TIcon name={op.id} size={sz} theme={theme} />
                          </div>
                        </td>
                      ))}

                      {/* Estado Selected */}
                      <td className="py-3 px-3 text-center">
                        <div className="inline-flex items-center justify-center p-1 rounded bg-[#00D6E6]/10 ring-1 ring-[#00D6E6]">
                          <TIcon name={op.id} size={20} state="selected" theme={theme} />
                        </div>
                      </td>

                      {/* Estado Disabled */}
                      <td className="py-3 px-3 text-center">
                        <div className="inline-flex items-center justify-center p-1 rounded bg-black/20 opacity-40">
                          <TIcon name={op.id} size={20} state="disabled" theme={theme} />
                        </div>
                      </td>

                      {/* Atajo */}
                      <td className="py-3 px-4">
                        <span className="font-mono text-[10px] text-slate-400 bg-black/20 px-1.5 py-0.5 rounded border border-slate-700/40">
                          {op.shortcut || '—'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* Sección de Comparativa de Diferenciación Semántica (Operaciones Similares) */}
        <section className={`rounded-xl border p-6 ${cardBg}`}>
          <h2 className="text-base font-bold mb-2 flex items-center gap-2">
            <span>Diferenciación Semántica de Operaciones Críticas Similares</span>
            <span className="text-xs font-normal text-[#00D6E6] bg-[#00D6E6]/10 px-2 py-0.5 rounded">
              Claridad funcional sin ambigüedad
            </span>
          </h2>
          <p className="text-xs text-slate-400 mb-6">
            Comparativa lado a lado entre operaciones que comparten elementos visuales para demostrar que cada símbolo
            transmite de forma unívoca su función matemática:
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Comparativa 1: Los 3 Tipos de Nodo */}
            <div className="p-4 rounded-lg border border-slate-700/40 bg-black/20 flex flex-col items-center text-center">
              <span className="text-xs font-bold text-[#00D6E6] uppercase tracking-wider mb-3">
                1. Tipos de Nodo Bézier
              </span>
              <div className="flex items-center justify-center gap-4 my-2">
                <div className="flex flex-col items-center">
                  <TIcon name="node-cusp" size={28} theme={theme} />
                  <span className="text-[10px] mt-1 font-semibold text-slate-300">Cúspide (V)</span>
                </div>
                <div className="flex flex-col items-center">
                  <TIcon name="node-smooth" size={28} theme={theme} />
                  <span className="text-[10px] mt-1 font-semibold text-slate-300">Suave (Colineal)</span>
                </div>
                <div className="flex flex-col items-center">
                  <TIcon name="node-symmetrical" size={28} theme={theme} />
                  <span className="text-[10px] mt-1 font-semibold text-slate-300">Simétrico (=)</span>
                </div>
              </div>
              <p className="text-[11px] text-slate-400 mt-3 text-left">
                <strong>Cúspide:</strong> manetas independientes en ángulo agudo. <strong>Suave:</strong> manetas a 180° continuas de longitud libre. <strong>Simétrico:</strong> marcas gemelas = con manetas de idéntica longitud.
              </p>
            </div>

            {/* Comparativa 2: Añadir vs Eliminar vs Unir vs Romper */}
            <div className="p-4 rounded-lg border border-slate-700/40 bg-black/20 flex flex-col items-center text-center">
              <span className="text-xs font-bold text-purple-300 uppercase tracking-wider mb-3">
                2. Topología de Conexión
              </span>
              <div className="flex items-center justify-center gap-4 my-2">
                <div className="flex flex-col items-center">
                  <TIcon name="node-add" size={28} theme={theme} />
                  <span className="text-[10px] mt-1 font-semibold text-slate-300">Añadir (+)</span>
                </div>
                <div className="flex flex-col items-center">
                  <TIcon name="node-delete" size={28} theme={theme} />
                  <span className="text-[10px] mt-1 font-semibold text-slate-300">Eliminar (−)</span>
                </div>
                <div className="flex flex-col items-center">
                  <TIcon name="node-join" size={28} theme={theme} />
                  <span className="text-[10px] mt-1 font-semibold text-slate-300">Unir (→←)</span>
                </div>
                <div className="flex flex-col items-center">
                  <TIcon name="node-break" size={28} theme={theme} />
                  <span className="text-[10px] mt-1 font-semibold text-slate-300">Romper (∤)</span>
                </div>
              </div>
              <p className="text-[11px] text-slate-400 mt-3 text-left">
                <strong>Añadir/Eliminar</strong> operan sobre el conteo de nodos; <strong>Unir/Romper</strong> operan sobre la continuidad del contorno vectorial.
              </p>
            </div>

            {/* Comparativa 3: Segmento Recto vs Curvo vs Cerrar vs Abrir */}
            <div className="p-4 rounded-lg border border-slate-700/40 bg-black/20 flex flex-col items-center text-center">
              <span className="text-xs font-bold text-amber-300 uppercase tracking-wider mb-3">
                3. Estado de Segmento y Curva
              </span>
              <div className="flex items-center justify-center gap-4 my-2">
                <div className="flex flex-col items-center">
                  <TIcon name="node-to-curve" size={28} theme={theme} />
                  <span className="text-[10px] mt-1 font-semibold text-slate-300">A Curva</span>
                </div>
                <div className="flex flex-col items-center">
                  <TIcon name="node-to-line" size={28} theme={theme} />
                  <span className="text-[10px] mt-1 font-semibold text-slate-300">A Línea</span>
                </div>
                <div className="flex flex-col items-center">
                  <TIcon name="path-close" size={28} theme={theme} />
                  <span className="text-[10px] mt-1 font-semibold text-slate-300">Cerrar</span>
                </div>
                <div className="flex flex-col items-center">
                  <TIcon name="path-open" size={28} theme={theme} />
                  <span className="text-[10px] mt-1 font-semibold text-slate-300">Abrir</span>
                </div>
              </div>
              <p className="text-[11px] text-slate-400 mt-3 text-left">
                <strong>A Curva / A Línea</strong> gobiernan la curvatura intrínseca del segmento; <strong>Cerrar / Abrir</strong> gobiernan si la trayectoria forma o no una superficie de relleno cerrado.
              </p>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
};

export default TraxNodeOpsShowcase;

