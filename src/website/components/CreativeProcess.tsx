import React from 'react';
import { ArrowRight } from 'lucide-react';
import { useThemeStore } from '../../store/themeStore';

export const CreativeProcess: React.FC = () => {
  const { theme } = useThemeStore();
  const isDark = theme === 'dark';

  const steps = [
    {
      num: '1',
      title: 'Crea formas',
      border: isDark ? 'border-cyan-500/50 hover:border-cyan-400' : 'border-cyan-600/40 hover:border-cyan-600',
      glow: isDark ? 'from-cyan-600/20 to-blue-800/10' : 'from-cyan-100/50 to-blue-50/30',
      icon: (
        <svg viewBox="0 0 48 48" className="w-10 h-10 stroke-cyan-400 fill-none stroke-[2]">
          <circle cx="18" cy="24" r="10" className="stroke-cyan-400" />
          <polygon points="30,15 40,33 20,33" className="stroke-purple-400 fill-purple-500/20" />
        </svg>
      ),
    },
    {
      num: '2',
      title: 'Dibuja trazados',
      border: isDark ? 'border-blue-500/50 hover:border-blue-400' : 'border-blue-600/40 hover:border-blue-600',
      glow: isDark ? 'from-blue-600/20 to-indigo-800/10' : 'from-blue-100/50 to-indigo-50/30',
      icon: (
        <svg viewBox="0 0 48 48" className="w-10 h-10 stroke-blue-400 fill-none stroke-[2]">
          <path d="M12 36 L24 24 L34 34 L36 12 L14 14 L24 24" strokeLinejoin="round" />
          <circle cx="36" cy="12" r="3" className="fill-cyan-400 stroke-none" />
        </svg>
      ),
    },
    {
      num: '3',
      title: 'Edita nodos',
      border: isDark ? 'border-pink-500/50 hover:border-pink-400' : 'border-pink-600/40 hover:border-pink-600',
      glow: isDark ? 'from-pink-600/20 to-purple-800/10' : 'from-pink-100/50 to-purple-50/30',
      icon: (
        <svg viewBox="0 0 48 48" className="w-10 h-10 stroke-pink-400 fill-none stroke-[2]">
          <path d="M10 34 C 18 12, 30 12, 38 34" strokeLinecap="round" />
          <rect x="9" y="32" width="4" height="4" className="fill-pink-400 stroke-none" />
          <rect x="36" y="32" width="4" height="4" className="fill-pink-400 stroke-none" />
          <rect x="22" y="16" width="4" height="4" className="fill-white stroke-none" />
          <line x1="15" y1="18" x2="33" y2="18" strokeDasharray="2 2" className="stroke-white/70" />
        </svg>
      ),
    },
    {
      num: '4',
      title: 'Aplica colores',
      border: isDark ? 'border-purple-500/50 hover:border-purple-400' : 'border-purple-600/40 hover:border-purple-600',
      glow: isDark ? 'from-purple-600/20 to-fuchsia-800/10' : 'from-purple-100/50 to-fuchsia-50/30',
      icon: (
        <svg viewBox="0 0 48 48" className="w-10 h-10 stroke-purple-400 fill-none stroke-[2]">
          <polygon points="12,24 24,18 36,24 24,30" className="fill-purple-500/40" />
          <polygon points="12,18 24,12 36,18 24,24" className="fill-fuchsia-500/30" />
          <polygon points="12,30 24,24 36,30 24,36" className="fill-pink-500/30" />
        </svg>
      ),
    },
    {
      num: '5',
      title: 'Transforma y combina',
      border: isDark ? 'border-amber-500/50 hover:border-amber-400' : 'border-amber-600/40 hover:border-amber-600',
      glow: isDark ? 'from-amber-600/20 to-orange-800/10' : 'from-amber-100/50 to-orange-50/30',
      icon: (
        <svg viewBox="0 0 48 48" className="w-10 h-10 stroke-amber-400 fill-none stroke-[2]">
          <circle cx="20" cy="24" r="10" className="stroke-cyan-400" />
          <circle cx="28" cy="24" r="10" className="stroke-amber-400" />
        </svg>
      ),
    },
    {
      num: '6',
      title: 'Exporta tus creaciones',
      border: isDark ? 'border-cyan-500/50 hover:border-cyan-400' : 'border-cyan-600/40 hover:border-cyan-600',
      glow: isDark ? 'from-cyan-600/20 to-teal-800/10' : 'from-cyan-100/50 to-teal-50/30',
      icon: (
        <svg viewBox="0 0 48 48" className="w-10 h-10 stroke-cyan-400 fill-none stroke-[2]">
          <rect x="10" y="12" width="28" height="24" rx="4" className="stroke-cyan-400" />
          <path d="M24 20 L24 28 M20 25 L24 28 L28 25" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ),
    },
  ];

  return (
    <section
      id="proceso"
      className={`py-20 sm:py-24 border-t relative overflow-hidden transition-colors duration-300 ${
        isDark ? 'bg-[#050719] border-white/10' : 'bg-white border-slate-200'
      }`}
    >
      {/* Background Ambient Glows */}
      <div className="absolute inset-0 pointer-events-none opacity-25">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[900px] h-[350px] bg-gradient-to-r from-cyan-500 via-purple-600 to-pink-500 blur-[170px]" />
      </div>

      <div className="mx-auto w-full max-w-7xl 2xl:max-w-[1600px] 3xl:max-w-[1920px] px-4 sm:px-6 md:px-8 lg:px-10 relative z-10">
        
        {/* Exact Layout Matching Foto 2: Left Title + Right 6 Process Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-8 items-center">
          
          {/* Left: Section Title & Subtitle (matching Foto 2) */}
          <div className="lg:col-span-4 flex flex-col text-center lg:text-left items-center lg:items-start">
            <h2 className="text-3xl sm:text-4xl font-black leading-[1.08] tracking-tight mb-3">
              <span className={`transition-colors ${isDark ? 'text-white' : 'text-[#0C1033]'}`}>
                DE UNA IDEA
              </span>{' '}
              <br />
              <span className="text-[#FF3EC7] drop-shadow-[0_0_20px_rgba(255,62,199,0.45)]">
                A UNA OBRA.
              </span>
            </h2>

            <p
              className={`text-sm sm:text-base font-medium leading-relaxed max-w-sm text-pretty transition-colors ${
                isDark ? 'text-slate-100' : 'text-slate-700'
              }`}
            >
              Un flujo creativo pensado para diseñadores, ilustradores y creadores como tú.
            </p>
          </div>

          {/* Right: 6 Connected Process Cards (matching Foto 2) */}
          <div className="lg:col-span-8">
            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3 sm:gap-3.5 items-stretch">
              {steps.map((st, idx) => (
                <div key={st.num} className="relative flex items-center">
                  
                  {/* Step Card (Square rounded card as in Foto 2) */}
                  <div
                    className={`w-full h-full flex flex-col items-center justify-center text-center p-3 sm:p-4 rounded-2xl border transition-all duration-300 hover:scale-[1.05] group min-h-[145px] ${
                      isDark
                        ? `bg-[#0A0D30]/90 bg-gradient-to-b ${st.glow} ${st.border} shadow-xl shadow-black/60`
                        : `bg-white bg-gradient-to-b ${st.glow} ${st.border} shadow-md shadow-slate-200/60`
                    }`}
                  >
                    {/* Icon Container */}
                    <div
                      className={`mb-2.5 flex items-center justify-center h-12 w-12 rounded-xl p-1.5 transition-transform duration-300 group-hover:scale-110 ${
                        isDark ? 'bg-white/[0.08]' : 'bg-slate-100'
                      }`}
                    >
                      {st.icon}
                    </div>

                    {/* Step Title */}
                    <h3
                      className={`text-xs font-bold leading-tight transition-colors ${
                        isDark ? 'text-white group-hover:text-cyan-300' : 'text-slate-900 group-hover:text-cyan-700'
                      }`}
                    >
                      {st.title}
                    </h3>
                  </div>

                  {/* Horizontal Arrow between steps on XL+ screens */}
                  {idx < steps.length - 1 && (
                    <div className="hidden xl:flex absolute -right-2.5 z-20 pointer-events-none">
                      <ArrowRight size={13} className={isDark ? 'text-cyan-400' : 'text-cyan-600'} />
                    </div>
                  )}

                </div>
              ))}
            </div>
          </div>

        </div>

      </div>
    </section>
  );
};
