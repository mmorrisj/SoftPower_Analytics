import { lazy, useLayoutEffect, useMemo, useRef, type ReactNode } from 'react';
import type { Line2 } from 'three-stdlib';
import { TAG, type Illus } from '../data/illustrative';
import type { Vec3 } from '../scenes/types';
import { palette, timings } from '../theme';
import { clamp01, easeInOut, progressAt } from '../timeline/easing';
import { arcPoints, arcShown, framePoints, ringPoints, sheetPoints } from './shapes';

/**
 * The scene scripts hold the story as well as the drawing, and the front page
 * and the text version need only the story. So the two parts that pull in the
 * 3D libraries load on their own, with the player.
 */
export const Pin = lazy(() => import('./Pin'));
const Line = lazy(() => import('./Line'));

/** Shared forms the scenes draw around the documents. Each takes an opacity from 0 to 1 and draws nothing at 0. */

/** How visible something is at time `t` if it fades in at `from` and, when given, out again before `to`. */
export function shown(t: number, from: number, to = Infinity): number {
  const arrive = easeInOut(progressAt(t, from, timings.appear));
  const leave = to === Infinity ? 1 : 1 - easeInOut(progressAt(t, to - timings.appear, timings.appear));
  return clamp01(Math.min(arrive, leave));
}

type Tone = 'plain' | 'muted' | 'case' | 'event' | 'entity' | 'self' | 'strong';

/** Text pinned to a point in the scene. */
export function Label({ at, opacity = 1, tone = 'plain', wideOnly = false, keepInView = false, children }: { at: Vec3; opacity?: number; tone?: Tone; wideOnly?: boolean; keepInView?: boolean; children: ReactNode }) {
  if (opacity <= 0.01) return null;
  return (
    <Pin at={at} opacity={opacity} keepInView={keepInView}>
      <div className={`label label-${tone}${wideOnly ? ' wide-only' : ''}`}>{children}</div>
    </Pin>
  );
}

/** A made-up name pinned to the scene. It always carries its tag. */
export function ExampleLabel({ at, opacity = 1, tone = 'plain', item, prefix, keepInView = false }: { at: Vec3; opacity?: number; tone?: Tone; item: Illus<{ text: string }>; prefix?: string; keepInView?: boolean }) {
  return (
    <Label at={at} opacity={opacity} tone={tone} keepInView={keepInView}>
      {prefix}
      {item.text}
      <span className="label-tag">{TAG}</span>
    </Label>
  );
}

/** Several made-up names in one block, each arriving in its own time, under a single tag. */
export function ExampleList({ at, tone = 'plain', items, opacities, inline = false }: { at: Vec3; tone?: Tone; items: readonly Illus<{ text: string }>[]; opacities: number[]; inline?: boolean }) {
  const most = Math.max(...opacities);
  return (
    <Label at={at} opacity={most} tone={tone}>
      {items.map((item, index) => (
        <span key={index} className={inline ? 'label-word' : 'label-line'} style={{ opacity: most > 0 ? opacities[index] / most : 0 }}>
          {item.text}
        </span>
      ))}
      <span className="label-tag">{TAG}</span>
    </Label>
  );
}

/**
 * The line forms below build their points once for a given shape. drei rebuilds
 * a line's geometry, and three recompiles its shader, whenever the points array
 * is a new one, so a shape must not be rebuilt just because time has moved on.
 */

/** A circle facing the camera's usual direction. */
export function Ring({ at, radius, colour = palette.event, opacity = 1, width = 1.5, dashed = false }: { at: Vec3; radius: number; colour?: string; opacity?: number; width?: number; dashed?: boolean }) {
  const points = useMemo(() => ringPoints(at, radius), [at[0], at[1], at[2], radius]);
  if (opacity <= 0.01) return null;
  return <Line points={points} color={colour} lineWidth={width} transparent opacity={opacity} dashed={dashed} dashSize={0.12} gapSize={0.08} />;
}

export function Segment({ from, to, colour = palette.edge, opacity = 1, width = 1, dashed = false }: { from: Vec3; to: Vec3; colour?: string; opacity?: number; width?: number; dashed?: boolean }) {
  const points = useMemo((): [number, number, number][] => [[from[0], from[1], from[2]], [to[0], to[1], to[2]]], [from[0], from[1], from[2], to[0], to[1], to[2]]);
  if (opacity <= 0.01) return null;
  return <Line points={points} color={colour} lineWidth={width} transparent opacity={opacity} dashed={dashed} dashSize={0.14} gapSize={0.1} />;
}

