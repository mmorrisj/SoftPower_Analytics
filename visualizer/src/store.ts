import { create } from 'zustand';
import { scenes } from './scenes';
import { advance, moveStep, nextStep, previousStep, settledTime, stepIndexAt, type Place } from './timeline/playback';

/** How much of the window panels cover, in pixels. The scene is framed in what is left. */
export interface Covered {
  top: number;
  right: number;
  bottom: number;
}

interface Player extends Place {
  playing: boolean;
  low: boolean;
  /** The visitor picked the effects mode, so it is theirs to change and goes in the address. */
  lowChosen: boolean;
  /** Playback speed: 1 is as written. */
  speed: number;
  /** Stop at the end of every step, for reading at leisure or presenting live. */
  stepByStep: boolean;
  /** Playback waits while the visitor reads the technical panel. */
  held: boolean;
  /** Reduced motion: each step is shown settled, with nothing in flight. */
  reduced: boolean;
  panelOpen: boolean;
  covered: Covered;
  tick: (seconds: number) => void;
  toggle: () => void;
  next: () => void;
  previous: () => void;
  goTo: (place: Place) => void;
  set: (part: Partial<Pick<Player, 'low' | 'lowChosen' | 'speed' | 'stepByStep' | 'held' | 'reduced' | 'panelOpen' | 'covered' | 'playing'>>) => void;
}

const clampPlace = ({ scene, t }: Place): Place => {
  const index = Math.min(Math.max(scene, 0), scenes.length - 1);
  return { scene: index, t: Math.min(Math.max(t, 0), scenes[index].duration) };
};

const onLastStep = ({ scene, t }: Place): boolean => scene === scenes.length - 1 && stepIndexAt(scenes[scene].steps, t) === scenes[scene].steps.length - 1;

/** While paused a step is shown settled, so the picture always matches the caption beside it. */
const settle = ({ scene, t }: Place): Place => ({ scene, t: settledTime(scenes[scene], t) });

export const usePlayer = create<Player>((set, get) => ({
  scene: 0,
  t: 0,
  playing: false,
  low: false,
  lowChosen: false,
  speed: 1,
  stepByStep: false,
  held: false,
  reduced: false,
  panelOpen: true,
  covered: { top: 0, right: 0, bottom: 0 },
  tick: (seconds) => {
    const now = get();
    if (!now.playing || now.held) return;
    const then = advance(scenes, now, seconds * now.speed);
    const end = settledTime(scenes[now.scene], now.t);
    // The last step of all runs to its end, so that "Start again" shows.
    if (now.stepByStep && !onLastStep(now) && (then.scene !== now.scene || then.t >= end)) set({ t: end, playing: false });
    else set(then);
  },
  toggle: () => {
    const now = get();
    const last = now.scene === scenes.length - 1 && now.t >= scenes[now.scene].duration;
    // Pressing play at the very end starts the story again.
    if (last) set({ scene: 0, t: 0, playing: true });
    // Going step by step, play from the end of a step means "on to the next one".
    else if (!now.playing && now.stepByStep && !onLastStep(now) && now.t >= settledTime(scenes[now.scene], now.t)) set({ ...nextStep(scenes, now), playing: true });
    else set({ playing: !now.playing });
  },
  next: () => set(get().playing ? nextStep(scenes, get()) : settle(moveStep(scenes, get(), 1))),
  previous: () => set(get().playing ? previousStep(scenes, get()) : settle(moveStep(scenes, get(), -1))),
  goTo: (place) => set(get().playing ? clampPlace(place) : settle(clampPlace(place))),
  set: (part) => set(part),
}));

/** The time to draw: the playback time, or the settled end of the step when motion is reduced. */
export const shownTime = (s: Pick<Player, 'scene' | 't' | 'reduced'>): number => (s.reduced ? settledTime(scenes[s.scene], s.t) : s.t);
export const useShownTime = (): number => usePlayer(shownTime);
