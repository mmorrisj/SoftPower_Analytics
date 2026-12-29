/**
 * Two rendering modes. Low-effects is for machines without a graphics card:
 * no bloom, fewer documents, lower pixel ratio. Everything that explains must
 * stay legible in both.
 */
export type EffectsMode = 'full' | 'low';

export interface EffectsSettings {
  bloom: boolean;
  documents: number;
  maxPixelRatio: number;
  antialias: boolean;
}

export const effects: Record<EffectsMode, EffectsSettings> = {
  full: { bloom: true, documents: 3000, maxPixelRatio: 2, antialias: true },
  low: { bloom: false, documents: 1050, maxPixelRatio: 1, antialias: false },
};

export const look = {
  bloom: { intensity: 0.9, threshold: 0.2, smoothing: 0.4, radius: 0.7 },
  camera: { fov: 34, /** Narrower views widen the angle so the sides are never cut off. */ referenceAspect: 1.35, near: 0.1, far: 200 },
  /** A document's radius in scene units. */
  document: 0.055,
} as const;
