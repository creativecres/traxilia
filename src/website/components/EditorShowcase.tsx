import React from 'react';
import { CheckCircle2 } from 'lucide-react';
import { useThemeStore } from '../../store/themeStore';

export const EditorShowcase: React.FC = () => {
  const { theme } = useThemeStore();
  const isDark = theme === 'dark';

  return (
    <section
      id="editor-showcase"
      className={`py-20 sm:py-24 border-t relative overflow-hidden transition-colors duration-300 ${isDark ? 'bg-[#070924] border-white/10' : 'bg-slate-50 border-slate-200'
        }`}
    >
      {/* Background Lighting Halos */}
      <div className="absolute top-1/3 left-0 w-[500px] h-[500px] bg-cyan-600/15 rounded-full blur-[150px] pointer-events-none" />
      <div className="absolute bottom-10 right-0 w-[500px] h-[500px] bg-purple-600/15 rounded-full blur-[160px] pointer-events-none" />

      <div className="mx-auto w-full max-w-7xl 2xl:max-w-[1600px] 3xl:max-w-[1920px] px-4 sm:px-6 md:px-8 lg:px-10 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">

          {/* Left Column: Device Mockup with Authentic Editor & Resting Lucka (Matching Foto 2) */}
          <div className="lg:col-span-7 flex flex-col items-center">
            <div
              className={`relative w-full max-w-[680px] rounded-3xl p-3 sm:p-4 border shadow-2xl backdrop-blur-2xl transition-colors ${isDark
                ? 'border-white/20 bg-gradient-to-b from-white/15 via-[#0B0F33]/85 to-[#06081E] shadow-black/90'
                : 'border-slate-300 bg-gradient-to-b from-white via-slate-100 to-slate-200 shadow-slate-300/80'
                }`}
            >

              {/* Screen Area with the Lion Artwork in the Editor */}
              <div className="relative overflow-hidden rounded-2xl border border-black/50 shadow-inner group">
                <img
                  src="/brand/landing/editor-lion-showcase.webp"
                  alt="TRAXELIA Studio Vector Editor"
                  className="w-full h-auto object-cover"
                />
                <div className="absolute inset-0 ring-1 ring-inset ring-white/10 rounded-2xl pointer-events-none" />
              </div>

              {/* Lucka Resting in Foreground at Bottom-Left (Exact Foto 2 position) */}
              <div
                className={`absolute -bottom-7 -left-5 sm:-bottom-10 sm:-left-8 w-36 sm:w-52 filter transition-transform duration-300 hover:scale-105 pointer-events-none z-30 ${isDark
                  ? 'drop-shadow-[0_20px_35px_rgba(0,0,0,0.85)]'
                  : 'drop-shadow-[0_12px_24px_rgba(15,23,42,0.22)]'
                  }`}
              >
                <img
                  src="/brand/landing/lucka-resting-alpha.webp"
                  alt="Lucka acompañando en TRAXELIA"
                  className="w-full h-auto object-contain"
                />
              </div>

            </div>
          </div>

          {/* Right Column: Copy, Checklist & Floating Neon Pen (Matching Foto 2) */}
          <div className="lg:col-span-5 flex flex-col items-center lg:items-start text-center lg:text-left relative">

            {/* Headline matching Foto 2 */}
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black leading-[1.08] tracking-tight mb-4">
              <span className={`transition-colors ${isDark ? 'text-white' : 'text-[#0C1033]'}`}>
                TU ESPACIO
              </span>{' '}
              <br />
              <span className="bg-gradient-to-r from-[#00D6E6] to-[#3B82FF] bg-clip-text text-transparent drop-shadow-[0_0_25px_rgba(0,214,230,0.4)]">
                DE CREACIÓN.
              </span>
            </h2>

            {/* Subtitle matching Foto 2 with high contrast */}
            <p
              className={`text-base font-medium leading-relaxed mb-6 text-pretty transition-colors ${isDark ? 'text-slate-100' : 'text-slate-700'
                }`}
            >
              Un entorno profesional con motor de curvas Bézier real, reglas en mm/pulgadas y snapping preciso — en español e inglés, entre 18 idiomas.
            </p>

            {/* 5 Feature Checkmark Points */}
            <div className="space-y-3 mb-6 w-full max-w-md">
              {[
                'Vector Optimizer + Smart Image Analysis (< 20 ms)',
                '8 Controles Inteligentes y HUD de rotación (°)',
                'Edición de nodos, curvas Bézier y efectos dinámicos',
                'Abre .cdr .ai .eps .psd .pdf y exporta PDF/SVG/CMYK',
                'App nativa Windows con Auto-Updater y puente Real-ESRGAN',
              ].map((text, i) => (
                <div key={i} className="flex items-center gap-3 text-left">
                  <div className="h-5 w-5 rounded-full bg-cyan-500/20 border border-cyan-400/60 flex items-center justify-center shrink-0 shadow-sm">
                    <CheckCircle2 size={14} className="text-cyan-400" />
                  </div>
                  <span
                    className={`text-sm sm:text-base font-bold transition-colors ${isDark ? 'text-white' : 'text-slate-900'
                      }`}
                  >
                    {text}
                  </span>
                </div>
              ))}
            </div>

            {/* Floating Neon Vector Stylus Pen Tool (Pure Vector SVG replacing any sliced bitmap) */}
            <div className="w-full flex justify-end pr-4 pt-2">
              <div className="relative group cursor-pointer transition-transform duration-500 hover:scale-105">
                <svg
                  viewBox="0 0 200 130"
                  className="w-40 sm:w-48 h-auto drop-shadow-[0_0_25px_rgba(0,214,230,0.7)]"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <defs>
                    <linearGradient id="penBodyGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#FF3EC7" />
                      <stop offset="50%" stopColor="#A855F7" />
                      <stop offset="100%" stopColor="#3B82FF" />
                    </linearGradient>
                    <linearGradient id="penNibGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#00D6E6" />
                      <stop offset="100%" stopColor="#3B82FF" />
                    </linearGradient>
                    <linearGradient id="penCurveGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#00D6E6" />
                      <stop offset="100%" stopColor="#FF3EC7" />
                    </linearGradient>
                    <filter id="penGlow" x="-30%" y="-30%" width="160%" height="160%">
                      <feDropShadow dx="0" dy="0" stdDeviation="4" floodColor="#00D6E6" floodOpacity="0.8" />
                    </filter>
                  </defs>

                  {/* Dynamic Glowing Bezier Curve with Anchors */}
                  <path
                    d="M 50 100 C 90 120, 130 90, 110 50"
                    stroke="url(#penCurveGrad)"
                    strokeWidth="3"
                    strokeLinecap="round"
                    filter="url(#penGlow)"
                  />
                  {/* Anchor Point Handles */}
                  <circle cx="50" cy="100" r="4.5" fill="#00D6E6" />
                  <circle cx="110" cy="50" r="4.5" fill="#FF3EC7" />
                  <line x1="50" y1="100" x2="35" y2="110" stroke="#00D6E6" strokeWidth="1.5" strokeDasharray="2 2" />
                  <circle cx="35" cy="110" r="2.5" fill="#FFFFFF" />

                  {/* Stylus Pen Body angled at 40 degrees */}
                  <g transform="translate(110, 50) rotate(-45)">
                    {/* Upper Barrel */}
                    <path
                      d="M -12 -55 L 12 -55 L 14 -15 L -14 -15 Z"
                      fill="url(#penBodyGrad)"
                    />
                    {/* Grip Section */}
                    <path
                      d="M -14 -15 L 14 -15 L 10 10 L -10 10 Z"
                      fill="#1E1B4B"
                      stroke="#A855F7"
                      strokeWidth="1"
                    />
                    {/* Metal Nib Collar */}
                    <path
                      d="M -10 10 L 10 10 L 6 22 L -6 22 Z"
                      fill="#3B82FF"
                    />
                    {/* Fountain Pen Nib */}
                    <path
                      d="M -6 22 L 6 22 L 0 38 Z"
                      fill="url(#penNibGrad)"
                    />
                    {/* Nib Slit & Breather Hole */}
                    <line x1="0" y1="22" x2="0" y2="34" stroke="#0C1033" strokeWidth="1" />
                    <circle cx="0" cy="27" r="1.5" fill="#0C1033" />
                  </g>
                </svg>
              </div>
            </div>

          </div>

        </div>
      </div>
    </section>
  );
};
