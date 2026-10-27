import { useState, useEffect } from 'react';
import { TopStudioHeader } from './components/ui/TopStudioHeader';
import { ToolOptionsBar } from './components/ui/ToolOptionsBar';
import { StudioStatusBar } from './components/ui/StudioStatusBar';
import { SvgEditStudioWorkspace } from './components/canvas/SvgEditStudioWorkspace';
import { ParametricSidebar } from './components/ui/ParametricSidebar';
import { PropertiesSidebar } from './components/ui/PropertiesSidebar';
import { ShapesLibraryModal } from './components/ui/ShapesLibraryModal';
import { SvgSourceModal } from './components/ui/SvgSourceModal';
import { CreditsLicenseModal } from './components/ui/CreditsLicenseModal';
import { ProjectsModal } from './components/ui/ProjectsModal';
import { BrandKitModal } from './components/ui/BrandKitModal';
import { BrandProposalModal } from './components/ui/BrandProposalModal';
import { PrintModal } from './components/ui/PrintModal';
import { AutoTraceModal } from './components/ui/AutoTraceModal';
import { MobileBottomNav } from './components/ui/MobileBottomNav';
import { MobileMenuSheet } from './components/ui/MobileMenuSheet';
import { FontLoader } from './components/core/FontLoader';
import { keyboardController } from './core/controllers/KeyboardController';
import { useDocumentStore } from './store/documentStore';
import { svgBridge } from './core/svgEngine/svgCanvasBridge';

