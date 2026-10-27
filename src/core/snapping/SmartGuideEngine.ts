import type { ScreenScale, SnapMetadata } from './types';

export interface SmartGuideMark {
  visible: true;
  orientation: 'vertical' | 'horizontal';
  positionCssPx: number;
  target: number;
  candidateId: string;
  distanceCssPx: number;
  snapped: boolean;
}

export interface SmartGuidePoint {
  visible: true;
  kind: 'endpoint' | 'midpoint' | 'segment' | 'intersection';
  x: number;
  y: number;
  candidateId: string;
}

const VERTICAL = new Set(['left', 'centerX', 'right']);
const HORIZONTAL = new Set(['top', 'centerY', 'bottom']);
const GEOMETRIC_KINDS = new Set(['endpoint', 'midpoint', 'segment', 'intersection']);

/** Interpreta la metadata del mismo pase. No mide cajas. */
export function marksFromMetadata(
  metadata: SnapMetadata[],
  scale: ScreenScale,
  enabled: boolean,
): SmartGuideMark[] {
  if (!enabled) return [];
  const marks: SmartGuideMark[] = [];
  for (const item of metadata) {
    if (item.target == null || item.distance_css_px == null || !item.candidate_id) continue;
    if (!item.candidate_id.startsWith('object:')) continue;
    if (item.axis === 'x' && item.target_type && VERTICAL.has(item.target_type)) {
      marks.push({
        visible: true,
        orientation: 'vertical',
        positionCssPx: item.target * scale.x + scale.originX,
        target: item.target,
        candidateId: item.candidate_id,
        distanceCssPx: item.distance_css_px,
        snapped: item.snapped,
      });
    } else if (item.axis === 'y' && item.target_type && HORIZONTAL.has(item.target_type)) {
      marks.push({
        visible: true,
        orientation: 'horizontal',
        positionCssPx: item.target * scale.y + scale.originY,
        target: item.target,
        candidateId: item.candidate_id,
        distanceCssPx: item.distance_css_px,
        snapped: item.snapped,
      });
    }
  }
  return marks;
}

/** Extrae los marcadores geométricos (puntos) de la metadata. */
export function pointsFromMetadata(
  metadata: SnapMetadata[],
  scale: ScreenScale,
  enabled: boolean,
): SmartGuidePoint[] {
  if (!enabled) return [];
  const points: SmartGuidePoint[] = [];
  for (const item of metadata) {
    if (item.marker_x == null || item.marker_y == null) continue;
    if (!item.target_type || !GEOMETRIC_KINDS.has(item.target_type)) continue;
    if (!item.candidate_id) continue;
    points.push({
      visible: true,
      kind: item.target_type as 'endpoint' | 'midpoint' | 'segment' | 'intersection',
      x: item.marker_x * scale.x + scale.originX,
      y: item.marker_y * scale.y + scale.originY,
      candidateId: item.candidate_id,
    });
  }
  return points;
}
