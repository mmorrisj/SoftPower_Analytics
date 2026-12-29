import { describe, expect, it } from 'vitest';
import { timings } from '../theme';
import { startWatch, watchFrame } from './frameRate';

const SLOW = 1 / (timings.lowFps.below - 5);
const FAST = 1 / 60;
const run = (state: ReturnType<typeof startWatch>, frame: number, seconds: number) => {
  for (let elapsed = 0; elapsed < seconds; elapsed += frame) state = watchFrame(state, frame);
  return state;
};

describe('frame rate watch', () => {
  it('is not slow to begin with, or after a smooth stretch', () => {
    expect(startWatch().slow).toBe(false);
    expect(run(startWatch(), FAST, 10).slow).toBe(false);
  });

  it('reports slow once frames have stayed slow for a few seconds', () => {
    const state = run(startWatch(), SLOW, timings.lowFps.settle + timings.lowFps.forSeconds + 0.5);
    expect(state.slow).toBe(true);
  });

  it('ignores slow frames while the page is still settling after it opens', () => {
    expect(run(startWatch(), SLOW, timings.lowFps.settle).slow).toBe(false);
  });

  it('does not report slow for a short stutter', () => {
    let state = run(startWatch(), FAST, timings.lowFps.settle + 1);
    state = run(state, SLOW, timings.lowFps.forSeconds / 2);
    state = run(state, FAST, 1);
    state = run(state, SLOW, timings.lowFps.forSeconds / 2);
    expect(state.slow).toBe(false);
  });

  it('ignores a single very long frame, such as returning to a hidden tab', () => {
    let state = run(startWatch(), FAST, timings.lowFps.settle + 1);
    state = watchFrame(state, 30);
    expect(state.slow).toBe(false);
  });
});
