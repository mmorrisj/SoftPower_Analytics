import { ACTORS, CASE_EVENT, LOOK_ALIKE_EVENT, SPLIT_DAY, type Actor, type Corpus, type Doc } from '../data/corpus';
import { number, type FactId } from '../data/facts';
import { agentAsks } from '../data/illustrative';
import { KINDS, POWERS, RECIPIENTS } from '../data/tracked';
import { productLine } from '../data/products';
import type { LayoutId, Vec3 } from '../scenes/types';
import { palette } from '../theme';

/**
 * Where every document sits, and how it looks, in each arrangement. A layout
 * is a pure function of the documents, worked out once and kept.
 */
export interface DocState {
  x: number;
  y: number;
  z: number;
  r: number;
  g: number;
  b: number;
  /** A multiple of the usual document size. */
  size: number;
  /** 0 is hidden, 1 is full brightness. */
  alpha: number;
}

/** Numbers stored per document: x, y, z, r, g, b, size, alpha. */
export const FIELDS = 8;

export const LAYOUTS = [
  'tracked',
  'trackedByKind',
  'backdrop',
  'batchWaiting',
  'batchIn',
  'stream',
  'gate',
  'kept',
  'cardFocus',
  'cloud',
  'dayCloud',
  'clusters',
  'clustersSplit',
  'timeline',
  'linked',
  'scored',
  'graph',
  'actorsRaw',
  'actorsMarked',
  'actorsCorroborated',
  'actorsCase',
  'products',
  'madeSummaries',
  'madePublications',
  'madeInsight',
  'madeReport',
  'outputs',
  'outputsAsked',
  'outputsAskedAgain',
] as const satisfies readonly LayoutId[];

// Places the scenes also need, to draw their own forms around the documents.
export const GATE_X = 0;
export const FOCUS: Vec3 = [-3.4, 0.3, 4];
export const TIMELINE = { left: -6.5, perDay: 1, caseY: 0, top: 3.6 };
export const dayX = (day: number) => TIMELINE.left + day * TIMELINE.perDay;
/** The scored view leaves a gutter on the left for the names of the bands. */
export const SCORED = { left: -4.9, right: 6.7 };
export const SCORE = { bottom: -3.2, top: 3.4 };
export const scoreY = (score: number) => SCORE.bottom + ((score - 1) / 9) * (SCORE.top - SCORE.bottom);
/** Where the look-alike cluster sits relative to the case: first beside it, then clear of it. */
export const LOOK_ALIKE_OFFSET = { merged: [0.8, 0.15, 0] as Vec3, split: [1.5, -2.5, 0] as Vec3 };
const caseRanks = new WeakMap<Corpus, Map<number, number>>();
/** A case document's place in the order of case documents. */
function caseRank(corpus: Corpus, d: Doc): number {
  let rank = caseRanks.get(corpus);
  if (!rank) {
    rank = new Map(corpus.docs.filter((doc) => doc.caseDoc).map((doc, order) => [doc.i, order]));
    caseRanks.set(corpus, rank);
  }
  return rank.get(d.i) ?? 0;
}

export const ENTITY_NODES: readonly Vec3[] = [
  [-2.6, 1.5, 0],
  [2.6, 1.5, 0],
  [2.6, -1.7, 0],
  [-2.6, -1.7, 0],
];
/**
 * What the pipeline has built, as the data sources the last scene draws on,
 * each with the agent tool that reads it (agent/README.md).
 */
export const SOURCES = [
  { name: 'verified reports', tool: 'search_insight_reports' },
  { name: 'provenance', tool: 'provenance_stats' },
  { name: 'initiatives', tool: 'initiative_ledger' },
  { name: 'events', tool: 'event_timeline' },
  { name: 'entities', tool: 'entity_graph' },
  { name: 'documents', tool: 'document_search' },
] as const;
export const SOURCE_RADIUS = 0.95;
export const SOURCE_NODES: readonly Vec3[] = SOURCES.map((_, index) => [-6.5 + index * 2.6, 0, 0]);
/** The same sources, lower down, where the product workflows are drawn above them. */
export const SUPPLY_NODES: readonly Vec3[] = SOURCE_NODES.map(([x]) => [x, -3.6, 0]);
const MADE: Partial<Record<LayoutId, readonly number[]>> = {
  products: SOURCE_NODES.map((_, index) => index),
  madeSummaries: productLine('summaries').sources,
  madePublications: productLine('publications').sources,
  madeInsight: productLine('insight').sources,
  madeReport: productLine('report').sources,
};
/** A source the agent did not call for the question in hand is dimmed to this. */
const UNCALLED = 0.1;
export const COLUMN = { floor: -3.3, tallest: 6.4, across: 8, deep: 2, cell: 0.2, xs: [-5.4, -1.8, 1.8, 5.4] };
/** Left to right, by raw volume and then by corroborated volume, as published. */
export const RAW_ORDER: readonly Actor[] = ['Iran', 'Turkey', 'China', 'Russia'];
export const CORROBORATED_ORDER: readonly Actor[] = ['Turkey', 'China', 'Russia', 'Iran'];
/** The published figure each column is drawn to. */
export const RAW_FIGURE: Record<Actor, FactId> = { Iran: 'rawIran', Turkey: 'rawTurkey', China: 'rawChina', Russia: 'rawRussia' };
export const CORROBORATED_FIGURE: Record<Actor, FactId> = { Iran: 'corIran', Turkey: 'corTurkey', China: 'corChina', Russia: 'corRussia' };
/** Scene units of column height for one published document. */
export const UNITS_PER_DOCUMENT = COLUMN.tallest / number('rawIran');

