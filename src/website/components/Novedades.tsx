import React, { useState } from 'react';
import { ChevronDown, Sparkles } from 'lucide-react';
import { useThemeStore } from '../../store/themeStore';
import { NOVEDADES, type Novedad } from '../data/novedades';

const NovedadCard: React.FC<{ entry: Novedad; index: number }> = ({ entry, index }) => {
  const { theme } = useThemeStore();
  const isDark = theme === 'dark';
  const [open, setOpen] = useState(index === 0);

  return (
    <article
      className={`rounded-2xl border backdrop-blur-sm transition-all duration-300 ${
        isDark
          ? 'border-cyan-500/25 bg-[#0B0F33]/70 hover:border-cyan-400/50'
          : 'border-cyan-600/20 bg-white/80 hover:border-cyan-500/40 shadow-sm'
      }`}
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center gap-4 px-6 py-5 text-left"
        aria-expanded={open}
      >
        <span
          className={`flex items-center justify-center w-10 h-10 rounded-xl shrink-0 ${
            isDark ? 'bg-cyan-500/15 text-cyan-300' : 'bg-cyan-100 text-cyan-700'
          }`}
        >
          <Sparkles size={18} />
        </span>
        <span className="flex-1 min-w-0">
          <span className={`block text-base font-bold tracking-wide ${isDark ? 'text-white' : 'text-slate-900'}`}>
            {entry.version}
          </span>
          {entry.date && (
            <span className={`block text-xs mt-0.5 ${isDark ? 'text-cyan-300/70' : 'text-slate-500'}`}>
              {entry.date}
            </span>
          )}
        </span>
        <ChevronDown
          size={18}
          className={`shrink-0 transition-transform duration-300 ${open ? 'rotate-180' : ''} ${
            isDark ? 'text-cyan-300' : 'text-cyan-600'
          }`}
        />
      </button>
      <div
        className="grid transition-[grid-template-rows] duration-300 ease-out"
        style={{ gridTemplateRows: open ? '1fr' : '0fr' }}
      >
        <div className="overflow-hidden">
          <ul className="px-6 pb-6 pt-1 space-y-2.5">
            {entry.items.map((item, i) => (
              <li key={i} className="flex items-start gap-3">
                <span
                  className={`mt-1.5 w-1.5 h-1.5 rounded-full shrink-0 ${
                    isDark ? 'bg-cyan-400' : 'bg-cyan-600'
                  }`}
                />
                <span className={`text-sm leading-relaxed ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                  {item}
                </span>
              </li>
            ))}
          </ul>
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
      className={`relative w-full px-6 py-24 md:py-32 ${
        isDark ? 'bg-[#080B25]' : 'bg-[#F1F5F9]'
      }`}
    >
      <div className="max-w-3xl mx-auto">
        <p
          className={`text-xs font-bold uppercase tracking-[0.3em] mb-3 ${
            isDark ? 'text-cyan-400' : 'text-cyan-600'
          }`}
        >
          Release notes
        </p>
        <h2
          className={`text-3xl md:text-4xl font-black tracking-tight mb-3 ${
            isDark ? 'text-white' : 'text-slate-900'
          }`}
        >
          Novedades
        </h2>
        <p className={`text-sm md:text-base mb-10 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
          Lo último que llega al editor: nuevas herramientas, correcciones y mejoras de rendimiento.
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