/** A curved link between two points that draws itself from one end as `progress` goes from 0 to 1. */
export function Arc({ from, to, lift = 1, colour = palette.event, progress = 1, opacity = 1, width = 2 }: { from: Vec3; to: Vec3; lift?: number; colour?: string; progress?: number; opacity?: number; width?: number }) {
  const points = useMemo(() => arcPoints(from, to, lift), [from[0], from[1], from[2], to[0], to[1], to[2], lift]);
  const line = useRef<Line2>(null);
  const segments = arcShown(progress);
  const hidden = opacity <= 0.01 || segments === 0;
  // The whole curve is always there; only the number of segments drawn changes.
  useLayoutEffect(() => {
    if (line.current) line.current.geometry.instanceCount = segments;
  });
  if (hidden) return null;
  return <Line ref={line as never} points={points} color={colour} lineWidth={width} transparent opacity={opacity} />;
}

/** The outline of an upright rectangle standing on `floor`. Used for the published height of a column. */
export function Frame({ x, floor, height, width, colour = palette.edge, opacity = 1, z = 0 }: { x: number; floor: number; height: number; width: number; colour?: string; opacity?: number; z?: number }) {
  const points = useMemo(() => framePoints(x, floor, height, width, z), [x, floor, height, width, z]);
  if (opacity <= 0.01 || height <= 0) return null;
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
  const outline = useMemo(() => sheetPoints(x, width, height), [x, width, height]);
  if (opacity <= 0.01) return null;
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

/** A bright marker: one thing on its way through a workflow. */
export function Marker({ at, colour = palette.caseDoc, opacity = 1 }: { at: Vec3; colour?: string; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <mesh position={[at[0], at[1], 0.1]}>
      <circleGeometry args={[0.16, 24]} />
      <meshBasicMaterial color={colour} transparent opacity={opacity} depthWrite={false} toneMapped={false} />
    </mesh>
  );
}

/** One stage of a workflow, as a box. Green where a language model does the work. `lit` runs from 0, not reached, to 1. */
export function StageBox({ at, name, model = false, lit, opacity = 1 }: { at: Vec3; name: string; model?: boolean; lit: number; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <Pin at={at} opacity={opacity}>
      <div className={`stage-box${model ? ' by-model' : ''}${lit > 0.5 ? ' lit' : ''}`}>{name}</div>
    </Pin>
  );
}

/** What a workflow produces, as a small page. */
export function ProductCard({ at, title, where, opacity = 1 }: { at: Vec3; title: string; where: string; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <Pin at={at} opacity={opacity} keepInView>
      <div className="product-card">
        <strong>{title}</strong>
        <span className="product-lines" aria-hidden="true" />
        <span>{where}</span>
      </div>
    </Pin>
  );
}

/** One test and its result. The bar shows the score out of 1, and `needed` marks the level it has to reach. */
export function ScoreCard({ at, title, value, score, needed, note, grow, weak = false, opacity = 1 }: { at: Vec3; title: string; value: string; score: number; needed?: number; note: string; grow: number; weak?: boolean; opacity?: number }) {
  if (opacity <= 0.01) return null;
  return (
    <Pin at={at} opacity={opacity} keepInView>
      <div className={`score-card${weak ? ' weak' : ''}`}>
        <strong>{title}</strong>
        <b>{value}</b>
        <div className="score-bar" aria-hidden="true">
          <i style={{ width: `${clamp01(score * grow) * 100}%` }} />
          {needed !== undefined && <u style={{ left: `${needed * 100}%` }} />}
        </div>
        <small>{note}</small>
      </div>
    </Pin>
  );
}

/** A published run of monthly figures as small bars, each drawn to scale within its own run. */
export function MiniBars({ at, title, values, months, verdict, grow, opacity = 1, colour = palette.document }: { at: Vec3; title: string; values: readonly number[]; months: readonly string[]; verdict: string; grow: number; opacity?: number; colour?: string }) {
  if (opacity <= 0.01) return null;
  const tallest = Math.max(...values);
  return (
    <Pin at={at} opacity={opacity} keepInView>
      <div className="mini-bars">
        <strong>{title}</strong>
        <div className="mini-plot">
          {values.map((value, k) => {
            const risen = clamp01(grow * values.length - k);
            return (
              <div key={months[k]}>
                <span style={{ opacity: risen }}>{value.toLocaleString('en-US')}</span>
                <i style={{ height: Math.max((value / tallest) * 68 * risen, 1.5), background: colour }} />
                <small>{months[k]}</small>
              </div>
            );
          })}
        </div>
        <em style={{ opacity: clamp01(grow * 4 - 3) }}>{verdict}</em>
      </div>
    </Pin>
  );
}
