import { useEffect, useLayoutEffect, useRef } from 'react';
import { ParticleField } from '../field/ParticleField';
import { Stage } from '../scene/Stage';
import { scenes } from '../scenes';
import { usePlayer, useShownTime } from '../store';
import { TAG } from '../data/illustrative';
import { isNarrow } from './narrow';
import { timings } from '../theme';
import { stepIndexAt } from '../timeline/playback';
import { writeAddress } from '../timeline/address';
import { TechPanel } from './TechPanel';
import { TopBar } from './TopBar';
import { Transport } from './Transport';

/** Pixels between the side panel and the edge of the window. Matches --gap in styles.css. */
const SIDE_GAP = 14;

/** Moves playback forward once per screen frame. */
function useClock() {
  useEffect(() => {
    let frame = 0;
    let last: number | null = null;
    const step = (now: number) => {
      if (last !== null) usePlayer.getState().tick(Math.min((now - last) / 1000, timings.maxFrame));
      last = now;
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, []);
}

function useKeys() {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && ['BUTTON', 'A', 'INPUT'].includes(target.tagName) && event.key === ' ') return;
      const { toggle, next, previous } = usePlayer.getState();
      if (event.key === ' ') {
        event.preventDefault();
        toggle();
      } else if (event.key === 'ArrowRight') next();
      else if (event.key === 'ArrowLeft') previous();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}

/** Draws the current scene's own forms. It lives inside the 3D canvas. */
function SceneExtras() {
  const scene = usePlayer((s) => s.scene);
  const t = useShownTime();
  const { Extras } = scenes[scene];
  return <Extras t={t} />;
}

export function Player({ onLost }: { onLost: () => void }) {
  useClock();
  useKeys();
  const scene = usePlayer((s) => s.scene);
  const index = usePlayer((s) => stepIndexAt(scenes[s.scene].steps, s.t));
  const panelOpen = usePlayer((s) => s.panelOpen);
  const script = scenes[scene];
  const step = script.steps[index];
  const top = useRef<HTMLDivElement>(null);
  const dock = useRef<HTMLDivElement>(null);
  const side = useRef<HTMLDivElement>(null);

  // Keep the address in step with what is on screen, so it can be copied and shared.
  useEffect(() => {
    const query = new URLSearchParams(window.location.search);
    const kept = ['low', 'motion'].filter((name) => query.has(name)).map((name) => `&${name}=${query.get(name)}`).join('');
    window.history.replaceState(null, '', writeAddress(script.number, step.at) + kept);
  }, [script.number, step.at]);

  // Tell the stage how much of the window the panels cover, so the scene is framed in what is left.
  useLayoutEffect(() => {
    const measure = () => {
      const narrow = isNarrow();
      usePlayer.getState().set({
        covered: {
          top: top.current?.offsetHeight ?? 0,
          bottom: dock.current?.offsetHeight ?? 0,
          right: narrow || !usePlayer.getState().panelOpen ? 0 : (side.current?.offsetWidth ?? 0) + SIDE_GAP,
        },
      });
    };
    measure();
    const observer = new ResizeObserver(measure);
    for (const element of [top.current, dock.current, side.current]) if (element) observer.observe(element);
    window.addEventListener('resize', measure);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [panelOpen]);

  const panel = <TechPanel panel={step.panel} open={panelOpen} onToggle={() => usePlayer.getState().set({ panelOpen: !panelOpen })} />;
  return (
    <div className={panelOpen ? 'player with-side' : 'player'}>
      <Stage onLost={onLost}>
        <ParticleField />
        <SceneExtras />
      </Stage>
      <div ref={top} className="top-wrap">
        <TopBar />
      </div>
      <div ref={side} className="side">
        {panel}
      </div>
      <div ref={dock} className="dock">
        <p className="scene-name">
          Scene {script.number} of {scenes.length} · {script.title}
        </p>
        <p className="caption" key={step.id} aria-live="polite">
          {step.caption}
          {step.illustrative && <span className="tag caption-tag">{TAG}</span>}
        </p>
        <div className="dock-panel">{panel}</div>
        <Transport />
      </div>
    </div>
  );
}
