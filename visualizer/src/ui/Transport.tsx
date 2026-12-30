import type { CSSProperties } from 'react';
import { scenes } from '../scenes';
import { usePlayer } from '../store';
import { settledTime, stepIndexAt, stepProgress } from '../timeline/playback';

/** Fills as the step plays. In fortieths, so it is not redrawn on every frame. */
function Progress() {
  // Paused on a settled step there is nothing left to wait for, so the dot is full.
  const done = usePlayer((s) => (!s.playing && s.t >= settledTime(scenes[s.scene], s.t) ? 1 : Math.round(stepProgress(scenes[s.scene], s.t) * 40) / 40));
  return <span className="dot now" style={{ '--done': done } as CSSProperties} />;
}

/** Play, pause and step controls, with a dot for each step of the scene. */
export function Transport() {
  const scene = usePlayer((s) => s.scene);
  const playing = usePlayer((s) => s.playing);
  const index = usePlayer((s) => stepIndexAt(scenes[s.scene].steps, s.t));
  const ended = usePlayer((s) => s.scene === scenes.length - 1 && s.t >= scenes[s.scene].duration);
  const { toggle, next, previous, goTo } = usePlayer.getState();
  const { steps } = scenes[scene];
  return (
    <div className="transport">
      <button type="button" className="round" onClick={previous} aria-label="Previous step">
        ‹
      </button>
      <button type="button" className="main" onClick={toggle}>
        {ended ? 'Start again' : playing ? 'Pause' : 'Play'}
      </button>
      <button type="button" className="round" onClick={next} aria-label="Next step">
        ›
      </button>
      <ol className="dots" aria-label="Steps in this scene">
        {steps.map((step, k) => (
          <li key={step.id}>
            <button type="button" className="dot-button" aria-label={`Step ${k + 1} of ${steps.length}`} aria-current={k === index ? 'step' : undefined} onClick={() => goTo({ scene, t: step.at })}>
              {k === index ? <Progress /> : <span className={k < index ? 'dot done' : 'dot'} />}
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}
