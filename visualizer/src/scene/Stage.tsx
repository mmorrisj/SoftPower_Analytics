import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Bloom, EffectComposer } from '@react-three/postprocessing';
import { Suspense, useEffect, useLayoutEffect, useRef, type ReactNode } from 'react';
import type { PerspectiveCamera } from 'three';
import { scenes } from '../scenes';
import { shownTime, usePlayer } from '../store';
import { effects, look, palette } from '../theme';
import { cameraAt } from '../timeline/playback';
import { startWatch, watchFrame } from '../ui/frameRate';

const toRadians = (deg: number) => (deg * Math.PI) / 180;
const toDegrees = (rad: number) => (rad * 180) / Math.PI;

/** The vertical field of view that keeps the authored width in sight at this window shape. */
export function fovForAspect(aspect: number): number {
  const { fov, referenceAspect } = look.camera;
  if (aspect >= referenceAspect) return fov;
  return toDegrees(2 * Math.atan((Math.tan(toRadians(fov) / 2) * referenceAspect) / aspect));
}

/**
 * Frames the authored view in the part of the window that panels do not
 * cover, so a scene can aim the camera at a subject and trust that it will
 * not end up behind the caption or the side panel.
 */
function FitCameraToWindow() {
  const camera = useThree((s) => s.camera) as PerspectiveCamera;
  const { width, height } = useThree((s) => s.size);
  const covered = usePlayer((s) => s.covered);
  useLayoutEffect(() => {
    const freeWidth = Math.max(width - covered.right, 1);
    const freeHeight = Math.max(height - covered.top - covered.bottom, 1);
    camera.aspect = freeWidth / freeHeight;
    camera.fov = fovForAspect(camera.aspect);
    camera.setViewOffset(freeWidth, freeHeight, 0, -covered.top, width, height);
    camera.updateProjectionMatrix();
  }, [camera, width, height, covered.top, covered.right, covered.bottom]);
  return null;
}

/** Holds the camera on the view the script gives for this moment. */
function CameraRig() {
  useFrame(({ camera }) => {
    const now = usePlayer.getState();
    const pose = cameraAt(scenes, now.scene, shownTime(now));
    camera.position.set(...pose.position);
    camera.lookAt(...pose.target);
  });
  return null;
}

/** Switches to low-effects mode by itself if the picture stays slow, unless the visitor has picked a mode. */
function FrameRateWatch() {
  const watch = useRef(startWatch());
  useFrame((_, seconds) => {
    if (watch.current.slow || usePlayer.getState().lowChosen) return;
    watch.current = watchFrame(watch.current, seconds);
    if (watch.current.slow) usePlayer.getState().set({ low: true });
  });
  return null;
}

/** Tells the page when the browser takes the 3D drawing surface away, so it can show the text version. */
function ContextLossWatch({ onLost }: { onLost: () => void }) {
  const canvas = useThree((s) => s.gl.domElement);
  useEffect(() => {
    canvas.addEventListener('webglcontextlost', onLost);
    return () => canvas.removeEventListener('webglcontextlost', onLost);
  }, [canvas, onLost]);
  return null;
}

export function Stage({ children, onLost }: { children: ReactNode; onLost: () => void }) {
  const low = usePlayer((s) => s.low);
  const settings = effects[low ? 'low' : 'full'];
  return (
    <Canvas
      key={low ? 'low' : 'full'}
      className="stage"
      dpr={[1, settings.maxPixelRatio]}
      gl={{ antialias: settings.antialias }}
      camera={{ fov: look.camera.fov, near: look.camera.near, far: look.camera.far, position: [0, 0, 20] }}
    >
      <color attach="background" args={[palette.background]} />
      <FitCameraToWindow />
      <CameraRig />
      <FrameRateWatch />
      <ContextLossWatch onLost={onLost} />
      <Suspense fallback={null}>{children}</Suspense>
      {settings.bloom && (
        <EffectComposer>
          <Bloom mipmapBlur intensity={look.bloom.intensity} luminanceThreshold={look.bloom.threshold} luminanceSmoothing={look.bloom.smoothing} radius={look.bloom.radius} />
        </EffectComposer>
      )}
    </Canvas>
  );
}
