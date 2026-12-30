import type { CameraPose, Step, Timed, Vec3 } from '../scenes/types';
import { timings } from '../theme';
import { clamp01, easeInOut, progressAt } from './easing';

export interface Place {
  /** Index into the list of scenes. */
  scene: number;
  t: number;
}

export interface Playing extends Place {
  playing: boolean;
}

/** The step under way at time `t`: the last one that has begun. */
export function stepIndexAt(steps: readonly Step[], t: number): number {
  let index = 0;
  for (let i = 0; i < steps.length; i++) if (steps[i].at <= t) index = i;
  return index;
}

/** One frame of playback. A scene that ends runs on into the next; the last one stops. */
export function advance(scenes: readonly Timed[], now: Playing, seconds: number): Playing {
  if (!now.playing) return now;
  const t = now.t + seconds;
  const { duration } = scenes[now.scene];
  if (t < duration) return { ...now, t };
  if (now.scene < scenes.length - 1) return { scene: now.scene + 1, t: 0, playing: true };
  return { scene: now.scene, t: duration, playing: false };
}

export function nextStep(scenes: readonly Timed[], now: Place): Place {
  const { steps } = scenes[now.scene];
  const index = stepIndexAt(steps, now.t);
  if (index < steps.length - 1) return { scene: now.scene, t: steps[index + 1].at };
  if (now.scene < scenes.length - 1) return { scene: now.scene + 1, t: 0 };
  return { scene: now.scene, t: steps[index].at };
}

/** Seconds into a step within which "previous" means the step before, not the start of this one. */
const JUST_BEGUN = 1;

export function previousStep(scenes: readonly Timed[], now: Place): Place {
  const { steps } = scenes[now.scene];
  const index = stepIndexAt(steps, now.t);
  if (now.t - steps[index].at > JUST_BEGUN) return { scene: now.scene, t: steps[index].at };
  if (index > 0) return { scene: now.scene, t: steps[index - 1].at };
  if (now.scene > 0) {
    const before = scenes[now.scene - 1].steps;
    return { scene: now.scene - 1, t: before[before.length - 1].at };
  }
  return { scene: 0, t: 0 };
}

/** Moves by whole steps, into the scenes on either side, and lands on the start of the step reached. */
export function moveStep(scenes: readonly Timed[], now: Place, by: 1 | -1): Place {
  const { steps } = scenes[now.scene];
  const index = stepIndexAt(steps, now.t) + by;
  if (index >= 0 && index < steps.length) return { scene: now.scene, t: steps[index].at };
  const scene = now.scene + by;
  if (scene < 0 || scene >= scenes.length) return { scene: now.scene, t: steps[stepIndexAt(steps, now.t)].at };
  const there = scenes[scene].steps;
  return { scene, t: by === 1 ? 0 : there[there.length - 1].at };
}

/** Seconds kept clear before a step's labels start to fade for the next step. */
const BEFORE_FADE = 0.05;

/**
 * The moment a step is shown at when nothing should be in flight: its picture
 * has finished moving, and its own labels have not begun to fade for the next
 * step. Used for reduced motion, and for stepping or opening a link while paused.
 */
export function settledTime(scene: Timed, t: number): number {
  const index = stepIndexAt(scene.steps, t);
  const moved = scene.steps[index].at + timings.move + timings.moveSpread;
  return Math.max(moved, stepEnd(scene, index) - timings.appear - BEFORE_FADE);
}

/** Where a step ends: the start of the next one, or the end of the scene. */
export function stepEnd(scene: Timed, index: number): number {
  return scene.steps[index + 1]?.at ?? scene.duration;
}

/** How far through the step under way we are, from 0 to 1. */
export function stepProgress(scene: Timed, t: number): number {
  const index = stepIndexAt(scene.steps, t);
  const { at } = scene.steps[index];
  return clamp01((t - at) / (stepEnd(scene, index) - at));
}

/** The step that came before this one, looking back into the scene before when there is one. */
export function stepBefore(scenes: readonly Timed[], sceneIndex: number, stepIndex: number): Step | null {
  if (stepIndex > 0) return scenes[sceneIndex].steps[stepIndex - 1];
  if (sceneIndex > 0) {
    const before = scenes[sceneIndex - 1].steps;
    return before[before.length - 1];
  }
  return null;
}

const mix = (a: Vec3, b: Vec3, p: number): Vec3 => [a[0] + (b[0] - a[0]) * p, a[1] + (b[1] - a[1]) * p, a[2] + (b[2] - a[2]) * p];

/** The camera view at time `t`: each step's view, with a glide from the one before. */
export function cameraAt(scenes: readonly Timed[], sceneIndex: number, t: number): CameraPose {
  const { steps } = scenes[sceneIndex];
  const index = stepIndexAt(steps, t);
  const to = steps[index].camera;
  const from = stepBefore(scenes, sceneIndex, index)?.camera ?? to;
  const p = easeInOut(progressAt(t, steps[index].at, timings.cameraMove));
  return { position: mix(from.position, to.position, p), target: mix(from.target, to.target, p) };
}
