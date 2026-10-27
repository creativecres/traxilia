import {
  boxBottom,
  boxCenterX,
  boxCenterY,
  boxLeft,
  boxRight,
  boxTop,
} from './SnapTargets';
import type {
  AxisCandidate,
  PointCandidate,
  SnapBox,
  SnapHold,
  SnapMetadata,
  SnapPoint,
  SnapResolution,
  ScreenScale,
} from './types';
import { ALIGNED_USER, TIE_CSS_PX, emptyHold } from './types';

interface ScoredAxis extends AxisCandidate {
  distCss: number;
  shift: number;
}

const X_KINDS = [
  { kind: 'left', read: boxLeft },
  { kind: 'centerX', read: boxCenterX },
  { kind: 'right', read: boxRight },
] as const;

const Y_KINDS = [
  { kind: 'top', read: boxTop },
  { kind: 'centerY', read: boxCenterY },
  { kind: 'bottom', read: boxBottom },
] as const;

export interface ResolveSnapInput {
  mode: 'object' | 'node' | 'draw';
  box: SnapBox;
  point: SnapPoint | null;
  axisCandidates: AxisCandidate[];
  pointCandidates: PointCandidate[];
  scale: ScreenScale;
  snapEnabled: boolean;
  gridSnap: boolean;
  objectSnap: boolean;
  nodeSnap: boolean;
  guideSnap: boolean;
  smartGuides?: boolean;
  pixelSnap: boolean;
  gridStep: number;
  gridOriginX: number;
  gridOriginY: number;
  thresholdCss: number;
  slackCss: number;
  hold: SnapHold;
  visualHold?: SnapHold;
  movingX: 'left' | 'right' | null;
  movingY: 'top' | 'bottom' | null;
}

function metaFree(axis: 'x' | 'y'): SnapMetadata {
  return {
    target: null,
    target_type: null,
    axis,
    distance_css_px: null,
    snapped: false,
    candidate_id: null,
  };
}

function metaAxis(magnet: ScoredAxis, snapped: boolean): SnapMetadata {
  const meta: SnapMetadata = {
    target: magnet.target,
    target_type: magnet.kind,
    axis: magnet.axis,
    distance_css_px: magnet.distCss,
    snapped,
    candidate_id: magnet.id,
  };
  if (magnet.markerX != null && magnet.markerY != null) {
    meta.marker_x = magnet.markerX;
    meta.marker_y = magnet.markerY;
  }
  return meta;
}

function nearestLattice(value: number, origin: number, step: number): number {
  return origin + Math.round((value - origin) / step) * step;
}

function pixelValue(value: number, scale: number, origin: number): number {
  if (!(Math.abs(scale) > 1e-12)) return value;
  const screen = value * scale + origin;
  return (Math.round(screen) - origin) / scale;
}

function compareScored(a: ScoredAxis, b: ScoredAxis): number {
  if (Math.abs(a.distCss - b.distCss) >= TIE_CSS_PX) return a.distCss - b.distCss;
  if (a.target !== b.target) return a.target - b.target;
  if (a.id < b.id) return -1;
  if (a.id > b.id) return 1;
  return 0;
}

function pickMagnet(items: ScoredAxis[], holdId: string | null, threshold: number, slack: number): ScoredAxis | null {
  if (holdId) {
    const held = items.find((item) => item.id === holdId);
    if (held && held.distCss <= threshold + slack + 1e-6) return held;
  }
  const pool = items.filter((item) => item.distCss <= threshold + 1e-6);
  if (!pool.length) return null;
  pool.sort(compareScored);
  return pool[0];
}

function pickLattice(items: ScoredAxis[], holdId: string | null, slack: number): ScoredAxis | null {
  if (!items.length) return null;
  const sorted = [...items].sort(compareScored);
  const best = sorted[0];
  if (holdId) {
    const held = items.find((item) => item.id === holdId);
    if (held && held.distCss <= best.distCss + slack + 1e-6) return held;
  }
  return best;
}

function scoreAxis(candidate: AxisCandidate, scale: number): ScoredAxis {
  const delta = candidate.target - candidate.subject;
  return {
    ...candidate,
    shift: delta,
    distCss: Math.abs(delta) * Math.abs(scale),
  };
}

function latticeForBox(
  box: SnapBox,
  axis: 'x' | 'y',
  scale: number,
  origin: number,
  step: number,
  system: 'grid' | 'pixel',
  pixelOrigin: number,
  onlyKind: string | null,
): ScoredAxis[] {
  const kinds = axis === 'x' ? X_KINDS : Y_KINDS;
  const out: ScoredAxis[] = [];
  for (const anchor of kinds) {
    if (onlyKind && anchor.kind !== onlyKind) continue;
    const subject = anchor.read(box);
    const target = system === 'grid'
      ? nearestLattice(subject, origin, step)
      : pixelValue(subject, scale, pixelOrigin);
    out.push(scoreAxis({
      id: `${system}:${axis}:${anchor.kind}:${target}`,
      system,
      axis,
      kind: system,
      sourceId: system,
      target,
      subject,
    }, scale));
  }
  return out;
}

