/**
 * TRAXELIA Signature Icons 2.0 — Catálogo Visual Fase 3A: Operaciones Vectoriales
 * Marca matriz: CreativeCR (creativecr.es)
 *
 * Muestra visual interactiva de los 9 glifos vectoriales en temas Dark y Light,
 * 4 tamaños ópticos (16, 20, 24, 32px), estados interactivos y métricas WCAG AAA.
 */

import * as React from 'react';
import { useState } from 'react';
import { TraxIcon as TIcon } from './TraxIcon';
import type { TraxIconSize, TraxThemeMode, TraxVectorOpIconName } from './TraxIconTypes';

interface VectorOpItem {
  id: TraxVectorOpIconName;
  name: string;
  category: string;
  shortcut?: string;
  description: string;
  status: 'Canónico Existente' | 'Nuevo Fase 3A';
}

const VECTOR_OPS_CATALOG: VectorOpItem[] = [
  {
    id: 'boolean-weld',
    name: 'Soldar (Weld)',
    category: 'Fusión Booleana',
    shortcut: 'Shift+W',
    description: 'Unifica múltiples formas seleccionadas en un único contorno vectorial cerrado.',
    status: 'Canónico Existente',
  },
  {
    id: 'boolean-trim',
    name: 'Recortar (Trim)',
    category: 'Sustracción Booleana',
    shortcut: 'Ctrl+Shift+T',
    description: 'Resta el área superpuesta de la forma superior a la forma inferior manteniendo el objetivo.',
    status: 'Nuevo Fase 3A',
  },
  {
    id: 'boolean-intersect',
    name: 'Intersección (Intersect)',
    category: 'Solapamiento Booleano',
    shortcut: 'Ctrl+Shift+I',
    description: 'Crea una nueva forma vectorial a partir exclusivamente del área común compartida.',
    status: 'Nuevo Fase 3A',
  },
  {
    id: 'boolean-difference',
    name: 'Diferencia (Exclude/XOR)',
    category: 'Exclusión Booleana',
    shortcut: 'Ctrl+Shift+X',
    description: 'Elimina las áreas compartidas superpuestas conservando los lóbulos no superpuestos.',
    status: 'Nuevo Fase 3A',
  },
  {
    id: 'boolean-combine',
    name: 'Combinar (Combine / Compound)',
    category: 'Trazados Compuestos',
    shortcut: 'Ctrl+L',
    description: 'Agrupa trazados independientes en una sola ruta compuesta con regla par-impar de relleno.',
    status: 'Nuevo Fase 3A',
  },
  {
    id: 'boolean-break-apart',
    name: 'Separar (Break Apart)',
    category: 'Desagrupación de Trazados',
    shortcut: 'Ctrl+K',
    description: 'Disocia las subrutas de un trazado compuesto en objetos vectoriales independientes.',
    status: 'Nuevo Fase 3A',
  },
  {
    id: 'boolean-simplify',
    name: 'Simplificar (Simplify / Smooth)',
    category: 'Optimización de Nodos',
    shortcut: 'Alt+Shift+S',
    description: 'Reduce nodos parásitos conservando la curvatura geométrica original del trazado.',
    status: 'Nuevo Fase 3A',
  },
  {
    id: 'path-outline',
    name: 'Contorno (Offset / Contour)',
    category: 'Modificación de Silueta',
    shortcut: 'Ctrl+F9',
    description: 'Genera envolventes concéntricas equidistantes hacia adentro o afuera del objeto.',
    status: 'Nuevo Fase 3A',
  },
  {
    id: 'path-expand',
    name: 'Expandir Trazado (Stroke to Path)',
    category: 'Conversión Geométrica',
    shortcut: 'Ctrl+Shift+O',
    description: 'Transforma el trazo de contorno abierto en una superficie vectorial cerrada de relleno.',
    status: 'Nuevo Fase 3A',
  },
];

const OPTICAL_SIZES: TraxIconSize[] = [16, 20, 24, 32];

