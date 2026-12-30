import { run, say, type FactId } from '../data/facts';
import { KINDS, POWERS, RECIPIENTS } from '../data/tracked';
import { Label, MiniBars, Ring, shown } from '../scene/parts';
import { palette } from '../theme';
import { progressAt } from '../timeline/easing';
import { isNarrow } from '../ui/narrow';
import { front, PAPER, REPORTS, THEATER } from './shared';
import type { SceneScript, Vec3 } from './types';

const KIND_AT = 11;
const CHANGE_AT = 21;
export const MONTHS = ['Jun', 'Jul', 'Aug'] as const;

const CHANGES: { title: string; fact: FactId; verdict: string; at: Vec3 }[] = [
  { title: 'China → Jordan', fact: 'trendJordan', verdict: 'a surge', at: [-5, 0.4, 0] },
  { title: 'Iran → Yemen', fact: 'trendYemen', verdict: 'a rise that did not last', at: [0, 0.4, 0] },
  { title: 'China → Libya', fact: 'trendLibya', verdict: 'a fall', at: [5, 0.4, 0] },
];

function Extras({ t }: { t: number }) {
  const narrow = isNarrow();
  const map = shown(t, 0.8, CHANGE_AT);
  const kinds = shown(t, KIND_AT + 1.2, CHANGE_AT);
  return (
    <>
      <Label at={[-6.4, 4.7, 0]} opacity={map} tone="muted">
        powers
      </Label>
      <Label at={[5.2, 4.9, 0]} opacity={map} tone="muted">
        {narrow ? 'states' : 'states they seek to influence'}
      </Label>
      {POWERS.map((power) => (
        <Label key={power.name} at={power.at} opacity={map} tone="strong">
          {power.name}
        </Label>
      ))}
      {RECIPIENTS.map((state) => (
        <Label key={state.name} at={state.at} opacity={map}>
          {state.name}
        </Label>
      ))}
      {KINDS.map((kind) => (
        <group key={kind.name}>
          <Ring at={kind.at} radius={0.75} colour={palette.event} opacity={kinds * 0.8} />
          <Label at={kind.at} opacity={kinds} tone="event">
            {kind.name}
          </Label>
        </group>
      ))}
      <Label at={[0, narrow ? 9.4 : 4.4, 0]} opacity={shown(t, CHANGE_AT + 1)} tone="muted">
        third-party articles a month, summer 2026
      </Label>
      {CHANGES.map((change, k) => (
        <MiniBars
          key={change.title}
          at={narrow ? [k === 2 ? 0 : k ? 3.7 : -3.7, k === 2 ? -4.4 : 4.4, 0] : change.at}
          title={change.title}
          values={run(change.fact)}
          months={MONTHS}
          verdict={change.verdict}
          grow={progressAt(t, CHANGE_AT + 1.5 + k * 0.8, 2.4)}
          opacity={shown(t, CHANGE_AT + 1)}
        />
      ))}
    </>
  );
}

const camera = front(21, 0, 0.3);
const subjects: Vec3[] = [
  [-7.2, 0, 0],
  [7.2, 0, 0],
  [0, 4.9, 0],
  [0, -4.2, 0],
];

export const watch: SceneScript = {
  id: 'watch',
  number: 1,
  title: 'What is tracked',
  principle: 'Five powers, the states they court, four kinds of influence, and the changes worth noticing.',
  duration: 34,
  Extras,
  steps: [
    {
      id: 'who',
      at: 0,
      caption: 'The tool follows five powers, and how each one seeks influence in eighteen states of the Middle East and North Africa.',
      camera,
      layout: 'tracked',
      subjects,
      panel: {
        title: 'Who and where',
        rows: [
          ['powers', `${say('initiators')}: ${POWERS.map((power) => power.name).join(', ')}`],
          ['states', `${say('recipients')}, from Bahrain to Yemen`],
          ['both', 'Iran and Turkey are on both lists: each seeks influence and is courted'],
          ['United States', 'appears in stories about the others, and is assessed separately'],
          ['set in', 'shared/config/config.yaml'],
        ],
        note: 'The dots are the made-up sample. The yellow ones are the visit this walkthrough follows: China and Jordan.',
        source: PAPER,
        anchor: 'the-system-at-a-glance',
        alsoSource: REPORTS,
        alsoAnchor: 'reports',
      },
    },
    {
      id: 'kind',
      at: KIND_AT,
      caption: 'Every article it keeps is filed by the kind of influence at work: economic, social, diplomatic or military.',
      camera,
      layout: 'trackedByKind',
      subjects,
      panel: {
        title: 'What kind of influence',
        rows: [...KINDS.map((kind) => [kind.name.toLowerCase(), kind.types] as const), ['also recorded', 'the event, the place, the people and organisations, any money committed, and the outlet']],
        source: PAPER,
        anchor: 'primary-categories',
      },
    },
    {
      id: 'change',
      at: CHANGE_AT,
      caption: 'Then it watches for change: a surge, a rise that fades, a relationship going quiet, or one power stepping in for another.',
      camera,
      layout: 'backdrop',
      subjects,
      panel: {
        title: 'What counts as a change',
        rows: [
          ['turning points', `a month where a relationship shifts by a z-score of ${say('changeZ')} or more`],
          ['handoffs', 'one power gaining where another fades'],
          ['watchboard', 'open questions the reports carry forward and answer later'],
          ['alerts', 'rules an analyst can set for a surge, a new entity or a high-scoring event'],
        ],
        note: 'Each chart is drawn to its own scale.',
        source: THEATER,
        anchor: '7-temporal-dynamics--early-warning',
        alsoSource: PAPER,
        alsoAnchor: 'alert-condition-types',
      },
    },
  ],
};
