import { lazy, Suspense, useState } from 'react';
import { scenes } from './scenes';
import { usePlayer } from './store';
import { readAddress } from './timeline/address';
import { isNarrow } from './ui/narrow';
import { LandingPage } from './ui/LandingPage';
import { loadPlayer } from './ui/loadPlayer';
import { TextVersion } from './ui/TextVersion';

function webglAvailable(): boolean {
  try {
    return document.createElement('canvas').getContext('webgl2') !== null;
  } catch {
    return false;
  }
}

const address = readAddress(window.location.search, scenes.length);
const systemReduced = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const NO_3D = 'This browser cannot draw the 3D scene, so here is the walkthrough as text.';
const LOST_3D = 'The browser stopped drawing the 3D scene, so here is the walkthrough as text. Reload the page to try the animation again.';
const NOT_LOADED = 'The animation did not load, so here is the walkthrough as text. Reload the page to try again.';

const Player = lazy(() => loadPlayer().catch(() => ({ default: () => <TextVersion reason={NOT_LOADED} /> })));
const playing = address.scene !== null && !address.text;
const canDraw = playing && webglAvailable();

if (address.scene !== null) {
  const reduced = address.motion === 'reduce' || systemReduced;
  // A link to a scene plays it. A link to a step inside one opens paused on that step, shown settled.
  // With reduced motion nothing plays by itself: the visitor steps through settled pictures.
  usePlayer.getState().set({ low: address.low, lowChosen: address.low, reduced, playing: !reduced && address.t === 0, panelOpen: !isNarrow() });
  usePlayer.getState().goTo({ scene: address.scene - 1, t: address.t });
}

/** With nothing in the address, the landing page. `?scene=4` opens a scene, and `?text=1` the text version. */
export function App() {
  const [lost, setLost] = useState(false);
  if (address.text) return <TextVersion />;
  if (address.scene === null) return <LandingPage />;
  if (!canDraw) return <TextVersion reason={NO_3D} />;
  if (lost) return <TextVersion reason={LOST_3D} />;
  return (
    <Suspense fallback={<p className="loading">Loading the walkthrough&hellip;</p>}>
      <Player onLost={() => setLost(true)} />
    </Suspense>
  );
}