type Rgb = readonly [number, number, number];
const rgb = (hex: string): Rgb => {
  const n = parseInt(hex.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};
const DOCUMENT = rgb(palette.document);
const CASE = rgb(palette.caseDoc);
const QUIET = rgb(palette.quiet);
const SELF = rgb(palette.selfReported);
const EVENT = rgb(palette.event);

const TAU = Math.PI * 2;
const HIDDEN: DocState = { x: 0, y: -4.5, z: 0, r: 0, g: 0, b: 0, size: 0, alpha: 0 };

interface Ranks {
  /** Position of each document in its actor's raw column. */
  raw: Int32Array;
  /** Position among its actor's third-party documents. */
  thirdParty: Int32Array;
  /** Position among its actor's self-reported documents. */
  self: Int32Array;
  perActor: Record<Actor, number>;
  thirdPerActor: Record<Actor, number>;
  /** Height of the vertical lane each event has on the timeline. */
  lane: number[];
  /** Left-to-right place of each event in the scored view. */
  scoredX: number[];
  focus: number;
}

function rank(corpus: Corpus): Ranks {
  const n = corpus.docs.length;
  const raw = new Int32Array(n);
  const thirdParty = new Int32Array(n);
  const self = new Int32Array(n);
  const count = { Iran: 0, Turkey: 0, China: 0, Russia: 0 };
  const countThird = { ...count };
  const countSelf = { ...count };
  // The case goes in last, so it sits at the top of China's column where it can be seen.
  const ordered = [...corpus.docs].sort((p, q) => Number(p.caseDoc) - Number(q.caseDoc) || p.i - q.i);
  for (const d of ordered) {
    if (!d.salient) continue;
    raw[d.i] = count[d.actor]++;
    if (d.selfReported) self[d.i] = countSelf[d.actor]++;
    else thirdParty[d.i] = countThird[d.actor]++;
  }
  // Lanes: the case in the middle, the others spread above and below it.
  const others = corpus.events.map((_, index) => index).filter((index) => index !== CASE_EVENT);
  const lane: number[] = [];
  lane[CASE_EVENT] = TIMELINE.caseY;
  others.forEach((index, k) => {
    const side = k % 2 === 0 ? 1 : -1;
    const step = Math.floor(k / 2) + 1;
    lane[index] = side * (0.75 + (step / Math.ceil(others.length / 2)) * (TIMELINE.top - 0.75));
  });
  const byScore = corpus.events.map((_, index) => index).sort((p, q) => corpus.events[p].score - corpus.events[q].score || p - q);
  const scoredX: number[] = [];
  byScore.forEach((index, k) => {
    scoredX[index] = SCORED.left + (k / (byScore.length - 1)) * (SCORED.right - SCORED.left);
  });
  const focus = corpus.docs.find((d) => d.caseDoc && d.day === SPLIT_DAY)?.i ?? corpus.docs.find((d) => d.caseDoc)?.i ?? 0;
  return { raw, thirdParty, self, perActor: count, thirdPerActor: countThird, lane, scoredX, focus };
}

const ranks = new WeakMap<Corpus, Ranks>();
const ranksOf = (corpus: Corpus): Ranks => {
  let found = ranks.get(corpus);
  if (!found) ranks.set(corpus, (found = rank(corpus)));
  return found;
};

const state = (x: number, y: number, z: number, colour: Rgb, alpha: number, size = 1): DocState => ({ x, y, z, r: colour[0], g: colour[1], b: colour[2], size, alpha });
/** The usual look: the case bright and a little larger, everything else as given. */
const drawn = (d: Doc, x: number, y: number, z: number, alpha: number, colour: Rgb = DOCUMENT): DocState =>
  d.caseDoc ? state(x, y, z, CASE, Math.max(alpha, 0.95), 1.45) : state(x, y, z, colour, alpha);

function inCloud(d: Doc, corpus: Corpus): Vec3 {
  const c = corpus.events[d.event].centre;
  return [c[0] + d.gx * 0.75, c[1] + d.gy * 0.6, c[2] + d.gz * 0.75];
}

function inCluster(d: Doc, corpus: Corpus, offset: Vec3): Vec3 {
  const base = d.event === LOOK_ALIKE_EVENT ? corpus.events[CASE_EVENT].centre : corpus.events[d.event].centre;
  const shift = d.event === LOOK_ALIKE_EVENT ? offset : ([0, 0, 0] as const);
  return [base[0] + shift[0] + d.gx * 0.2, base[1] + shift[1] + d.gy * 0.2, base[2] + shift[2] + d.gz * 0.2];
}

/** The centre of the case's cluster, and of the look-alike's, in the clustering scenes. */
export function clusterCentres(corpus: Corpus): { caseCentre: Vec3; merged: Vec3; split: Vec3 } {
  const c = corpus.events[CASE_EVENT].centre;
  const add = (o: Vec3): Vec3 => [c[0] + o[0], c[1] + o[1], c[2] + o[2]];
  return { caseCentre: c, merged: add(LOOK_ALIKE_OFFSET.merged), split: add(LOOK_ALIKE_OFFSET.split) };
}

/**
 * How far apart rows sit, so that this many dots fill a column exactly to the
 * height of its published figure. The sample is random, so its own share of
 * each actor is only close to the published one.
 */
const rowHeight = (dots: number, documents: number): number => columnHeight(documents) / Math.max(Math.ceil(dots / (COLUMN.across * COLUMN.deep)), 1);

function inColumn(position: number, x: number, perLayer: number): Vec3 {
  const cell = position % (COLUMN.across * COLUMN.deep);
  const layer = Math.floor(position / (COLUMN.across * COLUMN.deep));
  return [x + ((cell % COLUMN.across) - (COLUMN.across - 1) / 2) * COLUMN.cell, COLUMN.floor + (layer + 0.5) * perLayer, (Math.floor(cell / COLUMN.across) - (COLUMN.deep - 1) / 2) * COLUMN.cell];
}

const powerOf = (actor: Actor): Vec3 => POWERS.find((power) => power.actor === actor)!.at;
const stateAt = (name: string): Vec3 => RECIPIENTS.find((recipient) => recipient.name === name)!.at;
/** Where a document's story is headed. Made up, as the sample is, except that the visit runs from China to Jordan. */
function headedFor(d: Doc): Vec3 {
  if (d.caseDoc) return stateAt('Jordan');
  const others = RECIPIENTS.filter((recipient) => recipient.name !== d.actor);
  return others[d.i % others.length].at;
}
const between = (from: Vec3, to: Vec3, p: number): Vec3 => [from[0] + (to[0] - from[0]) * p, from[1] + (to[1] - from[1]) * p, 0];
/** Every tenth kept document plays the new batch in the last scene, with the case among the ones already in. */
const isNew = (d: Doc): boolean => !d.caseDoc && d.i % 10 === 3;
export const CORPUS_AT: Vec3 = [-3.6, 0.6, 0];
export const BATCH_AT: Vec3 = [5.4, 0.6, 0];

function place(id: LayoutId, d: Doc, corpus: Corpus, r: Ranks): DocState {
  if (id === 'stream') {
    const x = -8 + 16 * d.a;
    return drawn(d, x, Math.sin(x * 0.55 + d.c * 0.8) * 1.1 + (d.b - 0.5) * 3, (d.c - 0.5) * 4, 0.5);
  }
  if (id === 'gate') {
    if (d.salient) return drawn(d, GATE_X + 1.2 + d.a * 5.8, (d.b - 0.5) * 5, (d.c - 0.5) * 3, 0.6);
    return state(GATE_X - 1.2 - d.a * 5.5, -2.9 + d.b * 0.8, (d.c - 0.5) * 3, QUIET, 0.4, 0.8);
  }
  if (!d.salient) return HIDDEN;
  const laneJitter = { x: d.gx * 0.13, y: d.gy * 0.08 };
  switch (id) {
    case 'kept': {
      const radius = 3.3 * Math.sqrt(d.a);
      return drawn(d, radius * Math.cos(TAU * d.b) * 1.6, radius * Math.sin(TAU * d.b) * 0.95, (d.c - 0.5) * 2.4, 0.6);
    }
    case 'tracked': {
      const [x, y] = between(powerOf(d.actor), headedFor(d), 0.1 + d.a * 0.78);
      return drawn(d, x, y + d.gy * 0.04, d.gz * 0.1, 0.5);
    }
    case 'trackedByKind': {
      const kind = KINDS[d.caseDoc ? 2 : Math.floor(d.c * KINDS.length)].at;
      const [x, y] = d.a < 0.5 ? between(powerOf(d.actor), kind, 0.15 + d.a * 1.3) : between(kind, headedFor(d), 0.2 + (d.a - 0.5) * 1.3);
      return drawn(d, x, y + d.gy * 0.04, d.gz * 0.1, 0.5);
    }
    case 'backdrop':
      return state((d.a - 0.5) * 17, (d.b - 0.5) * 9.5, -7 - d.c * 3, d.caseDoc ? CASE : DOCUMENT, 0.1);
    case 'batchWaiting':
    case 'batchIn': {
      const waiting = id === 'batchWaiting' && isNew(d);
      const [cx, cy] = waiting ? BATCH_AT : CORPUS_AT;
      const radius = (waiting ? 0.9 : 2.6) * Math.sqrt(d.a);
      return drawn(d, cx + Math.cos(TAU * d.b) * radius, cy + Math.sin(TAU * d.b) * radius, (d.c - 0.5) * 0.6, isNew(d) ? 0.9 : 0.5, isNew(d) ? EVENT : DOCUMENT);
    }
    case 'cardFocus': {
      if (d.i === r.focus) return state(FOCUS[0], FOCUS[1], FOCUS[2], CASE, 1, 3.2);
      return drawn(d, (d.a - 0.5) * 17, (d.b - 0.5) * 9.5, -6 - d.c * 3, 0.22);
    }
    case 'cloud': {
      const [x, y, z] = inCloud(d, corpus);
      return drawn(d, x, y, z, 0.6);
    }
    case 'dayCloud': {
      const [x, y, z] = inCloud(d, corpus);
      return d.day === SPLIT_DAY ? drawn(d, x, y, z, 0.9) : state(x, y, z, d.caseDoc ? CASE : DOCUMENT, d.caseDoc ? 0.55 : 0.07, 0.8);
    }
    case 'clusters':
    case 'clustersSplit': {
      if (d.day !== SPLIT_DAY) {
        const [x, y, z] = inCloud(d, corpus);
        return state(x, y, z, d.caseDoc ? CASE : DOCUMENT, d.caseDoc ? 0.55 : 0.05, 0.8);
      }
      const [x, y, z] = inCluster(d, corpus, id === 'clusters' ? LOOK_ALIKE_OFFSET.merged : LOOK_ALIKE_OFFSET.split);
      return drawn(d, x, y, z, 0.9);
    }
    case 'timeline':
      return drawn(d, dayX(d.day) + laneJitter.x, r.lane[d.event] + laneJitter.y, d.gz * 0.12, 0.6);
    case 'linked':
      return drawn(d, dayX(d.day) + laneJitter.x, r.lane[d.event] + laneJitter.y, d.gz * 0.12, 0.2);
    case 'scored': {
      const score = corpus.events[d.event].score;
      return drawn(d, r.scoredX[d.event] + d.gx * 0.11, scoreY(score) + d.gy * 0.14, d.gz * 0.14, 0.35 + score * 0.05, score >= 7 ? EVENT : DOCUMENT);
    }
    case 'graph': {
      if (!d.caseDoc) return state((d.a - 0.5) * 17, (d.b - 0.5) * 9.5, -7 - d.c * 3, DOCUMENT, 0.1);
      // Dealt out in turn, so every entity gets its share of the case.
      const node = ENTITY_NODES[caseRank(corpus, d) % ENTITY_NODES.length];
      const radius = 0.35 + d.a * 0.35;
      return drawn(d, node[0] + Math.cos(TAU * d.b) * radius, node[1] + Math.sin(TAU * d.b) * radius, node[2] + (d.c - 0.5) * 0.5, 1);
    }
    case 'actorsRaw':
    case 'actorsMarked': {
      const perLayer = rowHeight(r.perActor[d.actor], number(RAW_FIGURE[d.actor]));
      const [x, y, z] = inColumn(r.raw[d.i], COLUMN.xs[RAW_ORDER.indexOf(d.actor)], perLayer);
      // The case is not picked out here: its yellow would be taken for the orange of self-reported coverage.
      return state(x, y, z, id === 'actorsMarked' && d.selfReported ? SELF : DOCUMENT, 0.7);
    }
    case 'actorsCorroborated':
    case 'actorsCase': {
      const perLayer = rowHeight(r.thirdPerActor[d.actor], number(CORROBORATED_FIGURE[d.actor]));
      const x = COLUMN.xs[CORROBORATED_ORDER.indexOf(d.actor)];
      if (d.selfReported) return state(x + (d.a - 0.5) * 2.6, COLUMN.floor - 0.35 - d.b * 0.5, (d.c - 0.5) * 1.2, SELF, 0.22, 0.8);
      const [cx, cy, cz] = inColumn(r.thirdParty[d.i], x, perLayer);
      return id === 'actorsCase' ? drawn(d, cx, cy, cz, d.actor === 'China' ? 0.7 : 0.3) : state(cx, cy, cz, DOCUMENT, 0.7);
    }
    case 'products':
    case 'madeSummaries':
    case 'madePublications':
    case 'madeInsight':
    case 'madeReport': {
      const first = agentAsks[0].sources;
      const source = d.caseDoc ? first[caseRank(corpus, d) % first.length] : d.i % SUPPLY_NODES.length;
      const node = SUPPLY_NODES[source];
      const radius = (0.18 + 0.7 * Math.sqrt(d.a)) * SOURCE_RADIUS;
      return drawn(d, node[0] + Math.cos(TAU * d.b) * radius, node[1] + Math.sin(TAU * d.b) * radius, (d.c - 0.5) * 0.6, MADE[id]!.includes(source) ? 0.6 : UNCALLED);
    }
    case 'outputs':
    case 'outputsAsked':
    case 'outputsAskedAgain': {
      // The case sits in the sources the first question calls, because that question is about the case.
      const first = agentAsks[0].sources;
      const source = d.caseDoc ? first[caseRank(corpus, d) % first.length] : d.i % SOURCE_NODES.length;
      const node = SOURCE_NODES[source];
      const radius = (0.18 + 0.7 * Math.sqrt(d.a)) * SOURCE_RADIUS;
      const called = id === 'outputs' || agentAsks[id === 'outputsAsked' ? 0 : 1].sources.some((index) => index === source);
      const x = node[0] + Math.cos(TAU * d.b) * radius;
      const y = node[1] + Math.sin(TAU * d.b) * radius;
      const z = (d.c - 0.5) * 0.6;
      // A source that is not called goes dark whole, the case in it included.
      return called ? drawn(d, x, y, z, 0.6) : state(x, y, z, d.caseDoc ? CASE : DOCUMENT, UNCALLED);
    }
    default:
      return HIDDEN;
  }
}

const kept = new WeakMap<Corpus, Map<LayoutId, Float32Array>>();

/** Every document's state in a layout, eight numbers each. */
export function layoutOf(id: LayoutId, corpus: Corpus): Float32Array {
  let perCorpus = kept.get(corpus);
  if (!perCorpus) kept.set(corpus, (perCorpus = new Map()));
  let values = perCorpus.get(id);
  if (!values) {
    const r = ranksOf(corpus);
    values = new Float32Array(corpus.docs.length * FIELDS);
    corpus.docs.forEach((d, i) => {
      const s = place(id, d, corpus, r);
      values!.set([s.x, s.y, s.z, s.r, s.g, s.b, s.size, s.alpha], i * FIELDS);
    });
    perCorpus.set(id, values);
  }
  return values;
}

/** One document's state, read out of a layout. */
export function stateOf(values: Float32Array, i: number): DocState {
  const o = i * FIELDS;
  return { x: values[o], y: values[o + 1], z: values[o + 2], r: values[o + 3], g: values[o + 4], b: values[o + 5], size: values[o + 6], alpha: values[o + 7] };
}

/** How tall a column of this many published documents is drawn. */
export const columnHeight = (documents: number) => documents * UNITS_PER_DOCUMENT;
export const columnX = (actor: Actor, order: readonly Actor[]) => COLUMN.xs[order.indexOf(actor)];
export { ACTORS };

/** Where each event sits on the timeline and in the scored view, for the forms scenes draw around them. */
export function eventPlaces(corpus: Corpus): { lane: readonly number[]; scoredX: readonly number[] } {
  const { lane, scoredX } = ranksOf(corpus);
  return { lane, scoredX };
}
