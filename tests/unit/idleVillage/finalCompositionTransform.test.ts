import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  classifyCompositionPoint,
  inverseTransformCentralPoint,
  pointInFixedSemanticZone,
  transformCentralPoint,
  transformCompositionPoint,
  type FinalCompositionTransformSpec,
} from '@/ui/idleVillage/pixiSpike/finalCompositionTransform';

const spec = JSON.parse(readFileSync('.mw/specs/mappa2-apron/final-composition-spec.json', 'utf8')) as FinalCompositionTransformSpec;

describe('PLAN-135 §16 final composition transform', () => {
  it('freezes the approved same-canvas geometry: 0.90 about centre plus +58 world px downward', () => {
    expect(spec.canvas).toMatchObject({ width: 2752, height: 1536 });
    expect(spec.centerTransform.scale).toBe(0.9);
    expect(spec.centerTransform.scaleAbout).toMatchObject({ x: 1376, y: 768 });
    expect(spec.centerTransform.postTranslate).toMatchObject({ dx: 0, dy: 58 });
  });

  it('scales central land around the canvas centre and then shifts it downward', () => {
    expect(transformCentralPoint({ x: 1376, y: 768 }, spec)).toEqual({ x: 1376, y: 826 });
    const moved = transformCentralPoint({ x: 1476, y: 668 }, spec);
    expect(moved.x).toBeCloseTo(1466);
    expect(moved.y).toBeCloseTo(736);
  });

  it('keeps lateral fixed land at identity', () => {
    const leftLand = { x: 100, y: 100 };
    const rightLand = { x: 2700, y: 100 };
    expect(pointInFixedSemanticZone(leftLand, spec)).toBe(true);
    expect(pointInFixedSemanticZone(rightLand, spec)).toBe(true);
    expect(classifyCompositionPoint(leftLand, 'land', spec)).toBe('fixed');
    expect(transformCompositionPoint(leftLand, 'land', spec)).toEqual(leftLand);
    expect(transformCompositionPoint(rightLand, 'land', spec)).toEqual(rightLand);
  });

  it('does not transport sea merely because it lies inside a fixed semantic polygon', () => {
    const seaInsideLeftPiece = { x: 900, y: 1450 };
    expect(pointInFixedSemanticZone(seaInsideLeftPiece, spec)).toBe(true);
    expect(classifyCompositionPoint(seaInsideLeftPiece, 'sea', spec)).toBe('central');
    expect(transformCompositionPoint(seaInsideLeftPiece, 'sea', spec)).not.toEqual(seaInsideLeftPiece);
  });

  it('round-trips central coordinates through the inverse transform', () => {
    const source = { x: 1320, y: 1350 };
    const recomposed = transformCentralPoint(source, spec);
    const roundTrip = inverseTransformCentralPoint(recomposed, spec);
    expect(roundTrip.x).toBeCloseTo(source.x, 6);
    expect(roundTrip.y).toBeCloseTo(source.y, 6);
  });
});

describe('PLAN-135 T16-B inventory', () => {
  const inventory = JSON.parse(readFileSync('.mw/specs/mappa2-apron/final-composition-inventory.json', 'utf8')) as {
    classificationRule: { northFill: string; fixed: string; central: string };
    assetMatrix: Array<{ path: string; action: string }>;
    coordinateMatrix: Array<{ path: string; action: string }>;
    runtimeCoordinateSources: Array<{ path: string; action: string }>;
  };

  it('records the Director correction: exposed north is sky, not sea fill', () => {
    expect(inventory.classificationRule.northFill).toContain('sky');
    expect(inventory.classificationRule.northFill).toContain('not sea inpainting');
    expect(inventory.classificationRule.fixed).toContain('only land');
    expect(inventory.classificationRule.central).toContain('all sea');
  });

  it('covers assets and coordinate sources with the required action vocabulary', () => {
    const allowed = new Set(['recompose', 'transform-central', 'fixed-identity', 'manual-review', 'regenerate']);
    expect(inventory.assetMatrix.length).toBeGreaterThan(100);
    for (const asset of inventory.assetMatrix) expect(allowed.has(asset.action)).toBe(true);
    expect(inventory.assetMatrix.some((a) => a.path === 'layers/base_flat.nocanopy.webp' && a.action === 'recompose')).toBe(true);
    expect(inventory.assetMatrix.some((a) => a.path === 'layers/Mare.webp' && a.action === 'recompose')).toBe(true);
    expect(inventory.assetMatrix.some((a) => a.path === 'layers/Foreground.webp' && a.action === 'manual-review')).toBe(true);
    expect(inventory.coordinateMatrix.some((c) => c.path === 'fx/village/village.json')).toBe(true);
    expect(inventory.runtimeCoordinateSources.some((c) => c.path.includes('placesConfig'))).toBe(true);
  });
});
