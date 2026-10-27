import type { AxisCandidate, GuideRecord, PointCandidate, SnapBox, SnapPoint } from './types';

export const boxLeft = (box: SnapBox) => box.x;
export const boxRight = (box: SnapBox) => box.x + box.width;
export const boxCenterX = (box: SnapBox) => box.x + box.width / 2;
export const boxTop = (box: SnapBox) => box.y;
export const boxBottom = (box: SnapBox) => box.y + box.height;
export const boxCenterY = (box: SnapBox) => box.y + box.height / 2;

const X_ANCHORS: { kind: string; read: (box: SnapBox) => number }[] = [
  { kind: 'left', read: boxLeft },
  { kind: 'centerX', read: boxCenterX },
  { kind: 'right', read: boxRight },
];

const Y_ANCHORS: { kind: string; read: (box: SnapBox) => number }[] = [
  { kind: 'top', read: boxTop },
  { kind: 'centerY', read: boxCenterY },
  { kind: 'bottom', read: boxBottom },
];

export function unionBoxes(boxes: SnapBox[]): SnapBox | null {
  if (!boxes.length) return null;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const box of boxes) {
    minX = Math.min(minX, box.x);
    minY = Math.min(minY, box.y);
    maxX = Math.max(maxX, box.x + box.width);
    maxY = Math.max(maxY, box.y + box.height);
  }
  return { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
}

export function objectAxisCandidates(
  subject: SnapBox,
  others: { id: string; box: SnapBox }[],
): AxisCandidate[] {
  const out: AxisCandidate[] = [];
  for (const other of others) {
    for (const subjectAnchor of X_ANCHORS) {
      for (const targetAnchor of X_ANCHORS) {
        out.push({
          id: `object:${other.id}:${subjectAnchor.kind}:${targetAnchor.kind}`,
          system: 'object',
          axis: 'x',
          kind: targetAnchor.kind,
          sourceId: other.id,
          target: targetAnchor.read(other.box),
          subject: subjectAnchor.read(subject),
        });
      }
    }
    for (const subjectAnchor of Y_ANCHORS) {
      for (const targetAnchor of Y_ANCHORS) {
        out.push({
          id: `object:${other.id}:${subjectAnchor.kind}:${targetAnchor.kind}`,
          system: 'object',
          axis: 'y',
          kind: targetAnchor.kind,
          sourceId: other.id,
          target: targetAnchor.read(other.box),
          subject: subjectAnchor.read(subject),
        });
      }
    }
  }
  return out;
}

export function movingEdgeCandidates(
  subject: SnapBox,
  others: { id: string; box: SnapBox }[],
  movingX: 'left' | 'right' | null,
  movingY: 'top' | 'bottom' | null,
): AxisCandidate[] {
  const out: AxisCandidate[] = [];
  const xKind = movingX;
  const yKind = movingY;
  const xRead = xKind === 'left' ? boxLeft : xKind === 'right' ? boxRight : null;
  const yRead = yKind === 'top' ? boxTop : yKind === 'bottom' ? boxBottom : null;
  for (const other of others) {
    if (xRead && xKind) {
      for (const targetAnchor of X_ANCHORS) {
        out.push({
          id: `object:${other.id}:${xKind}:${targetAnchor.kind}`,
          system: 'object',
          axis: 'x',
          kind: targetAnchor.kind,
          sourceId: other.id,
          target: targetAnchor.read(other.box),
          subject: xRead(subject),
        });
      }
    }
    if (yRead && yKind) {
      for (const targetAnchor of Y_ANCHORS) {
        out.push({
          id: `object:${other.id}:${yKind}:${targetAnchor.kind}`,
          system: 'object',
          axis: 'y',
          kind: targetAnchor.kind,
          sourceId: other.id,
          target: targetAnchor.read(other.box),
          subject: yRead(subject),
        });
      }
    }
  }
  return out;
}

export function guideAxisCandidates(subject: SnapBox, guides: GuideRecord[]): AxisCandidate[] {
  return pointGuideCandidates(
    { x: boxCenterX(subject), y: boxCenterY(subject) },
    guides,
    {
      left: boxLeft(subject),
      centerX: boxCenterX(subject),
      right: boxRight(subject),
      top: boxTop(subject),
      centerY: boxCenterY(subject),
      bottom: boxBottom(subject),
    },
  );
}

export function pointGuideCandidates(
  _point: SnapPoint,
  guides: GuideRecord[],
  subjects: {
    left?: number;
    centerX?: number;
    right?: number;
    top?: number;
    centerY?: number;
    bottom?: number;
    pointX?: number;
    pointY?: number;
  },
): AxisCandidate[] {
  const out: AxisCandidate[] = [];
  const xSubjects: [string, number | undefined][] = [
    ['left', subjects.left],
    ['centerX', subjects.centerX],
    ['right', subjects.right],
    ['point', subjects.pointX],
  ];
  const ySubjects: [string, number | undefined][] = [
    ['top', subjects.top],
    ['centerY', subjects.centerY],
    ['bottom', subjects.bottom],
    ['point', subjects.pointY],
  ];
  for (const guide of guides) {
    if (!guide.visible || !guide.enabled) continue;
    if (guide.orientation === 'vertical') {
      for (const [kind, value] of xSubjects) {
        if (value === undefined) continue;
        out.push({
          id: `guide:${guide.id}:${kind}`,
          system: 'guide',
          axis: 'x',
          kind: 'guide',
          sourceId: guide.id,
          target: guide.position,
          subject: value,
        });
      }
    } else {
      for (const [kind, value] of ySubjects) {
        if (value === undefined) continue;
        out.push({
          id: `guide:${guide.id}:${kind}`,
          system: 'guide',
          axis: 'y',
          kind: 'guide',
          sourceId: guide.id,
          target: guide.position,
          subject: value,
        });
      }
    }
  }
  return out;
}

export function nodePointCandidates(
  nodes: { id: string; sourceId: string; x: number; y: number }[],
): PointCandidate[] {
  return nodes.map((node) => ({
    id: node.id,
    sourceId: node.sourceId,
    kind: 'node' as const,
    x: node.x,
    y: node.y,
  }));
}

export function activeGuides(guides: GuideRecord[], guideSnap: boolean): GuideRecord[] {
  if (!guideSnap) return [];
  return guides.filter((guide) => guide.visible && guide.enabled);
}
