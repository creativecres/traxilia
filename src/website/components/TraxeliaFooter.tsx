import React from 'react';
import ShutterGlyphFooter, { type FooterLink } from './ShutterGlyphFooter';
import { useThemeStore } from '../../store/themeStore';

interface TraxeliaFooterProps {
  onOpenEditor: () => void;
}

/**
 * TRAXELIA closing footer: the geometric wordmark runs edge to edge and the
 * X is a three-blade shutter that follows the pointer. Adapted from the
 * MIT-licensed ShutterGlyphFooter by Kedhareswer Naidu (21st.dev).
 */
export const TraxeliaFooter: React.FC<TraxeliaFooterProps> = ({ onOpenEditor }) => {
  const { theme } = useThemeStore();
  const isDark = theme === 'dark';

  const socials: FooterLink[] = [
    {
      label: 'Abrir Studio',
      href: '#',
    },
    {
      label: 'X',
      href: 'https://twitter.com/intent/tweet?text=Descubre%20TRAXELIA%2C%20el%20editor%20vectorial%20profesional%20gratis%20en%20web%20y%20Windows%20by%20CreativeCR&url=https%3A%2F%2Ftraxelia.creativecr.es',
    },
    {
      label: 'LinkedIn',
      href: 'https://www.linkedin.com/sharing/share-offsite/?url=https%3A%2F%2Ftraxelia.creativecr.es',
    },
    {
      label: 'WhatsApp',
      href: 'https://api.whatsapp.com/send?text=TRAXELIA%20%E2%80%94%20Editor%20Vectorial%20Profesional%20Gratis%3A%20https%3A%2F%2Ftraxelia.creativecr.es',
    },
    {
      label: 'CreativeCR',
      href: 'https://creativecr.es',
    },
  ];

  const legal: FooterLink[] = [
    { label: 'Privacidad', href: '#' },
    { label: 'Términos', href: '#' },
    { label: 'Licencias', href: '/td/licenses/index.html' },
  ];

  return (
    <ShutterGlyphFooter
      brand="TRAXELIA"
      wordmark="TRAXELIA"
      shutterAt={3}
      company="TRAXELIA by CreativeCR"
      since={2025}
      signupLabel="Novedades de TRAXELIA: lanzamientos y guías"
      placeholder="Tu email"
      onSubscribe={async () => {
        // No newsletter backend yet: simulate success so the flow is usable.
        await new Promise((r) => setTimeout(r, 900));
        return true;
      }}
      socials={socials}
      legal={legal}
      onLinkClick={(label) => {
        if (label === 'Abrir Studio') onOpenEditor();
      }}
      background={isDark ? '#0B0F33' : '#E8EDF5'}
      ink={isDark ? '#EFE9DC' : '#0B1220'}
    />
  );
};

export default TraxeliaFooter;
