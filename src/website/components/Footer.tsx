import React from 'react';
import { ArrowUp, ArrowUpRight } from 'lucide-react';
import { useThemeStore } from '../../store/themeStore';

interface FooterProps {
  onOpenEditor: () => void;
}

export const Footer: React.FC<FooterProps> = ({ onOpenEditor }) => {
  const { theme } = useThemeStore();
  const isDark = theme === 'dark';

  const scrollToTop = () => {
    const container = document.getElementById('landing-scroll-container');
    if (container) {
      container.scrollTo({ top: 0, behavior: 'smooth' });
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer
      className={`border-t text-xs sm:text-sm py-14 sm:py-16 2xl:py-20 transition-colors duration-300 ${
        isDark
          ? 'border-white/10 bg-[#03040E] text-slate-200'
          : 'border-slate-300/80 bg-slate-100 text-slate-800'
      }`}
    >
      <div className="mx-auto w-full max-w-7xl 2xl:max-w-[1600px] 3xl:max-w-[1920px] px-4 sm:px-6 md:px-8 lg:px-10 2xl:px-14">

        {/* Main Footer Row */}
        <div
          className={`grid grid-cols-1 md:grid-cols-12 gap-10 lg:gap-12 pb-12 2xl:pb-16 border-b ${
            isDark ? 'border-white/10' : 'border-slate-300'
          }`}
        >

          {/* Brand Info */}
          <div className="md:col-span-5 flex flex-col items-start">
            <div className="flex items-center gap-3 mb-4">
              <img
                src="/brand/traxelia/t-mark.svg"
                alt="TRAXELIA Symbol"
                className="h-8 w-8 2xl:h-9 2xl:w-9 object-contain filter drop-shadow-[0_0_10px_rgba(0,214,230,0.5)] shrink-0"
              />
              <div className="flex flex-col justify-center leading-none">
                <div
                  className={`flex items-baseline font-black tracking-wider text-xl sm:text-2xl 2xl:text-3xl ${
                    isDark ? 'text-white' : 'text-slate-900'
                  }`}
                >
                  <span>TRA</span>
                  <span className="bg-gradient-to-tr from-[#00D6E6] via-[#A855F7] to-[#FF3EC7] bg-clip-text text-transparent drop-shadow-[0_0_10px_rgba(0,214,230,0.4)]">
                    X
                  </span>
                  <span>ELIA</span>
                </div>
                <div className="flex items-center gap-1.5 mt-1">
                  <span
                    className={`h-[1px] w-2.5 ${isDark ? 'bg-cyan-400' : 'bg-cyan-600'} opacity-80`}
                  />
                  <span
                    className={`text-xs 2xl:text-sm font-bold ${
                      isDark ? 'text-cyan-300' : 'text-cyan-700'
                    }`}
                  >
                    by CreativeCR
                  </span>
                  <span
                    className={`h-[1px] w-2.5 ${isDark ? 'bg-cyan-400' : 'bg-cyan-600'} opacity-80`}
                  />
                </div>
              </div>
            </div>

            <p
              className={`text-sm 2xl:text-base leading-relaxed max-w-sm 2xl:max-w-md mb-4 font-normal ${
                isDark ? 'text-slate-200' : 'text-slate-700'
              }`}
            >
              Professional Vector Editor. Diseño vectorial de nivel de producción en el navegador y en escritorio nativo.
            </p>

            <a
              href="/td/licenses/index.html"
              target="_blank"
              rel="noreferrer"
              className={`text-xs 2xl:text-sm font-bold uppercase tracking-widest transition-colors ${
                isDark
                  ? 'text-[#00D6E6] hover:text-[#38BDF8]'
                  : 'text-cyan-700 hover:text-cyan-800'
              }`}
            >
              Motor open-source · MIT / Apache-2.0 · Licencias
            </a>
          </div>

          {/* Navigation Links */}
          <div className="md:col-span-3 flex flex-col gap-3">
            <span
              className={`text-xs 2xl:text-sm font-bold uppercase tracking-wider mb-2 ${
                isDark ? 'text-white' : 'text-slate-900'
              }`}
            >
              Explorar
            </span>
            <a
              href="#hero"
              className={`transition-colors font-medium ${
                isDark
                  ? 'text-slate-200 hover:text-[#00D6E6]'
                  : 'text-slate-700 hover:text-cyan-700'
              }`}
            >
              Inicio
            </a>
            <a
              href="#editor-showcase"
              className={`transition-colors font-medium ${
                isDark
                  ? 'text-slate-200 hover:text-[#00D6E6]'
                  : 'text-slate-700 hover:text-cyan-700'
              }`}
            >
              Características
            </a>
            <a
              href="#galeria"
              className={`transition-colors font-medium ${
                isDark
                  ? 'text-slate-200 hover:text-[#00D6E6]'
                  : 'text-slate-700 hover:text-cyan-700'
              }`}
            >
              Galería Creativa
            </a>
            <a
              href="#proceso"
              className={`transition-colors font-medium ${
                isDark
                  ? 'text-slate-200 hover:text-[#00D6E6]'
                  : 'text-slate-700 hover:text-cyan-700'
              }`}
            >
              Flujo de Trabajo
            </a>
            <a
              href="#novedades"
              className={`transition-colors font-medium ${
                isDark
                  ? 'text-slate-200 hover:text-[#00D6E6]'
                  : 'text-slate-700 hover:text-cyan-700'
              }`}
            >
              Qué hay de nuevo (v1.3.0)
            </a>
          </div>

          {/* Product Links */}
          <div className="md:col-span-4 flex flex-col items-start md:items-end justify-between">
            <div className="flex flex-col md:items-end gap-2.5">
              <span
                className={`text-xs 2xl:text-sm font-bold uppercase tracking-wider mb-2 ${
                  isDark ? 'text-white' : 'text-slate-900'
                }`}
              >
                Editor Vectorial
              </span>
              <button
                type="button"
                onClick={onOpenEditor}
                className={`group flex items-center gap-1.5 font-bold transition-colors ${
                  isDark
                    ? 'text-[#00D6E6] hover:text-white'
                    : 'text-cyan-700 hover:text-cyan-900'
                }`}
              >
                <span>Abrir TRAXELIA Studio</span>
                <ArrowUpRight
                  size={14}
                  className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                />
              </button>
              <span
                className={`text-xs font-medium ${
                  isDark ? 'text-slate-300' : 'text-slate-600'
                }`}
              >
                Bézier · Capas · CMYK · 18 idiomas
              </span>
            </div>

            <button
              type="button"
              onClick={scrollToTop}
              className={`mt-6 md:mt-0 flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-bold transition-all ${
                isDark
                  ? 'border-white/20 bg-white/5 text-white hover:border-[#00D6E6] hover:bg-[#00D6E6]/10 hover:text-[#00D6E6]'
                  : 'border-slate-300 bg-white text-slate-800 hover:border-cyan-600 hover:bg-slate-50 hover:text-cyan-700 shadow-sm'
              }`}
            >
              <ArrowUp size={14} />
              <span>Volver arriba</span>
            </button>
          </div>

        </div>

        {/* Social Sharing & Community */}
        <div
          className={`py-6 flex flex-wrap items-center justify-between gap-4 border-b ${
            isDark ? 'border-white/10' : 'border-slate-300'
          }`}
        >
          <div className="flex items-center gap-2">
            <span
              className={`text-xs font-bold uppercase tracking-wider ${
                isDark ? 'text-cyan-400' : 'text-cyan-700'
              }`}
            >
              Compartir TRAXELIA:
            </span>
            <span
              className={`text-xs ${
                isDark ? 'text-slate-400' : 'text-slate-600'
              }`}
            >
              Apoya la herramienta recomendándola a tu comunidad
            </span>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            <a
              href="https://twitter.com/intent/tweet?text=Descubre%20TRAXELIA%2C%20el%20editor%20vectorial%20profesional%20gratis%20en%20web%20y%20Windows%20by%20CreativeCR&url=https%3A%2F%2Ftraxelia.creativecr.es"
              target="_blank"
              rel="noopener noreferrer"
              className={`px-3 py-1.5 rounded-full border text-xs font-bold transition-all ${
                isDark
                  ? 'border-white/15 bg-white/5 text-slate-200 hover:border-cyan-400 hover:text-cyan-300 hover:bg-cyan-500/10'
                  : 'border-slate-300 bg-white text-slate-700 hover:border-cyan-600 hover:text-cyan-700 hover:bg-slate-50 shadow-sm'
              }`}
              title="Compartir en X (Twitter)"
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
              title="Compartir en LinkedIn"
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
              title="Compartir en WhatsApp"
            >
              WhatsApp
            </a>
            <a
              href="https://www.facebook.com/sharer/sharer.php?u=https%3A%2F%2Ftraxelia.creativecr.es"
              target="_blank"
              rel="noopener noreferrer"
              className={`px-3 py-1.5 rounded-full border text-xs font-bold transition-all ${
                isDark
                  ? 'border-white/15 bg-white/5 text-slate-200 hover:border-blue-400 hover:text-blue-300 hover:bg-blue-500/10'
                  : 'border-slate-300 bg-white text-slate-700 hover:border-blue-600 hover:text-blue-700 hover:bg-slate-50 shadow-sm'
              }`}
              title="Compartir en Facebook"
            >
              Facebook
            </a>
          </div>
        </div>

        {/* Bottom Copyright & Legal */}
        <div
          className={`pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 font-normal ${
            isDark ? 'text-slate-300' : 'text-slate-600'
          }`}
        >
          <p>© {new Date().getFullYear()} TRAXELIA by CreativeCR. Todos los derechos reservados.</p>
          <div className="flex items-center gap-6">
            <span
              className={`transition-colors cursor-pointer ${
                isDark ? 'hover:text-white' : 'hover:text-slate-900'
              }`}
            >
              Privacidad
            </span>
            <span
              className={`transition-colors cursor-pointer ${
                isDark ? 'hover:text-white' : 'hover:text-slate-900'
              }`}
            >
              Términos
            </span>
            <a
              href="https://creativecr.es"
              target="_blank"
              rel="noopener noreferrer"
              className={`font-bold transition-colors ${
                isDark
                  ? 'text-[#00D6E6] hover:text-[#38BDF8]'
                  : 'text-cyan-700 hover:text-cyan-800'
              }`}
            >
              CreativeCR Studio
            </a>
          </div>
        </div>

      </div>
    </footer>
  );
};
