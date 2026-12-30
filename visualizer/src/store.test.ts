import { beforeEach, describe, expect, it } from 'vitest';
import { scenes } from './scenes';
import { usePlayer } from './store';
import { settledTime, stepIndexAt } from './timeline/playback';

const stepNow = () => stepIndexAt(scenes[usePlayer.getState().scene].steps, usePlayer.getState().t);
const settled = (scene: number, step: number) => settledTime(scenes[scene], scenes[scene].steps[step].at);

beforeEach(() => usePlayer.setState({ scene: 0, t: 0, playing: false, reduced: false, speed: 1, stepByStep: false, held: false }));

describe('stepping while paused', () => {
  it('shows the next step settled, so the picture matches its caption', () => {
    usePlayer.getState().next();
    expect(usePlayer.getState()).toMatchObject({ scene: 0, t: settled(0, 1) });
  });
  it('keeps going forward from a settled step', () => {
    usePlayer.getState().next();
    usePlayer.getState().next();
    expect(stepNow()).toBe(2);
  });
  it('goes back one step from a settled step', () => {
    usePlayer.getState().next();
    usePlayer.getState().next();
    usePlayer.getState().previous();
    expect(usePlayer.getState()).toMatchObject({ scene: 0, t: settled(0, 1) });
  });
  it('shows a scene jumped to settled on the step asked for', () => {
    usePlayer.getState().goTo({ scene: 8, t: 0 });
    expect(usePlayer.getState()).toMatchObject({ scene: 8, t: settled(8, 0) });
    usePlayer.getState().goTo({ scene: 3, t: scenes[3].steps[1].at });
    expect(usePlayer.getState()).toMatchObject({ scene: 3, t: settled(3, 1) });
  });
});

describe('stepping while playing', () => {
  beforeEach(() => usePlayer.setState({ playing: true }));
  it('starts the next step from its beginning, so its movement plays', () => {
    usePlayer.getState().next();
    expect(usePlayer.getState()).toMatchObject({ scene: 0, t: scenes[0].steps[1].at });
  });
  it('starts a scene jumped to from its beginning', () => {
    usePlayer.getState().goTo({ scene: 8, t: 0 });
    expect(usePlayer.getState()).toMatchObject({ scene: 8, t: 0 });
  });
});

describe('pace', () => {
  beforeEach(() => usePlayer.setState({ playing: true }));
  const play = (seconds: number) => {
    for (let k = 0; k < seconds * 10; k++) usePlayer.getState().tick(0.1);
  };
  it('plays slower when asked', () => {
    usePlayer.setState({ speed: 0.5 });
    play(4);
    expect(usePlayer.getState().t).toBeCloseTo(2);
  });
  it('waits while the technical panel is being read', () => {
    usePlayer.setState({ held: true });
    play(4);
    expect(usePlayer.getState()).toMatchObject({ t: 0, playing: true });
  });
  it('stops settled at the end of each step when going step by step, and play goes on to the next', () => {
    usePlayer.setState({ stepByStep: true });
    play(30);
    expect(usePlayer.getState()).toMatchObject({ scene: 0, t: settled(0, 0), playing: false });
    usePlayer.getState().toggle();
    expect(usePlayer.getState()).toMatchObject({ scene: 0, t: scenes[0].steps[1].at, playing: true });
  });
  it('goes on into the next scene from the last step of one', () => {
    const last = scenes[0].steps.length - 1;
    usePlayer.setState({ stepByStep: true, t: scenes[0].steps[last].at });
    play(30);
    expect(usePlayer.getState()).toMatchObject({ scene: 0, t: settled(0, last), playing: false });
    usePlayer.getState().toggle();
    expect(usePlayer.getState()).toMatchObject({ scene: 1, t: 0, playing: true });
  });
  it('still reaches the very end step by step', () => {
    const scene = scenes.length - 1;
    const { steps, duration } = scenes[scene];
    usePlayer.setState({ stepByStep: true, scene, t: steps[steps.length - 1].at });
    play(30);
    expect(usePlayer.getState()).toMatchObject({ scene, t: duration, playing: false });
  });
});
