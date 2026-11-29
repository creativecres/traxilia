import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import { GlowButton } from '../ui/GlowButton';
import { useThemeStore } from '../../store/themeStore';

interface FinalCTAProps {
  onOpenEditor: () => void;
}

export const FinalCTA: React.FC<FinalCTAProps> = ({ onOpenEditor }) => {
  const { theme } = useThemeStore();
  const isDark = theme === 'dark';

  return (
    <section
      id="cta-final"
      className={`py-20 sm:py-28 border-t relative overflow-hidden transition-colors duration-300 ${
        isDark
          ? 'bg-gradient-to-b from-[#070924] via-[#050718] to-[#03040E] border-white/10'
          : 'bg-gradient-to-b from-slate-50 via-white to-slate-100 border-slate-200'
      }`}
    >
      {/* Dynamic Background Waves matching Foto 2 */}
      <div className="absolute inset-0 pointer-events-none -z-10 overflow-hidden">
        <svg
          viewBox="0 0 1920 400"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="absolute bottom-0 left-0 w-full h-auto opacity-60 mix-blend-screen"
          preserveAspectRatio="none"
        >
          <path
            d="M-100 300 C 400 180, 1000 420, 2020 180"
            stroke="url(#ctaWaveGrad)"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <defs>
            <linearGradient id="ctaWaveGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#00D6E6" />
              <stop offset="50%" stopColor="#FF3EC7" />
              <stop offset="100%" stopColor="#A855F7" />
            </linearGradient>
          </defs>
        </svg>
      </div>

      <div className="mx-auto w-full max-w-7xl 2xl:max-w-[1600px] 3xl:max-w-[1920px] px-4 sm:px-6 md:px-8 lg:px-10 relative z-10">
        
        {/* Horizontal Split Layout Matching Foto 2 */}
        <div className="flex flex-col md:flex-row items-center justify-between gap-8 sm:gap-12 pb-8">
          
          {/* Left Title matching Foto 2 with high contrast */}
          <div className="text-center md:text-left">
            <h2 className="text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-[1.05]">
              <span className={`transition-colors ${isDark ? 'text-white' : 'text-[#0C1033]'}`}>
                EL SIGUIENTE DISEÑO
              </span>{' '}
              <br />
              <span className="bg-gradient-to-r from-[#00D6E6] via-[#FF3EC7] to-[#A855F7] bg-clip-text text-transparent drop-shadow-[0_0_30px_rgba(255,62,199,0.4)]">
                ES TUYO.
              </span>
            </h2>
          </div>

          {/* Right Action Button matching Foto 2 */}
          <div className="flex flex-col items-center md:items-end">
            <GlowButton
              variant="primary"
              size="lg"
              onClick={onOpenEditor}
              className="text-base sm:text-lg px-8 sm:px-10 py-3.5 sm:py-4 font-bold shadow-2xl"
              icon={<ArrowUpRight size={20} />}
            >
              Entrar a TRAXELIA
            </GlowButton>
          </div>

        </div>

        {/* Social Sharing & Community Bar */}
        <div className="pt-8 pb-4 flex flex-col items-center justify-center gap-3">
          <span
            className={`text-xs font-bold uppercase tracking-widest ${
              isDark ? 'text-slate-300' : 'text-slate-600'
            }`}
          >
            Comparte la herramienta con otros creadores:
          </span>
          <div className="flex items-center gap-2.5 flex-wrap justify-center">
            <a
              href="https://twitter.com/intent/tweet?text=Descubre%20TRAXELIA%2C%20el%20editor%20vectorial%20profesional%20gratis%20en%20web%20y%20Windows%20by%20CreativeCR&url=https%3A%2F%2Ftraxelia.creativecr.es"
              target="_blank"
              rel="noopener noreferrer"
              className={`px-3 py-1.5 rounded-full border text-xs font-bold transition-all ${
                isDark
                  ? 'border-white/15 bg-white/5 text-slate-200 hover:border-cyan-400 hover:text-cyan-300 hover:bg-cyan-500/10'
                  : 'border-slate-300 bg-white text-slate-700 hover:border-cyan-600 hover:text-cyan-700 hover:bg-slate-50 shadow-sm'
              }`}
            >
              X (Twitter)
            </a>
            <a
              href="https://www.linkedin.com/sharing/share-offsite/?url=https%3A%2F%2Ftraxelia.creativecr.es"
              target="_blank"
              rel="noopener noreferrer"
              className={`px-3 py-1.5 rounded-full border text-xs font-bold transition-all ${
                isDark
                  ? 'border-white/15 bg-white/5 text-slate-200 hover:border-cyan-400 hover:text-cyan-300 hover:bg-cyan-500/10'
                  : 'border-slate-300 bg-white text-slate-700 hover:border-cyan-600 hover:text-cyan-700 hover:bg-slate-50 shadow-sm'
              }`}
            >
              LinkedIn
            </a>
            <a
              href="https://api.whatsapp.com/send?text=TRAXELIA%20%E2%80%94%20Editor%20Vectorial%20Profesional%20Gratis%20en%20Web%20y%20Windows%3A%20https%3A%2F%2Ftraxelia.creativecr.es"
              target="_blank"
              rel="noopener noreferrer"
              className={`px-3 py-1.5 rounded-full border text-xs font-bold transition-all ${
                isDark
                  ? 'border-white/15 bg-white/5 text-slate-200 hover:border-emerald-400 hover:text-emerald-300 hover:bg-emerald-500/10'
                  : 'border-slate-300 bg-white text-slate-700 hover:border-emerald-600 hover:text-emerald-700 hover:bg-slate-50 shadow-sm'
              }`}
            >
              WhatsApp
            </a>
          </div>
        </div>

        {/* Brand Signature matching Foto 2 */}
        <div className="pt-2 text-center">
          <span
            className={`text-xs sm:text-sm font-semibold tracking-[0.3em] uppercase ${
              isDark ? 'text-slate-400' : 'text-slate-600'
            }`}
          >
            by CreativeCR
          </span>
        </div>

      </div>
    </section>
  );
};
