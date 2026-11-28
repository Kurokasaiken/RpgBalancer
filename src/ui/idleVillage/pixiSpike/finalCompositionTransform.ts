export interface CompositionPoint {
  x: number;
  y: number;
}

export interface FinalCompositionTransformSpec {
  canvas: { width: number; height: number };
  centerTransform: {
    scale: number;
    scaleAbout: CompositionPoint;
    postTranslate: CompositionPoint & { dx?: never; dy?: never } | { dx: number; dy: number };
  };
  fixedSemanticZones: {
    pieces: Array<{ id: string; polygon: CompositionPoint[] }>;
  };
}

export type CompositionSurfaceKind = 'land' | 'sea' | 'sky' | 'gameplay';
export type CompositionZoneClass = 'central' | 'fixed' | 'transition';

/** Returns true when a world point lies inside one polygon using the even-odd rule. */
export function pointInPolygon(point: CompositionPoint, polygon: CompositionPoint[]): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const a = polygon[i];
    const b = polygon[j];
    const crosses = (a.y > point.y) !== (b.y > point.y);
    if (!crosses) continue;
    const xAtY = ((b.x - a.x) * (point.y - a.y)) / (b.y - a.y) + a.x;
    if (point.x < xAtY) inside = !inside;
  }
  return inside;
}

/** Returns true when a world point lies inside any Director-authored fixed semantic piece. */
export function pointInFixedSemanticZone(point: CompositionPoint, spec: FinalCompositionTransformSpec): boolean {
  return spec.fixedSemanticZones.pieces.some((piece) => pointInPolygon(point, piece.polygon));
}

/**
 * Classifies a world coordinate for the approved same-canvas composition.
 * Only land inside the lateral fixed masses keeps identity; sea inside those
 * polygons is still central content because the approved rule explicitly
 * forbids transporting sea with the corner masses.
 */
export function classifyCompositionPoint(
  point: CompositionPoint,
  surfaceKind: CompositionSurfaceKind,
  spec: FinalCompositionTransformSpec,
): CompositionZoneClass {
  if (surfaceKind === 'land' && pointInFixedSemanticZone(point, spec)) return 'fixed';
  return 'central';
}

/** Maps a central-space source coordinate into the recomposed canvas (`0.90` about centre, then translation). */
export function transformCentralPoint(point: CompositionPoint, spec: FinalCompositionTransformSpec): CompositionPoint {
  const t = spec.centerTransform;
  const translate = 'postTranslate' in t ? t.postTranslate : { x: 0, y: 0 };
  const dx = 'dx' in translate ? translate.dx : translate.x ?? 0;
  const dy = 'dy' in translate ? translate.dy : translate.y ?? 0;
  return {
    x: t.scaleAbout.x + (point.x - t.scaleAbout.x) * t.scale + dx,
    y: t.scaleAbout.y + (point.y - t.scaleAbout.y) * t.scale + dy,
  };
}

/** Applies the approved coordinate rule: fixed land keeps identity, central content is scaled and shifted. */
export function transformCompositionPoint(
  point: CompositionPoint,
  surfaceKind: CompositionSurfaceKind,
  spec: FinalCompositionTransformSpec,
): CompositionPoint {
  return classifyCompositionPoint(point, surfaceKind, spec) === 'fixed' ? { ...point } : transformCentralPoint(point, spec);
}

/** Inverts the central transform for validation and for mapping authored data back into source space. */
export function inverseTransformCentralPoint(point: CompositionPoint, spec: FinalCompositionTransformSpec): CompositionPoint {
  const t = spec.centerTransform;
  const translate = 'postTranslate' in t ? t.postTranslate : { x: 0, y: 0 };
  const dx = 'dx' in translate ? translate.dx : translate.x ?? 0;
  const dy = 'dy' in translate ? translate.dy : translate.y ?? 0;
  return {
    x: t.scaleAbout.x + (point.x - dx - t.scaleAbout.x) / t.scale,
    y: t.scaleAbout.y + (point.y - dy - t.scaleAbout.y) / t.scale,
  };
}
