import React, { useState } from 'react';
import { Maximize2, X } from 'lucide-react';
import { useThemeStore } from '../../store/themeStore';

interface CreativeGalleryProps {
  onOpenEditor?: () => void;
}

interface ArtworkCard {
  id: string;
  title: string;
  subtitle: string;
  image: string;
  tilt: string;
  zIndex: string;
  translateY?: string;
}

export const CreativeGallery: React.FC<CreativeGalleryProps> = () => {
  const [selectedArt, setSelectedArt] = useState<ArtworkCard | null>(null);
  const { theme } = useThemeStore();
  const isDark = theme === 'dark';

  const cards: ArtworkCard[] = [
    {
      id: 'floral',
      title: 'Retrato Floral Neón',
      subtitle: 'Ilustración Vectorial & Color Fantasía',
      image: '/brand/landing/art-floral-portrait.webp',
      tilt: '-rotate-8 sm:-rotate-10 hover:-rotate-2',
      zIndex: 'z-10',
      translateY: 'sm:translate-y-4',
    },
    {
      id: 'landscape',
      title: 'Atardecer Espectral',
      subtitle: 'Composición de Paisaje Geométrico',
      image: '/brand/landing/art-sunset-mountain.webp',
      tilt: 'rotate-0 scale-105 hover:scale-110',
      zIndex: 'z-20',
      translateY: 'sm:-translate-y-4',
    },
    {
      id: 'parrot',
      title: 'Guacamaya Tropical',
      subtitle: 'Trazados Curvos Continuos Bézier',
      image: '/brand/landing/art-vibrant-parrot.webp',
      tilt: 'rotate-8 sm:rotate-10 hover:rotate-2',
      zIndex: 'z-10',
      translateY: 'sm:translate-y-4',
    },
  ];

  return (
    <section
      id="galeria"
      className={`py-20 sm:py-28 lg:py-32 border-t relative overflow-hidden transition-colors duration-300 ${
        isDark ? 'bg-[#070921] border-white/10' : 'bg-slate-50 border-slate-200'
      }`}
    >
      {/* Background Radial Glow Halos */}
      <div className="absolute top-1/2 left-0 w-[500px] h-[500px] bg-purple-600/20 rounded-full blur-[150px] pointer-events-none" />
      <div className="absolute bottom-0 right-0 w-[500px] h-[500px] bg-cyan-500/15 rounded-full blur-[160px] pointer-events-none" />

      <div className="mx-auto w-full max-w-7xl 2xl:max-w-[1600px] 3xl:max-w-[1920px] px-4 sm:px-6 md:px-8 lg:px-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-center">
          
          {/* Left Column: 3 Overlapping 3D Fanned Artwork Cards (Exact Foto 2 match) */}
          <div className="lg:col-span-6 flex items-center justify-center py-6 sm:py-8">
            <div className="relative flex items-center justify-center w-full max-w-[560px]">
              
              {/* Backlight Glow for the Fan Stack */}
              <div className="absolute inset-0 rounded-3xl bg-gradient-to-r from-pink-500/30 via-purple-600/30 to-cyan-500/30 blur-3xl -z-10" />

              {/* The 3 Fanned Cards Container */}
              <div className="flex items-center justify-center -space-x-12 sm:-space-x-16 md:-space-x-20 w-full">
                {cards.map((card) => (
                  <div
                    key={card.id}
                    onClick={() => setSelectedArt(card)}
                    className={`relative cursor-pointer transition-all duration-500 ease-out transform ${card.tilt} ${card.zIndex} ${card.translateY || ''} hover:z-30 hover:scale-105`}
                  >
                    <div
                      className={`w-36 sm:w-48 md:w-56 lg:w-52 rounded-2xl sm:rounded-3xl p-1.5 sm:p-2 border shadow-2xl backdrop-blur-xl group transition-colors ${
                        isDark
                          ? 'bg-gradient-to-b from-white/30 via-white/10 to-[#0A0D2D] border-white/25 shadow-black/80'
                          : 'bg-white border-slate-200/90 shadow-slate-300/80'
                      }`}
                    >
                      <div className="relative overflow-hidden rounded-xl sm:rounded-2xl aspect-[3/4] bg-[#0A0D28]">
                        <img
                          src={card.image}
                          alt={card.title}
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-3 sm:p-4">
                          <div className="flex items-center gap-1.5 text-xs text-cyan-300 font-bold">
                            <Maximize2 size={13} />
                            <span>Ampliar obra</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

            </div>
          </div>

          {/* Right Column: Copy & Luminous 3D T Glyph (Matching Foto 2 Exactly) */}
          <div className="lg:col-span-6 flex flex-col items-center lg:items-start text-center lg:text-left">
            
            {/* Headline with exact Foto 2 Copy & Typography */}
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black leading-[1.08] tracking-tight mb-5">
              <span className={`transition-colors ${isDark ? 'text-white' : 'text-[#0C1033]'}`}>
                CREA ALGO
              </span>{' '}
              <br />
              <span className="text-[#FF3EC7] drop-shadow-[0_0_25px_rgba(255,62,199,0.45)]">
                EXTRAORDINARIO.
              </span>
            </h2>

            {/* Description matching Foto 2 with high contrast */}
            <p
              className={`text-base sm:text-lg md:text-xl font-medium leading-relaxed max-w-xl mb-8 text-pretty transition-colors ${
                isDark ? 'text-slate-100' : 'text-slate-700'
              }`}
            >
              Ilustraciones, logotipos, identidad de marca, arte digital, composición gráfica y mucho más. Con{' '}
              <strong className={isDark ? 'text-white font-bold' : 'text-[#0C1033] font-bold'}>
                TRAXELIA
              </strong>
              , tus ideas se convierten en proyectos reales.
            </p>

            {/* Seamless 3D T Glyph matching Foto 2 (Pure vector with glowing aura, NO square box) */}
            <div className="w-full flex justify-center lg:justify-end pr-0 lg:pr-12 pt-2">
              <div className="relative group cursor-pointer transition-transform duration-500 hover:scale-110">
                {/* Ambient Radial Backlight */}
                <div className="absolute inset-0 rounded-full bg-gradient-to-r from-cyan-500/40 via-purple-600/40 to-pink-500/40 blur-2xl -z-10 opacity-75 group-hover:opacity-100 transition-opacity" />

                {/* Official 3D T Vector Glyph (Brand Manual Foto 3) */}
                <svg
                  viewBox="0 0 100 100"
                  className="w-28 sm:w-32 lg:w-36 h-auto drop-shadow-[0_0_30px_rgba(0,214,230,0.7)]"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <defs>
                    <linearGradient id="glyphTopBarGrad" x1="0%" y1="30%" x2="100%" y2="70%">
                      <stop offset="0%" stopColor="#00D6E6" />
                      <stop offset="38%" stopColor="#3B82FF" />
                      <stop offset="75%" stopColor="#A855F7" />
                      <stop offset="100%" stopColor="#FF3EC7" />
                    </linearGradient>
                    <linearGradient id="glyphStemGrad" x1="20%" y1="0%" x2="80%" y2="100%">
                      <stop offset="0%" stopColor="#00D6E6" />
                      <stop offset="25%" stopColor="#3B82FF" />
                      <stop offset="65%" stopColor="#A855F7" />
                      <stop offset="100%" stopColor="#FF3EC7" />
                    </linearGradient>
                    <filter id="glyphBrandGlow" x="-25%" y="-25%" width="150%" height="150%">
                      <feDropShadow dx="0" dy="2" stdDeviation="4" floodColor="#00D6E6" floodOpacity="0.6" />
                      <feDropShadow dx="0" dy="5" stdDeviation="8" floodColor="#FF3EC7" floodOpacity="0.4" />
                    </filter>
                  </defs>

                  <g filter="url(#glyphBrandGlow)">
                    {/* Vertical Curved Stem */}
                    <path
                      d="M 45 28 C 45 38, 43 52, 40 66 C 38 76, 35 84, 38 88 C 40 91, 45 91, 48 87 C 52 82, 54 72, 56 60 C 58 48, 60 36, 61 27 C 55 27, 49 27.5, 45 28 Z"
                      fill="url(#glyphStemGrad)"
                    />
                    {/* Overlap crease shadow */}
                    <path
                      d="M 45 28 C 49 28, 55 28, 61 28 C 60 33, 58 38, 56 42 C 52 40, 48 38, 45 35 Z"
                      fill="#0C1033"
                      opacity="0.35"
                    />
                    {/* Sweeping Aerodynamic Top Bar */}
                    <path
                      d="M 12 36 L 20 16 C 36 14, 60 14, 82 17 C 88 18, 92 21, 91 25 C 89 29, 83 31, 74 31 C 56 31, 32 32, 12 36 Z"
                      fill="url(#glyphTopBarGrad)"
                    />
                    {/* Specular Highlight Curve on Top Edge */}
                    <path
                      d="M 21 17 C 36 15, 60 15, 80 18"
                      stroke="#FFFFFF"
                      strokeWidth="1.4"
                      strokeLinecap="round"
                      opacity="0.65"
                    />
                  </g>
                </svg>
              </div>
            </div>

          </div>

        </div>
      </div>

      {/* Lightbox Modal */}
      {selectedArt && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 sm:p-6 backdrop-blur-xl animate-in fade-in duration-200"
          onClick={() => setSelectedArt(null)}
        >
          <div
            className={`relative max-w-2xl w-full rounded-3xl border p-4 sm:p-6 shadow-2xl animate-in zoom-in-95 duration-200 ${
              isDark ? 'border-white/20 bg-[#0A0D28]' : 'border-slate-300 bg-white'
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setSelectedArt(null)}
              className="absolute top-4 right-4 sm:top-6 sm:right-6 rounded-full bg-black/40 p-2 text-white hover:bg-black/60 transition-colors"
            >
              <X size={20} />
            </button>
            <div className="overflow-hidden rounded-2xl aspect-[3/4] max-h-[70vh] bg-black/50 mb-4 flex items-center justify-center">
              <img src={selectedArt.image} alt={selectedArt.title} className="w-full h-full object-contain" />
            </div>
            <div className="flex flex-col">
              <h3 className={`text-xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>{selectedArt.title}</h3>
              <p className={isDark ? 'text-cyan-300 text-sm' : 'text-cyan-700 text-sm font-semibold'}>{selectedArt.subtitle}</p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
