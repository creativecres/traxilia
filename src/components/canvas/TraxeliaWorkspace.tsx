/**
 * TRAXELIA — TraxeliaWorkspace
 * Barra principal de herramientas y espacio de trabajo profesional
 *
 * Fase 2: Integración Progresiva de los 12 Glifos Canónicos Signature Icons 2.0
 * Marca matriz: CreativeCR (creativecr.es)
 */

import * as React from 'react';
import { useState, useEffect, useRef } from 'react';
import { TraxIcon as TIcon } from '../ui/icons/TraxIcon';
import type { TraxIconId, TraxIconState, TraxThemeMode } from '../ui/icons/TraxIconTypes';

export interface ToolVariant {
  id: string;
  label: string;
  iconName: TraxIconId;
  key?: string;
  tooltip?: string;
}

export interface ToolDef {
  id: string;
  label: string;
  iconName: TraxIconId;
  key?: string;
  tooltip?: string;
  variants?: ToolVariant[];
}

/**
 * Organización canónica de herramientas en 13 grupos funcionales
 * Los 12 glifos Signature Icons 2.0 han sido integrados reemplazando exclusivamente
 * su representación gráfica mediante la fachada TraxIcon.tsx.
 */
export const TOOL_GROUPS: ToolDef[][] = [
  // Grupo 1: Selección y Edición de Nodos (Signature: tool-select, tool-shape-edit)
  [
    {
      id: 'select',
      label: 'Selección',
      iconName: 'tool-select',
      key: 'V',
      tooltip: 'Herramienta Selección (V)',
    },
    {
      id: 'shape',
      label: 'Forma (Edición de Nodos)',
      iconName: 'tool-shape-edit',
      key: 'F10',
      tooltip: 'Herramienta Forma / Nodos (F10)',
    },
  ],

  // Grupo 2: Corte y División (Signature: tool-knife)
  [
    {
      id: 'crop',
      label: 'Recortar',
      iconName: 'tool-crop',
      tooltip: 'Herramienta Recortar',
      variants: [
        { id: 'crop', label: 'Recortar', iconName: 'tool-crop' },
        { id: 'knife', label: 'Cuchillo Vectorial', iconName: 'tool-knife', key: 'K', tooltip: 'Cuchillo (K)' },
        { id: 'eraser', label: 'Borrador', iconName: 'tool-eraser' },
        { id: 'vsd', label: 'Eliminar segmento virtual', iconName: 'tool-virtual-segment-delete' },
      ],
    },
  ],

  // Grupo 3: Navegación y Zoom (Signature: tool-zoom)
  [
    {
      id: 'zoom',
      label: 'Zoom',
      iconName: 'tool-zoom',
      key: 'Z',
      tooltip: 'Lupa Óptica / Zoom (Z)',
      variants: [
        { id: 'zoom', label: 'Zoom', iconName: 'tool-zoom', key: 'Z' },
        { id: 'hand', label: 'Mano (Navegar)', iconName: 'tool-pan', key: 'H' },
      ],
    },
  ],

  // Grupo 4: Dibujo y Trazado (Signature: tool-freehand, tool-pen)
  [
    {
      id: 'freehand',
      label: 'Mano alzada',
      iconName: 'tool-freehand',
      key: 'F5',
      tooltip: 'Mano alzada (F5)',
      variants: [
        { id: 'freehand', label: 'Mano alzada', iconName: 'tool-freehand', key: 'F5' },
        { id: 'line', label: 'Línea de 2 puntos', iconName: 'tool-line' },
        { id: 'pen', label: 'Pluma Bézier', iconName: 'tool-pen', key: 'B', tooltip: 'Pluma Bézier (B)' },
        { id: 'polyline', label: 'Polilínea', iconName: 'tool-polyline' },
        { id: 'bspline', label: 'B-spline', iconName: 'tool-b-spline' },
        { id: 'curve3', label: 'Curva de 3 puntos', iconName: 'tool-3point-curve' },
        { id: 'smartdraw', label: 'Dibujo inteligente', iconName: 'tool-smart-fill' },
      ],
    },
  ],

  // Grupo 5: Rectángulos (Signature: tool-rect)
  [
    {
      id: 'rect',
      label: 'Rectángulo',
      iconName: 'tool-rect',
      key: 'F6',
      tooltip: 'Rectángulo (F6)',
      variants: [
        { id: 'rect', label: 'Rectángulo', iconName: 'tool-rect', key: 'F6' },
        { id: 'rrect', label: 'Rectángulo redondeado', iconName: 'tool-rect' },
        { id: 'rect3', label: 'Rectángulo de 3 puntos', iconName: 'tool-rect' },
      ],
    },
  ],

  // Grupo 6: Elipses (Signature: tool-ellipse)
  [
    {
      id: 'ellipse',
      label: 'Elipse',
      iconName: 'tool-ellipse',
      key: 'F7',
      tooltip: 'Elipse (F7)',
      variants: [
        { id: 'ellipse', label: 'Elipse', iconName: 'tool-ellipse', key: 'F7' },
        { id: 'pie', label: 'Sector circular (Pie)', iconName: 'tool-ellipse' },
        { id: 'arc', label: 'Arco elíptico', iconName: 'tool-ellipse' },
        { id: 'chord', label: 'Cuerda', iconName: 'tool-ellipse' },
        { id: 'ellipse3', label: 'Elipse de 3 puntos', iconName: 'tool-ellipse' },
      ],
    },
  ],

  // Grupo 7: Formas geométricas (Polígono, Estrella, etc.)
  [
    {
      id: 'poly',
      label: 'Polígono',
      iconName: 'shape-polygon',
      key: 'Y',
      tooltip: 'Polígono (Y)',
      variants: [
        { id: 'poly', label: 'Polígono (5 lados)', iconName: 'shape-polygon', key: 'Y' },
        { id: 'star', label: 'Estrella (5 puntas)', iconName: 'tool-star' },
        { id: 'spiral', label: 'Espiral', iconName: 'tool-spiral' },
        { id: 'gridpaper', label: 'Papel gráfico', iconName: 'tool-graph-paper' },
      ],
    },
  ],

  // Grupo 8: Texto Artístico (Signature: tool-text con T Maestra)
  [
    {
      id: 'text',
      label: 'Texto Artístico',
      iconName: 'tool-text',
      key: 'F8',
      tooltip: 'Texto Artístico (F8) — T Maestra TRAXELIA',
    },
  ],

  // Grupo 9: Operaciones Booleanas (Signature: boolean-weld)
  [
    {
      id: 'weld',
      label: 'Soldar (Boolean Weld)',
      iconName: 'boolean-weld',
      key: 'Shift+W',
      tooltip: 'Soldar formas seleccionadas (Shift+W)',
    },
  ],

  // Grupo 10: Medición y Conexión
  [
    {
      id: 'measure',
      label: 'Cota paralela',
      iconName: 'dimension-tool',
      tooltip: 'Cotas y Dimensiones',
      variants: [
        { id: 'measure', label: 'Cota paralela', iconName: 'dimension-tool' },
        { id: 'connector', label: 'Línea de Conexión', iconName: 'tool-connector' },
      ],
    },
  ],

  // Grupo 11: Tabla y Transparencia
  [
    {
      id: 'table',
      label: 'Tabla',
      iconName: 'tool-table',
      tooltip: 'Herramienta Tabla',
    },
    {
      id: 'transparency',
      label: 'Transparencia',
      iconName: 'tool-transparency',
      tooltip: 'Transparencia interactiva',
    },
  ],

  // Grupo 12: Cuentagotas Espectral (Signature: tool-eyedropper)
  [
    {
      id: 'dropper',
      label: 'Cuentagotas',
      iconName: 'tool-eyedropper',
      key: 'I',
      tooltip: 'Cuentagotas de color (I)',
      variants: [
        { id: 'dropper', label: 'Cuentagotas de color', iconName: 'tool-eyedropper', key: 'I' },
        { id: 'paint', label: 'Aplicar muestra de color', iconName: 'tool-fill' },
      ],
    },
  ],

  // Grupo 13: Relleno Interactivo (Signature: tool-fill-interactive)
  [
    {
      id: 'ifill',
      label: 'Relleno interactivo',
      iconName: 'tool-fill-interactive',
      key: 'G',
      tooltip: 'Relleno interactivo / Degradado (G)',
      variants: [
        { id: 'ifill', label: 'Relleno interactivo', iconName: 'tool-fill-interactive', key: 'G' },
        { id: 'meshfill', label: 'Relleno de malla', iconName: 'tool-mesh' },
      ],
    },
  ],
];

