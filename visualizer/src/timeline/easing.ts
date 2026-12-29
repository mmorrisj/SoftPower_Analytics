export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** Slow start, slow finish. Takes and returns 0 to 1. */
export const easeInOut = (p: number) => p * p * (3 - 2 * p);

/** How far through a span we are at time `t`: 0 before it starts, 1 once it has ended. */
export function progressAt(t: number, start: number, duration: number): number {
  if (duration <= 0) return t >= start ? 1 : 0;
  return clamp01((t - start) / duration);
}
