import { describe, expect, it } from 'vitest';
import { ARC_SEGMENTS, arcPoints, arcShown, ringPoints } from './shapes';

describe('ringPoints', () => {
  it('closes a circle of the radius given around the centre', () => {
    const points = ringPoints([1, 2, 3], 2);
    expect(points[0]).toEqual(points[points.length - 1]);
    for (const [x, y, z] of points) {
      expect(Math.hypot(x - 1, y - 2)).toBeCloseTo(2);
      expect(z).toBe(3);
    }
  });
});

describe('arcPoints', () => {
  it('is always the whole curve, so it can be built once and revealed', () => {
    const points = arcPoints([0, 0, 0], [4, 0, 0], 1);
    expect(points).toHaveLength(ARC_SEGMENTS + 1);
    expect(points[0]).toEqual([0, 0, 0]);
    expect(points[ARC_SEGMENTS]).toEqual([4, 0, 0]);
    expect(points[ARC_SEGMENTS / 2][1]).toBeCloseTo(1);
  });
});

describe('arcShown', () => {
  it('says how many segments of the curve to draw', () => {
    expect(arcShown(0)).toBe(0);
    expect(arcShown(0.5)).toBe(ARC_SEGMENTS / 2);
    expect(arcShown(1)).toBe(ARC_SEGMENTS);
    expect(arcShown(7)).toBe(ARC_SEGMENTS);
  });
});
