import React from 'react';
import { X, ExternalLink, ShieldCheck, Heart } from 'lucide-react';

interface CreditsLicenseModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CreditsLicenseModal: React.FC<CreditsLicenseModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center md:p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full md:max-w-2xl h-full md:h-auto md:max-h-[85vh] bg-[var(--color-bg-surface)] border-0 md:border md:border-[var(--color-border-main)] rounded-none md:rounded-3xl shadow-2xl flex flex-col overflow-hidden text-[var(--color-text-primary)] transition-colors duration-200">
        {/* Header */}
        <div className="flex items-center justify-between px-5 md:px-6 py-4 md:py-5 border-b border-[var(--color-border-main)] bg-[var(--color-bg-header)] shrink-0">
          <div className="flex items-center gap-3">
            <img
              src="/favicon.svg"
              alt="Logo Creator Studio PRO"
              className="w-9 h-9 rounded-xl shadow-lg shadow-cyan-500/25 border border-cyan-400/40 object-contain p-0.5 bg-[var(--color-bg-app)]"
            />
            <div>
              <div className="flex items-center gap-1.5 leading-none">
                <span className="font-black text-sm tracking-wider text-[var(--color-text-primary)]">LOGO CREATOR</span>
                <span className="font-black text-sm text-[var(--color-accent-cyan)] italic">STUDIO PRO</span>
              </div>
              <span className="text-[11px] text-[var(--color-text-secondary)] font-medium block mt-1">Créditos de Tecnología y Avisos Legales • CreativeCR</span>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:bg-[var(--color-border-main)] transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-6 text-xs text-[var(--color-text-secondary)] leading-relaxed font-sans select-text">
          {/* Product Identification */}
          <div className="p-4 rounded-2xl bg-cyan-950/20 border border-cyan-500/20">
            <div className="flex items-center gap-2 text-cyan-300 font-bold text-sm mb-1.5">
              <ShieldCheck className="w-4 h-4 text-cyan-400" />
              CreativeCR Logo Creator Studio PRO
            </div>
            <p className="text-studio-muted text-xs">
              Aplicación profesional de diseño vectorial para la creación de identidades visuales, logotipos, isotipos y geometría sagrada. Diseñada y desarrollada para el ecosistema de <strong>CreativeCR.es</strong>.
            </p>
            <div className="mt-2.5">
              <a
                href="https://creativecr.es/recursos-gratuitos.html"
                target="_self"
                className="inline-flex items-center gap-1.5 text-cyan-400 hover:text-cyan-300 font-semibold underline underline-offset-2"
              >
                Visitar Recursos Gratuitos (CreativeCR.es) <ExternalLink size={12} />
              </a>
            </div>
          </div>

          {/* Underlying Engine Attribution */}
          <div className="p-4 rounded-2xl bg-[var(--color-bg-card)] border border-[var(--color-border-main)]">
            <h4 className="font-bold text-[var(--color-text-primary)] text-sm mb-2 flex items-center gap-2">
              <Heart className="w-4 h-4 text-pink-400" />
              Motor de Renderizado Vectorial: SVG-Edit
            </h4>
            <p className="mb-2">
              Esta aplicación integra como motor de renderizado vectorial subyacente la biblioteca de código abierto <strong>SVG-Edit</strong>, distribuida bajo la licencia permisiva <strong>MIT License</strong>.
            </p>
            <p className="mb-2 text-[var(--color-text-muted)]">
              Autores originales y mantenedores de SVG-Edit:
            </p>
            <ul className="list-disc list-inside space-y-0.5 text-[var(--color-text-muted)] font-mono text-[11px] mb-3">
              <li>Alexis Deveria (2010)</li>
              <li>Pavol Rusnak (2010)</li>
              <li>Jeff Schiller (2010)</li>
              <li>Narendra Sisodiya (2010)</li>
              <li>Brett Zamir (2014)</li>
              <li>OptimistikSAS y la comunidad de código abierto (2020-Presente)</li>
            </ul>
            <div className="flex items-center gap-4 text-xs">
              <a
                href="https://github.com/SVG-Edit/svgedit"
                target="_blank"
                rel="noopener noreferrer"
                className="text-cyan-400 hover:text-cyan-300 font-semibold flex items-center gap-1"
              >
                Repositorio SVG-Edit en GitHub <ExternalLink size={12} />
              </a>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-[var(--color-bg-card)] border border-[var(--color-border-main)]">
            <h4 className="font-bold text-[var(--color-text-primary)] text-sm mb-2">Trazos de ilustración: Atrament</h4>
            <p className="mb-2">
              El modo Ilustrar registra la presión y el suavizado del trazo con <strong>Atrament</strong>, de Jakub Fiala, publicado bajo la licencia <strong>MIT</strong>. El trazo se guarda como path del mismo SVG.
            </p>
            <a
              href="https://github.com/jakubfiala/atrament"
              target="_blank"
              rel="noopener noreferrer"
              className="text-cyan-400 hover:text-cyan-300 font-semibold flex items-center gap-1 text-xs"
            >
              Repositorio Atrament en GitHub <ExternalLink size={12} />
            </a>
          </div>

          {/* Third-Party Libraries Table */}
          <div className="p-4 rounded-2xl bg-[var(--color-bg-card)] border border-[var(--color-border-main)]">
            <h4 className="font-bold text-[var(--color-text-primary)] text-sm mb-2">Bibliotecas de Terceros y Componentes</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
              <div className="p-2.5 rounded-xl bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)]">
                <div className="font-bold text-[var(--color-text-primary)]">Elix Web Components</div>
                <div className="text-[var(--color-text-secondary)]">Licencia: Apache-2.0</div>
              </div>
              <div className="p-2.5 rounded-xl bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)]">
                <div className="font-bold text-[var(--color-text-primary)]">Lucide React Icons</div>
                <div className="text-[var(--color-text-secondary)]">Licencia: ISC</div>
              </div>
              <div className="p-2.5 rounded-xl bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)]">
                <div className="font-bold text-[var(--color-text-primary)]">Tailwind CSS</div>
                <div className="text-[var(--color-text-secondary)]">Licencia: MIT</div>
              </div>
              <div className="p-2.5 rounded-xl bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)]">
                <div className="font-bold text-[var(--color-text-primary)]">jsPDF &amp; Canvg</div>
                <div className="text-[var(--color-text-secondary)]">Licencia: MIT</div>
              </div>
            </div>
          </div>

          {/* Full MIT License Text */}
          <div className="p-4 rounded-2xl bg-[var(--color-bg-app)] border border-[var(--color-border-main)] font-mono text-[10px] text-[var(--color-text-muted)] leading-normal">
            <div className="font-bold text-[var(--color-text-secondary)] mb-2 font-sans text-xs">MIT License Text (SVG-Edit &amp; Associated Components)</div>
            <pre className="whitespace-pre-wrap">
{`The MIT License (MIT)

Copyright (c) Alexis Deveria, Pavol Rusnak, Jeff Schiller, Narendra Sisodiya, Brett Zamir, OptimistikSAS.

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.`}
            </pre>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-[var(--color-border-main)] bg-[var(--color-bg-header)] flex items-center justify-between">
          <span className="text-[11px] text-[var(--color-text-muted)]">
            CreativeCR Studio Pro © {new Date().getFullYear()} CreativeCR.es. Todos los derechos reservados.
          </span>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-[var(--color-bg-card)] hover:bg-[var(--color-border-main)] text-[var(--color-text-primary)] rounded-xl text-xs font-semibold transition-colors"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
};
