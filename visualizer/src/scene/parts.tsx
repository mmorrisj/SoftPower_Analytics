import { Line } from '@react-three/drei';
import type { ReactNode } from 'react';
import { TAG, type Illus } from '../data/illustrative';
import type { Vec3 } from '../scenes/types';
import { palette, timings } from '../theme';
import { clamp01, easeInOut, progressAt } from '../timeline/easing';
import { Pin } from './Pin';

/** Shared forms the scenes draw around the documents. Each takes an opacity from 0 to 1 and draws nothing at 0. */

/** How visible something is at time `t` if it fades in at `from` and, when given, out again before `to`. */
export function shown(t: number, from: number, to = Infinity): number {
  const arrive = easeInOut(progressAt(t, from, timings.appear));
  const leave = to === Infinity ? 1 : 1 - easeInOut(progressAt(t, to - timings.appear, timings.appear));
  return clamp01(Math.min(arrive, leave));
}

type Tone = 'plain' | 'muted' | 'case' | 'event' | 'entity' | 'self' | 'strong';

/** Text pinned to a point in the scene. */
export function Label({ at, opacity = 1, tone = 'plain', wideOnly = false, children }: { at: Vec3; opacity?: number; tone?: Tone; wideOnly?: boolean; children: ReactNode }) {
  if (opacity <= 0.01) return null;
  return (
    <Pin at={at} opacity={opacity}>
      <div className={`label label-${tone}${wideOnly ? ' wide-only' : ''}`}>{children}</div>
    </Pin>
  );
}

/** A made-up name pinned to the scene. It always carries its tag. */
export function ExampleLabel({ at, opacity = 1, tone = 'plain', item, prefix }: { at: Vec3; opacity?: number; tone?: Tone; item: Illus<{ text: string }>; prefix?: string }) {
  return (
    <Label at={at} opacity={opacity} tone={tone}>
      {prefix}
      {item.text}
      <span className="label-tag">{TAG}</span>
    </Label>
  );
}

/** Several made-up names in one block, each arriving in its own time, under a single tag. */
export function ExampleList({ at, tone = 'plain', items, opacities }: { at: Vec3; tone?: Tone; items: readonly Illus<{ text: string }>[]; opacities: number[] }) {
  const most = Math.max(...opacities);
  return (
    <Label at={at} opacity={most} tone={tone}>
      {items.map((item, index) => (
        <span key={index} className="label-line" style={{ opacity: most > 0 ? opacities[index] / most : 0 }}>
          {item.text}
        </span>
      ))}
      <span className="label-tag">{TAG}</span>
    </Label>
  );
}

const SEGMENTS = 48;

/** A circle facing the camera's usual direction. */
export function Ring({ at, radius, colour = palette.event, opacity = 1, width = 1.5, dashed = false }: { at: Vec3; radius: number; colour?: string; opacity?: number; width?: number; dashed?: boolean }) {
  if (opacity <= 0.01) return null;
  const points = Array.from({ length: SEGMENTS + 1 }, (_, k) => {
    const angle = (k / SEGMENTS) * Math.PI * 2;
    return [at[0] + Math.cos(angle) * radius, at[1] + Math.sin(angle) * radius, at[2]] as [number, number, number];
  });
  return <Line points={points} color={colour} lineWidth={width} transparent opacity={opacity} dashed={dashed} dashSize={0.12} gapSize={0.08} />;
}

export function Segment({ from, to, colour = palette.edge, opacity = 1, width = 1, dashed = false }: { from: Vec3; to: Vec3; colour?: string; opacity?: number; width?: number; dashed?: boolean }) {
  if (opacity <= 0.01) return null;
  return <Line points={[[...from], [...to]]} color={colour} lineWidth={width} transparent opacity={opacity} dashed={dashed} dashSize={0.14} gapSize={0.1} />;
}

/** A curved link between two points that draws itself from one end as `progress` goes from 0 to 1. */
export function Arc({ from, to, lift = 1, colour = palette.event, progress = 1, opacity = 1, width = 2 }: { from: Vec3; to: Vec3; lift?: number; colour?: string; progress?: number; opacity?: number; width?: number }) {
  if (opacity <= 0.01 || progress <= 0.02) return null;
  const steps = Math.max(2, Math.round(SEGMENTS * clamp01(progress)));
  const points = Array.from({ length: steps + 1 }, (_, k) => {
    const p = (k / SEGMENTS) * 1;
    const rise = 4 * p * (1 - p) * lift;
    return [from[0] + (to[0] - from[0]) * p, from[1] + (to[1] - from[1]) * p + rise, from[2] + (to[2] - from[2]) * p] as [number, number, number];
  });
  return <Line points={points} color={colour} lineWidth={width} transparent opacity={opacity} />;
}

/** The outline of an upright rectangle standing on `floor`. Used for the published height of a column. */
export function Frame({ x, floor, height, width, colour = palette.edge, opacity = 1, z = 0 }: { x: number; floor: number; height: number; width: number; colour?: string; opacity?: number; z?: number }) {
  if (opacity <= 0.01 || height <= 0) return null;
  const l = x - width / 2;
  const r = x + width / 2;
  const points: [number, number, number][] = [
    [l, floor, z],
    [l, floor + height, z],
    [r, floor + height, z],
    [r, floor, z],
    [l, floor, z],
  ];
  return <Line points={points} color={colour} lineWidth={1.5} transparent opacity={opacity} />;
}

/** A soft glowing disc: a place documents gather at, or a person or organisation. */
export function Node({ at, radius, colour = palette.entity, opacity = 1 }: { at: Vec3; radius: number; colour?: string; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <mesh position={[at[0], at[1], at[2]]}>
      <circleGeometry args={[radius, 40]} />
      <meshBasicMaterial color={colour} transparent opacity={opacity * 0.16} depthWrite={false} toneMapped={false} />
    </mesh>
  );
}

/** An upright sheet seen at an angle: the salience gate. */
export function Sheet({ x, width, height, opacity = 1, colour = palette.edge }: { x: number; width: number; height: number; opacity?: number; colour?: string }) {
  if (opacity <= 0.01) return null;
  const h = height / 2;
  const w = width / 2;
  const outline: [number, number, number][] = [
    [x, -h, -w],
    [x, h, -w],
    [x, h, w],
    [x, -h, w],
    [x, -h, -w],
  ];
  return (
    <group>
      <mesh position={[x, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[width, height]} />
        <meshBasicMaterial color={colour} transparent opacity={opacity * 0.07} depthWrite={false} side={2} toneMapped={false} />
      </mesh>
      <Line points={outline} color={colour} lineWidth={1.5} transparent opacity={opacity * 0.8} />
    </group>
  );
}
