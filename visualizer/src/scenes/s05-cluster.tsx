import { say } from '../data/facts';
import { clusterNames } from '../data/illustrative';
import { ExampleLabel, ExampleList, Label, Ring, Segment, shown } from '../scene/parts';
import { centres, corpus, front, PAPER, SPLIT_DAY, view } from './shared';
import type { SceneScript, Vec3 } from './types';

const c = centres.caseCentre;
const m = centres.merged;
/** The one cluster DBSCAN draws around the case and its look-alike. */
export const MERGED: { at: Vec3; radius: number } = { at: [(c[0] + m[0]) / 2, (c[1] + m[1]) / 2, c[2]], radius: 0.95 };
const MIN_TO_RING = 4;
/** Other events with enough articles that day to be worth a ring. */
export const otherClusters: Vec3[] = corpus.events
  .map((event, index) => ({ event, count: corpus.docs.filter((d) => d.salient && d.event === index && d.day === SPLIT_DAY).length, index }))
  .filter(({ count, index }) => count >= MIN_TO_RING && index > 1)
  .map(({ event }) => event.centre);

export const closeOnCase = view([MERGED.at[0], MERGED.at[1] + 0.5, c[2] + 9.5], [MERGED.at[0], MERGED.at[1] + 0.5, c[2]]);
/** The three names of the visit, stacked above its cluster, clear of the clusters beside it. */
export const nameSpots: Vec3[] = [
  [c[0] - 0.25, c[1] + 2.35, c[2]],
  [c[0] - 0.25, c[1] + 1.85, c[2]],
  [c[0] - 0.25, c[1] + 1.35, c[2]],
];
/** Below the ring and clear of the cluster to its right, with a line up to the dots it names. */
export const lookAlikeSpot: Vec3 = [MERGED.at[0] - 0.2, MERGED.at[1] - 2.1, c[2]];
export const lookAlikeLine = { from: [lookAlikeSpot[0] + 0.2, lookAlikeSpot[1] + 0.28, c[2]] as Vec3, to: [m[0], m[1] - 0.3, c[2]] as Vec3 };

function Extras({ t }: { t: number }) {
  const rings = shown(t, 12.5);
  const names = shown(t, 21.5);
  return (
    <>
      <Label at={[0, 4.6, 0]} opacity={shown(t, 1.5, 10)} tone="muted">
        one day of articles; the rest are dimmed
      </Label>
      {otherClusters.map((at, index) => (
        <Ring key={index} at={at} radius={0.55} opacity={rings * 0.6} />
      ))}
      <Ring at={MERGED.at} radius={MERGED.radius} opacity={rings} width={2} />
      <Label at={[MERGED.at[0], MERGED.at[1] - MERGED.radius - 0.4, c[2]]} opacity={shown(t, 13, 21)} tone="event">
        one cluster
      </Label>
      <ExampleList at={nameSpots[1]} tone="case" items={clusterNames.same} opacities={clusterNames.same.map((_, index) => shown(t, 21.5 + index * 0.5))} />
      <Segment from={lookAlikeLine.from} to={lookAlikeLine.to} opacity={names * 0.8} />
      <ExampleLabel at={lookAlikeSpot} opacity={names} item={clusterNames.lookAlike} />
    </>
  );
}

export const cluster: SceneScript = {
  id: 'cluster',
  number: 5,
  title: 'Daily clustering',
  principle: 'Many articles about one thing on one day are one event, not many.',
  duration: 32,
  Extras,
  steps: [
    {
      id: 'day',
      at: 0,
      caption: "Now look at a single day. Many of that day's articles describe the same thing in different words.",
      camera: front(20),
      layout: 'dayCloud',
      subjects: [
        [-6.8, 0, 0],
        [6.8, 0, 0],
      ],
      panel: {
        title: 'One country, one day',
        rows: [
          ['script', 'services/pipeline/events/batch_cluster_events.py'],
          ['scope', 'each (country, date) pair on its own'],
          ['input', 'the event name of each article, embedded'],
        ],
        source: PAPER,
        anchor: 'step-3-daily-event-clustering-stage-1a',
      },
    },
    {
      id: 'clusters',
      at: 10,
      caption: 'A clustering step pulls together articles whose event names are close in meaning. Each tight group is a candidate event.',
      camera: front(19),
      layout: 'clusters',
      subjects: [
        [-6.6, 0, 0],
        [6.6, 0, 0],
      ],
      panel: {
        title: 'Clustering',
        rows: [
          ['method', 'DBSCAN'],
          ['eps', `${say('eps')} (cosine distance)`],
          ['min_samples', 'one, so a lone article is still a cluster'],
          ['writes', 'event_clusters'],
        ],
        note: 'By design this step never links one day to another. That comes two scenes on.',
        source: PAPER,
        anchor: 'step-3-daily-event-clustering-stage-1a',
      },
    },
    {
      id: 'close',
      at: 21,
      caption: 'Around the visit it has drawn one group. Look closely: three of these names are the visit, and one is something else.',
      illustrative: true,
      camera: closeOnCase,
      layout: 'clusters',
      subjects: [nameSpots[0], lookAlikeSpot],
      panel: {
        title: 'Where clustering falls short',
        rows: [
          ['why', 'names that sound alike sit close together in meaning'],
          ['cost of missing it', 'two real events counted as one'],
          ['what catches it', 'the next step, where a language model checks every cluster'],
        ],
        source: PAPER,
        anchor: 'step-4-llm-cluster-deconfliction-stage-1b',
      },
    },
  ],
};
