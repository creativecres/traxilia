import React, { useState, useEffect } from 'react';
import {
  X, Sparkles, Download, Check, Palette,
  Share2, Smartphone, CreditCard
} from 'lucide-react';
import {
  extractBrandColorPalette,
  BRAND_ASSET_SPECS,
  renderBrandAsset,
  downloadBrandAsset,
  type ColorSwatch,
  type BrandAssetSpec,
  type BrandPlatform
} from '../../core/brand/brandKitGenerator';
import { inferColorRoles, updateBrandSystem, useBrandSystem } from '../../core/brand/brandSystem';
import { downloadVisualBrandManual } from '../../core/brand/brandPackage';
import { BrandVariantsPanel } from './BrandVariantsPanel';
import { BrandProofsPanel } from './BrandProofsPanel';

interface BrandKitModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: 'assets' | 'palette' | 'mockups' | 'variants' | 'proofs';
}

export const BrandKitModal: React.FC<BrandKitModalProps> = ({ isOpen, onClose, initialTab = 'assets' }) => {
  const [colors, setColors] = useState<ColorSwatch[]>([]);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [selectedBg, setSelectedBg] = useState<'dark' | 'light' | 'transparent'>('dark');
  const [ink, setInk] = useState<'color' | 'black' | 'white'>('color');
  const [platform, setPlatform] = useState<BrandPlatform | 'Todas'>('Todas');
  const [renderedPreviews, setRenderedPreviews] = useState<Record<string, string>>({});
  const [isGenerating, setIsGenerating] = useState(false);
  const [activeTab, setActiveTab] = useState<'palette' | 'assets' | 'mockups' | 'variants' | 'proofs'>(initialTab);
  const brand = useBrandSystem();

  const bgHex = selectedBg === 'dark' ? '#0c0e17' : selectedBg === 'light' ? '#ffffff' : 'transparent';

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      const palette = extractBrandColorPalette();
      setColors(palette);
      if (!brand.rolesLocked && palette.length > 0) {
        updateBrandSystem({ roles: inferColorRoles(palette) });
      }
      loadPreviews();
    }
  }, [isOpen, selectedBg, ink, initialTab]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const loadPreviews = async () => {
    setIsGenerating(true);
    const newPreviews: Record<string, string> = {};
    for (const spec of BRAND_ASSET_SPECS) {
      const dataUrl = await renderBrandAsset(spec, bgHex, { maxEdge: 480, ink });
      if (dataUrl) newPreviews[spec.id] = dataUrl;
    }
    setRenderedPreviews(newPreviews);
    setIsGenerating(false);
  };

  if (!isOpen) return null;

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedCode(text);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const handleDownloadSingle = async (spec: BrandAssetSpec) => {
    const dataUrl = await renderBrandAsset(spec, bgHex, { ink });
    if (dataUrl) {
      downloadBrandAsset(dataUrl, `brand-${spec.platform.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${spec.width}x${spec.height}.png`);
    }
  };

  const handleDownloadAll = async () => {
    for (const spec of BRAND_ASSET_SPECS) {
      const dataUrl = await renderBrandAsset(spec, bgHex, { ink });
      if (dataUrl) {
        downloadBrandAsset(dataUrl, `brand-${spec.platform.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${spec.width}x${spec.height}.png`);
        await new Promise(r => setTimeout(r, 200));
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center md:p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full md:max-w-5xl h-full md:h-auto md:max-h-[90vh] flex flex-col rounded-none md:rounded-2xl bg-[var(--color-bg-surface)] border-0 md:border md:border-cyan-500/20 shadow-2xl shadow-cyan-950/50 text-[var(--color-text-primary)] overflow-hidden transition-colors duration-200">
        
        {/* Header */}
        <div className="flex items-center justify-between px-4 md:px-6 py-3.5 md:py-4 border-b border-[var(--color-border-main)] bg-[var(--color-bg-header)] shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-amber-500 to-cyan-500 flex items-center justify-center shadow-lg shadow-cyan-500/20">
              <Sparkles size={18} className="text-studio-text" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[var(--color-text-primary)] tracking-wide">
                Generador de Brand Identity Kit
              </h2>
              <p className="text-xs text-[var(--color-text-secondary)]">
                Favicons, Redes Sociales, Paleta Cromática y Mockups comerciales automáticos
              </p>
            </div>
          </div>
          <button
            id="btn-close-brand-kit"
            type="button"
            aria-label="Cerrar kit de marca"
            onClick={onClose}
            className="p-2 rounded-xl text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-border-main)] transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Tab Selector & Controls Bar */}
        <div className="px-6 py-3 bg-[var(--color-bg-app)] border-b border-[var(--color-border-subtle)] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1 bg-[var(--color-bg-input)] p-1 rounded-xl border border-[var(--color-border-subtle)]">
            <button
              onClick={() => setActiveTab('assets')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                activeTab === 'assets'
                  ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 shadow'
                  : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
              }`}
            >
              <Share2 size={13} />
              <span>Redes &amp; Favicons</span>
            </button>
            <button
              onClick={() => setActiveTab('palette')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                activeTab === 'palette'
                  ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 shadow'
                  : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
              }`}
            >
              <Palette size={13} />
              <span>Paleta Cromática ({colors.length})</span>
            </button>
            <button
              onClick={() => setActiveTab('mockups')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                activeTab === 'mockups'
                  ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 shadow'
                  : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
              }`}
            >
              <CreditCard size={13} />
              <span>Mockups en Vivo</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('variants')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                activeTab === 'variants'
                  ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 shadow'
                  : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
              }`}
            >
              Variantes
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('proofs')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                activeTab === 'proofs'
                  ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 shadow'
                  : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
              }`}
            >
              Pruebas
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input id="brand-name" value={brand.name} onChange={(event) => updateBrandSystem({ name: event.target.value })} aria-label="Nombre de la marca" className="h-8 w-40 rounded-lg border border-[var(--color-border-main)] bg-[var(--color-bg-input)] px-2 text-xs text-[var(--color-text-primary)]" />
            <input id="brand-tagline" value={brand.tagline} onChange={(event) => updateBrandSystem({ tagline: event.target.value })} aria-label="Eslogan" className="h-8 w-44 rounded-lg border border-[var(--color-border-main)] bg-[var(--color-bg-input)] px-2 text-xs text-[var(--color-text-primary)]" />
            <input id="brand-contact" value={brand.contact} onChange={(event) => updateBrandSystem({ contact: event.target.value })} aria-label="Contacto" className="h-8 w-40 rounded-lg border border-[var(--color-border-main)] bg-[var(--color-bg-input)] px-2 text-xs text-[var(--color-text-primary)]" />
            <div className="flex items-center gap-1 bg-[var(--color-bg-input)] px-2 py-1 rounded-xl border border-[var(--color-border-subtle)] text-[11px]">
              <span className="text-[var(--color-text-secondary)] mr-1">Fondo:</span>
              <button
                onClick={() => setSelectedBg('dark')}
                className={`px-2 py-0.5 rounded ${selectedBg === 'dark' ? 'bg-cyan-500/30 text-studio-text font-bold' : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'}`}
              >
                Oscuro
              </button>
              <button
                onClick={() => setSelectedBg('light')}
                className={`px-2 py-0.5 rounded ${selectedBg === 'light' ? 'bg-white text-black font-bold' : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'}`}
              >
                Claro
              </button>
              <button
                onClick={() => setSelectedBg('transparent')}
                className={`px-2 py-0.5 rounded ${selectedBg === 'transparent' ? 'bg-cyan-500/30 text-studio-text font-bold' : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'}`}
              >
                Transparente
              </button>
              <span className="mx-1 text-[var(--color-text-muted)]">Tinta:</span>
              {(['color', 'black', 'white'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setInk(mode)}
                  className={`px-2 py-0.5 rounded ${ink === mode ? 'bg-cyan-500/30 text-studio-text font-bold' : 'text-[var(--color-text-secondary)]'}`}
                >
                  {mode === 'color' ? 'Color' : mode === 'black' ? 'Negro' : 'Blanco'}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => { void downloadVisualBrandManual(); }}
              className="px-3 py-1.5 rounded-xl border border-[var(--color-border-main)] text-xs font-semibold text-[var(--color-text-primary)]"
            >
              Manual PDF
            </button>
            <button
              onClick={handleDownloadAll}
              disabled={isGenerating}
              className="px-4 py-1.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-xs font-bold text-white flex items-center gap-1.5 shadow-lg shadow-cyan-500/20 transition-all cursor-pointer disabled:opacity-50"
            >
              <Download size={14} />
              <span>Descargar Todo el Kit</span>
            </button>
          </div>
        </div>

        {/* Tab Content */}
        <div className="flex-1 overflow-y-auto p-6 min-h-[380px]">
          
          {/* TAB 1: ASSETS (Favicons & Social Media) */}
          {activeTab === 'assets' && (
            <>
            <div className="flex flex-wrap gap-1 mb-4">
              {(['Todas', 'Web', 'Instagram', 'Facebook', 'Twitter/X', 'LinkedIn', 'YouTube', 'TikTok', 'WhatsApp'] as const).map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setPlatform(item)}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${platform === item ? 'bg-cyan-700 text-white' : 'bg-[var(--color-bg-input)] text-[var(--color-text-secondary)]'}`}
                >
                  {item}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {BRAND_ASSET_SPECS.filter((spec) => platform === 'Todas' || spec.platform === platform).map((spec) => (
                <div
                  key={spec.id}
                  className="rounded-2xl bg-[var(--color-bg-card)] border border-[var(--color-border-main)] p-3.5 flex flex-col justify-between hover:border-cyan-500/40 transition-all group"
                >
                  {/* Image Preview Box */}
                  <div
                    className={`w-full rounded-xl overflow-hidden border border-[var(--color-border-subtle)] flex items-center justify-center mb-3 ${
                      spec.type === 'banner' ? 'h-24' : 'h-36'
                    }`}
                    style={{
                      backgroundColor: selectedBg === 'dark' ? '#0c0e17' : selectedBg === 'light' ? '#f5f5f5' : 'transparent',
                      backgroundImage: selectedBg === 'transparent' ? 'radial-gradient(circle, #252836 10%, transparent 11%)' : 'none',
                      backgroundSize: '12px 12px'
                    }}
                  >
                    {renderedPreviews[spec.id] ? (
                      <img
                        src={renderedPreviews[spec.id]}
                        alt={spec.title}
                        className="w-full h-full object-contain p-2 group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <Sparkles size={20} className="animate-spin text-cyan-400/40" />
                    )}
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-500">
                        {spec.platform}
                      </span>
                      <span className="text-[10px] font-mono text-[var(--color-text-muted)]">
                        {spec.width} × {spec.height} px
                      </span>
                    </div>
                    <h4 className="text-xs font-bold text-[var(--color-text-primary)] mb-0.5">{spec.title}</h4>
                    <p className="text-[11px] text-[var(--color-text-secondary)] mb-3">{spec.description}</p>
                  </div>

                  <button
                    onClick={() => handleDownloadSingle(spec)}
                    className="w-full py-1.5 px-3 rounded-lg bg-[var(--color-bg-surface)] hover:bg-[var(--color-border-main)] border border-[var(--color-border-main)] text-xs font-semibold text-[var(--color-text-primary)] flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                  >
                    <Download size={13} className="text-cyan-500" />
                    <span>Descargar PNG</span>
                  </button>
                </div>
              ))}
            </div>
            </>
          )}

          {/* TAB 2: PALETTE */}
          {activeTab === 'palette' && (
            <div className="flex flex-col gap-4">
              <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                {([
                  ['primary', 'Primario'],
                  ['accent', 'Acento'],
                  ['ink', 'Tinta'],
                  ['paper', 'Papel'],
                ] as const).map(([role, label]) => (
                  <label key={role} className="flex flex-col gap-1 rounded-xl border border-[var(--color-border-main)] bg-[var(--color-bg-card)] p-3 text-[11px] font-semibold text-[var(--color-text-secondary)]">
                    {label}
                    <input
                      type="color"
                      aria-label={label}
                      value={brand.roles[role]}
                      onChange={(event) => updateBrandSystem({ roles: { [role]: event.target.value }, rolesLocked: true })}
                      className="h-8 w-full cursor-pointer rounded border border-[var(--color-border-subtle)] bg-transparent"
                    />
                    <span className="font-mono text-[var(--color-text-primary)]">{brand.roles[role]}</span>
                  </label>
                ))}
              </div>
              <p className="text-xs text-[var(--color-text-secondary)]">
                Los roles se proponen desde el dibujo. Si cambias uno, se queda guardado con el proyecto. El contraste tinta/papel se mide en Pruebas.
              </p>
              {colors.length === 0 ? (
                <div className="text-center py-12 text-[var(--color-text-muted)]">
                  No se detectaron colores vectoriales en el lienzo.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                  {colors.map((c, i) => (
                    <div
                      key={c.hex + i}
                      className="rounded-2xl bg-[var(--color-bg-card)] border border-[var(--color-border-main)] p-3 flex flex-col gap-2.5"
                    >
                      {/* Color Block */}
                      <div
                        className="w-full h-24 rounded-xl shadow-inner border border-[var(--color-border-main)] flex items-end justify-end p-2"
                        style={{ backgroundColor: c.hex }}
                      >
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-black/60 text-white backdrop-blur-sm">
                          {c.count} usos
                        </span>
                      </div>

                      {/* Code Snippets */}
                      <div className="flex flex-col gap-1 text-[11px]">
                        <button
                          onClick={() => copyToClipboard(c.hex)}
                          className="flex justify-between items-center px-2 py-1 rounded bg-[var(--color-bg-surface)] hover:bg-[var(--color-border-main)] text-[var(--color-text-primary)] transition-colors text-left"
                        >
                          <span className="text-[var(--color-text-secondary)] font-mono">HEX:</span>
                          <span className="font-bold text-[var(--color-text-primary)] font-mono flex items-center gap-1">
                            {c.hex} {copiedCode === c.hex && <Check size={12} className="text-cyan-400" />}
                          </span>
                        </button>
                        <button
                          onClick={() => copyToClipboard(c.rgb)}
                          className="flex justify-between items-center px-2 py-1 rounded bg-[var(--color-bg-surface)] hover:bg-[var(--color-border-main)] text-[var(--color-text-primary)] transition-colors text-left"
                        >
                          <span className="text-[var(--color-text-secondary)] font-mono">RGB:</span>
                          <span className="font-bold text-[var(--color-text-primary)] font-mono flex items-center gap-1">
                            {c.rgb} {copiedCode === c.rgb && <Check size={12} className="text-cyan-400" />}
                          </span>
                        </button>
                        <button
                          onClick={() => copyToClipboard(c.hsl)}
                          className="flex justify-between items-center px-2 py-1 rounded bg-[var(--color-bg-surface)] hover:bg-[var(--color-border-main)] text-[var(--color-text-primary)] transition-colors text-left"
                        >
                          <span className="text-[var(--color-text-secondary)] font-mono">HSL:</span>
                          <span className="font-bold text-[var(--color-text-primary)] font-mono flex items-center gap-1">
                            {c.hsl} {copiedCode === c.hsl && <Check size={12} className="text-cyan-400" />}
                          </span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: MOCKUPS */}
          {activeTab === 'mockups' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Business Card Dark */}
              <div className="flex flex-col gap-2">
                <span className="text-xs font-bold text-studio-muted uppercase tracking-wider flex items-center gap-1.5">
                  <CreditCard size={14} className="text-cyan-400" /> Tarjeta Corporativa Oscura
                </span>
                <div data-mock-dark className="w-full h-56 rounded-2xl bg-gradient-to-br from-[#121422] to-[#07080e] border border-white/15 p-6 flex flex-col justify-between shadow-2xl relative overflow-hidden group">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-cyan-500/10 rounded-full blur-2xl" />
                  <div className="w-24 h-16">
                    {renderedPreviews['fav-512'] && (
                      <img src={renderedPreviews['fav-512']} alt="Logo" className="w-full h-full object-contain" />
                    )}
                  </div>
                  <div>
                    <div className="text-sm font-bold text-white">{brand.name}</div>
                    <div className="text-[11px] text-cyan-400">{brand.tagline}</div>
                    <div className="text-[10px] text-gray-300 mt-2 font-mono">{brand.contact}</div>
                  </div>
                </div>
              </div>

              {/* Mobile App Icon */}
              <div className="flex flex-col gap-2">
                <span className="text-xs font-bold text-studio-muted uppercase tracking-wider flex items-center gap-1.5">
                  <Smartphone size={14} className="text-purple-400" /> Icono de App Móvil iOS / Android
                </span>
                <div data-mock-dark className="w-full h-56 rounded-2xl bg-gradient-to-br from-[#181c2b] to-[#0f111a] border border-white/15 p-6 flex items-center justify-center shadow-2xl gap-6">
                  <div className="w-24 h-24 rounded-3xl bg-[#090b12] border border-cyan-400/30 p-3 shadow-2xl shadow-cyan-500/20 flex items-center justify-center transform hover:scale-110 transition-transform">
                    {renderedPreviews['fav-512'] && (
                      <img src={renderedPreviews['fav-512']} alt="App Icon" className="w-full h-full object-contain" />
                    )}
                  </div>
                  <div className="flex flex-col gap-1 text-xs text-gray-300">
                    <span className="font-bold text-white">App Store & Google Play</span>
                    <span className="text-[11px] text-gray-400">Esquinas redondeadas superelípticas</span>
                    <span className="text-[11px] text-cyan-300">512 × 512 px Nativo</span>
                  </div>
                </div>
              </div>
              <div className="flex flex-col gap-2 md:col-span-2">
                <span className="text-xs font-bold text-studio-muted uppercase tracking-wider">Área de reserva</span>
                <div className="flex items-center gap-6 rounded-2xl border border-[var(--color-border-main)] bg-[var(--color-bg-card)] p-6">
                  <div className="relative h-28 w-28 border border-dashed border-cyan-500/70">
                    <div className="absolute inset-3 border border-cyan-300/80">
                      {renderedPreviews['fav-512'] && <img src={renderedPreviews['fav-512']} alt="" className="h-full w-full object-contain" />}
                    </div>
                  </div>
                  <p className="max-w-md text-xs text-[var(--color-text-secondary)]">
                    El margen exterior mide la misma altura que el símbolo. No coloques texto ni otros logos dentro de esa reserva. La versión en negro y la versión en blanco sirven sobre fotografías y fondos planos.
                  </p>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'variants' && <BrandVariantsPanel />}
          {activeTab === 'proofs' && <BrandProofsPanel />}

        </div>

        {/* Footer */}
        <div className="px-6 py-3 bg-[var(--color-bg-header)] border-t border-[var(--color-border-main)] flex items-center justify-between text-xs text-[var(--color-text-muted)]">
          <span>Kit de identidad corporativa listo para producción e imprenta</span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-[var(--color-bg-card)] hover:bg-[var(--color-border-main)] text-[var(--color-text-primary)] transition-colors"
          >
            Cerrar
          </button>
        </div>

      </div>
    </div>
  );
};
