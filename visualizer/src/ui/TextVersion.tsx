import { useEffect } from 'react';
import { SCOPE_NOTE } from '../data/facts';
import { TAG } from '../data/illustrative';
import { scenes } from '../scenes';
import { warmPlayer } from './loadPlayer';
import { PanelBody } from './TechPanel';

/** The whole story as plain text: every caption and every technical panel. Shown where the 3D scene cannot be drawn. */
export function TextVersion({ reason }: { reason?: string }) {
  useEffect(() => {
    document.title = 'The text version · Soft Power Analytics';
    // The sections are not there yet when the browser looks for the one in the address.
    if (window.location.hash) document.getElementById(window.location.hash.slice(1))?.scrollIntoView();
  }, []);
  return (
    <main className="page text-version">
      <p className="eyebrow">Soft Power Analytics</p>
      <h1>How it works: the text version</h1>
      {reason && (
        <p className="notice" role="alert">
          {reason}
        </p>
      )}
      <p className="lede">
        The same walkthrough as the animated version, without the animation. <a href="./">Back to the start</a>.
      </p>
      {scenes.map((scene) => (
        <section key={scene.id} id={`scene-${scene.number}`}>
          <h2>
            {scene.number}. {scene.title}
          </h2>
          <p className="watch">
            <a href={`?scene=${scene.number}`} onPointerEnter={warmPlayer} onFocus={warmPlayer}>
              Watch scene {scene.number}
            </a>
          </p>
          <p className="principle">{scene.principle}</p>
          {scene.steps.map((step) => (
            <article key={step.id} className="text-step">
              <p className="caption-text">
                {step.caption}
                {step.illustrative && <span className="tag caption-tag">{TAG}</span>}
              </p>
              <div className="text-panel">
                <h3>{step.panel.title}</h3>
                <PanelBody panel={step.panel} />
              </div>
            </article>
          ))}
        </section>
      ))}
      <p className="scope">{SCOPE_NOTE}</p>
    </main>
  );
}
