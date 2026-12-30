import { say } from '../data/facts';
import { score, scoreShort } from '../data/illustrative';
import { SCORED, scoreY } from '../field/layouts';
import { ExampleLabel, Label, Ring, Segment, shown } from '../scene/parts';
import { palette } from '../theme';
import { CASE_EVENT, caseEvent, CHINA, front, PAPER, places } from './shared';
import type { SceneScript, Vec3 } from './types';

const at: Vec3 = [places.scoredX[CASE_EVENT], scoreY(caseEvent.score), 0];
/** The score bands, by the score each one starts at. */
const BANDS = [
  { from: 1, name: 'routine' },
  { from: 3, name: 'notable' },
  { from: 5, name: 'significant' },
  { from: 7, name: 'major' },
  { from: 9, name: 'strategic' },
];
const CASE_AT = 20;
const LEFT = -7.2;
const RIGHT = SCORED.right + 0.5;

function Extras({ t }: { t: number }) {
  const scale = shown(t, 2.5);
  return (
    <>
      {BANDS.map((band) => (
        <group key={band.name}>
          <Segment from={[LEFT, scoreY(band.from) - 0.3, 0]} to={[RIGHT, scoreY(band.from) - 0.3, 0]} opacity={scale * 0.28} dashed />
          <Label at={[LEFT + 0.9, scoreY(band.from + 1) - 0.3, 0]} opacity={scale} tone="muted">
            {band.name}
          </Label>
        </group>
      ))}
      <Label at={[0, scoreY(10) + 0.55, 0]} opacity={scale} tone="muted" wideOnly>
        higher = more material; each cluster of dots is one event
      </Label>
      <Ring at={at} radius={0.5} colour={palette.caseDoc} opacity={shown(t, 12)} width={2} />
      <Label at={[at[0], at[1] + 0.85, 0]} opacity={shown(t, 12, CASE_AT + 0.8)} tone="case">
        the visit
      </Label>
      <ExampleLabel at={[at[0] - 0.3, at[1] + 1.0, 0]} opacity={shown(t, CASE_AT + 0.8)} tone="case" item={scoreShort} prefix="the visit: " keepInView />
    </>
  );
}

const bandRow = (scores: string, name: string, dollars: string) => [scores, `${name} · ${dollars}`] as const;

export const materiality: SceneScript = {
  id: 'materiality',
  number: 7,
  title: 'Materiality',
  principle: 'Not every event matters equally. Each gets a score, and a written reason for it.',
  duration: 31,
  Extras,
  steps: [
    {
      id: 'scale',
      at: 0,
      caption: 'Not every event matters equally. Each master event is scored for how material it is, from routine to strategic.',
      camera: front(20, 0, 0.2),
      layout: 'scored',
      subjects: [
        [LEFT + 0.4, 0, 0],
        [RIGHT - 0.4, 0, 0],
        [0, scoreY(10), 0],
      ],
      panel: {
        title: 'The materiality scale',
        rows: [
          bandRow('1-2', 'Routine diplomatic activity', say('band1')),
          bandRow('3-4', 'Notable but limited impact', say('band2')),
          bandRow('5-6', 'Significant regional event', say('band3')),
          bandRow('7-8', 'Major bilateral development', say('band4')),
          bandRow('9-10', 'Strategic or transformative event', say('band5')),
        ],
        source: PAPER,
        anchor: 'step-8-materiality-scoring-stage-3',
      },
    },
    {
      id: 'judgment',
      at: 10,
      caption: "The score is a model's judgment, not a measurement. So it is stored with a written reason an analyst can read and challenge.",
      camera: front(20, 0, 0.2),
      layout: 'scored',
      subjects: [at, [LEFT + 0.4, 0, 0]],
      panel: {
        title: 'How it is stored',
        rows: [
          ['field', `canonical_events.material_score (${say('scoreScale')})`],
          ['with it', 'the written justification'],
          ['in practice', `scores spread across the scale, mean near ${say('scoreMean')}`],
          ['script', 'services/pipeline/events/score_canonical_event_materiality.py'],
        ],
        source: PAPER,
        anchor: 'step-8-materiality-scoring-stage-3',
      },
    },
    {
      id: 'case',
      at: CASE_AT,
      caption: 'A head-of-state visit that produced signed agreements scores high. The reason is stored beside the number.',
      illustrative: true,
      // Close enough to pick the visit out, and no closer: the names of the bands must stay in sight.
      camera: front(19, 0, 0.2),
      layout: 'scored',
      subjects: [at, ...BANDS.map((band): Vec3 => [LEFT + 0.4, scoreY(band.from + 1) - 0.3, 0])],
      panel: {
        title: 'What the reports say about this visit',
        rows: [
          ['agreements', `${say('agreements')} reported bilateral agreements`],
          ['the same month', `SDIC Group takes a ${say('potashStake')} stake in Arab Potash Company`],
        ],
        example: score,
        source: CHINA,
        anchor: '6-temporal-dynamics',
      },
    },
  ],
};
