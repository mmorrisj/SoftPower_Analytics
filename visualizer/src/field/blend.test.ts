import { describe, expect, it } from 'vitest';
import { buildCorpus } from '../data/corpus';
import type { LayoutId, Step, Timed } from '../scenes/types';
import { fieldAt } from './blend';
import { FIELDS, layoutOf } from './layouts';

const corpus = buildCorpus(300);
const pose = { position: [0, 0, 10] as const, target: [0, 0, 0] as const };
const step = (at: number, layout: LayoutId): Step => ({ id: `${layout}${at}`, at, caption: '', camera: pose, panel: { title: '' }, layout });
const scenes: Timed[] = [
  { duration: 16, steps: [step(0, 'stream'), step(8, 'gate')] },
  { duration: 8, steps: [step(0, 'cloud')] },
  { duration: 8, steps: [step(0, 'timeline')] },
];
const at = (scene: number, t: number) => Array.from(fieldAt(scenes, scene, t, corpus, new Float32Array(corpus.docs.length * FIELDS)));
const settled = (id: LayoutId) => Array.from(layoutOf(id, corpus));
const near = (a: number[], b: number[]) => a.every((v, i) => Math.abs(v - b[i]) < 1e-4);

describe('fieldAt', () => {
  it('has settled into a step layout by the end of the step', () => {
    expect(near(at(0, 7.99), settled('stream'))).toBe(true);
    expect(near(at(0, 16), settled('gate'))).toBe(true);
  });

  it('is on the way between layouts just after a step begins', () => {
    const moving = at(0, 9.5);
    expect(near(moving, settled('stream'))).toBe(false);
    expect(near(moving, settled('gate'))).toBe(false);
  });

  it('starts a scene from the layout the scene before ended in', () => {
    expect(near(at(1, 0), settled('gate'))).toBe(true);
    expect(near(at(1, 8), settled('cloud'))).toBe(true);
  });

  it('starts the first scene already in its first layout', () => {
    expect(near(at(0, 0), settled('stream'))).toBe(true);
  });

  it('does not depend on what was drawn before', () => {
    const out = new Float32Array(corpus.docs.length * FIELDS);
    fieldAt(scenes, 0, 3, corpus, out);
    const jumped = Array.from(fieldAt(scenes, 2, 4, corpus, out));
    expect(near(jumped, at(2, 4))).toBe(true);
  });
});
