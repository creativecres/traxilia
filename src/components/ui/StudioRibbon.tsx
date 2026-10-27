import { useEffect, useState, type ReactNode } from 'react';
import {
  Compass, ScanLine, Sliders, Magnet, Shapes, Code2, FolderOpen, Wand2, Sparkles, Info, PenLine, Palette, CreditCard, PaintBucket,
  Lasso, Feather, SprayCan,
  Cloud, Square, Eclipse, Box, Blend, Waves, Spline, X, Printer, Stamp, Type, Package, Hexagon, Orbit, Shell,
} from 'lucide-react';
import { snapController } from '../../core/snapping/SnapController';
import { svgBridge } from '../../core/svgEngine/svgCanvasBridge';
import { useDocumentStore } from '../../store/documentStore';
import { useIllustrationStore } from '../../core/illustration/illustrationStore';
import { exportBrandPackage } from '../../core/brand/brandPackage';

type RibbonTab = 'inicio' | 'dibujo' | 'ilustrar' | 'marca' | 'vista' | 'efectos';

interface StudioRibbonProps {
  onOpenProjects?: () => void;
  onOpenBrandKit?: (section?: 'assets' | 'palette' | 'mockups' | 'variants' | 'proofs') => void;
  onOpenAutoTrace?: () => void;
  onOpenShapes: () => void;
  onOpenSvgSource: () => void;
  onOpenCredits: () => void;
  onToggleParametric: () => void;
  isParametricActive: boolean;
  onToggleProperties?: () => void;
  isPropertiesActive?: boolean;
  isWireframe: boolean;
  onToggleWireframe: () => void;
  onOpenPrint?: () => void;
}

const TABS: { id: RibbonTab; label: string }[] = [
  { id: 'inicio', label: 'Inicio' },
  { id: 'dibujo', label: 'Dibujo' },
  { id: 'ilustrar', label: 'Ilustrar' },
  { id: 'marca', label: 'Marca' },
  { id: 'vista', label: 'Vista' },
  { id: 'efectos', label: 'Efectos' },
];