export function App() {
  const [showParametric, setShowParametric] = useState(false);
  const [showProperties, setShowProperties] = useState(() => {
    if (typeof window !== 'undefined') {
      return window.innerWidth > 1023;
    }
    return true;
  });
  const [showShapesLibrary, setShowShapesLibrary] = useState(false);
  const [showSvgSource, setShowSvgSource] = useState(false);
  const [showCredits, setShowCredits] = useState(false);
  const [showProjects, setShowProjects] = useState(false);
  const [showBrandKit, setShowBrandKit] = useState(false);
  const [brandSection, setBrandSection] = useState<'assets' | 'palette' | 'mockups' | 'variants' | 'proofs'>('assets');
  const [showProposal, setShowProposal] = useState(false);
  const [showAutoTrace, setShowAutoTrace] = useState(false);
  const [showPrint, setShowPrint] = useState(false);

  // Mobile App Native Experience States
  const [mobileActiveSheet, setMobileActiveSheet] = useState<'none' | 'properties' | 'layers' | 'menu'>('none');
  const [mobileInitialMode, setMobileInitialMode] = useState<'properties' | 'layers'>('properties');
  const [hasSelection, setHasSelection] = useState(false);
  const [isWireframe, setIsWireframe] = useState(false);

  const {
    showGoldenGrid, setShowGoldenGrid
  } = useDocumentStore();

  // Attach centralized KeyboardController and listen for custom Studio events
  useEffect(() => {
    keyboardController.attach();

    const handleOpenCredits = () => setShowCredits(true);
    const handleOpenProjects = () => setShowProjects(true);
    const handleOpenBrandKit = () => setShowBrandKit(true);
    const handleOpenProposal = () => setShowProposal(true);
    const handleOpenAutoTrace = () => setShowAutoTrace(true);
    const handleOpenShapes = () => setShowShapesLibrary(true);
    window.addEventListener('open-credits-license-modal', handleOpenCredits);
    window.addEventListener('open-projects-modal', handleOpenProjects);
    window.addEventListener('open-brand-kit-modal', handleOpenBrandKit);
    window.addEventListener('open-brand-proposal', handleOpenProposal);
    window.addEventListener('open-auto-trace-modal', handleOpenAutoTrace);
    window.addEventListener('open-shapes-library', handleOpenShapes);

    const handleF5Golden = (e: KeyboardEvent) => {
      if (e.key === 'F5' && !keyboardController.isTypingContext(e)) {
        e.preventDefault();
        setShowGoldenGrid(!showGoldenGrid);
      }
    };
    window.addEventListener('keydown', handleF5Golden);

    return () => {
      keyboardController.detach();
      window.removeEventListener('open-credits-license-modal', handleOpenCredits);
      window.removeEventListener('open-projects-modal', handleOpenProjects);
      window.removeEventListener('open-brand-kit-modal', handleOpenBrandKit);
      window.removeEventListener('open-brand-proposal', handleOpenProposal);
      window.removeEventListener('open-auto-trace-modal', handleOpenAutoTrace);
      window.removeEventListener('open-shapes-library', handleOpenShapes);
      window.removeEventListener('keydown', handleF5Golden);
    };
  }, [showGoldenGrid, setShowGoldenGrid]);

  // Track selection state and wireframe for mobile bottom bar badges
  useEffect(() => {
    const updateSelection = () => {
      setHasSelection(svgBridge.getSelectedElementsCount() > 0);
      setIsWireframe(svgBridge.isWireframe());
    };
    updateSelection();
    const unsub = svgBridge.subscribe(updateSelection);
    return unsub;
  }, []);

  // Trigger resize calculation when sidebars are toggled
  useEffect(() => {
    const timer = setTimeout(() => {
      window.dispatchEvent(new Event('resize'));
    }, 60);
    return () => clearTimeout(timer);
  }, [showProperties, showParametric]);

  // Dynamically transition between desktop docked sidebar and mobile bottom sheet on viewport resize
  useEffect(() => {
    let lastWidth = typeof window !== 'undefined' ? window.innerWidth : 1200;
    const handleWindowResize = () => {
      const currentWidth = window.innerWidth;
      if (lastWidth > 1023 && currentWidth <= 1023) {
        setShowProperties(false);
        setMobileActiveSheet('none');
      } else if (lastWidth <= 1023 && currentWidth > 1023) {
        setShowProperties(true);
      }
      lastWidth = currentWidth;
    };
    window.addEventListener('resize', handleWindowResize);
    return () => window.removeEventListener('resize', handleWindowResize);
  }, []);

  // Handle Mobile Bottom Nav Touch Tabs
  const handleMobileToggleSheet = (sheet: 'properties' | 'layers' | 'menu') => {
    if (sheet === 'properties') {
      if (showProperties && mobileActiveSheet === 'properties') {
        setShowProperties(false);
        setMobileActiveSheet('none');
      } else {
        setMobileInitialMode('properties');
        setShowProperties(true);
        setMobileActiveSheet('properties');
      }
    } else if (sheet === 'layers') {
      if (showProperties && mobileActiveSheet === 'layers') {
        setShowProperties(false);
        setMobileActiveSheet('none');
      } else {
        setMobileInitialMode('layers');
        setShowProperties(true);
        setMobileActiveSheet('layers');
      }
    } else if (sheet === 'menu') {
      setShowProperties(false);
      setMobileActiveSheet(prev => (prev === 'menu' ? 'none' : 'menu'));
    }
  };

  return (
    <div className="flex flex-col h-full h-[100dvh] w-full max-h-[100dvh] max-w-full overflow-hidden bg-[var(--color-bg-app)] text-[var(--color-text-primary)] font-sans selection:bg-cyan-500/30 transition-colors duration-200">
      {/* Streamlined Studio Header: High-Contrast Logo, Golden Ratio, Parametric Isotypes, Shapes Catalog, SVG Code & Pro Export */}
      <TopStudioHeader
        onOpenProjectsModal={() => setShowProjects(true)}
        onOpenBrandKitModal={(section = 'assets') => {
          setBrandSection(section);
          setShowBrandKit(true);
        }}
        onOpenAutoTraceModal={() => setShowAutoTrace(true)}
        onOpenShapesModal={() => setShowShapesLibrary(true)}
        onOpenSvgSourceModal={() => setShowSvgSource(true)}
        onToggleParametric={() => setShowParametric(!showParametric)}
        isParametricActive={showParametric}
        onToggleProperties={() => {
          setShowProperties(!showProperties);
          if (showProperties) setMobileActiveSheet('none');
        }}
        isPropertiesActive={showProperties}
        onOpenCreditsModal={() => setShowCredits(true)}
        onOpenPrint={() => setShowPrint(true)}
      />
      <ToolOptionsBar />

      {/* Main Workspace Body - Canvas with Native SVG-Edit Tools and CreativeCR Properties Sidebar */}
      <main className="flex flex-1 min-h-0 min-w-0 overflow-hidden relative w-full">
        {/* Full SVG-Edit Suite Core Workspace */}
        <SvgEditStudioWorkspace />

        {/* Parametric Isotype Generator Drawer (responsive: bottom sheet on mobile, slide-over on desktop) */}
        {showParametric && (
          <>
            <div
              className="fixed inset-0 bg-black/70 backdrop-blur-xs z-35 min-[1024px]:hidden animate-in fade-in duration-200"
              onClick={() => setShowParametric(false)}
            />
            <div className="fixed inset-x-0 bottom-0 z-40 max-h-[82dvh] min-[1024px]:max-h-full min-[1024px]:absolute min-[1024px]:inset-auto min-[1024px]:right-0 min-[1024px]:top-0 min-[1024px]:bottom-0 min-[1024px]:z-30 flex-shrink-0 shadow-2xl h-full max-w-full flex flex-col rounded-t-3xl min-[1024px]:rounded-none overflow-hidden animate-in slide-in-from-bottom min-[1024px]:slide-in-from-right duration-200">
              <ParametricSidebar onClose={() => setShowParametric(false)} />
            </div>
          </>
        )}

        {/* CreativeCR Inspector & Properties Sidebar (responsive: bottom sheet on mobile, docked column on desktop) */}
        {showProperties && (
          <>
            <div
              className="fixed inset-0 bg-black/70 backdrop-blur-xs z-35 min-[1024px]:hidden animate-in fade-in duration-200"
              onClick={() => {
                setShowProperties(false);
                setMobileActiveSheet('none');
              }}
            />
            <div className="fixed inset-x-0 bottom-0 z-40 max-h-[82dvh] min-[1024px]:max-h-full min-[1024px]:relative min-[1024px]:inset-auto min-[1024px]:z-20 min-[1024px]:flex-shrink-0 h-full flex flex-col shadow-2xl rounded-t-3xl min-[1024px]:rounded-none overflow-hidden animate-in slide-in-from-bottom min-[1024px]:slide-in-from-right duration-300">
              <PropertiesSidebar
                onClose={() => {
                  setShowProperties(false);
                  setMobileActiveSheet('none');
                }}
                initialMode={mobileInitialMode}
              />
            </div>
          </>
        )}
      </main>

      <StudioStatusBar />

      {/* Bottom navigation for phones and tablets. Desktops keep the docked panels. */}
      <MobileBottomNav
        activeSheet={showProperties ? mobileActiveSheet : (mobileActiveSheet === 'menu' ? 'menu' : 'none')}
        onToggleSheet={handleMobileToggleSheet}
        onOpenProjects={() => setShowProjects(true)}
        hasSelection={hasSelection}
      />

      {/* Mobile Tools & Features Menu Sheet */}
      <MobileMenuSheet
        isOpen={mobileActiveSheet === 'menu'}
        onClose={() => setMobileActiveSheet('none')}
        onOpenBrandKit={() => setShowBrandKit(true)}
        onOpenAutoTrace={() => setShowAutoTrace(true)}
        onOpenShapes={() => setShowShapesLibrary(true)}
        onOpenParametric={() => setShowParametric(true)}
        onOpenSvgSource={() => setShowSvgSource(true)}
        onOpenCredits={() => setShowCredits(true)}
        isGoldenGridActive={showGoldenGrid}
        onToggleGoldenGrid={() => setShowGoldenGrid(!showGoldenGrid)}
        isWireframeActive={isWireframe}
        onToggleWireframe={() => {
          const next = svgBridge.toggleWireframe();
          setIsWireframe(next);
        }}
      />

      {/* Shapes Library Modal (12 Categories from ext-shapes) */}
      <ShapesLibraryModal
        isOpen={showShapesLibrary}
        onClose={() => setShowShapesLibrary(false)}
      />

      {/* SVG XML Live Source Editor Modal */}
      <SvgSourceModal
        isOpen={showSvgSource}
        onClose={() => setShowSvgSource(false)}
      />

      {/* Legal & Attribution Modal (MIT compliance without brand leakage) */}
      <CreditsLicenseModal
        isOpen={showCredits}
        onClose={() => setShowCredits(false)}
      />

      {/* Projects Management Modal (.logopro & IndexedDB) */}
      <ProjectsModal
        isOpen={showProjects}
        onClose={() => setShowProjects(false)}
      />

      {/* Brand Identity Kit Generator Modal */}
      <BrandKitModal
        isOpen={showBrandKit}
        initialTab={brandSection}
        onClose={() => setShowBrandKit(false)}
      />
      <BrandProposalModal isOpen={showProposal} onClose={() => setShowProposal(false)} />

      <PrintModal isOpen={showPrint} onClose={() => setShowPrint(false)} />

      {/* Image to Vector Auto-Trace Modal */}
      <AutoTraceModal
        isOpen={showAutoTrace}
        onClose={() => setShowAutoTrace(false)}
      />

      {/* Google Fonts Live Preloader */}
      <FontLoader />
    </div>
  );
}

export default App;
