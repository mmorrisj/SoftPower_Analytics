import type { Corpus } from '../data/corpus';
import type { LayoutId, Timed } from '../scenes/types';
import { timings } from '../theme';
import { easeInOut, progressAt } from '../timeline/easing';
import { stepBefore, stepIndexAt } from '../timeline/playback';
import { FIELDS, layoutOf } from './layouts';

const FIRST_LAYOUT: LayoutId = 'stream';

/**
 * Every document's state at time `t` of a scene, written into `out`. Each step
 * moves the documents from the layout before it to its own. It depends on the
 * scene and the time only, so jumping anywhere gives the right picture.
 */
export function fieldAt(scenes: readonly Timed[], sceneIndex: number, t: number, corpus: Corpus, out: Float32Array): Float32Array {
  const { steps } = scenes[sceneIndex];
  const index = stepIndexAt(steps, t);
  const to = layoutOf(steps[index].layout, corpus);
  const from = layoutOf(stepBefore(scenes, sceneIndex, index)?.layout ?? FIRST_LAYOUT, corpus);
  const { docs } = corpus;
  for (let i = 0; i < docs.length; i++) {
    // Documents set off a little apart, so the change reads as a flow.
    const p = easeInOut(progressAt(t, steps[index].at + docs[i].c * timings.moveSpread, timings.move));
    const o = i * FIELDS;
    for (let k = 0; k < FIELDS; k++) out[o + k] = from[o + k] + (to[o + k] - from[o + k]) * p;
  }
  return out;
}
