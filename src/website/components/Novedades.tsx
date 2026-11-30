import React, { useState } from 'react';
import { ChevronDown, Sparkles, CheckCircle2 } from 'lucide-react';
import { useThemeStore } from '../../store/themeStore';
import { NOVEDADES, type Novedad } from '../data/novedades';

const NovedadCard: React.FC<{ entry: Novedad; index: number }> = ({ entry, index }) => {
  const { theme } = useThemeStore();
  const isDark = theme === 'dark';
  const [open, setOpen] = useState(index === 0);

  return (
    <article
      className={`rounded-2xl border backdrop-blur-sm transition-all duration-300 ${index === 0
        ? isDark
          ? 'border-cyan-400/45 bg-gradient-to-b from-[#0E1442]/90 to-[#0B0F33]/80 shadow-xl shadow-cyan-950/30'
          : 'border-cyan-500/45 bg-white shadow-lg shadow-cyan-100/60'
        : isDark
          ? 'border-cyan-500/20 bg-[#0B0F33]/65 hover:border-cyan-400/45'
          : 'border-slate-200 bg-white/85 hover:border-cyan-500/40 shadow-sm'
        }`}
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center gap-4 px-6 py-5 text-left"
        aria-expanded={open}
      >
        <span
          className={`flex items-center justify-center w-10 h-10 rounded-xl shrink-0 ${index === 0
            ? 'bg-gradient-to-tr from-[#00D6E6]/25 via-[#A855F7]/25 to-[#FF3EC7]/25 text-cyan-300 border border-cyan-400/30'
            : isDark
              ? 'bg-cyan-500/15 text-cyan-300'
              : 'bg-cyan-100 text-cyan-700'
            }`}
        >
          <Sparkles size={18} />
        </span>
        <span className="flex-1 min-w-0">
          <span className="flex flex-wrap items-center gap-2.5">
            <span className={`text-base sm:text-lg font-bold tracking-wide ${isDark ? 'text-white' : 'text-slate-900'}`}>
              {entry.version}
            </span>
            {entry.badge && (
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-gradient-to-r from-[#00D6E6]/20 via-[#A855F7]/25 to-[#FF3EC7]/20 text-cyan-300 border border-cyan-400/35">
                {entry.badge}
              </span>
            )}
          </span>
          {entry.date && (
            <span className={`block text-xs mt-0.5 ${isDark ? 'text-cyan-300/75' : 'text-slate-500'}`}>
              {entry.date}
            </span>
          )}
        </span>
        <ChevronDown
          size={18}
          className={`shrink-0 transition-transform duration-300 ${open ? 'rotate-180' : ''} ${isDark ? 'text-cyan-300' : 'text-cyan-600'
            }`}
        />
      </button>

      <div
        className="grid transition-[grid-template-rows] duration-300 ease-out"
        style={{ gridTemplateRows: open ? '1fr' : '0fr' }}
      >
        <div className="overflow-hidden">
          <div className="px-6 pb-6 pt-1 space-y-5">
            {entry.highlights && entry.highlights.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {entry.highlights.map((hl) => (
                  <div
                    key={hl.title}
                    className={`rounded-xl border p-4 transition-colors ${isDark
                      ? 'border-white/10 bg-[#070A22]/75 hover:border-cyan-400/35'
                      : 'border-slate-200 bg-slate-50/90 hover:border-cyan-500/40'
                      }`}
                  >
                    <span
                      className={`inline-block text-[10px] font-black uppercase tracking-[0.18em] mb-1.5 ${isDark ? 'text-cyan-400' : 'text-cyan-700'
                        }`}
                    >
                      {hl.tag}
                    </span>
                    <h3 className={`text-sm font-bold mb-1 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                      {hl.title}
                    </h3>
                    <p className={`text-xs leading-relaxed ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                      {hl.description}
                    </p>
                  </div>
                ))}
              </div>
            )}

            <ul className="space-y-2.5">
              {entry.items.map((item, i) => (
                <li key={i} className="flex items-start gap-3">
                  <CheckCircle2
                    size={15}
                    className={`mt-0.5 shrink-0 ${isDark ? 'text-cyan-400' : 'text-cyan-600'}`}
                  />
                  <span className={`text-sm leading-relaxed ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>
                    {item}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </article>
  );
};

export const Novedades: React.FC = () => {
  const { theme } = useThemeStore();
  const isDark = theme === 'dark';

  return (
    <section
      id="novedades"
      className={`relative w-full px-6 py-24 md:py-32 border-t transition-colors duration-300 ${isDark ? 'bg-[#080B25] border-white/10' : 'bg-[#F1F5F9] border-slate-200'
        }`}
    >
      <div className="max-w-4xl mx-auto">
        <div className="flex flex-wrap items-center gap-3 mb-3">
          <p
            className={`text-xs font-bold uppercase tracking-[0.3em] ${isDark ? 'text-cyan-400' : 'text-cyan-700'
              }`}
          >
            Qué hay de nuevo · Release notes
          </p>
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${isDark
              ? 'border-fuchsia-400/35 bg-fuchsia-500/15 text-fuchsia-300'
              : 'border-fuchsia-500/30 bg-fuchsia-100 text-fuchsia-700'
              }`}
          >
            <span className="h-1.5 w-1.5 rounded-full bg-cyan-400 animate-pulse" />
            v1.3.0 disponible en Web y Desktop
          </span>
        </div>

        <h2
          className={`text-3xl md:text-4xl font-black tracking-tight mb-3 ${isDark ? 'text-white' : 'text-slate-900'
            }`}
        >
          Novedades y mejoras
        </h2>
        <p className={`text-sm md:text-base mb-10 max-w-2xl ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
          Descubre qué hay de nuevo en TRAXELIA: el nuevo motor de vectorización inteligente, Vector Optimizer, controles unificados, HUD de rotación y la app de escritorio con auto-actualización.
        </p>

        <div className="space-y-4">
          {NOVEDADES.map((entry, i) => (
            <NovedadCard key={entry.version + i} entry={entry} index={i} />
          ))}
        </div>
      </div>
    </section>
  );
};
