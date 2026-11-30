import React from 'react';
import { Play, Layers, Image as ImageIcon, Monitor } from 'lucide-react';
import { GlowButton } from '../ui/GlowButton';
import { VectorField } from './VectorField';
import { HeroWordmark } from './HeroWordmark';
import { useThemeStore } from '../../store/themeStore';

interface HeroProps {
  onOpenEditor: () => void;
  onExploreFeatures: () => void;
}

/** Soft radial light that trails the pointer across the hero. */
const CursorGlow: React.FC<{ isDark: boolean }> = ({ isDark }) => {
  const ref = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const host = ref.current?.closest('section');
    const el = ref.current;
    if (!host || !el) return;
    let raf = 0;
    const move = (e: PointerEvent) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const r = host.getBoundingClientRect();
        el.style.setProperty('--gx', `${((e.clientX - r.left) / r.width) * 100}%`);
        el.style.setProperty('--gy', `${((e.clientY - r.top) / r.height) * 100}%`);
        el.style.opacity = '1';
      });
    };
    const leave = () => {
      el.style.opacity = '0';
    };
    host.addEventListener('pointermove', move, { passive: true });
    host.addEventListener('pointerleave', leave);
    return () => {
      cancelAnimationFrame(raf);
      host.removeEventListener('pointermove', move);
      host.removeEventListener('pointerleave', leave);
    };
  }, []);

  return (
    <div
      ref={ref}
      className="absolute inset-0 pointer-events-none transition-opacity duration-700"
      style={{
        opacity: 0,
        background: isDark
          ? 'radial-gradient(560px circle at var(--gx,50%) var(--gy,40%), rgba(0,214,230,0.13), rgba(168,85,247,0.07) 45%, transparent 70%)'
          : 'radial-gradient(560px circle at var(--gx,50%) var(--gy,40%), rgba(0,150,220,0.12), rgba(200,120,255,0.06) 45%, transparent 70%)',
      }}
    />
  );
};