export function StudioRibbon(props: StudioRibbonProps) {
  const [tab, setTab] = useState<RibbonTab>('inicio');
  const [snapOpen, setSnapOpen] = useState(false);
  const [snapRev, setSnapRev] = useState(0);
  const showGoldenGrid = useDocumentStore((state) => state.showGoldenGrid);
  const activeTool = useDocumentStore((state) => state.activeTool);
  const setShowGoldenGrid = useDocumentStore((state) => state.setShowGoldenGrid);
  const illustrating = useIllustrationStore((state) => state.active);
  const showClearSpace = useDocumentStore((state) => state.showClearSpace);
  const setShowClearSpace = useDocumentStore((state) => state.setShowClearSpace);
  const [notice, setNotice] = useState<string | null>(null);
  useEffect(() => snapController.subscribe(() => setSnapRev((value) => value + 1)), []);
  const snap = snapController.getSettings();
  void snapRev;
  const markPart = (part: 'symbol' | 'wordmark') => {
    const ok = svgBridge.tagSelectionAsBrandPart(part);
    setNotice(ok ? (part === 'symbol' ? 'Símbolo marcado' : 'Nombre marcado') : 'Selecciona una pieza del logo');
    window.setTimeout(() => setNotice(null), 2200);
  };

  return (
    <div id="studio-ribbon" className="hidden min-[1024px]:block border-t border-[var(--color-border-subtle)] bg-[var(--color-bg-header)]">
      <div role="tablist" aria-label="Cinta de opciones" className="flex h-7 items-end gap-0.5 overflow-hidden px-2">
        {TABS.map((item) => (
          <button
            key={item.id}
            id={`ribbon-tab-${item.id}`}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            onClick={() => setTab(item.id)}
            className={`h-6 rounded-t-md px-3 text-[11px] font-semibold ${
              tab === item.id
                ? 'bg-[var(--color-bg-surface)] text-[var(--color-text-primary)]'
                : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-card)]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>
      <div role="tabpanel" className="flex min-h-10 flex-wrap items-center gap-1 overflow-visible bg-[var(--color-bg-surface)] px-2 py-1">
        {notice && <span className="px-2 text-[11px] font-semibold text-cyan-300">{notice}</span>}
        <div className={tab === 'inicio' ? 'contents' : 'hidden'}>
            <RibbonButton id="btn-open-projects-modal" icon={<FolderOpen size={15} />} label="Proyectos" onClick={props.onOpenProjects} />
            <RibbonButton icon={<Shapes size={15} />} label="Formas" onClick={props.onOpenShapes} />
            <RibbonButton icon={<Code2 size={15} />} label="Código SVG" onClick={props.onOpenSvgSource} />
            <RibbonButton icon={<Sliders size={15} />} label="Panel" pressed={props.isPropertiesActive} onClick={props.onToggleProperties} />
            <RibbonButton icon={<Info size={15} />} label="Créditos" onClick={props.onOpenCredits} />
        </div>
        <div className={tab === 'dibujo' ? 'contents' : 'hidden'}>
            <RibbonButton icon={<Sparkles size={15} />} label="Isotipos" pressed={props.isParametricActive} onClick={props.onToggleParametric} />
            <RibbonButton icon={<Wand2 size={15} />} label="Vectorizar" onClick={props.onOpenAutoTrace} />
            <RibbonButton
              id="btn-ribbon-smart-fill"
              icon={<PaintBucket size={15} />}
              label="Relleno"
              pressed={activeTool === 'smartfill'}
              onClick={() => useDocumentStore.getState().setActiveTool(activeTool === 'smartfill' ? 'select' : 'smartfill')}
            />
            <RibbonButton icon={<Shapes size={15} />} label="Formas" onClick={props.onOpenShapes} />
            <RibbonButton id="btn-ribbon-cube" icon={<Hexagon size={15} />} label="Cubo" onClick={() => svgBridge.insertIsometricCube()} />
            <RibbonButton id="btn-ribbon-spiral" icon={<Shell size={15} />} label="Espiral" onClick={() => svgBridge.insertSpiral()} />
            <RibbonButton id="btn-ribbon-lasso" icon={<Lasso size={15} />} label="Lazo" pressed={activeTool === 'lasso'} onClick={() => useDocumentStore.getState().setActiveTool(activeTool === 'lasso' ? 'select' : 'lasso')} />
            <RibbonButton id="btn-ribbon-calligraphy" icon={<Feather size={15} />} label="Caligráfica" onClick={() => svgBridge.applyCalligraphy()} />
            <RibbonButton id="btn-ribbon-spray" icon={<SprayCan size={15} />} label="Diseminar" onClick={() => svgBridge.spraySelection()} />
            <RibbonButton id="btn-ribbon-smart" icon={<Wand2 size={15} />} label="Inteligente" onClick={() => svgBridge.smartDraw()} />
        </div>
        <div className={tab === 'efectos' ? 'contents' : 'hidden'}>
          <RibbonButton id="btn-ribbon-effect-shadow" icon={<Cloud size={15} />} label="Sombra" onClick={() => svgBridge.focusDropShadow()} />
          <RibbonButton id="btn-ribbon-inner-shadow" icon={<Eclipse size={15} />} label="Interior" onClick={() => svgBridge.applyInnerShadow()} />
          <RibbonButton id="btn-ribbon-mesh" icon={<Hexagon size={15} />} label="Malla" onClick={() => svgBridge.applyMesh()} />
          <RibbonButton id="btn-ribbon-fountain" icon={<Blend size={15} />} label="Fundido" onClick={() => svgBridge.applyFountainTransparency()} />
          <RibbonButton id="btn-ribbon-deform" icon={<Waves size={15} />} label="Deformar" pressed={activeTool === 'deform'} onClick={() => useDocumentStore.getState().setActiveTool(activeTool === 'deform' ? 'select' : 'deform')} />
          <RibbonButton id="btn-ribbon-effect-block" icon={<Square size={15} />} label="Bloque" onClick={() => svgBridge.applyBlockShadow()} />
          <RibbonButton id="btn-ribbon-effect-silhouette" icon={<Eclipse size={15} />} label="Silueta" onClick={() => svgBridge.applySilhouette()} />
          <RibbonButton id="btn-ribbon-effect-extrude" icon={<Box size={15} />} label="Extrusión" onClick={() => svgBridge.focusExtrusion()} />
          <RibbonButton id="btn-ribbon-effect-contour" icon={<Orbit size={15} />} label="Contorno" onClick={() => svgBridge.focusContour()} />
          <RibbonButton id="btn-ribbon-effect-blend" icon={<Blend size={15} />} label="Mezclar" onClick={() => svgBridge.focusBlend()} />
          <RibbonButton id="btn-ribbon-effect-distort" icon={<Waves size={15} />} label="Distorsión" onClick={() => svgBridge.applyDistortion()} />
          <RibbonButton id="btn-ribbon-effect-envelope" icon={<Spline size={15} />} label="Envoltura" onClick={() => svgBridge.applyEnvelope()} />
          <RibbonButton id="btn-ribbon-effect-clear" icon={<X size={15} />} label="Quitar" onClick={() => svgBridge.clearEffects()} />
        </div>
        <div className={tab === 'ilustrar' ? 'contents' : 'hidden'}>
          <RibbonButton
            id="ribbon-illustrate"
            icon={<PenLine size={15} />}
            label={illustrating ? 'Ilustrando' : 'Ilustrar'}
            pressed={illustrating}
            onClick={() => useIllustrationStore.getState().toggle()}
          />
        </div>
        <div className={tab === 'marca' ? 'contents' : 'hidden'}>
            <RibbonButton id="btn-open-brand-kit" icon={<Sparkles size={15} />} label="Kit de marca" onClick={() => props.onOpenBrandKit?.('assets')} />
            <RibbonButton icon={<Palette size={15} />} label="Paleta" onClick={() => props.onOpenBrandKit?.('palette')} />
            <RibbonButton icon={<Stamp size={15} />} label="Símbolo" onClick={() => markPart('symbol')} />
            <RibbonButton icon={<Type size={15} />} label="Nombre" onClick={() => markPart('wordmark')} />
            <RibbonButton icon={<Sparkles size={15} />} label="Variantes" onClick={() => props.onOpenBrandKit?.('variants')} />
            <RibbonButton icon={<ScanLine size={15} />} label="Pruebas" onClick={() => props.onOpenBrandKit?.('proofs')} />
            <RibbonButton icon={<Package size={15} />} label="Paquete" onClick={() => { void exportBrandPackage(); }} />
            <RibbonButton icon={<Wand2 size={15} />} label="Proponer" onClick={() => window.dispatchEvent(new Event('open-brand-proposal'))} />
            <RibbonButton icon={<CreditCard size={15} />} label="Mockups" onClick={() => props.onOpenBrandKit?.('mockups')} />
            <RibbonButton id="btn-open-auto-trace" icon={<Wand2 size={15} />} label="Vectorizar" onClick={props.onOpenAutoTrace} />
        </div>
        <div className={tab === 'vista' ? 'contents' : 'hidden'}>
            <RibbonButton icon={<ScanLine size={15} />} label="Alambre" pressed={props.isWireframe} onClick={props.onToggleWireframe} />
            <RibbonButton id="btn-open-print" icon={<Printer size={15} />} label="Imprimir" onClick={props.onOpenPrint} />
            <RibbonButton icon={<Compass size={15} />} label="Guías áureas" pressed={showGoldenGrid} onClick={() => setShowGoldenGrid(!showGoldenGrid)} />
            <RibbonButton icon={<Square size={15} />} label="Reserva" pressed={showClearSpace} onClick={() => setShowClearSpace(!showClearSpace)} />
            <div className="relative">
              <RibbonButton id="btn-snap-menu" icon={<Magnet size={15} />} label="Imán" pressed={snap.snapEnabled} onClick={() => setSnapOpen((open) => !open)} />
              {snapOpen && (
                <div className="absolute left-0 top-9 z-50 flex w-56 flex-col gap-1 rounded-2xl border border-[var(--color-border-main)] bg-[var(--color-bg-surface)] p-2 shadow-2xl">
                  <SnapToggle id="btn-snap-master" label="Imán" on={snap.snapEnabled} action={() => snapController.setSnapEnabled(!snap.snapEnabled)} />
                  <SnapToggle id="btn-snap-grid" label="Rejilla (10)" on={snap.gridSnap} action={() => snapController.setGridSnap(!snap.gridSnap)} />
                  <SnapToggle id="btn-snap-object" label="Objetos" on={snap.objectSnap} action={() => snapController.setObjectSnap(!snap.objectSnap)} />
                  <SnapToggle id="btn-snap-node" label="Nodos" on={snap.nodeSnap} action={() => snapController.setNodeSnap(!snap.nodeSnap)} />
                  <SnapToggle id="btn-snap-guide" label="Guías" on={snap.guideSnap} action={() => snapController.setGuideSnap(!snap.guideSnap)} />
                  <SnapToggle id="btn-snap-pixel" label="Píxel" on={snap.pixelSnap} action={() => snapController.setPixelSnap(!snap.pixelSnap)} />
                  <SnapToggle id="btn-snap-smart" label="Smart Guides" on={snap.smartGuides} action={() => snapController.setSmartGuides(!snap.smartGuides)} />
                </div>
              )}
            </div>
            <RibbonButton icon={<Sliders size={15} />} label="Panel" pressed={props.isPropertiesActive} onClick={props.onToggleProperties} />
        </div>
      </div>
    </div>
  );
}

function RibbonButton({
  id, icon, label, onClick, pressed = false,
}: {
  id?: string;
  icon: ReactNode;
  label: string;
  onClick?: () => void;
  pressed?: boolean;
}) {
  return (
    <button
      id={id}
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={`flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold ${
        pressed
          ? 'border-cyan-400/50 bg-cyan-500/20 text-[var(--color-text-primary)]'
          : 'border-[var(--color-border-subtle)] text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-card-hover)] hover:text-[var(--color-text-primary)]'
      }`}
    >
      {icon}
      {label}
    </button>
  );
}

function SnapToggle({ id, label, on, action }: { id: string; label: string; on: boolean; action: () => void }) {
  return (
    <button id={id} type="button" onClick={action} className="flex items-center justify-between rounded-xl px-3 py-2 text-xs text-[var(--color-text-primary)] hover:bg-[var(--color-bg-card-hover)]">
      <span>{label}</span>
      <span className={on ? 'font-bold text-cyan-400' : 'text-[var(--color-text-muted)]'}>{on ? 'Sí' : 'No'}</span>
    </button>
  );
}
