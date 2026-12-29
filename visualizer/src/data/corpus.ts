import { number } from './facts';
import { bell, mulberry32 } from './rng';

/**
 * The documents drawn on screen. They are synthetic: a fixed, seeded set
 * shaped like the real corpus (the four actors in the published proportions,
 * the published self-reported rates) with one case planted in it. Nothing here
 * is a finding; the findings are in facts.ts.
 */
export type Actor = 'China' | 'Iran' | 'Russia' | 'Turkey';
export const ACTORS: readonly Actor[] = ['Iran', 'Turkey', 'China', 'Russia'];

export interface Doc {
  i: number;
  /** Kept at the salience gate. */
  salient: boolean;
  /** Part of the case the story follows. */
  caseDoc: boolean;
  actor: Actor;
  /** Published by the acting country's own media. */
  selfReported: boolean;
  /** Day within the two weeks shown, from 0. */
  day: number;
  /** Index into `events`, or -1 for a document that was not kept. */
  event: number;
  /** Fixed random values from 0 up to 1, for placing the document. */
  a: number;
  b: number;
  c: number;
  /** Fixed random values near 0, for scattering the document around a centre. */
  gx: number;
  gy: number;
  gz: number;
}

export interface Event {
  actor: Actor;
  /** Where the event's documents sit in the picture of meaning. */
  centre: readonly [number, number, number];
  days: readonly number[];
  /** Materiality, 1 to 10. */
  score: number;
}

export interface Corpus {
  docs: readonly Doc[];
  events: readonly Event[];
}

export const DAYS = 14;
export const CASE_EVENT = 0;
/** An event that sounds like the case and happens on the same day, for the deconfliction scene. */
export const LOOK_ALIKE_EVENT = 1;
/** The day the clustering scenes look at. */
export const SPLIT_DAY = 6;

const SEED = 20260829;
const CASE_DAYS = [3, 4, 5, 6, 6, 6, 6, 7, 7, 8, 9];
const CASE_CENTRE = [1.6, 0.5, 0.8] as const;
const EVENTS_PER_ACTOR: Record<Actor, number> = { Iran: 15, Turkey: 10, China: 7, Russia: 9 };
/** How far other events are kept from the case in the picture of meaning. */
const CLEAR_OF_CASE = 2.4;

function buildEvents(): Event[] {
  const random = mulberry32(SEED);
  const events: Event[] = [
    { actor: 'China', centre: CASE_CENTRE, days: [3, 4, 5, 6, 7, 8, 9], score: 7.5 },
    { actor: 'China', centre: [CASE_CENTRE[0] + 1.1, CASE_CENTRE[1] + 0.5, CASE_CENTRE[2] - 0.3], days: [5, 6, 7], score: 4 },
  ];
  for (const actor of ACTORS) {
    for (let n = 0; n < EVENTS_PER_ACTOR[actor]; n++) {
      let centre: [number, number, number];
      do {
        centre = [(random() - 0.5) * 12.5, (random() - 0.5) * 6.4, (random() - 0.5) * 5];
      } while (Math.hypot(centre[0] - CASE_CENTRE[0], centre[1] - CASE_CENTRE[1], centre[2] - CASE_CENTRE[2]) < CLEAR_OF_CASE);
      const start = Math.floor(random() * (DAYS - 1));
      const span = 1 + Math.floor(random() * random() * 6);
      const days = Array.from({ length: span }, (_, k) => start + k).filter((day) => day < DAYS);
      events.push({ actor, centre, days, score: 2 + Math.round(random() * random() * 14) / 2 });
    }
  }
  return events;
}

const EVENTS = buildEvents();
const eventsOf = (actor: Actor) => EVENTS.map((e, index) => ({ e, index })).filter(({ e, index }) => e.actor === actor && index > LOOK_ALIKE_EVENT).map(({ index }) => index);

const CASE_EVERY = 50;
const LOOK_ALIKE_EVERY = 150;
/** More are set aside than kept, as the first caption says. The exact share is not a published figure. */
const KEPT_SHARE = 0.4;

function buildDoc(i: number): Doc {
  const random = mulberry32(SEED + 7919 * (i + 1));
  const place = { a: random(), b: random(), c: random(), gx: bell(random), gy: bell(random), gz: bell(random) };
  if (i % CASE_EVERY === 5) {
    return { i, salient: true, caseDoc: true, actor: 'China', selfReported: false, day: CASE_DAYS[Math.floor(random() * CASE_DAYS.length)], event: CASE_EVENT, ...place };
  }
  if (i % LOOK_ALIKE_EVERY === 7) {
    return { i, salient: true, caseDoc: false, actor: 'China', selfReported: false, day: SPLIT_DAY, event: LOOK_ALIKE_EVENT, ...place };
  }
  // The planted documents are all China's, so the rest carry a little less of China to keep the published proportions.
  const planted = 1 / CASE_EVERY + 1 / LOOK_ALIKE_EVERY;
  const raw: Record<Actor, number> = { Iran: number('rawIran'), Turkey: number('rawTurkey'), China: number('rawChina'), Russia: number('rawRussia') };
  const total = raw.Iran + raw.Turkey + raw.China + raw.Russia;
  const plantedOfKept = planted / KEPT_SHARE;
  const weight = (actor: Actor) => (actor === 'China' ? Math.max(raw.China / total - plantedOfKept, 0) : raw[actor] / total) / (1 - plantedOfKept);
  let pick = random();
  let actor: Actor = 'Russia';
  for (const candidate of ACTORS) {
    pick -= weight(candidate);
    if (pick < 0) {
      actor = candidate;
      break;
    }
  }
  const salient = random() < (KEPT_SHARE - planted) / (1 - planted);
  const selfRate: Record<Actor, number> = {
    Iran: number('selfIran'),
    Turkey: 1 - number('corTurkey') / raw.Turkey,
    China: (1 - number('corChina') / raw.China) * (raw.China / total / Math.max(raw.China / total - plantedOfKept, 0.01)),
    Russia: 1 - number('corRussia') / raw.Russia,
  };
  const selfReported = random() < selfRate[actor];
  const own = eventsOf(actor);
  // Squaring favours the first events, so a few are large and most are small, as in real coverage.
  const event = own[Math.floor(random() * random() * own.length)];
  const days = EVENTS[event].days;
  const day = days[Math.floor(random() * days.length)];
  return { i, salient, caseDoc: false, actor, selfReported, day, event: salient ? event : -1, ...place };
}

const built = new Map<number, Corpus>();

/** The first `count` documents of the fixed set, with the events they belong to. */
export function buildCorpus(count: number): Corpus {
  let corpus = built.get(count);
  if (!corpus) {
    corpus = { docs: Array.from({ length: count }, (_, i) => buildDoc(i)), events: EVENTS };
    built.set(count, corpus);
  }
  return corpus;
}