function latticeForPoint(
  point: SnapPoint,
  axis: 'x' | 'y',
  scale: number,
  origin: number,
  step: number,
  system: 'grid' | 'pixel',
  pixelOrigin: number,
): ScoredAxis[] {
  const subject = axis === 'x' ? point.x : point.y;
  const target = system === 'grid'
    ? nearestLattice(subject, origin, step)
    : pixelValue(subject, scale, pixelOrigin);
  return [scoreAxis({
    id: `${system}:${axis}:point:${target}`,
    system,
    axis,
    kind: system,
    sourceId: system,
    target,
    subject,
  }, scale)];
}

function pointDistance(point: SnapPoint, candidate: PointCandidate, scale: ScreenScale): number {
  const dx = (candidate.x - point.x) * scale.x;
  const dy = (candidate.y - point.y) * scale.y;
  return Math.hypot(dx, dy);
}

export function seedAlignmentHold(input: ResolveSnapInput): SnapHold {
  const hold = emptyHold();
  if (!input.snapEnabled) return hold;
  const axisPool = input.axisCandidates.filter((candidate) => {
    if (candidate.system === 'object') return input.mode === 'object' && input.objectSnap;
    if (candidate.system === 'guide') return input.guideSnap;
    return false;
  });
  for (const axis of ['x', 'y'] as const) {
    const near = axisPool
      .filter((candidate) => candidate.axis === axis && Math.abs(candidate.target - candidate.subject) <= ALIGNED_USER)
      .map((candidate) => scoreAxis(candidate, axis === 'x' ? input.scale.x : input.scale.y))
      .sort(compareScored);
    if (near.length) {
      if (axis === 'x') hold.xId = near[0].id;
      else hold.yId = near[0].id;
    }
  }
  if (input.mode === 'node' && input.nodeSnap && input.point) {
    const near = input.pointCandidates
      .map((candidate) => ({
        candidate,
        user: Math.hypot(candidate.x - input.point!.x, candidate.y - input.point!.y),
      }))
      .filter((item) => item.user <= ALIGNED_USER)
      .sort((a, b) => {
        if (a.user !== b.user) return a.user - b.user;
        if (a.candidate.x !== b.candidate.x) return a.candidate.x - b.candidate.x;
        if (a.candidate.y !== b.candidate.y) return a.candidate.y - b.candidate.y;
        if (a.candidate.id < b.candidate.id) return -1;
        if (a.candidate.id > b.candidate.id) return 1;
        return 0;
      });
    if (near.length) hold.pointId = near[0].candidate.id;
  }
  return hold;
}

function remember(hold: SnapHold, axis: 'x' | 'y', id: string | null): void {
  if (axis === 'x') hold.xId = id;
  else hold.yId = id;
}

