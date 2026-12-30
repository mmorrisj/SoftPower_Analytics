import { useFrame, useThree } from '@react-three/fiber';
import { useLayoutEffect, useMemo, useRef, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { Vector3 } from 'three';
import type { Vec3 } from '../scenes/types';

const point = new Vector3();
/** Pixels kept clear between a pinned card and the edge of the window. */
const EDGE = 8;

/**
 * HTML pinned to a point in the scene: it follows the point on screen, centred
 * on it. The HTML lives in its own element beside the canvas, drawn by its own
 * React root, because the canvas has a renderer of its own. With keepInView
 * it slides sideways rather than run off the edge of a narrow window.
 */
export default function Pin({ at, opacity = 1, keepInView = false, children }: { at: Vec3; opacity?: number; keepInView?: boolean; children: ReactNode }) {
  const host = useThree((s) => s.gl.domElement.parentElement);
  const element = useMemo(() => document.createElement('div'), []);
  const root = useRef<Root | null>(null);

  useLayoutEffect(() => {
    if (!host) return;
    element.className = 'pin';
    // Out of sight until the first frame has put it in its place.
    element.style.opacity = '0';
    host.appendChild(element);
    const made = createRoot(element);
    root.current = made;
    return () => {
      root.current = null;
      element.remove();
      // React will not unmount one root while another is in the middle of rendering.
      queueMicrotask(() => made.unmount());
    };
  }, [host, element]);

  useLayoutEffect(() => {
    root.current?.render(children);
  });

  useFrame(({ camera, size }) => {
    point.set(at[0], at[1], at[2]).project(camera);
    const behind = point.z > 1 || point.z < -1;
    element.style.opacity = behind ? '0' : String(opacity);
    let x = ((point.x + 1) / 2) * size.width;
    if (keepInView) {
      const half = element.offsetWidth / 2 + EDGE;
      x = size.width > half * 2 ? Math.min(Math.max(x, half), size.width - half) : size.width / 2;
    }
    element.style.transform = `translate3d(${x}px, ${((1 - point.y) / 2) * size.height}px, 0) translate(-50%, -50%)`;
  });

  return null;
}