export const Hero: React.FC<HeroProps> = ({ onOpenEditor, onExploreFeatures }) => {
  const { theme } = useThemeStore();
  const isDark = theme === 'dark';

  const capabilities = [
    {
      label: 'Curvas Bézier y Nodos',
      icon: (
        <svg viewBox="0 0 28 28" className="w-6 h-6 sm:w-7 sm:h-7 stroke-cyan-400 fill-none stroke-[2]">
          <path d="M4 22 C 9 8, 19 8, 24 22" strokeLinecap="round" />
          <circle cx="4" cy="22" r="3" className="fill-cyan-400 stroke-none" />
          <circle cx="24" cy="22" r="3" className="fill-cyan-400 stroke-none" />
          <rect x="12" y="9" width="4" height="4" className="fill-fuchsia-400 stroke-none" />
          <line x1="14" y1="13" x2="14" y2="18" strokeDasharray="2 2" className="stroke-white/70" />
        </svg>
      ),
    },
    {
      label: 'Abre CDR · AI · EPS · PDF',
      icon: <Layers className="w-6 h-6 sm:w-7 sm:h-7 text-cyan-400" />,
    },
    {
      label: 'Vectorización IA + Optimizer',
      icon: <ImageIcon className="w-6 h-6 sm:w-7 sm:h-7 text-cyan-400" />,
    },
    {
      label: 'Web + Windows v1.2.0',
      icon: <Monitor className="w-6 h-6 sm:w-7 sm:h-7 text-cyan-400" />,
    },
  ];

  return (
    <section
      id="hero"
      className={`relative min-h-[92vh] pt-12 sm:pt-16 md:pt-20 lg:pt-24 pb-16 lg:pb-24 flex items-center overflow-hidden transition-colors duration-300 ${isDark ? 'bg-[#080B25]' : 'bg-gradient-to-b from-white via-slate-50 to-slate-100'
        }`}
    >
      {/* Background Lighting & Vector Wave Atmospheres matching Foto 2 */}
      <div className="absolute inset-0 pointer-events-none -z-10 overflow-hidden">
        {/* Ambient Radial Color Halos */}
        <div
          className={`absolute top-10 right-0 lg:right-[-5%] w-[500px] sm:w-[650px] lg:w-[800px] 2xl:w-[1000px] h-[500px] sm:h-[650px] lg:h-[800px] 2xl:h-[1000px] rounded-full blur-[120px] lg:blur-[160px] ${isDark
            ? 'bg-gradient-to-br from-cyan-500/30 via-purple-600/30 to-pink-500/25'
            : 'bg-gradient-to-br from-cyan-300/20 via-purple-300/15 to-pink-300/15'
            }`}
        />
        <div
          className={`absolute top-1/2 left-[-15%] sm:left-[-10%] w-[400px] sm:w-[550px] lg:w-[700px] h-[400px] sm:h-[550px] lg:h-[700px] rounded-full blur-[120px] ${isDark
            ? 'bg-gradient-to-tr from-blue-700/25 via-indigo-800/20 to-transparent'
            : 'bg-gradient-to-tr from-cyan-200/25 via-indigo-200/20 to-transparent'
            }`}
        />

        {/* Interactive vector field: Bézier strokes pulled by the pointer */}
        <VectorField />

        {/* Cursor-following light */}
        <CursorGlow isDark={isDark} />

        {/* Dynamic Curved Glowing Waves (Foto 2 bottom sweep) */}
        <svg
          viewBox="0 0 1920 600"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="absolute bottom-0 left-0 w-full h-auto opacity-55 mix-blend-screen"
          preserveAspectRatio="none"
        >
          <path
            d="M-100 480 C 450 340, 950 630, 2020 260"
            stroke="url(#heroNeonGradient1)"
            strokeWidth="4.5"
            strokeLinecap="round"
          />
          <path
            d="M-100 520 C 500 380, 920 660, 2020 300"
            stroke="url(#heroNeonGradient2)"
            strokeWidth="2.5"
            strokeOpacity="0.75"
          />
          <defs>
            <linearGradient id="heroNeonGradient1" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#00D6E6" />
              <stop offset="45%" stopColor="#FF3EC7" />
              <stop offset="75%" stopColor="#A855F7" />
              <stop offset="100%" stopColor="#3B82FF" />
            </linearGradient>
            <linearGradient id="heroNeonGradient2" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#3B82FF" />
              <stop offset="50%" stopColor="#A855F7" />
              <stop offset="100%" stopColor="#00D6E6" />
            </linearGradient>
          </defs>
        </svg>

        {/* Ambient Subtle Grid Texture */}
        <div
          className={`absolute inset-0 ${isDark ? 'opacity-[0.035]' : 'opacity-[0.025]'}`}
          style={{
            backgroundImage: `radial-gradient(rgba(${isDark ? '255, 255, 255' : '0, 0, 0'}, 0.5) 1px, transparent 1px)`,
            backgroundSize: '40px 40px',
          }}
        />
      </div>

      <div className="mx-auto w-full max-w-7xl 2xl:max-w-[1600px] 3xl:max-w-[1920px] px-4 sm:px-6 md:px-8 lg:px-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 sm:gap-12 lg:gap-8 items-center">

          {/* Left Column: Headlines, CTA, Capabilities */}
          <div className="lg:col-span-7 flex flex-col justify-center z-10 text-center lg:text-left items-center lg:items-start">

            {/* Top Sub-Tag + What's New v1.1.0 Pill */}
            <div className="mb-4 flex flex-col items-center lg:items-start gap-2.5">
              <a
                href="#novedades"
                onClick={(e) => {
                  e.preventDefault();
                  document.getElementById('novedades')?.scrollIntoView({ behavior: 'smooth' });
                }}
                className={`group inline-flex items-center gap-2 rounded-full border px-3.5 py-1 text-[11px] sm:text-xs font-bold transition-all duration-200 hover:scale-[1.02] ${
                  isDark
                    ? 'border-cyan-400/35 bg-cyan-500/10 text-cyan-200 hover:border-cyan-300/70 hover:bg-cyan-500/20'
                    : 'border-cyan-600/30 bg-cyan-50 text-cyan-800 hover:border-cyan-600/60 hover:bg-cyan-100/80 shadow-sm'
                }`}
              >
                <span className="h-2 w-2 rounded-full bg-gradient-to-r from-[#00D6E6] to-[#FF3EC7] animate-pulse" />
                <span>Qué hay de nuevo en v1.2.0 · Command Palette + CutContour + Vector Optimizer</span>
                <span className="transition-transform group-hover:translate-x-0.5">→</span>
              </a>

              <div>
                <span
                  className={`text-xs sm:text-xs font-black tracking-[0.25em] uppercase ${isDark ? 'text-cyan-300' : 'text-cyan-700'
                    }`}
                >
                  PROFESSIONAL VECTOR EDITOR
                </span>
                <span className={`block mt-1 text-[11px] sm:text-xs font-semibold tracking-[0.18em] uppercase ${isDark ? 'text-slate-400' : 'text-slate-500'
                  }`}>
                  Design beyond the lines.
                </span>
              </div>
            </div>

            {/* Main Headline: geometric wordmark, letters slice on hover,
                flip on click, the B of LIBERTAD is a pointer-tracking shutter */}
            <h1 className="mb-5 sm:mb-6 w-full max-w-4xl">
              <HeroWordmark
                lines={[
                  { text: 'EL ARTE DE IMAGINAR' },
                  { text: 'LA LIBERTAD DE CREAR', shutterAt: 5 },
                ]}
              />
            </h1>

            {/* Description Paragraph with high contrast */}
            <p
              className={`text-base sm:text-lg md:text-xl font-medium leading-relaxed max-w-2xl mb-8 sm:mb-10 text-pretty transition-colors ${isDark ? 'text-slate-100' : 'text-slate-700'
                }`}
            >
              <strong className={`font-black ${isDark ? 'text-white' : 'text-[#0C1033]'}`}>
                TRA<span className="bg-gradient-to-tr from-[#00D6E6] via-[#A855F7] to-[#FF3EC7] bg-clip-text text-transparent">X</span>ELIA
              </strong>
              {' '}es un editor vectorial profesional completo: capas, páginas, tipografía, efectos y color CMYK.
              Corre gratis en tu navegador y como app nativa de Windows.
            </p>

            {/* Action Buttons matching Foto 2 */}
            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-4 sm:gap-6 mb-12 w-full">
              <GlowButton
                variant="primary"
                size="lg"
                onClick={onOpenEditor}
                className="text-sm sm:text-base font-bold shadow-xl"
                icon={
                  <span className="flex h-5 w-5 sm:h-6 sm:w-6 items-center justify-center rounded-full bg-white/20">
                    <Play size={11} className="fill-white text-white ml-0.5" />
                  </span>
                }
              >
                Explorar TRAXELIA
              </GlowButton>

              <GlowButton
                variant="secondary"
                size="lg"
                onClick={onExploreFeatures}
                className={`text-sm sm:text-base font-bold ${!isDark ? 'bg-white border-slate-300 text-slate-800 hover:bg-slate-100 shadow-md' : ''
                  }`}
                icon={<Play size={12} className="fill-cyan-400 text-cyan-400 ml-0.5" />}
              >
                Ver características
              </GlowButton>
            </div>

            {/* 4 Creative Capabilities (Matching the 4 horizontal pills below buttons in Foto 2) */}
            <div className={`w-full pt-6 border-t ${isDark ? 'border-white/10' : 'border-slate-200'}`}>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
                {capabilities.map((cap) => (
                  <div
                    key={cap.label}
                    className={`flex flex-col items-center text-center p-3 sm:p-4 rounded-2xl border backdrop-blur-md transition-all duration-300 hover:scale-105 group ${isDark
                      ? 'bg-white/[0.05] border-white/[0.12] hover:border-cyan-400/60 hover:bg-white/[0.09] shadow-lg'
                      : 'bg-white border-slate-200 hover:border-cyan-500 hover:bg-slate-50 shadow-md'
                      }`}
                  >
                    <div className="mb-2 sm:mb-3 p-2 rounded-xl bg-cyan-500/15 transition-transform duration-300 group-hover:scale-110">
                      {cap.icon}
                    </div>
                    <span
                      className={`text-xs font-bold transition-colors ${isDark ? 'text-white' : 'text-slate-800 group-hover:text-cyan-700'
                        }`}
                    >
                      {cap.label}
                    </span>
                  </div>
                ))}
              </div>
            </div>

          </div>

          {/* Right Column: Lucka inside her Floral/Botanical Ornamental Wreath (Foto 2) */}
          <div className="lg:col-span-5 flex items-center justify-center relative w-full">
            <div className="relative w-full max-w-[480px] sm:max-w-[540px] md:max-w-[580px] lg:max-w-[620px] flex items-center justify-center">

              {/* Outer Decorative Pulsing Glowing Rings */}
              <div className="absolute -inset-6 sm:-inset-10 rounded-full border border-cyan-400/25 animate-[spin_45s_linear_infinite] pointer-events-none" />
              <div className="absolute -inset-10 sm:-inset-16 rounded-full border border-pink-500/20 animate-[spin_60s_linear_infinite_reverse] pointer-events-none" />

              {/* Ambient Glow Aura */}
              <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-cyan-500/35 via-purple-600/35 to-pink-500/35 blur-3xl -z-10" />

              {/* Lucka Floral Illustration (Seamless floating composition matching Foto 2) */}
              <div className="relative w-full flex items-center justify-center transition-transform duration-500 hover:scale-[1.02]">
                <img
                  src="/brand/landing/lucka-hero.webp"
                  alt="Lucka — Mascota y protagonista de TRAXELIA by CreativeCR"
                  className="w-full h-auto max-w-[580px] 2xl:max-w-[640px] object-contain select-none pointer-events-none filter drop-shadow-[0_20px_50px_rgba(0,0,0,0.95)]"
                  loading="eager"
                />
              </div>

            </div>
          </div>

        </div>
      </div>
    </section>
  );
};
