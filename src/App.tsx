import { useState, useEffect } from 'react';
import { TraxeliaLanding } from './website/TraxeliaLanding';
import { StudioFrame } from './studio/StudioFrame';
import { DesktopUpdaterBanner } from './components/ui/DesktopUpdaterBanner';

export function App() {
  const [route, setRoute] = useState<'landing' | 'studio'>(() => {
    if (typeof window === 'undefined') return 'landing';
    const path = window.location.pathname;
    const search = window.location.search;
    // Cualquier ruta de editor o workspace abre directamente el WebAssembly Studio oficial
    if (
      path.startsWith('/studio') ||
      path.startsWith('/workspace') ||
      search.includes('workspace') ||
      path.startsWith('/phase') ||
      search.includes('phase')
    ) {
      return 'studio';
    }
    return 'landing';
  });

  const [hasOpenedStudio, setHasOpenedStudio] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const path = window.location.pathname;
    const search = window.location.search;
    return (
      path.startsWith('/studio') ||
      path.startsWith('/workspace') ||
      search.includes('workspace') ||
      path.startsWith('/phase') ||
      search.includes('phase')
    );
  });

  useEffect(() => {
    if (route === 'studio') {
      setHasOpenedStudio(true);
    }
  }, [route]);

  // Manejo de clases en body/html para scroll fluido en landing sin barras invasivas
  useEffect(() => {
    const rootEl = document.getElementById('root');
    if (route === 'landing') {
      document.documentElement.classList.add('landing-active');
      document.body.classList.add('landing-active');
      if (rootEl) rootEl.classList.add('landing-active');
    } else {
      document.documentElement.classList.remove('landing-active');
      document.body.classList.remove('landing-active');
      if (rootEl) rootEl.classList.remove('landing-active');
    }

    return () => {
      document.documentElement.classList.remove('landing-active');
      document.body.classList.remove('landing-active');
      if (rootEl) rootEl.classList.remove('landing-active');
    };
  }, [route]);

  useEffect(() => {
    const handlePopState = () => {
      const path = window.location.pathname;
      const search = window.location.search;
      if (
        path.startsWith('/studio') ||
        path.startsWith('/workspace') ||
        search.includes('workspace') ||
        path.startsWith('/phase') ||
        search.includes('phase')
      ) {
        setRoute('studio');
      } else {
        setRoute('landing');
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigateToEditor = () => {
    window.history.pushState({}, '', '/studio');
    setRoute('studio');
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const navigateToLanding = () => {
    window.history.pushState({}, '', '/');
    setRoute('landing');
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  return (
    <>
      <div style={{ display: route === 'landing' ? 'block' : 'none' }}>
        <TraxeliaLanding onOpenEditor={navigateToEditor} />
      </div>
      {hasOpenedStudio && (
        <div style={{ display: route === 'studio' ? 'block' : 'none' }}>
          <StudioFrame onBackToLanding={navigateToLanding} />
        </div>
      )}
      <DesktopUpdaterBanner />
    </>
  );
}

export default App;
