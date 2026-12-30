import { clusterExample, clusterNames } from '../data/illustrative';
import { ExampleLabel, ExampleList, Label, Ring, Segment, shown } from '../scene/parts';
import { palette } from '../theme';
import { closeOnCase, lookAlikeLine, lookAlikeSpot, MERGED, nameSpots, otherClusters } from './s04-cluster';
import { centres, PAPER, RUNBOOK, view } from './shared';
import type { SceneScript, Vec3 } from './types';

const c = centres.caseCentre;
const s = centres.split;
const SPLIT_AT = 10;
const NAMED_AT = 21;
const middle: Vec3 = [(c[0] + s[0]) / 2, (c[1] + s[1]) / 2, c[2]];
const both = view([middle[0], middle[1] + 0.4, c[2] + 12.5], [middle[0], middle[1] + 0.4, c[2]]);
const splitSpot: Vec3 = [s[0], s[1] - 0.95, c[2]];

function Extras({ t }: { t: number }) {
  const apart = shown(t, SPLIT_AT + 2.4);
  const before = shown(t, 0, SPLIT_AT + 0.8);
  return (
    <>
      {otherClusters.map((at, index) => (
        <Ring key={index} at={at} radius={0.55} opacity={0.5} />
      ))}
      <Ring at={MERGED.at} radius={MERGED.radius} opacity={before} width={2} />
      <Ring at={c} radius={0.62} colour={palette.caseDoc} opacity={apart} width={2} />
      <Ring at={s} radius={0.5} opacity={apart} width={2} />
      <ExampleList at={nameSpots[1]} tone="case" items={clusterNames.same} opacities={clusterNames.same.map(() => shown(t, 0, NAMED_AT + 0.8))} />
      <Segment from={lookAlikeLine.from} to={lookAlikeLine.to} opacity={before * 0.8} />
      <ExampleLabel at={lookAlikeSpot} opacity={before} item={clusterNames.lookAlike} />
      <ExampleLabel at={splitSpot} opacity={apart} item={clusterNames.lookAlike} />
      <Label at={[MERGED.at[0] + 2.6, MERGED.at[1] + 0.1, c[2]]} opacity={shown(t, 2, SPLIT_AT)} tone="strong" keepInView>
        same event, or two?
      </Label>
      <ExampleLabel at={[c[0] + 0.1, c[1] + 1.55, c[2]]} opacity={shown(t, NAMED_AT + 0.8)} tone="case" item={clusterNames.canonical} prefix="one event: " />
    </>
  );
}

export const deconflict: SceneScript = {
  id: 'deconflict',
  number: 5,
  title: 'A model checks every cluster',
  principle: 'A language model decides whether each cluster is one event or several that only sound alike.',
  duration: 32,
  Extras,
  steps: [
    {
      id: 'ask',
      at: 0,
      caption: 'A language model is shown the names in each cluster and asked: is this one event, or should the cluster be split?',
      camera: closeOnCase,
      layout: 'clusters',
      subjects: [nameSpots[0], lookAlikeSpot],
      panel: {
        title: 'LLM deconfliction',
        rows: [
          ['script', 'services/pipeline/events/llm_deconflict_clusters.py'],
          ['asks', 'Are these the same event at different stages? Should this cluster be split?'],
          ['runs as', 'cluster_deconflict jobs on the OpenAI Batch API'],
        ],
        example: clusterExample,
        source: PAPER,
        anchor: 'step-4-llm-cluster-deconfliction-stage-1b',
      },
    },
    {
      id: 'split',
      at: SPLIT_AT,
      caption: 'It splits them. The trade forum in Amman is its own event. The other three names are one visit.',
      illustrative: true,
      camera: both,
      layout: 'clustersSplit',
      subjects: [nameSpots[0], splitSpot],
      panel: {
        title: 'The split',
        rows: [
          ['result', 'two events where clustering saw one'],
          ['single-name clusters', 'skipped here by design; backfill_single_name_clusters.py creates their events'],
          ['check afterwards', 'every cluster in the window marked llm_deconflicted'],
        ],
        source: RUNBOOK,
        anchor: '4-events-stage-1-daily',
      },
    },
    {
      id: 'canonical',
      at: NAMED_AT,
      caption: 'The visit gets one canonical name, and a record linking it to every source article from that day. Nothing is summarised away.',
      camera: both,
      layout: 'clustersSplit',
      subjects: [nameSpots[0], splitSpot],
      panel: {
        title: 'What is written',
        rows: [
          ['canonical_events', 'one row per distinct event per day, with its own embedding'],
          ['daily_event_mentions', 'the event, the date, and the articles behind it'],
        ],
        code: 'daily_event_mentions\n  canonical_event_id\n  mention_date\n  article_count\n  doc_ids[]   -- back to documents',
        source: PAPER,
        anchor: 'step-4-llm-cluster-deconfliction-stage-1b',
      },
    },
  ],
};
