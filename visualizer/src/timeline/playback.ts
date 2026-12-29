import type { CameraPose, Step, Timed, Vec3 } from '../scenes/types';
import { timings } from '../theme';
import { easeInOut, progressAt } from './easing';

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

const BEFORE_NEXT = 0.001;

/** For reduced motion: the moment the step under way has finished moving, so nothing is shown in flight. */
export function settledTime(scene: Timed, t: number): number {
  const next = scene.steps[stepIndexAt(scene.steps, t) + 1];
  return next ? next.at - BEFORE_NEXT : scene.duration;
}

/** Where a step ends: the start of the next one, or the end of the scene. */
export function stepEnd(scene: Timed, index: number): number {
  return scene.steps[index + 1]?.at ?? scene.duration;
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
