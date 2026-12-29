import { timings } from '../theme';

export interface FrameWatch {
  /** Seconds watched so far. */
  age: number;
  /** Seconds the frame rate has been low without a break. */
  slowFor: number;
  /** True once the picture has stayed slow long enough to act on. Stays true. */
  slow: boolean;
}

export const startWatch = (): FrameWatch => ({ age: 0, slowFor: 0, slow: false });

/**
 * Feed in the length of each frame, in seconds. Reports `slow` once frames
 * have stayed below the limit for a few seconds, which is the cue to switch
 * to low-effects mode. A short stutter does not count.
 */
export function watchFrame(state: FrameWatch, seconds: number): FrameWatch {
  const { below, forSeconds, settle, ignoreAbove } = timings.lowFps;
  if (!(seconds > 0) || seconds > ignoreAbove) return state;
  const age = state.age + seconds;
  if (age <= settle) return { ...state, age };
  const slowFor = seconds > 1 / below ? state.slowFor + seconds : 0;
  return { age, slowFor, slow: state.slow || slowFor >= forSeconds };
}
