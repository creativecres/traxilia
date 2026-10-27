export type SnapAxis = 'x' | 'y';

export type GuideOrientation = 'horizontal' | 'vertical';

export interface GuideRecord {
  id: string;
  orientation: GuideOrientation;
  position: number;
  visible: boolean;
  enabled: boolean;
}

export interface SnapBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface SnapPoint {
  x: number;
  y: number;
}

export interface ScreenScale {
  x: number;
  y: number;
  originX: number;
  originY: number;
}

export interface SnapSettings {
  snapEnabled: boolean;
  gridSnap: boolean;
  objectSnap: boolean;
  nodeSnap: boolean;
  guideSnap: boolean;
  smartGuides: boolean;
  pixelSnap: boolean;
  gridStep: number;
  gridOriginX: number;
  gridOriginY: number;
  magnetThresholdCssPx: number;
  releaseSlackCssPx: number;
}

export interface AxisCandidate {
  id: string;
  system: 'object' | 'guide' | 'grid' | 'pixel';
  axis: SnapAxis;
  kind: string;
  sourceId: string;
  target: number;
  subject: number;
  markerX?: number;
  markerY?: number;
}

export interface PointCandidate {
  id: string;
  sourceId: string;
  kind: 'node' | 'endpoint' | 'midpoint' | 'segment' | 'intersection';
  x: number;
  y: number;
}

export interface SnapHold {
  xId: string | null;
  yId: string | null;
  pointId: string | null;
}

export interface SnapMetadata {
  target: number | null;
  target_type: string | null;
  axis: 'x' | 'y' | 'both';
  distance_css_px: number | null;
  snapped: boolean;
  candidate_id: string | null;
  target_y?: number | null;
  marker_x?: number | null;
  marker_y?: number | null;
}

export interface SnapResolution {
  x: number;
  y: number;
  width: number;
  height: number;
  hold: SnapHold;
  visualHold: SnapHold;
  metadata: SnapMetadata[];
  snapped: boolean;
}

export const MAGNET_CSS_PX = 6;
export const RELEASE_SLACK_CSS_PX = 2;
export const GRID_STEP = 10;
export const TIE_CSS_PX = 0.01;
export const ALIGNED_USER = 0.01;

export const DEFAULT_SNAP_SETTINGS: SnapSettings = {
  snapEnabled: true,
  gridSnap: false,
  objectSnap: true,
  nodeSnap: true,
  guideSnap: true,
  smartGuides: true,
  pixelSnap: false,
  gridStep: GRID_STEP,
  gridOriginX: 0,
  gridOriginY: 0,
  magnetThresholdCssPx: MAGNET_CSS_PX,
  releaseSlackCssPx: RELEASE_SLACK_CSS_PX,
};

export const emptyHold = (): SnapHold => ({ xId: null, yId: null, pointId: null });
