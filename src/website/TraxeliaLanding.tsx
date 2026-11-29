import React, { useState } from 'react';
import { Sun, Moon } from 'lucide-react';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { CreativeGallery } from './components/CreativeGallery';
import { CreativeProcess } from './components/CreativeProcess';
import { EditorShowcase } from './components/EditorShowcase';
import { Novedades } from './components/Novedades';
import { FinalCTA } from './components/FinalCTA';
import { Footer } from './components/Footer';
import { DesktopDownloadModal } from './components/DesktopDownloadModal';
import { useThemeStore } from '../store/themeStore';

interface TraxeliaLandingProps {
  onOpenEditor: () => void;
}

export const TraxeliaLanding: React.FC<TraxeliaLandingProps> = ({ onOpenEditor }) => {
  const [downloadModalOpen, setDownloadModalOpen] = useState(false);
  const { theme, toggleTheme } = useThemeStore();
  const isDark = theme === 'dark';

  const handleScrollToFeatures = () => {
    const el = document.getElementById('editor-showcase');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div
      id="landing-scroll-container"
      className={`fixed inset-0 w-full h-[100dvh] overflow-y-auto overflow-x-hidden font-sans z-0 scroll-smooth no-scrollbar transition-colors duration-300 ${isDark
          ? 'bg-[#080B25] text-slate-100 selection:bg-cyan-500/30 selection:text-white'
          : 'bg-[#F8FAFC] text-slate-900 selection:bg-cyan-500/30 selection:text-slate-900'
        }`}
      style={{
        scrollbarWidth: 'none',
        msOverflowStyle: 'none',
      }}
    >
      {/* 1. Header & Navigation (Foto 2) */}
      <Navbar onOpenEditor={onOpenEditor} onOpenDownload={() => setDownloadModalOpen(true)} />

      {/* Main Sections matching Foto 2 exactly */}
      <main className="w-full">
        {/* SECCIÓN 01 — HERO PRINCIPAL (Foto 2) */}
        <Hero
          onOpenEditor={onOpenEditor}
          onExploreFeatures={handleScrollToFeatures}
        />

        {/* SECCIÓN 02 — GALERÍA CREATIVA (3 Cartas Abanico + CREA ALGO EXTRAORDINARIO + 3D T Glyph sin cajas) */}
        <CreativeGallery onOpenEditor={onOpenEditor} />

        {/* SECCIÓN 03 — PROCESO CREATIVO (6 Etapas conectadas con flechas y alto contraste) */}
        <CreativeProcess />

        {/* SECCIÓN 04 — TU ESPACIO DE CREACIÓN (Tablet León + Lucka reposo + 4 Checks + Pluma Neón Vectorial) */}
        <EditorShowcase />

        {/* SECCIÓN 05 — NOVEDADES (Release notes expandibles) */}
        <Novedades />

        {/* SECCIÓN 06 — CTA FINAL (EL SIGUIENTE DISEÑO ES TUYO + Entrar a TRAXELIA + by CreativeCR) */}
        <FinalCTA onOpenEditor={onOpenEditor} />
      </main>

      {/* FOOTER */}
      <Footer onOpenEditor={onOpenEditor} />

      {/* Floating Theme Quick-Toggle (Accessible anywhere on the page) */}
      <aside aria-label="Cambiar tema" className="fixed bottom-6 right-6 z-40">
        <button
          type="button"
          onClick={toggleTheme}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-full border backdrop-blur-xl shadow-2xl transition-all duration-300 hover:scale-105 active:scale-95 ${isDark
              ? 'bg-[#0B0F33]/85 border-white/20 text-amber-300 hover:border-amber-300/50 shadow-black/80'
              : 'bg-white/95 border-slate-300 text-indigo-700 hover:border-indigo-400 shadow-slate-300/80'
            }`}
          title={isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
          aria-label="Alternar modo claro u oscuro"
        >
          {isDark ? (
            <>
              <Sun size={15} className="text-amber-300" />
              <span className="text-xs font-bold text-white tracking-wide">Modo Claro</span>
            </>
          ) : (
            <>
              <Moon size={15} className="text-indigo-600" />
              <span className="text-xs font-bold text-slate-800 tracking-wide">Modo Oscuro</span>
            </>
          )}
        </button>
      </aside>
      {/* Desktop Download Multiplatform Modal */}
      <DesktopDownloadModal
        isOpen={downloadModalOpen}
        onClose={() => setDownloadModalOpen(false)}
      />
    </div>
  );
};

export default TraxeliaLanding;