interface TraxeliaWorkspaceProps {
  theme?: TraxThemeMode;
  onToolSelect?: (toolId: string) => void;
  initialActiveTool?: string;
  className?: string;
}

export const TraxeliaWorkspace: React.FC<TraxeliaWorkspaceProps> = ({
  theme = 'auto',
  onToolSelect,
  initialActiveTool = 'select',
  className = '',
}) => {
  const isDark = theme === 'dark' || (theme === 'auto' && (typeof window !== 'undefined' ? !window.matchMedia('(prefers-color-scheme: light)').matches : true));
  const [activeTool, setActiveTool] = useState<string>(initialActiveTool);
  const [hoveredTool, setHoveredTool] = useState<string | null>(null);
  const [focusedTool, setFocusedTool] = useState<string | null>(null);
  const [openFlyoutId, setOpenFlyoutId] = useState<string | null>(null);
  const flyoutTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Atajos de teclado para selección ágil de herramientas
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignorar si el usuario está escribiendo en un input o contenteditable
      const target = e.target as HTMLElement;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
        return;
      }

      const key = e.key.toUpperCase();
      let selectedToolId: string | null = null;

      if (e.shiftKey && key === 'W') {
        selectedToolId = 'weld';
      } else if (key === 'V') {
        selectedToolId = 'select';
      } else if (key === 'F10') {
        selectedToolId = 'shape';
      } else if (key === 'K') {
        selectedToolId = 'knife';
      } else if (key === 'Z') {
        selectedToolId = 'zoom';
      } else if (key === 'F5') {
        selectedToolId = 'freehand';
      } else if (key === 'B') {
        selectedToolId = 'pen';
      } else if (key === 'F6') {
        selectedToolId = 'rect';
      } else if (key === 'F7') {
        selectedToolId = 'ellipse';
      } else if (key === 'F8') {
        selectedToolId = 'text';
      } else if (key === 'I') {
        selectedToolId = 'dropper';
      } else if (key === 'G') {
        selectedToolId = 'ifill';
      }

      if (selectedToolId) {
        e.preventDefault();
        handleSelectTool(selectedToolId);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleSelectTool = (toolId: string) => {
    setActiveTool(toolId);
    setOpenFlyoutId(null);
    if (onToolSelect) {
      onToolSelect(toolId);
    }
  };

  const handleMouseEnter = (toolId: string, hasVariants: boolean) => {
    setHoveredTool(toolId);
    if (hasVariants) {
      if (flyoutTimerRef.current) clearTimeout(flyoutTimerRef.current);
      flyoutTimerRef.current = setTimeout(() => {
        setOpenFlyoutId(toolId);
      }, 450);
    }
  };

  const handleMouseLeave = () => {
    setHoveredTool(null);
    if (flyoutTimerRef.current) clearTimeout(flyoutTimerRef.current);
  };

  const getToolState = (toolId: string): TraxIconState => {
    if (activeTool === toolId) return 'selected';
    if (hoveredTool === toolId) return 'hover';
    if (focusedTool === toolId) return 'focus';
    return 'normal';
  };

  return (
    <div
      className={`trax-studio-workspace relative flex h-full w-full select-none overflow-hidden ${className}`}
      data-testid="nova-studio-workspace"
    >
      {/* ==================================================================== */}
      {/* TOOLBOX PRINCIPAL LATERAL IZQUIERDA (VERTICAL)                      */}
      {/* ==================================================================== */}
      <aside
        className={`trax-toolbox-rail relative z-30 flex w-12 flex-col items-center border-r py-2 shadow-xl transition-colors duration-200 ${
          isDark
            ? 'border-[#1e2330] bg-[#0c0e14] text-slate-200'
            : 'border-slate-300 bg-[#f8fafc] text-slate-800'
        }`}
        role="toolbar"
        aria-label="Barra de herramientas de TRAXELIA"
      >
        <div className="flex flex-col gap-1 w-full px-1.5 items-center">
          {TOOL_GROUPS.map((group, groupIdx) => (
            <React.Fragment key={`group-${groupIdx}`}>
              {groupIdx > 0 && (
                <div
                  className={`my-1 h-[1px] w-6 ${isDark ? 'bg-[#1f2433] opacity-60' : 'bg-slate-300'}`}
                  role="separator"
                  aria-orientation="horizontal"
                />
              )}

              {group.map((tool) => {
                const isSelected = activeTool === tool.id;
                const hasVariants = !!(tool.variants && tool.variants.length > 0);
                const isFlyoutOpen = openFlyoutId === tool.id;
                const iconState = getToolState(tool.id);

                return (
                  <div key={tool.id} className="relative flex items-center justify-center">
                    <button
                      type="button"
                      id={`tool-btn-${tool.id}`}
                      data-testid={`tool-${tool.id}`}
                      className={`group relative flex h-8 w-8 items-center justify-center rounded transition-all duration-150 outline-none
                        ${isSelected
                          ? isDark
                            ? 'bg-gradient-to-tr from-[#00D6E6]/15 via-[#A855F7]/15 to-[#FF3EC7]/15 ring-1 ring-[#00D6E6] shadow-[0_0_12px_rgba(0,214,230,0.4)] text-white'
                            : 'bg-gradient-to-tr from-cyan-100/90 via-purple-100/90 to-pink-100/90 ring-1 ring-cyan-600 shadow-sm text-cyan-950'
                          : isDark
                            ? 'hover:bg-[#1a202e] active:scale-95 text-slate-400 hover:text-slate-100'
                            : 'hover:bg-slate-200/80 active:scale-95 text-slate-600 hover:text-slate-900'
                        }
                      `}
                      onClick={() => handleSelectTool(tool.id)}
                      onMouseEnter={() => handleMouseEnter(tool.id, hasVariants)}
                      onMouseLeave={handleMouseLeave}
                      onFocus={() => setFocusedTool(tool.id)}
                      onBlur={() => setFocusedTool(null)}
                      title={tool.tooltip || tool.label}
                      aria-label={tool.label}
                      aria-pressed={isSelected}
                    >
                      <TIcon
                        name={tool.iconName}
                        size={20}
                        state={iconState}
                        theme={theme}
                      />

                      {/* Triángulo indicador de variante de herramienta (flyout marker) */}
                      {hasVariants && (
                        <span
                          className={`absolute bottom-0.5 right-0.5 h-0 w-0 border-b-[4px] border-l-[4px] border-l-transparent transition-colors
                            ${isSelected
                              ? isDark ? 'border-b-[#00D6E6]' : 'border-b-cyan-700'
                              : isDark ? 'border-b-slate-500 group-hover:border-b-slate-300' : 'border-b-slate-400 group-hover:border-b-slate-600'
                            }
                          `}
                        />
                      )}
                    </button>

                    {/* Menú desplegable Flyout de variantes secundarias */}
                    {hasVariants && isFlyoutOpen && (
                      <div
                        className={`absolute left-10 top-0 z-50 flex min-w-[170px] flex-col rounded-md border p-1.5 shadow-2xl backdrop-blur-md transition-colors ${
                          isDark
                            ? 'border-[#232a3d] bg-[#0f131d]/95 text-slate-200'
                            : 'border-slate-300 bg-white/95 text-slate-800'
                        }`}
                        onMouseEnter={() => {
                          if (flyoutTimerRef.current) clearTimeout(flyoutTimerRef.current);
                        }}
                        onMouseLeave={() => setOpenFlyoutId(null)}
                      >
                        <div
                          className={`px-2 py-1 text-[10px] font-semibold tracking-wider uppercase ${
                            isDark ? 'text-slate-400' : 'text-slate-500'
                          }`}
                        >
                          {tool.label}
                        </div>
                        {tool.variants!.map((variant) => (
                          <button
                            key={variant.id}
                            type="button"
                            className={`flex w-full items-center gap-2.5 rounded px-2 py-1.5 text-xs text-left transition-colors
                              ${activeTool === variant.id
                                ? isDark
                                  ? 'bg-gradient-to-r from-[#00D6E6]/20 to-[#A855F7]/20 text-[#00D6E6] font-medium'
                                  : 'bg-cyan-100 text-cyan-800 font-medium'
                                : isDark
                                  ? 'text-slate-300 hover:bg-[#1a202d] hover:text-white'
                                  : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                              }
                            `}
                            onClick={() => handleSelectTool(variant.id)}
                          >
                            <TIcon
                              name={variant.iconName}
                              size={16}
                              state={activeTool === variant.id ? 'selected' : 'normal'}
                              theme={theme}
                            />
                            <span className="flex-1">{variant.label}</span>
                            {variant.key && (
                              <span
                                className={`text-[10px] font-mono ${
                                  isDark ? 'text-slate-400' : 'text-slate-500'
                                }`}
                              >
                                {variant.key}
                              </span>
                            )}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </React.Fragment>
          ))}
        </div>
      </aside>

      {/* ==================================================================== */}
      {/* ÁREA CENTRAL DE TRABAJO (CANVAS FRAME / DOCUMENT HOST)               */}
      {/* ==================================================================== */}
      <main
        className={`trax-canvas-container relative flex-1 flex flex-col overflow-hidden transition-colors duration-200 ${
          isDark ? 'bg-[#141722]' : 'bg-slate-200'
        }`}
      >
        {/* Barra superior de propiedades del contexto */}
        <div
          className={`h-9 w-full border-b px-4 flex items-center justify-between text-xs transition-colors duration-200 ${
            isDark
              ? 'border-[#1f2433] bg-[#0d1017] text-slate-300'
              : 'border-slate-300 bg-slate-100 text-slate-700'
          }`}
        >
          <div className="flex items-center gap-4">
            <span className={`font-semibold ${isDark ? 'text-slate-200' : 'text-slate-900'}`}>
              Herramienta activa:{' '}
              <span className={`font-mono capitalize font-bold ${isDark ? 'text-[#00D6E6]' : 'text-cyan-700'}`}>
                {activeTool}
              </span>
            </span>
            <span className={isDark ? 'text-slate-500' : 'text-slate-400'}>|</span>
            <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>Escala: 100%</span>
            <span className={isDark ? 'text-slate-500' : 'text-slate-400'}>|</span>
            <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>Documento: 210 x 297 mm (A4)</span>
          </div>

          <div className="flex items-center gap-3">
            <span
              className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-medium ${
                isDark
                  ? 'bg-gradient-to-r from-[#00D6E6]/10 via-[#A855F7]/10 to-[#FF3EC7]/10 border border-[#00D6E6]/40 text-[#00D6E6]'
                  : 'bg-cyan-50 border border-cyan-300 text-cyan-800'
              }`}
            >
              <span className={`h-1.5 w-1.5 rounded-full animate-pulse ${isDark ? 'bg-[#00D6E6]' : 'bg-cyan-600'}`} />
              TRAXELIA Signature Icons 2.0 (Active)
            </span>
          </div>
        </div>

        {/* Lienzo visual central */}
        <div
          className={`relative flex-1 flex items-center justify-center p-8 overflow-auto transition-colors duration-200 ${
            isDark ? 'bg-[#1a1e2b]' : 'bg-slate-300/70'
          }`}
        >
          <div
            className="relative bg-white shadow-2xl border border-slate-300"
            style={{ width: '420px', height: '594px' }}
            data-testid="trax-active-canvas"
          >
            {/* Página de dibujo A4 a escala */}
            <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-400 p-6 text-center select-none">
              <TIcon name="tool-text" size={48} theme="light" />
              <div className="mt-3 font-semibold text-slate-700 text-sm">
                TRAXELIA Workspace — Lienzo Vectorial
              </div>
              <div className="text-xs text-slate-500 mt-1">
                Herramienta activa: <strong className="text-[#0090A8]">{activeTool}</strong>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default TraxeliaWorkspace;
