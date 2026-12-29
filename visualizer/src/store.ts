import { create } from 'zustand';
import { scenes } from './scenes';
import { advance, moveStep, nextStep, previousStep, settledTime, type Place } from './timeline/playback';

/** How much of the window panels cover, in pixels. The scene is framed in what is left. */
export interface Covered {
  top: number;
  right: number;
  bottom: number;
}

interface Player extends Place {
  playing: boolean;
  low: boolean;
  /** Reduced motion: each step is shown settled, with nothing in flight. */
  reduced: boolean;
  panelOpen: boolean;
  covered: Covered;
  tick: (seconds: number) => void;
  toggle: () => void;
  next: () => void;
  previous: () => void;
  goTo: (place: Place) => void;
  set: (part: Partial<Pick<Player, 'low' | 'reduced' | 'panelOpen' | 'covered' | 'playing'>>) => void;
}

const clampPlace = ({ scene, t }: Place): Place => {
  const index = Math.min(Math.max(scene, 0), scenes.length - 1);
  return { scene: index, t: Math.min(Math.max(t, 0), scenes[index].duration) };
};

/** While paused a step is shown settled, so the picture always matches the caption beside it. */
const settle = ({ scene, t }: Place): Place => ({ scene, t: settledTime(scenes[scene], t) });

export const usePlayer = create<Player>((set, get) => ({
  scene: 0,
  t: 0,
  playing: false,
  low: false,
  reduced: false,
  panelOpen: true,
  covered: { top: 0, right: 0, bottom: 0 },
  tick: (seconds) => {
    const now = get();
    if (!now.playing) return;
    set(advance(scenes, now, seconds));
  },
  toggle: () => {
    const now = get();
    const last = now.scene === scenes.length - 1 && now.t >= scenes[now.scene].duration;
    // Pressing play at the very end starts the story again.
    set(last ? { scene: 0, t: 0, playing: true } : { playing: !now.playing });
  },
  next: () => set(get().playing ? nextStep(scenes, get()) : settle(moveStep(scenes, get(), 1))),
  previous: () => set(get().playing ? previousStep(scenes, get()) : settle(moveStep(scenes, get(), -1))),
  goTo: (place) => set(get().playing ? clampPlace(place) : settle(clampPlace(place))),
  set: (part) => set(part),
}));

/** The time to draw: the playback time, or the settled end of the step when motion is reduced. */
export const shownTime = (s: Pick<Player, 'scene' | 't' | 'reduced'>): number => (s.reduced ? settledTime(scenes[s.scene], s.t) : s.t);
export const useShownTime = (): number => usePlayer(shownTime);