export function resolveSnap(input: ResolveSnapInput): SnapResolution {
  const box = { ...input.box };
  const point = input.point ? { ...input.point } : { x: box.x, y: box.y };
  const hold: SnapHold = { ...input.hold };
  const visualHold: SnapHold = { ...(input.visualHold ?? emptyHold()) };
  const metadata: SnapMetadata[] = [];
  const smartGuides = input.smartGuides === true;
  const detectOnly = !input.snapEnabled && smartGuides && input.mode === 'object';
  if (!input.snapEnabled && !detectOnly) {
    return {
      x: input.mode === 'object' ? box.x : point.x,
      y: input.mode === 'object' ? box.y : point.y,
      width: box.width,
      height: box.height,
      hold: emptyHold(),
      visualHold: emptyHold(),
      metadata: [metaFree('x'), metaFree('y')],
      snapped: false,
    };
  }

  let pointWon = false;
  if (input.mode === 'node' && input.nodeSnap && input.point) {
    const ranked = input.pointCandidates
      .map((candidate) => ({ candidate, dist: pointDistance(point, candidate, input.scale) }))
      .sort((a, b) => {
        if (Math.abs(a.dist - b.dist) >= TIE_CSS_PX) return a.dist - b.dist;
        if (a.candidate.x !== b.candidate.x) return a.candidate.x - b.candidate.x;
        if (a.candidate.y !== b.candidate.y) return a.candidate.y - b.candidate.y;
        if (a.candidate.id < b.candidate.id) return -1;
        if (a.candidate.id > b.candidate.id) return 1;
        return 0;
      });
    let winner = ranked.find((item) => item.candidate.id === hold.pointId && item.dist <= input.thresholdCss + input.slackCss + 1e-6);
    if (!winner) winner = ranked.find((item) => item.dist <= input.thresholdCss + 1e-6);
    if (winner) {
      pointWon = true;
      point.x = winner.candidate.x;
      point.y = winner.candidate.y;
      hold.pointId = winner.candidate.id;
      hold.xId = null;
      hold.yId = null;
      metadata.push({
        target: winner.candidate.x,
        target_y: winner.candidate.y,
        marker_x: winner.candidate.x,
        marker_y: winner.candidate.y,
        target_type: winner.candidate.kind,
        axis: 'both',
        distance_css_px: winner.dist,
        snapped: true,
        candidate_id: winner.candidate.id,
      });
    } else {
      hold.pointId = null;
    }
  }

  const useBox = input.mode === 'object';
  const subjectPoint = input.mode === 'object' ? null : point;

  const finishAxis = (axis: 'x' | 'y') => {
    if (pointWon) return;
    const scale = axis === 'x' ? input.scale.x : input.scale.y;
    const pool = input.axisCandidates.filter((candidate) => candidate.axis === axis);
    const appliedPool = pool.filter((candidate) => {
      if (detectOnly) return false;
      if (candidate.system === 'object') return input.mode === 'object' && input.objectSnap;
      if (candidate.system === 'guide') return input.guideSnap;
      return false;
    }).map((candidate) => scoreAxis(candidate, scale));
    const visualPool = smartGuides && input.mode === 'object'
      ? pool.filter((candidate) => candidate.system === 'object').map((candidate) => scoreAxis(candidate, scale))
      : [];
    const previousHold = axis === 'x' ? hold.xId : hold.yId;
    const magnet = pickMagnet(appliedPool, previousHold, input.thresholdCss, input.slackCss);
    if (magnet) {
      if (useBox) {
        if (axis === 'x') box.x += magnet.shift;
        else box.y += magnet.shift;
      } else if (subjectPoint) {
        if (axis === 'x') subjectPoint.x += magnet.shift;
        else subjectPoint.y += magnet.shift;
      }
      remember(hold, axis, magnet.id);
      remember(visualHold, axis, magnet.id);
      metadata.push(metaAxis(magnet, true));
      return;
    }
    const visualPick = axis === 'x' ? visualHold.xId : visualHold.yId;
    const visual = pickMagnet(visualPool, visualPick, input.thresholdCss, input.slackCss);
    if (visual) {
      remember(visualHold, axis, visual.id);
      metadata.push(metaAxis(visual, false));
    }
    if (detectOnly) {
      if (!visual) {
        remember(visualHold, axis, null);
        metadata.push(metaFree(axis));
      }
      return;
    }
    const movingKind = axis === 'x' ? input.movingX : input.movingY;
    const latticeBox = useBox ? box : {
      x: subjectPoint?.x ?? 0,
      y: subjectPoint?.y ?? 0,
      width: 0,
      height: 0,
    };
    const lattice = input.gridSnap
      ? (input.mode === 'object'
        ? latticeForBox(latticeBox, axis, scale, axis === 'x' ? input.gridOriginX : input.gridOriginY, input.gridStep, 'grid', 0, movingKind)
        : latticeForPoint(subjectPoint || point, axis, scale, axis === 'x' ? input.gridOriginX : input.gridOriginY, input.gridStep, 'grid', 0))
      : input.pixelSnap
        ? (input.mode === 'object'
          ? latticeForBox(
            latticeBox,
            axis,
            scale,
            0,
            1,
            'pixel',
            axis === 'x' ? input.scale.originX : input.scale.originY,
            movingKind,
          )
          : latticeForPoint(
            subjectPoint || point,
            axis,
            scale,
            0,
            1,
            'pixel',
            axis === 'x' ? input.scale.originX : input.scale.originY,
          ))
        : [];
    const chosen = pickLattice(lattice, previousHold, input.slackCss);
    if (!chosen) {
      if (axis === 'x') hold.xId = null;
      else hold.yId = null;
      metadata.push(metaFree(axis));
      return;
    }
    if (useBox) {
      if (axis === 'x') box.x += chosen.shift;
      else box.y += chosen.shift;
    } else if (subjectPoint) {
      if (axis === 'x') subjectPoint.x += chosen.shift;
      else subjectPoint.y += chosen.shift;
    }
    if (axis === 'x') hold.xId = chosen.id;
    else hold.yId = chosen.id;
    metadata.push({
      target: chosen.target,
      target_type: chosen.kind,
      axis,
      distance_css_px: chosen.distCss,
      snapped: true,
      candidate_id: chosen.id,
    });
  };

  finishAxis('x');
  finishAxis('y');

  if (input.mode === 'object') {
    return {
      x: box.x,
      y: box.y,
      width: box.width,
      height: box.height,
      hold,
      visualHold,
      metadata,
      snapped: metadata.some((item) => item.snapped),
    };
  }
  return {
    x: point.x,
    y: point.y,
    width: 0,
    height: 0,
    hold,
    visualHold,
    metadata,
    snapped: metadata.some((item) => item.snapped),
  };
}
