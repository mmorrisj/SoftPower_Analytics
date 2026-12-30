import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ParticleField } from '../field/ParticleField';
import { Stage } from '../scene/Stage';
import { scenes } from '../scenes';
import { usePlayer, useShownTime } from '../store';
import { TAG } from '../data/illustrative';
import { isNarrow } from './narrow';
import { timings } from '../theme';
import { stepIndexAt } from '../timeline/playback';
import { readAddress, writeAddress } from '../timeline/address';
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
      // Leave the browser's own shortcuts alone, such as Alt+Left for Back.
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      if (target && target.matches('button, a, input, select') && event.key === ' ') return;
      if (target?.matches('select')) return;
      const { toggle, next, previous } = usePlayer.getState();
      if (event.key === ' ') {
        event.preventDefault();
        toggle();
      } else if (event.key === 'ArrowRight') next();
      else if (event.key === 'ArrowLeft') previous();
    };
    // A control clicked with the mouse gives focus back, so that space goes on to play and pause.
    // One pressed from the keyboard keeps it (its click has no count).
    const onClick = (event: MouseEvent) => {
      const active = document.activeElement;
      if (event.detail > 0 && active instanceof HTMLElement && active.matches('button, input')) active.blur();
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('click', onClick);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('click', onClick);
    };
  }, []);
}

/** Draws the current scene's own forms. It lives inside the 3D canvas. */
function SceneExtras() {
  const scene = usePlayer((s) => s.scene);
  const t = useShownTime();
  const { Extras } = scenes[scene];
  return <Extras t={t} />;
}

const NOTICE_FOR = 7000;

/** Says so when the picture has been simplified without the visitor asking. */
function SlowNotice() {
  const automatic = usePlayer((s) => s.low && !s.lowChosen);
  const [showing, setShowing] = useState(false);
  useEffect(() => {
    setShowing(automatic);
    if (!automatic) return;
    const timer = window.setTimeout(() => setShowing(false), NOTICE_FOR);
    return () => window.clearTimeout(timer);
  }, [automatic]);
  return (
    <p className="slow-notice" role="status">
      {showing && 'Effects lowered to keep the picture smooth. You can change this under Options.'}
    </p>
  );
}

export function Player({ onLost }: { onLost: () => void }) {
  useClock();
  useKeys();
  const scene = usePlayer((s) => s.scene);
  const index = usePlayer((s) => stepIndexAt(scenes[s.scene].steps, s.t));
  const panelOpen = usePlayer((s) => s.panelOpen);
  const low = usePlayer((s) => s.low);
  const lowChosen = usePlayer((s) => s.lowChosen);
  const script = scenes[scene];
  const step = script.steps[index];
  const top = useRef<HTMLDivElement>(null);
  const dock = useRef<HTMLDivElement>(null);
  const side = useRef<HTMLDivElement>(null);

  // Keep the address in step with what is on screen, so it can be copied and shared.
  useEffect(() => {
    const { motion } = readAddress(window.location.search, scenes.length);
    window.history.replaceState(null, '', writeAddress(script.number, step.at, { low: low && lowChosen, motion }));
  }, [script.number, step.at, low, lowChosen]);

  useEffect(() => {
    document.title = `${script.number}. ${script.title} · Soft Power Analytics`;
  }, [script.number, script.title]);

  useEffect(() => {
    document.body.classList.add('playing');
    return () => document.body.classList.remove('playing');
  }, []);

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

  const togglePanel = () => {
    const { set } = usePlayer.getState();
    // On a phone the panel opens over the scene, to be read. The story waits for it.
    set(!panelOpen && isNarrow() ? { panelOpen: true, playing: false } : { panelOpen: !panelOpen, held: false });
  };
  const panel = <TechPanel panel={step.panel} open={panelOpen} onToggle={togglePanel} />;
  return (
    <div className={panelOpen ? 'player with-side' : 'player'}>
      <div ref={top} className="top-wrap">
        <TopBar />
      </div>
      <main>
      <Stage onLost={onLost}>
        <ParticleField />
        <SceneExtras />
      </Stage>
      <SlowNotice />
      <div ref={side} className="side">
        {panel}
      </div>
      <div ref={dock} className="dock">
        <h1 className="scene-name">
          Scene {script.number} of {scenes.length} · {script.title}
        </h1>
        <p className="caption" key={step.id} aria-live="polite">
          {step.caption}
          {step.illustrative && <span className="tag caption-tag">{TAG}</span>}
        </p>
        <div className="dock-panel">{panel}</div>
        <Transport />
      </div>
      </main>
    </div>
  );
}
