import React from 'react';
import { X, Monitor, Apple, Terminal, Download, ShieldCheck, Zap, Cpu } from 'lucide-react';
import { useThemeStore } from '../../store/themeStore';

interface DesktopDownloadModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface Platform {
  os: string;
  icon: React.ReactNode;
  formats: string;
  version: string;
  compat: string;
  filename: string;
  href: string | null;
  highlight: boolean;
  accent: string;
}

const PLATFORMS: Platform[] = [
  {
    os: 'Windows',
    icon: <Monitor className="w-8 h-8 text-cyan-400" />,
    formats: 'Instalador oficial .exe (Auto-actualizable)',
    version: 'v1.3.0',
    compat: 'Windows 10 / 11 (64-bit)',
    filename: 'TRAXELIA-1.3.0-Setup-x64.exe',
    href: '/downloads/TRAXELIA-1.3.0-Setup-x64.exe',
    highlight: true,
    accent: 'from-cyan-500/20 to-blue-600/20 border-cyan-500/40',
  },
  {
    os: 'macOS',
    icon: <Apple className="w-8 h-8 text-fuchsia-400" />,
    formats: 'Imagen de disco .dmg Universal',
    version: 'v1.3.0',
    compat: 'macOS 10.15+ (Apple Silicon & Intel)',
    filename: 'TRAXELIA-1.3.0-Setup-macOS-universal.dmg',
    href: '/downloads/TRAXELIA-1.3.0-Setup-macOS-universal.dmg',
    highlight: false,
    accent: 'from-purple-500/20 to-pink-600/20 border-purple-500/40',
  },
  {
    os: 'Linux',
    icon: <Terminal className="w-8 h-8 text-emerald-400" />,
    formats: 'AppImage universal',
    version: 'v1.3.0',
    compat: 'x86_64 — chmod +x y ejecutar',
    filename: 'TRAXELIA-1.3.0-linux-amd64.AppImage',
    href: '/downloads/TRAXELIA-1.3.0-linux-amd64.AppImage',
    highlight: false,
    accent: 'from-emerald-500/20 to-teal-600/20 border-emerald-500/40',
  },
  {
    os: 'Linux (Debian/Ubuntu)',
    icon: <Terminal className="w-8 h-8 text-teal-400" />,
    formats: 'Paquete .deb',
    version: 'v1.3.0',
    compat: 'Debian 12+ / Ubuntu 22.04+',
    filename: 'TRAXELIA-1.3.0-linux-amd64.deb',
    href: '/downloads/TRAXELIA-1.3.0-linux-amd64.deb',
    highlight: false,
    accent: 'from-teal-500/20 to-cyan-600/20 border-teal-500/40',
  },
];

export const DesktopDownloadModal: React.FC<DesktopDownloadModalProps> = ({ isOpen, onClose }) => {
  const { theme } = useThemeStore();
  const isDark = theme === 'dark';

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div
        className={`relative w-full max-w-4xl rounded-3xl border shadow-2xl overflow-hidden p-6 sm:p-8 transition-colors duration-300 ${isDark
          ? 'bg-[#0A0E2E]/95 border-white/15 text-white shadow-black/80'
          : 'bg-white border-slate-200 text-slate-900 shadow-slate-400/50'
          }`}
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          className={`absolute top-5 right-5 p-2 rounded-full border transition-colors ${isDark
            ? 'border-white/15 bg-white/5 text-slate-300 hover:text-white hover:bg-white/10'
            : 'border-slate-300 bg-slate-100 text-slate-600 hover:text-slate-900 hover:bg-slate-200'
            }`}
          aria-label="Cerrar modal"
        >
          <X size={18} />
        </button>

        {/* Modal Header */}
        <div className="flex flex-col items-center text-center mb-8">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-cyan-400/40 bg-cyan-500/10 text-cyan-300 text-xs font-bold uppercase tracking-wider mb-3">
            <Cpu size={14} className="text-cyan-400" />
            Binario nativo · Rust + GPU (Vulkan/D3D)
          </div>
          <h2 className="text-2xl sm:text-4xl font-black tracking-tight mb-2">
            Descarga TRAXELIA Desktop
          </h2>
          <p
            className={`text-sm sm:text-base max-w-xl font-normal leading-relaxed ${isDark ? 'text-slate-300' : 'text-slate-600'
              }`}
          >
            El mismo editor que corre en tu navegador, compilado como aplicación nativa de escritorio con aceleración por GPU.
          </p>
        </div>

        {/* Multiplatform Download Cards (Windows, macOS, Linux) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6 mb-8">
          {PLATFORMS.map((p) => (
            <div
              key={p.os}
              className={`flex flex-col justify-between p-5 sm:p-6 rounded-2xl border bg-gradient-to-b transition-all duration-300 hover:scale-[1.02] shadow-lg ${p.accent
                } ${isDark ? 'bg-white/[0.03]' : 'bg-slate-50/80'}`}
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="p-2.5 rounded-xl bg-white/10">{p.icon}</div>
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-white/10 text-slate-300">
                    {p.version}
                  </span>
                </div>
                <h3 className="text-xl font-black mb-1">{p.os}</h3>
                <p className="text-xs font-semibold text-cyan-400 mb-2">{p.formats}</p>
                <p
                  className={`text-xs mb-4 ${isDark ? 'text-slate-400' : 'text-slate-600'
                    }`}
                >
                  {p.compat}
                </p>
              </div>

              {p.href ? (
                <a
                  href={p.href}
                  download={p.filename}
                  className={`w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl font-bold text-xs uppercase tracking-wider transition-all duration-200 active:scale-95 shadow-md ${p.highlight
                    ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white hover:from-cyan-400 hover:to-blue-500 shadow-cyan-500/25'
                    : isDark
                      ? 'bg-white/10 hover:bg-white/20 text-white border border-white/15'
                      : 'bg-slate-900 hover:bg-slate-800 text-white'
                    }`}
                >
                  <Download size={14} />
                  <span>Descargar para {p.os}</span>
                </a>
              ) : (
                <button
                  type="button"
                  disabled
                  className={`w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl font-bold text-xs uppercase tracking-wider opacity-45 cursor-not-allowed ${isDark ? 'bg-white/5 text-slate-400 border border-white/10' : 'bg-slate-200 text-slate-500'
                    }`}
                >
                  <Download size={14} />
                  <span>Próximamente</span>
                </button>
              )}
            </div>
          ))}
        </div>

        {/* Benefits & Legal Info Footer */}
        <div
          className={`pt-5 border-t flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-medium ${isDark ? 'border-white/10 text-slate-400' : 'border-slate-200 text-slate-600'
            }`}
        >
          <div className="flex items-center gap-4 flex-wrap justify-center sm:justify-start">
            <span className="flex items-center gap-1.5">
              <Zap size={14} className="text-amber-400" /> Si Windows muestra "Windows protegió su PC" (instalador sin certificado Authenticode): <b>Más información → Ejecutar de todas formas</b>
            </span>
            <a
              href="/td/licenses/index.html"
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1.5 hover:text-cyan-400 transition-colors"
            >
              <ShieldCheck size={14} className="text-emerald-400" /> Motor open-source (MIT / Apache-2.0) — ver licencias
            </a>
          </div>

          <span className="text-[11px] font-bold text-cyan-400">
            CreativeCR · creativecr.es
          </span>
        </div>
      </div>
    </div>
  );
};
