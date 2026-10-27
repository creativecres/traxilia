import React, { useEffect } from 'react';
import { useDocumentStore } from '../../store/documentStore';

const DEFAULT_STUDIO_FONTS = [
  'Inter', 'Roboto', 'Montserrat', 'Oswald', 'Playfair Display',
  'Lato', 'Poppins', 'Open Sans', 'Bebas Neue', 'Pacifico',
  'Cinzel', 'Dancing Script', 'Anton', 'Orbitron', 'Space Grotesk'
];

export const FontLoader: React.FC = () => {
    const nodes = useDocumentStore(state => state.nodes);

    useEffect(() => {
        // Combinar fuentes por defecto con fuentes añadidas por el usuario en nodos
        const fontFamilies = new Set<string>(DEFAULT_STUDIO_FONTS);
        Object.values(nodes).forEach(node => {
            if (node.type === 'text' && node.style.fontFamily) {
                fontFamilies.add(node.style.fontFamily);
            }
        });

        const linkId = 'google-fonts-loader';
        let link = document.getElementById(linkId) as HTMLLinkElement;

        if (!link) {
            link = document.createElement('link');
            link.id = linkId;
            link.rel = 'stylesheet';
            document.head.appendChild(link);
        }

        link.href = `https://fonts.googleapis.com/css2?family=${Array.from(fontFamilies).map(f => `${f.replace(/\s+/g, '+')}:wght@300;400;600;700;900`).join('&family=')}&display=swap`;
    }, [nodes]);

    return null;
};
