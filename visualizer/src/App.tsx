import { useEffect, useState } from 'react';
import { scenes } from './scenes';
import { usePlayer } from './store';
import { readAddress } from './timeline/address';
import { isNarrow } from './ui/narrow';
import { LandingPage } from './ui/LandingPage';
import { Player } from './ui/Player';
import { TextVersion } from './ui/TextVersion';

function webglAvailable(): boolean {
  try {
    return document.createElement('canvas').getContext('webgl2') !== null;
  } catch {
    return false;
  }
}

const address = readAddress(window.location.search, scenes.length);
const canDraw = webglAvailable();
const systemReduced = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const NO_3D = 'This browser cannot draw the 3D scene, so here is the walkthrough as text.';
const LOST_3D = 'The browser stopped drawing the 3D scene, so here is the walkthrough as text. Reload the page to try the animation again.';

if (address.scene !== null) {
  const reduced = address.motion === 'reduce' || systemReduced;
  // A link to a scene plays it. A link to a step inside one opens paused on that step, shown settled.
  // With reduced motion nothing plays by itself: the visitor steps through settled pictures.
  usePlayer.getState().set({ low: address.low, reduced, playing: !reduced && address.t === 0, panelOpen: !isNarrow() });
  usePlayer.getState().goTo({ scene: address.scene - 1, t: address.t });
}

/** With nothing in the address, the landing page. `?scene=4` opens a scene, and `?text=1` the text version. */
export function App() {
  const [lost, setLost] = useState(false);
  useEffect(() => {
    document.body.classList.toggle('playing', address.scene !== null && !address.text && canDraw && !lost);
  }, [lost]);
  if (address.text) return <TextVersion />;
  if (address.scene === null) return <LandingPage />;
  if (!canDraw) return <TextVersion reason={NO_3D} />;
  if (lost) return <TextVersion reason={LOST_3D} />;
  return <Player onLost={() => setLost(true)} />;
}
