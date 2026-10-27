import { create } from 'zustand';
import type { BrushId } from './brushes';

export type IllustrateAction = 'draw' | 'erase' | 'fill';

interface IllustrationState {
  active: boolean;
  brush: BrushId;
  action: IllustrateAction;
  weight: number;
  angle: number;
  smoothing: number;
  delay: number;
  finishLine: boolean;
  opacity: number;
  color: string;
  setActive: (active: boolean) => void;
  toggle: () => void;
  setBrush: (brush: BrushId) => void;
  setAction: (action: IllustrateAction) => void;
  setWeight: (weight: number) => void;
  setAngle: (angle: number) => void;
  setSmoothing: (smoothing: number) => void;
  setDelay: (delay: number) => void;
  setFinishLine: (finishLine: boolean) => void;
  applyPreset: (brush: BrushId, weight: number, angle: number) => void;
  setOpacity: (opacity: number) => void;
  setColor: (color: string) => void;
}

export const useIllustrationStore = create<IllustrationState>((set, get) => ({
  active: false,
  brush: 'pen',
  action: 'draw',
  weight: 16,
  angle: 40,
  smoothing: 0.85,
  delay: 0,
  finishLine: true,
  opacity: 1,
  color: '#111827',
  setActive: (active) => set({ active }),
  toggle: () => set({ active: !get().active }),
  setBrush: (brush) => set({ brush }),
  setAction: (action) => set({ action }),
  setWeight: (weight) => set({ weight }),
  setAngle: (angle) => set({ angle }),
  setSmoothing: (smoothing) => set({ smoothing }),
  setDelay: (delay) => set({ delay }),
  setFinishLine: (finishLine) => set({ finishLine }),
  applyPreset: (brush, weight, angle) => set({ brush, weight, angle, action: 'draw', active: true }),
  setOpacity: (opacity) => set({ opacity }),
  setColor: (color) => set({ color }),
}));
