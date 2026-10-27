import React, { useState, useEffect, useMemo, useRef } from 'react';
import { svgBridge } from '../../core/svgEngine/svgCanvasBridge';
import {
  LOGO_GRADIENT_PRESETS,
  type GradientData,
  type GradientStop,
  type GradientPreset,
} from '../../core/geometry/gradientEngine';
import { PrecisionTextInput } from './PrecisionTextInput';
import { PrecisionNumericInput } from './PrecisionNumericInput';
import { Sparkles, Trash2, Ban, RotateCw } from 'lucide-react';

interface GradientColorPickerProps {
  target: 'fill' | 'stroke';
  currentColor: string; // '#hex', 'none', or 'url(#id)'
  onChangeColor: (color: string) => void;
  label: string;
}

const DEFAULT_STOPS: GradientStop[] = [
  { id: 'stop-0', offset: 0, color: '#00F0FF', opacity: 1 },
  { id: 'stop-1', offset: 100, color: '#3B82F6', opacity: 1 },
];

const SWATCHES = [
  '#ffffff', '#00f0ff', '#3b82f6', '#8b5cf6', '#ec4899', '#f43f5e',
  '#f59e0b', '#10b981', '#14b8a6', '#6366f1', '#a855f7', '#d946ef',
  '#ef4444', '#000000'
];

