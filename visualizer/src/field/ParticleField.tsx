import { useFrame } from '@react-three/fiber';
import { useLayoutEffect, useMemo, useRef } from 'react';
import { AdditiveBlending, Color, InstancedBufferAttribute, type InstancedMesh } from 'three';
import { buildCorpus } from '../data/corpus';
import { scenes } from '../scenes';
import { shownTime, usePlayer } from '../store';
import { effects, look } from '../theme';
import { fieldAt } from './blend';
import { FIELDS } from './layouts';

/** How far a document drifts while it waits, in scene units, so a settled picture still feels alive. */
const DRIFT = 0.018;

/**
 * Every document, drawn as one instanced mesh. What it shows is worked out
 * from the scene and the time alone, once per frame.
 */
export function ParticleField() {
  const low = usePlayer((s) => s.low);
  const corpus = useMemo(() => buildCorpus(effects[low ? 'low' : 'full'].documents), [low]);
  const count = corpus.docs.length;
  const mesh = useRef<InstancedMesh>(null);
  const values = useMemo(() => new Float32Array(count * FIELDS), [count]);
  const colours = useMemo(() => new InstancedBufferAttribute(new Float32Array(count * 3), 3), [count]);

  useLayoutEffect(() => {
    if (mesh.current) mesh.current.instanceColor = colours;
  }, [colours]);

  useFrame(() => {
    const target = mesh.current;
    if (!target) return;
    const now = usePlayer.getState();
    const t = shownTime(now);
    fieldAt(scenes, now.scene, t, corpus, values);
    const matrices = target.instanceMatrix.array as Float32Array;
    const rgb = colours.array as Float32Array;
    for (let i = 0; i < count; i++) {
      const o = i * FIELDS;
      const alpha = values[o + 7];
      const size = alpha <= 0.001 ? 0 : values[o + 6] * look.document;
      const m = i * 16;
      matrices[m] = size;
      matrices[m + 5] = size;
      matrices[m + 10] = size;
      matrices[m + 12] = values[o] + Math.sin(t * 0.7 + i) * DRIFT;
      matrices[m + 13] = values[o + 1] + Math.cos(t * 0.6 + i * 1.7) * DRIFT;
      matrices[m + 14] = values[o + 2];
      matrices[m + 15] = 1;
      // Brightness stands in for opacity: the documents add their light to the dark background.
      rgb[i * 3] = values[o + 3] * alpha;
      rgb[i * 3 + 1] = values[o + 4] * alpha;
      rgb[i * 3 + 2] = values[o + 5] * alpha;
    }
    target.instanceMatrix.needsUpdate = true;
    colours.needsUpdate = true;
  });

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, count]} frustumCulled={false} key={count}>
      <sphereGeometry args={[1, 10, 8]} />
      <meshBasicMaterial color={new Color(1, 1, 1)} blending={AdditiveBlending} depthWrite={false} transparent toneMapped={false} />
    </instancedMesh>
  );
}
