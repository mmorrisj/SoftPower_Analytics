import { clamp01 } from '../timeline/easing';

/** The points of the lines scenes draw. Kept apart from the drawing so a line's shape is built once, not on every frame. */

type Point = [number, number, number];

const RING_SEGMENTS = 48;
export const ARC_SEGMENTS = 48;

/** A closed circle facing the camera's usual direction. */
export function ringPoints(at: readonly number[], radius: number): Point[] {
  return Array.from({ length: RING_SEGMENTS + 1 }, (_, k) => {
    const angle = ((k % RING_SEGMENTS) / RING_SEGMENTS) * Math.PI * 2;
    return [at[0] + Math.cos(angle) * radius, at[1] + Math.sin(angle) * radius, at[2]];
  });
}

/** The whole of a curved link between two points, rising by `lift` at its middle. */
export function arcPoints(from: readonly number[], to: readonly number[], lift: number): Point[] {
  return Array.from({ length: ARC_SEGMENTS + 1 }, (_, k) => {
    const p = k / ARC_SEGMENTS;
    return [from[0] + (to[0] - from[0]) * p, from[1] + (to[1] - from[1]) * p + 4 * p * (1 - p) * lift, from[2] + (to[2] - from[2]) * p];
  });
}

/** How many of an arc's segments to draw when it is `progress` of the way to drawn. */
export const arcShown = (progress: number): number => Math.round(ARC_SEGMENTS * clamp01(progress));

/** The outline of an upright rectangle standing on `floor`. */
export function framePoints(x: number, floor: number, height: number, width: number, z: number): Point[] {
  const l = x - width / 2;
  const r = x + width / 2;
  return [
    [l, floor, z],
    [l, floor + height, z],
    [r, floor + height, z],
    [r, floor, z],
    [l, floor, z],
  ];
}

/** The outline of an upright sheet seen edge-on from the front. */
export function sheetPoints(x: number, width: number, height: number): Point[] {
  const h = height / 2;
  const w = width / 2;
  return [
    [x, -h, -w],
    [x, h, -w],
    [x, h, w],
    [x, -h, w],
    [x, -h, -w],
  ];
}
