import type { ComponentType } from 'react';
import type { Illus, Example } from '../data/illustrative';

export type Vec3 = readonly [number, number, number];

export interface CameraPose {
  position: Vec3;
  target: Vec3;
}

/** Every arrangement the field of documents can settle into. See field/layouts.ts. */
export type LayoutId =
  | 'tracked'
  | 'trackedByKind'
  | 'backdrop'
  | 'batchWaiting'
  | 'batchIn'
  | 'stream'
  | 'gate'
  | 'kept'
  | 'cardFocus'
  | 'cloud'
  | 'dayCloud'
  | 'clusters'
  | 'clustersSplit'
  | 'timeline'
  | 'linked'
  | 'scored'
  | 'graph'
  | 'actorsRaw'
  | 'actorsMarked'
  | 'actorsCorroborated'
  | 'actorsCase'
  | 'products'
  | 'madeSummaries'
  | 'madePublications'
  | 'madeInsight'
  | 'madeReport'
  | 'outputs'
  | 'outputsAsked'
  | 'outputsAskedAgain';

/** The technical layer: what runs at this step, and where the facts come from. */
export interface Panel {
  title: string;
  /** Names and values, such as a script and what it writes. */
  rows?: readonly (readonly [string, string])[];
  /** A short piece of code or schema from the repository. */
  code?: string;
  /** How to read the picture, where a drawing choice matters. */
  note?: string;
  /** A made-up example, always shown with its tag. */
  example?: Illus<Example>;
  /** Repository path the facts in this panel come from. */
  source?: string;
  /** The heading in that document the panel draws on, as GitHub writes it in an address. Checked by scenes.test.ts. */
  anchor?: string;
  /** A second document, where the panel also draws on one. */
  alsoSource?: string;
  alsoAnchor?: string;
}

export interface Step {
  id: string;
  /** When this step begins, in seconds. */
  at: number;
  /** The substance layer: one or two plain sentences. */
  caption: string;
  /** Set when the caption narrates detail from the made-up examples. It is then shown with the tag. */
  illustrative?: true;
  camera: CameraPose;
  panel: Panel;
  /** The arrangement the documents have settled into by the end of this step. */
  layout: LayoutId;
  /** Points that must be in sight when the step has settled. Checked by scenes.test.ts. */
  subjects?: readonly Vec3[];
}

export interface SceneScript {
  id: string;
  /** 1 to 10. */
  number: number;
  title: string;
  /** What the scene shows, in one sentence. */
  principle: string;
  duration: number;
  steps: readonly Step[];
  /** Everything the scene draws besides the documents, at time `t`. It must depend on `t` and nothing else that changes. */
  Extras: ComponentType<{ t: number }>;
}

/** The parts of a scene the timeline needs. */
export type Timed = Pick<SceneScript, 'duration' | 'steps'>;