export const TraxVectorOpsShowcase: React.FC<{ initialTheme?: TraxThemeMode }> = ({
  initialTheme = 'dark',
}) => {
  const [theme, setTheme] = useState<TraxThemeMode>(initialTheme);
  const [selectedId, setSelectedId] = useState<TraxVectorOpIconName>('boolean-weld');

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
              FASE 3A — OPERACIONES VECTORIALES
            </span>
            <span className="text-xs text-slate-400">CreativeCR • TRAXELIA Signature Icons 2.0</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight">
            Catálogo Oficial de Iconografía: Familia de Operaciones Vectoriales
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            9 glifos matemáticos de precisión sobre rejilla 24x24 px con escalado óptico 16/20/24/32px y tokens WCAG AAA.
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
        {/* Tabla General de la Familia */}
        <section className={`rounded-xl border overflow-hidden ${cardBg}`}>
          <div className={`px-5 py-3.5 border-b font-semibold text-sm ${tableHeaderBg} flex items-center justify-between`}>
            <span>Matriz de los 9 Glifos Vectoriales</span>
            <span className="text-xs font-normal text-slate-400">WCAG AAA: Contraste &gt; 7.0:1 verificado</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-700/30 text-slate-400 uppercase text-[10px] tracking-wider">
                  <th className="py-3 px-4">Operación</th>
                  <th className="py-3 px-3">Estado</th>
                  <th className="py-3 px-3 text-center">16px</th>
                  <th className="py-3 px-3 text-center">20px</th>
                  <th className="py-3 px-3 text-center">24px</th>
                  <th className="py-3 px-3 text-center">32px</th>
                  <th className="py-3 px-3 text-center">Hover</th>
                  <th className="py-3 px-3 text-center">Selected</th>
                  <th className="py-3 px-3 text-center">Disabled</th>
                  <th className="py-3 px-4">Atajo</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/40">
                {VECTOR_OPS_CATALOG.map((op) => {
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

                      {/* Badge de estado */}
                      <td className="py-3 px-3">
                        <span
                          className={`inline-block px-2 py-0.5 rounded text-[10px] font-semibold ${
                            op.status === 'Canónico Existente'
                              ? 'bg-purple-900/40 text-purple-300 border border-purple-500/30'
                              : 'bg-cyan-900/40 text-cyan-300 border border-cyan-500/30'
                          }`}
                        >
                          {op.status}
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

                      {/* Estado Hover */}
                      <td className="py-3 px-3 text-center">
                        <div className="inline-flex items-center justify-center p-1 rounded bg-black/20">
                          <TIcon name={op.id} size={20} state="hover" theme={theme} />
                        </div>
                      </td>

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
                        <span className="font-mono text-[11px] text-slate-400 bg-black/20 px-1.5 py-0.5 rounded border border-slate-700/40">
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

        {/* Comparador de Coherencia con Glifos Canónicos */}
        <section className={`rounded-xl border p-6 ${cardBg}`}>
          <h2 className="text-base font-bold mb-2 flex items-center gap-2">
            <span>Coherencia Estilística y ADN Formal con los 12 Glifos Canónicos</span>
            <span className="text-xs font-normal text-[#00D6E6] bg-[#00D6E6]/10 px-2 py-0.5 rounded">
              Grosor uniforme • Uniones redondeadas • Acento cian en puntos clave
            </span>
          </h2>
          <p className="text-xs text-slate-400 mb-6">
            Comparativa directa entre glifos de la Fase 1/2 y los nuevos glifos de la Fase 3A demostrando continuidad
            visual milimétrica:
          </p>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="p-4 rounded-lg border border-slate-700/40 bg-black/20 flex flex-col items-center text-center">
              <span className="text-[11px] text-slate-400 mb-2">Canónico 1: tool-select</span>
              <TIcon name="tool-select" size={32} theme={theme} />
              <span className="text-xs mt-2 font-mono">Selección</span>
            </div>

            <div className="p-4 rounded-lg border border-slate-700/40 bg-black/20 flex flex-col items-center text-center">
              <span className="text-[11px] text-slate-400 mb-2">Canónico 2: tool-shape-edit</span>
              <TIcon name="tool-shape-edit" size={32} theme={theme} />
              <span className="text-xs mt-2 font-mono">Forma / Nodos</span>
            </div>

            <div className="p-4 rounded-lg border border-purple-500/40 bg-purple-950/20 flex flex-col items-center text-center">
              <span className="text-[11px] text-purple-300 mb-2">Fase 3A: boolean-weld</span>
              <TIcon name="boolean-weld" size={32} theme={theme} />
              <span className="text-xs mt-2 font-mono font-bold text-purple-300">Soldar (Patrón Base)</span>
            </div>

            <div className="p-4 rounded-lg border border-cyan-500/40 bg-cyan-950/20 flex flex-col items-center text-center">
              <span className="text-[11px] text-cyan-300 mb-2">Fase 3A: boolean-trim</span>
              <TIcon name="boolean-trim" size={32} theme={theme} />
              <span className="text-xs mt-2 font-mono font-bold text-cyan-300">Recortar</span>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
};

export default TraxVectorOpsShowcase;