export const GradientColorPicker: React.FC<GradientColorPickerProps> = ({
  target,
  currentColor,
  onChangeColor,
  label,
}) => {
  const isGradient = currentColor?.startsWith('url(#');
  const [paintMode, setPaintMode] = useState<'solid' | 'linear' | 'radial'>(() => {
    if (!isGradient) return 'solid';
    const grad = svgBridge.getGradientData(currentColor);
    return grad?.type || 'linear';
  });

  const [angle, setAngle] = useState<number>(45);
  const [stops, setStops] = useState<GradientStop[]>(DEFAULT_STOPS);
  const [activeStopIndex, setActiveStopIndex] = useState<number>(0);
  const [gradientId, setGradientId] = useState<string | undefined>(undefined);

  const previewBarRef = useRef<HTMLDivElement>(null);

  // Sync state when currentColor changes from external selection
  useEffect(() => {
    if (currentColor?.startsWith('url(#')) {
      const gradData = svgBridge.getGradientData(currentColor);
      if (gradData) {
        setPaintMode(gradData.type);
        setAngle(gradData.angle ?? 45);
        if (gradData.stops && gradData.stops.length >= 2) {
          setStops(gradData.stops);
        }
        setGradientId(gradData.id);
        setActiveStopIndex(0);
      }
    } else {
      setPaintMode('solid');
    }
  }, [currentColor]);

  // Compute CSS background string for live bar preview
  const cssGradient = useMemo(() => {
    const sorted = [...stops].sort((a, b) => a.offset - b.offset);
    const stopStr = sorted
      .map((s) => {
        const hex = s.color;
        const alpha = s.opacity ?? 1;
        // if opacity is less than 1, convert to rgba
        if (alpha < 1 && hex.startsWith('#')) {
          const r = parseInt(hex.slice(1, 3), 16) || 0;
          const g = parseInt(hex.slice(3, 5), 16) || 0;
          const b = parseInt(hex.slice(5, 7), 16) || 0;
          return `rgba(${r}, ${g}, ${b}, ${alpha}) ${s.offset}%`;
        }
        return `${hex} ${s.offset}%`;
      })
      .join(', ');

    if (paintMode === 'radial') {
      return `radial-gradient(circle at 50% 50%, ${stopStr})`;
    }
    // CSS linear-gradient uses angle 0deg = bottom-to-top in CSS vs SVG convention
    return `linear-gradient(${angle}deg, ${stopStr})`;
  }, [stops, angle, paintMode]);

  // Push gradient updates to the active SVG element
  const commitGradient = (nextStops: GradientStop[], nextAngle: number, nextType: 'linear' | 'radial') => {
    const data: GradientData = {
      id: gradientId,
      type: nextType,
      angle: nextAngle,
      stops: nextStops,
      cx: 50,
      cy: 50,
      r: 60,
    };
    const newId = svgBridge.applyGradient(target, data);
    if (newId) {
      setGradientId(newId);
    }
  };

  const handleModeChange = (newMode: 'solid' | 'linear' | 'radial') => {
    setPaintMode(newMode);
    if (newMode === 'solid') {
      // Pick first stop's color or fallback
      const fallback = stops[0]?.color || '#3B82F6';
      onChangeColor(fallback);
    } else {
      commitGradient(stops, angle, newMode);
    }
  };

  const handleApplyPreset = (preset: GradientPreset) => {
    setPaintMode(preset.type);
    const nextAngle = preset.angle ?? 45;
    setAngle(nextAngle);
    setStops(preset.stops);
    setActiveStopIndex(0);
    commitGradient(preset.stops, nextAngle, preset.type);
  };

  const handleBarClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!previewBarRef.current) return;
    const rect = previewBarRef.current.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const percent = Math.round(Math.max(0, Math.min(100, (clickX / rect.width) * 100)));

    // Find interpolated color or copy current active
    const activeStop = stops[activeStopIndex] || stops[0];
    const newStop: GradientStop = {
      id: `stop-${Date.now()}`,
      offset: percent,
      color: activeStop ? activeStop.color : '#FFFFFF',
      opacity: activeStop ? activeStop.opacity : 1,
    };

    const activeType: 'linear' | 'radial' = paintMode === 'radial' ? 'radial' : 'linear';
    const nextStops = [...stops, newStop].sort((a, b) => a.offset - b.offset);
    setStops(nextStops);
    const newIdx = nextStops.findIndex((s) => s.offset === percent);
    setActiveStopIndex(newIdx >= 0 ? newIdx : 0);
    commitGradient(nextStops, angle, activeType);
  };

  const handleUpdateActiveStopColor = (color: string) => {
    const activeType: 'linear' | 'radial' = paintMode === 'radial' ? 'radial' : 'linear';
    const nextStops = stops.map((s, i) => (i === activeStopIndex ? { ...s, color } : s));
    setStops(nextStops);
    commitGradient(nextStops, angle, activeType);
  };

  const handleUpdateActiveStopOpacity = (opacityVal: number) => {
    const activeType: 'linear' | 'radial' = paintMode === 'radial' ? 'radial' : 'linear';
    const nextStops = stops.map((s, i) => (i === activeStopIndex ? { ...s, opacity: opacityVal } : s));
    setStops(nextStops);
    commitGradient(nextStops, angle, activeType);
  };

  const handleUpdateActiveStopOffset = (offsetVal: number) => {
    const activeType: 'linear' | 'radial' = paintMode === 'radial' ? 'radial' : 'linear';
    const clamped = Math.max(0, Math.min(100, Math.round(offsetVal)));
    const nextStops = stops.map((s, i) => (i === activeStopIndex ? { ...s, offset: clamped } : s));
    setStops(nextStops);
    commitGradient(nextStops, angle, activeType);
  };

  const handleDeleteActiveStop = () => {
    if (stops.length <= 2) return; // Keep minimum 2 stops
    const activeType: 'linear' | 'radial' = paintMode === 'radial' ? 'radial' : 'linear';
    const nextStops = stops.filter((_, i) => i !== activeStopIndex);
    setStops(nextStops);
    setActiveStopIndex(Math.max(0, activeStopIndex - 1));
    commitGradient(nextStops, angle, activeType);
  };

  const handleAngleChange = (newAngle: number) => {
    const activeType: 'linear' | 'radial' = paintMode === 'radial' ? 'radial' : 'linear';
    const norm = ((Math.round(newAngle) % 360) + 360) % 360;
    setAngle(norm);
    commitGradient(stops, norm, activeType);
  };

  const activeStop = stops[activeStopIndex] || stops[0] || { offset: 0, color: '#00F0FF', opacity: 1 };

  return (
    <div className="flex flex-col gap-3 p-3 bg-studio-card rounded-2xl border border-studio-line shadow-lg">
      {/* Header & Mode Switcher */}
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-bold text-studio-muted uppercase tracking-wider">{label}</span>
        <div className="flex items-center bg-black/40 p-0.5 rounded-lg border border-studio-line">
          <button
            type="button"
            onClick={() => handleModeChange('solid')}
            className={`px-2 py-0.5 rounded text-[10px] font-semibold transition-all ${
              paintMode === 'solid'
                ? 'bg-primary text-white shadow-sm'
                : 'text-studio-muted hover:text-studio-text'
            }`}
          >
            Sólido
          </button>
          <button
            type="button"
            onClick={() => handleModeChange('linear')}
            className={`px-2 py-0.5 rounded text-[10px] font-semibold transition-all ${
              paintMode === 'linear'
                ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-sm'
                : 'text-studio-muted hover:text-studio-text'
            }`}
          >
            Lineal
          </button>
          <button
            type="button"
            onClick={() => handleModeChange('radial')}
            className={`px-2 py-0.5 rounded text-[10px] font-semibold transition-all ${
              paintMode === 'radial'
                ? 'bg-gradient-to-r from-purple-500 to-indigo-600 text-white shadow-sm'
                : 'text-studio-muted hover:text-studio-text'
            }`}
          >
            Radial
          </button>
        </div>
      </div>

      {/* --- SOLID MODE --- */}
      {paintMode === 'solid' ? (
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-3 p-2 bg-studio-card rounded-xl border border-studio-line-subtle">
            <input
              type="color"
              value={currentColor?.startsWith('#') ? currentColor : '#3B82F6'}
              onChange={(e) => onChangeColor(e.target.value)}
              className="w-8 h-8 rounded-lg cursor-pointer bg-transparent border-0 shrink-0"
            />
            <div className="flex flex-col flex-1 min-w-0">
              <span className="text-[9px] text-studio-muted font-bold uppercase mb-0.5">Hex Color</span>
              <PrecisionTextInput
                id={`input-solid-${target}`}
                value={currentColor?.startsWith('#') ? currentColor : '#3B82F6'}
                onApply={(val) => onChangeColor(val)}
              />
            </div>
            <button
              type="button"
              onClick={() => onChangeColor('none')}
              className="px-2.5 py-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-300 border border-red-500/20 text-[10px] font-semibold flex items-center gap-1 transition-all"
              title={target === 'fill' ? 'Quitar relleno' : 'Quitar trazo'}
            >
              <Ban size={11} />
              <span>Ninguno</span>
            </button>
          </div>

          {/* Quick Swatches */}
          <div className="grid grid-cols-7 gap-1.5">
            {SWATCHES.map((color) => (
              <button
                key={color}
                type="button"
                onClick={() => onChangeColor(color)}
                style={{ backgroundColor: color }}
                className="w-full h-6 rounded-md border border-studio-line hover:scale-110 active:scale-95 transition-all shadow-sm"
                title={color}
              />
            ))}
          </div>
        </div>
      ) : (
        /* --- GRADIENT MODE (LINEAR & RADIAL) --- */
        <div className="flex flex-col gap-3">
          {/* Interactive Gradient Bar */}
          <div className="flex flex-col gap-1.5">
            <div className="flex justify-between items-center text-[9px] text-studio-muted">
              <span>Haz clic en la barra para agregar puntos</span>
              <span>{stops.length} puntos</span>
            </div>

            <div
              ref={previewBarRef}
              onClick={handleBarClick}
              style={{ background: cssGradient }}
              className="relative w-full h-8 rounded-xl border border-studio-line shadow-inner cursor-crosshair overflow-visible select-none"
              title="Haz clic para agregar un nuevo punto de color"
            >
              {/* Stop Markers */}
              {stops.map((stop, index) => {
                const isSelected = index === activeStopIndex;
                return (
                  <button
                    key={stop.id || index}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveStopIndex(index);
                    }}
                    style={{ left: `${stop.offset}%` }}
                    className={`absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-4 h-6 rounded-full border-2 transition-transform shadow-md cursor-pointer ${
                      isSelected
                        ? 'border-white ring-2 ring-cyan-400 scale-125 z-10'
                        : 'border-black/60 hover:scale-110 opacity-90'
                    }`}
                  >
                    <div
                      className="w-full h-full rounded-full"
                      style={{ backgroundColor: stop.color }}
                    />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active Stop Controls */}
          <div className="p-2.5 bg-black/40 rounded-xl border border-studio-line flex flex-col gap-2">
            <div className="flex items-center justify-between text-[10px]">
              <span className="font-bold text-cyan-300">Punto de Color #{activeStopIndex + 1}</span>
              {stops.length > 2 && (
                <button
                  type="button"
                  onClick={handleDeleteActiveStop}
                  className="text-red-400 hover:text-red-300 p-1 rounded hover:bg-studio-card-hover transition-colors flex items-center gap-1 text-[10px]"
                  title="Eliminar este punto de degradado"
                >
                  <Trash2 size={11} />
                  <span>Eliminar</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2 items-center">
              {/* Color picker & Hex */}
              <div className="flex items-center gap-1.5 col-span-2">
                <input
                  type="color"
                  value={activeStop.color?.startsWith('#') ? activeStop.color : '#00F0FF'}
                  onChange={(e) => handleUpdateActiveStopColor(e.target.value)}
                  className="w-7 h-7 rounded-lg cursor-pointer bg-transparent border-0 shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <PrecisionTextInput
                    id={`input-stop-color-${target}`}
                    value={activeStop.color}
                    onApply={handleUpdateActiveStopColor}
                  />
                </div>
              </div>

              {/* Offset Position % */}
              <div>
                <PrecisionNumericInput
                  id={`input-stop-pos-${target}`}
                  label="%"
                  value={activeStop.offset}
                  min={0}
                  max={100}
                  onApply={handleUpdateActiveStopOffset}
                  unit="%"
                />
              </div>
            </div>

            {/* Opacity slider for active stop */}
            <div className="flex items-center justify-between gap-2 text-[10px] pt-1 border-t border-studio-line-subtle">
              <span className="text-studio-muted uppercase text-[9px] font-bold">Opacidad</span>
              <div className="flex items-center gap-2 flex-1 max-w-[140px]">
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={activeStop.opacity ?? 1}
                  onChange={(e) => handleUpdateActiveStopOpacity(parseFloat(e.target.value) || 0)}
                  className="w-full h-1 bg-studio-card-hover rounded-lg appearance-none cursor-pointer accent-cyan-400"
                />
                <span className="font-mono text-[10px] text-studio-muted w-8 text-right">
                  {Math.round((activeStop.opacity ?? 1) * 100)}%
                </span>
              </div>
            </div>
          </div>

          {/* Angle Control (Only for Linear Gradients) */}
          {paintMode === 'linear' && (
            <div className="flex flex-col gap-1.5 p-2 bg-studio-card rounded-xl border border-studio-line-subtle">
              <div className="flex items-center justify-between text-[10px]">
                <span className="text-studio-muted font-bold uppercase text-[9px] flex items-center gap-1">
                  <RotateCw size={10} className="text-cyan-400" />
                  Ángulo
                </span>
                <div className="w-20">
                  <PrecisionNumericInput
                    id={`input-angle-${target}`}
                    label="°"
                    value={angle}
                    min={0}
                    max={360}
                    onApply={handleAngleChange}
                    unit="°"
                  />
                </div>
              </div>

              {/* Quick Angle Pills */}
              <div className="grid grid-cols-6 gap-1">
                {[0, 45, 90, 135, 180, 270].map((deg) => (
                  <button
                    key={deg}
                    type="button"
                    onClick={() => handleAngleChange(deg)}
                    className={`py-0.5 rounded text-[9px] font-mono transition-colors ${
                      angle === deg
                        ? 'bg-cyan-500/30 text-cyan-200 border border-cyan-400/50'
                        : 'bg-studio-card text-studio-muted hover:text-studio-text hover:bg-studio-card-hover'
                    }`}
                  >
                    {deg}°
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Luxury Presets for Logos */}
          <div className="flex flex-col gap-1.5 pt-1 border-t border-studio-line-subtle">
            <div className="flex items-center gap-1 text-[9px] text-amber-300 font-bold uppercase tracking-wider">
              <Sparkles size={11} className="text-amber-400" />
              <span>Estilos de Logotipo (Metálicos & Neón)</span>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              {LOGO_GRADIENT_PRESETS.map((preset) => {
                const stopStr = preset.stops.map((s) => `${s.color} ${s.offset}%`).join(', ');
                const bg =
                  preset.type === 'radial'
                    ? `radial-gradient(circle, ${stopStr})`
                    : `linear-gradient(${preset.angle || 45}deg, ${stopStr})`;

                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleApplyPreset(preset)}
                    className="flex items-center gap-2 p-1.5 rounded-lg bg-studio-card hover:bg-studio-card-hover border border-studio-line hover:border-studio-line transition-all text-left group"
                  >
                    <div
                      className="w-5 h-5 rounded-md shadow-sm border border-black/20 shrink-0 group-hover:scale-110 transition-transform"
                      style={{ background: bg }}
                    />
                    <span className="text-[10px] font-medium text-studio-muted group-hover:text-studio-text truncate">
                      {preset.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
