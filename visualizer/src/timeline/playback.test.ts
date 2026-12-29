import { describe, expect, it } from 'vitest';
import type { Step, Timed } from '../scenes/types';
import { timings } from '../theme';
import { advance, cameraAt, moveStep, nextStep, previousStep, settledTime, stepIndexAt } from './playback';

const pose = (x: number) => ({ position: [x, 0, 10] as const, target: [x, 0, 0] as const });
const step = (id: string, at: number, x = 0): Step => ({ id, at, caption: id, camera: pose(x), panel: { title: id }, layout: 'stream' });
const a: Timed = { duration: 20, steps: [step('a1', 0, 0), step('a2', 8, 4)] };
const b: Timed = { duration: 15, steps: [step('b1', 0, 8), step('b2', 7, 8)] };
const scenes = [a, b];

describe('stepIndexAt', () => {
  it('finds the step that has begun', () => {
    expect(stepIndexAt(a.steps, 0)).toBe(0);
    expect(stepIndexAt(a.steps, 7.99)).toBe(0);
    expect(stepIndexAt(a.steps, 8)).toBe(1);
    expect(stepIndexAt(a.steps, 999)).toBe(1);
    expect(stepIndexAt(a.steps, -1)).toBe(0);
  });
});

describe('advance', () => {
  it('moves time forward within a scene', () => {
    expect(advance(scenes, { scene: 0, t: 1, playing: true }, 0.5)).toEqual({ scene: 0, t: 1.5, playing: true });
  });
  it('does nothing while paused', () => {
    expect(advance(scenes, { scene: 0, t: 1, playing: false }, 0.5)).toEqual({ scene: 0, t: 1, playing: false });
  });
  it('runs on into the next scene', () => {
    expect(advance(scenes, { scene: 0, t: 19.9, playing: true }, 0.5)).toEqual({ scene: 1, t: 0, playing: true });
  });
  it('stops at the end of the last scene', () => {
    expect(advance(scenes, { scene: 1, t: 14.9, playing: true }, 0.5)).toEqual({ scene: 1, t: 15, playing: false });
  });
});

describe('nextStep and previousStep', () => {
  it('goes to the next step in the scene', () => {
    expect(nextStep(scenes, { scene: 0, t: 3 })).toEqual({ scene: 0, t: 8 });
  });
  it('goes from the last step to the next scene', () => {
    expect(nextStep(scenes, { scene: 0, t: 9 })).toEqual({ scene: 1, t: 0 });
  });
  it('stays on the last step of the last scene', () => {
    expect(nextStep(scenes, { scene: 1, t: 9 })).toEqual({ scene: 1, t: 7 });
  });
  it('goes back to the start of a step that is under way', () => {
    expect(previousStep(scenes, { scene: 0, t: 12 })).toEqual({ scene: 0, t: 8 });
  });
  it('goes back to the step before when this one has just begun', () => {
    expect(previousStep(scenes, { scene: 0, t: 8.5 })).toEqual({ scene: 0, t: 0 });
  });
  it('goes back to the last step of the scene before', () => {
    expect(previousStep(scenes, { scene: 1, t: 0.2 })).toEqual({ scene: 0, t: 8 });
  });
  it('stays at the very start', () => {
    expect(previousStep(scenes, { scene: 0, t: 0.2 })).toEqual({ scene: 0, t: 0 });
  });
});

describe('settledTime', () => {
  it('is after the step has finished moving', () => {
    expect(settledTime(a, 3)).toBeGreaterThanOrEqual(0 + timings.move + timings.moveSpread);
    expect(settledTime(a, 9)).toBeGreaterThanOrEqual(8 + timings.move + timings.moveSpread);
  });
  it("is before the step's own labels start to fade for the next step", () => {
    expect(settledTime(a, 3)).toBeLessThan(8 - timings.appear);
    expect(settledTime(a, 9)).toBeLessThan(20 - timings.appear);
  });
  it('is the same wherever in the step it is asked', () => {
    expect(settledTime(a, 0)).toBe(settledTime(a, 7.9));
    expect(settledTime(a, settledTime(a, 0))).toBe(settledTime(a, 0));
  });
});

describe('moveStep', () => {
  it('moves by whole steps, wherever in the step it starts', () => {
    expect(moveStep(scenes, { scene: 0, t: 7.2 }, 1)).toEqual({ scene: 0, t: 8 });
    expect(moveStep(scenes, { scene: 0, t: 19 }, -1)).toEqual({ scene: 0, t: 0 });
  });
  it('crosses into the scenes on either side', () => {
    expect(moveStep(scenes, { scene: 0, t: 19 }, 1)).toEqual({ scene: 1, t: 0 });
    expect(moveStep(scenes, { scene: 1, t: 3 }, -1)).toEqual({ scene: 0, t: 8 });
  });
  it('stops at the two ends', () => {
    expect(moveStep(scenes, { scene: 0, t: 3 }, -1)).toEqual({ scene: 0, t: 0 });
    expect(moveStep(scenes, { scene: 1, t: 9 }, 1)).toEqual({ scene: 1, t: 7 });
  });
});

describe('cameraAt', () => {
  it('holds the step view once the move is over', () => {
    expect(cameraAt(scenes, 0, 7.9).position[0]).toBeCloseTo(0);
    expect(cameraAt(scenes, 0, 19).position[0]).toBeCloseTo(4);
  });
  it('is half way between views half way through the move', () => {
    const x = cameraAt(scenes, 0, 8 + 0.9).position[0];
    expect(x).toBeCloseTo(2, 1);
  });
  it('starts a scene from the view the scene before ended on', () => {
    expect(cameraAt(scenes, 1, 0).position[0]).toBeCloseTo(4);
    expect(cameraAt(scenes, 1, 5).position[0]).toBeCloseTo(8);
  });
});
