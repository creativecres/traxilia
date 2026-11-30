import React, { useState } from 'react';
import { ArrowUpRight, Menu, X, Sun, Moon, Download } from 'lucide-react';
import { useThemeStore } from '../../store/themeStore';

interface NavbarProps {
  onOpenEditor: () => void;
  onOpenDownload?: () => void;
  scrollContainerId?: string;
}

export const Navbar: React.FC<NavbarProps> = ({ onOpenEditor, onOpenDownload }) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { theme, toggleTheme } = useThemeStore();
  const isDark = theme === 'dark';

  const navLinks = [
    { label: 'Inicio', href: '#hero' },
    { label: 'Características', href: '#editor-showcase' },
    { label: 'Galería', href: '#galeria' },
    { label: 'Recursos', href: '#proceso' },
    { label: 'Novedades', href: '#novedades', isNew: true },
  ];

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    e.preventDefault();
    setMobileMenuOpen(false);
    const target = document.querySelector(href);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <header
      className={`sticky top-0 left-0 right-0 z-50 py-3.5 backdrop-blur-xl border-b transition-colors duration-300 select-none ${isDark
        ? 'bg-[#080B25]/90 border-white/10 text-white shadow-2xl shadow-black/50'
        : 'bg-white/95 border-slate-200/90 text-slate-900 shadow-md shadow-slate-200/50'
        }`}
    >
      <div className="mx-auto w-full max-w-7xl 2xl:max-w-[1600px] 3xl:max-w-[1920px] px-4 sm:px-6 md:px-8 lg:px-10 flex items-center justify-between">

        {/* Brand Lockup matching Foto 3 (TRAXELIA with Gradient X & T Isotype) */}
        <div className="flex items-center gap-3 sm:gap-4 shrink-0">
          <a
            href="#hero"
            onClick={(e) => handleLinkClick(e, '#hero')}
            className="flex items-center gap-2.5 sm:gap-3 transition-transform hover:scale-[1.02]"
          >
            {/* Authentic Pure Vector SVG T Logo from Brand Manual Foto 3 */}
            <img
              src="/brand/traxelia/t-mark.svg"
              alt="TRAXELIA Symbol"
              className="h-8 w-auto sm:h-9 2xl:h-10 object-contain filter drop-shadow-[0_0_12px_rgba(0,214,230,0.5)] shrink-0"
            />
            <div className="flex flex-col justify-center leading-none">
              <div className="flex items-baseline font-black tracking-wider">
                <span
                  className={`text-xl sm:text-2xl font-black tracking-wider transition-colors ${isDark ? 'text-white' : 'text-[#0C1033]'
                    }`}
                >
                  TRA
                </span>
                <span className="text-xl sm:text-2xl font-black bg-gradient-to-tr from-[#00D6E6] via-[#A855F7] to-[#FF3EC7] bg-clip-text text-transparent drop-shadow-[0_0_8px_rgba(0,214,230,0.4)]">
                  X
                </span>
                <span
                  className={`text-xl sm:text-2xl font-black tracking-wider transition-colors ${isDark ? 'text-white' : 'text-[#0C1033]'
                    }`}
                >
                  ELIA
                </span>
              </div>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="h-[1px] w-2.5 bg-cyan-400 opacity-80" />
                <span
                  className={`text-[10px] sm:text-[11px] font-bold tracking-normal transition-colors ${isDark ? 'text-cyan-300' : 'text-cyan-600'
                    }`}
                >
                  by CreativeCR
                </span>
                <span className="h-[1px] w-2.5 bg-cyan-400 opacity-80" />
              </div>
            </div>
          </a>

          <div className={`hidden h-5 w-px xl:block ${isDark ? 'bg-white/20' : 'bg-slate-300'}`} />

          <span
            className={`hidden text-[11px] sm:text-xs font-bold tracking-widest uppercase xl:inline-block transition-colors ${isDark ? 'text-cyan-400/80' : 'text-slate-600'
              }`}
          >
            PROFESSIONAL VECTOR EDITOR
          </span>
        </div>

        {/* Center Nav Links matching Foto 2 - Displayed when there's comfortable space */}
        <nav className="hidden xl:flex items-center gap-6 2xl:gap-8 shrink-0 mx-6">
          {navLinks.map((link, idx) => (
            <a
              key={link.label}
              href={link.href}
              onClick={(e) => handleLinkClick(e, link.href)}
              className={`relative whitespace-nowrap text-xs 2xl:text-sm font-semibold tracking-wide transition-colors ${idx === 0
                ? isDark
                  ? 'text-cyan-300 font-bold'
                  : 'text-cyan-600 font-bold'
                : isDark
                  ? 'text-slate-200 hover:text-white'
                  : 'text-slate-700 hover:text-[#0C1033]'
                }`}
            >
              <span className="inline-flex items-center gap-1.5">
                {link.label}
                {link.isNew && (
                  <span
                    className="h-1.5 w-1.5 rounded-full bg-cyan-400 shadow-[0_0_8px_rgba(0,214,230,0.9)] animate-pulse"
                    title="Nuevo en v1.1.0"
                  />
                )}
              </span>
              {idx === 0 && (
                <span className="absolute -bottom-1.5 left-0 right-0 h-0.5 rounded-full bg-gradient-to-r from-cyan-400 to-fuchsia-500" />
              )}
            </a>
          ))}
        </nav>

        {/* Right Action Area matching Foto 2 - Sleek, Generous Spacing, Never Overlaps */}
        <div className="hidden sm:flex items-center gap-3 shrink-0 ml-auto pl-4">
          {/* Desktop Download Button */}
          {onOpenDownload && (
            <button
              type="button"
              onClick={onOpenDownload}
              className={`group inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-all duration-200 active:scale-95 ${isDark
                  ? 'border-white/15 bg-white/5 text-slate-300 hover:text-white hover:border-cyan-400/50 hover:bg-white/10'
                  : 'border-slate-300 bg-slate-100 text-slate-700 hover:text-slate-900 hover:border-slate-400 shadow-sm'
                }`}
              title="Descargar TRAXELIA Desktop para Windows (nativo, GPU)"
            >
              <Download size={13} className="text-cyan-400 transition-transform group-hover:-translate-y-0.5" />
              <span>Desktop</span>
            </button>
          )}

          {/* Primary CTA Button matching Foto 2 - Sleek Outline Pill, Compact & Single-Line */}
          <button
            type="button"
            onClick={onOpenEditor}
            className={`group relative inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-xs font-bold whitespace-nowrap backdrop-blur-md transition-all duration-200 active:scale-95 shadow-sm ${isDark
              ? 'border-cyan-400/50 bg-[#0B1033]/90 text-cyan-200 hover:border-cyan-300 hover:bg-cyan-500/20 hover:text-white hover:shadow-[0_0_15px_rgba(0,214,230,0.3)]'
              : 'border-cyan-600/40 bg-cyan-50/90 text-cyan-950 hover:border-cyan-600 hover:bg-cyan-100/90 hover:text-[#0C1033]'
              }`}
          >
            <span>Entrar a TRAXELIA</span>
            <ArrowUpRight
              size={13}
              className="text-cyan-400 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 shrink-0"
            />
          </button>

          {/* Subtle Vertical Divider */}
          <div className={`h-4 w-px ${isDark ? 'bg-white/15' : 'bg-slate-300'}`} />

          {/* Compact Discreet Theme Toggle Button */}
          <button
            type="button"
            onClick={toggleTheme}
            className={`h-7 w-7 rounded-full border transition-all duration-200 flex items-center justify-center shrink-0 ${isDark
              ? 'border-white/15 bg-white/5 text-amber-300 hover:bg-white/10 hover:border-amber-400/40'
              : 'border-slate-300 bg-slate-100 text-indigo-700 hover:bg-slate-200 hover:border-indigo-400 shadow-sm'
              }`}
            title={isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
            aria-label="Alternar tema claro y oscuro"
          >
            {isDark ? <Sun size={13} className="transition-transform hover:rotate-45" /> : <Moon size={13} />}
          </button>
        </div>

        {/* Mobile Hamburger Button */}
        <div className="flex items-center gap-2 lg:hidden">
          <button
            type="button"
            onClick={toggleTheme}
            className={`p-2 rounded-full border transition-colors ${isDark
              ? 'border-white/15 bg-white/5 text-amber-300'
              : 'border-slate-300 bg-slate-100 text-indigo-700'
              }`}
            aria-label="Alternar tema"
          >
            {isDark ? <Sun size={17} /> : <Moon size={17} />}
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className={`rounded-xl p-2 transition-colors ${isDark ? 'text-white hover:bg-white/10' : 'text-slate-800 hover:bg-slate-100'
              }`}
            aria-label="Abrir menú"
          >
            {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div
          className={`border-b px-4 pt-3 pb-6 backdrop-blur-2xl lg:hidden animate-in slide-in-from-top-4 duration-200 ${isDark ? 'border-white/10 bg-[#080B25]/98' : 'border-slate-200 bg-white/98'
            }`}
        >
          <div className="flex flex-col gap-2.5">
            {navLinks.map((link) => (
              <a
                key={link.label}
                href={link.href}
                onClick={(e) => handleLinkClick(e, link.href)}
                className={`rounded-xl px-4 py-2.5 text-sm font-bold transition-colors ${isDark
                  ? 'text-white/90 hover:bg-white/5 hover:text-cyan-400'
                  : 'text-slate-800 hover:bg-slate-100 hover:text-cyan-600'
                  }`}
              >
                {link.label}
              </a>
            ))}
            <div className={`mt-2 pt-3 border-t ${isDark ? 'border-white/10' : 'border-slate-200'}`}>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenEditor();
                }}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#FF3EC7] to-[#00D6E6] px-5 py-2.5 text-sm font-bold text-white shadow-lg"
              >
                <span>Entrar a TRAXELIA</span>
                <ArrowUpRight size={16} />
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
