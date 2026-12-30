import { number, say } from '../data/facts';
import { COLUMN, columnHeight, columnX, CORROBORATED_FIGURE, CORROBORATED_ORDER, RAW_FIGURE, RAW_ORDER } from '../field/layouts';
import { Frame, Label, Segment, shown } from '../scene/parts';
import { palette, timings } from '../theme';
import { easeInOut, progressAt } from '../timeline/easing';
import { CHINA, front, REPORTS, PAPER } from './shared';
import type { SceneScript, Vec3 } from './types';

const MARK_AT = 9;
const DROP_AT = 18;
const CAUTION_AT = 28;
const CASE_AT = 38;
const WIDTH = COLUMN.across * COLUMN.cell + 0.25;
const top = (documents: number) => COLUMN.floor + columnHeight(documents);
const chinaX = columnX('China', CORROBORATED_ORDER);
const chinaTop = top(number('corChina'));

function Extras({ t }: { t: number }) {
  // The columns change places as the self-reported documents fall away.
  const moved = easeInOut(progressAt(t, DROP_AT + 0.3, timings.move + timings.moveSpread * 0.5));
  const raw = shown(t, 1.5, DROP_AT + 1.2);
  const corroborated = shown(t, DROP_AT + 3);
  return (
    <>
      <Segment from={[-7.4, COLUMN.floor, 0]} to={[7.4, COLUMN.floor, 0]} opacity={0.45} />
      {RAW_ORDER.map((actor) => {
        const x = columnX(actor, RAW_ORDER) + (columnX(actor, CORROBORATED_ORDER) - columnX(actor, RAW_ORDER)) * moved;
        const rawTop = top(number(RAW_FIGURE[actor]));
        const corTop = top(number(CORROBORATED_FIGURE[actor]));
        // The last step moves in on China, so the others step back.
        const inShot = actor === 'China' ? 1 : shown(t, -1, CASE_AT);
        return (
          <group key={actor}>
            <Label at={[x, COLUMN.floor - 1.35, 0]} opacity={inShot} tone="strong">
              {actor}
            </Label>
            <Frame x={columnX(actor, RAW_ORDER)} floor={COLUMN.floor} height={columnHeight(number(RAW_FIGURE[actor]))} width={WIDTH} opacity={raw * 0.7} />
            <Label at={[columnX(actor, RAW_ORDER), rawTop + 0.45, 0]} opacity={raw}>
              {say(RAW_FIGURE[actor])}
              <span className="label-sub">raw documents</span>
            </Label>
            <Frame x={columnX(actor, CORROBORATED_ORDER)} floor={COLUMN.floor} height={columnHeight(number(CORROBORATED_FIGURE[actor]))} width={WIDTH} colour={palette.event} opacity={corroborated * 0.8} />
            <Label at={[columnX(actor, CORROBORATED_ORDER), corTop + 0.45, 0]} opacity={Math.min(corroborated, inShot)} tone="event">
              {say(CORROBORATED_FIGURE[actor])}
              <span className="label-sub">corroborated</span>
            </Label>
          </group>
        );
      })}
      <Label at={[0, 4.7, 0]} opacity={shown(t, MARK_AT + 2.5, DROP_AT)} tone="self">
        orange: not counted as third-party coverage
      </Label>
      <Label at={[0, COLUMN.floor - 2.05, 0]} opacity={shown(t, DROP_AT + 3.5, CASE_AT)} tone="self">
        not counted as third-party, set aside
      </Label>
      <Label at={[chinaX, chinaTop + 1.15, 0]} opacity={shown(t, CASE_AT + 1.5)} tone="case">
        yellow: articles about the visit, in this sample
      </Label>
    </>
  );
}

const wide = front(22, 0, 0.3);
const closer = front(17.5, 0, -1.5);
const lower: Vec3[] = [
  [-6.4, 0, 0],
  [6.4, 0, 0],
  [0, top(number('corTurkey')) + 0.8, 0],
  [0, COLUMN.floor - 2.2, 0],
];
const edges: Vec3[] = [
  [-6.4, 0, 0],
  [6.4, 0, 0],
  [0, top(number('rawIran')) + 0.8, 0],
  [0, COLUMN.floor - 1.5, 0],
];

export const provenance: SceneScript = {
  id: 'provenance',
  number: 10,
  title: 'Provenance and corroboration',
  principle: "Raw volume misleads. Set aside each actor's own state media, and the leader drops to last.",
  duration: 48,
  Extras,
  steps: [
    {
      id: 'raw',
      at: 0,
      caption: 'Now step back to all four actors. Count the articles, and Iran appears to dominate influence activity in the region.',
      camera: wide,
      layout: 'actorsRaw',
      subjects: edges,
      panel: {
        title: 'Raw volume',
        rows: [
          ['Iran', say('rawIran')],
          ['Turkey', say('rawTurkey')],
          ['China', say('rawChina')],
          ['Russia', say('rawRussia')],
          ['United States', 'reported separately: it was not a collection target, so its volume is not comparable'],
          ['window', `${say('windowStart')} to ${say('windowEnd')}`],
        ],
        note: 'The outlines are drawn to the published figures. The dots inside are the sample. These totals count only articles tagged with one of these actors, a recipient country and a category, so they are far below the whole corpus. One article can count for two actors.',
        source: REPORTS,
        anchor: 'the-single-most-important-finding-raw-volume-lies',
      },
    },
    {
      id: 'mark',
      at: MARK_AT,
      caption: "But a media corpus records attention, not activity. Much of the coverage of an actor can come from that actor's own state media.",
      camera: wide,
      layout: 'actorsMarked',
      subjects: edges,
      panel: {
        title: 'Provenance',
        rows: [
          ['field', 'documents.source_geofocus: where the outlet is focused'],
          ['self-reported', "the outlet belongs to the initiator's own media"],
          ['third-party', 'recipient-country or neutral outlets'],
          ['Iran', `${say('selfShareIran')} of its footprint is Iranian state media`],
        ],
        source: REPORTS,
        anchor: 'the-single-most-important-finding-raw-volume-lies',
        alsoSource: PAPER,
        alsoAnchor: 'provenance-classification',
      },
    },
    {
      id: 'drop',
      at: DROP_AT,
      caption: 'Keep only third-party coverage, and Iran falls from first to last. Turkey leads, and the other three keep their order.',
      camera: closer,
      layout: 'actorsCorroborated',
      subjects: lower,
      panel: {
        title: 'Corroborated volume',
        rows: [
          ['Turkey', say('corTurkey')],
          ['China', say('corChina')],
          ['Russia', say('corRussia')],
          ['Iran', say('corIran')],
          ['used for', 'every cross-actor comparison in the reports'],
        ],
        source: REPORTS,
        anchor: 'the-single-most-important-finding-raw-volume-lies',
      },
    },
    {
      id: 'caution',
      at: CAUTION_AT,
      caption: "One caution, from the reports themselves: this only measures projection where an actor's own outlets are in the corpus.",
      camera: closer,
      layout: 'actorsCorroborated',
      subjects: lower,
      panel: {
        title: 'What the measure can and cannot say',
        rows: [
          ['Iran', `${say('iranOutlets')} Iran-focused outlets ingested, so its self-report share is a real signal`],
          ['Russia, Turkey', 'no domestic outlets ingested, so what is set aside for them is not known to be their own media'],
          ['events gate', `an initiative counts when ${say('gateShare')} of its coverage is third-party, from ${say('gateOutlets')} independent outlets`],
        ],
        source: REPORTS,
        anchor: 'the-single-most-important-finding-raw-volume-lies',
        alsoSource: PAPER,
        alsoAnchor: 'the-corroborated-initiative-metric',
      },
    },
    {
      id: 'case',
      at: CASE_AT,
      caption: 'The visit shows in the corroborated count: coverage China did not write moved China to Jordan sharply in a single month.',
      camera: front(13, chinaX + 0.9, chinaTop - 0.9),
      layout: 'actorsCase',
      subjects: [
        [chinaX, COLUMN.floor, 0],
        [chinaX, chinaTop + 1.3, 0],
      ],
      panel: {
        title: 'The case, in published figures',
        rows: [
          ['China to Jordan', `${say('jordanBefore')} to ${say('jordanAfter')} corroborated documents in a month`],
          ["China's month", `${say('chinaAugust')} corroborated documents, ${say('chinaRise')} on July's ${say('chinaJuly')}`],
          ['Jordan passes Saudi Arabia', `${say('jordanTotal')} against ${say('saudiTotal')}, in-window`],
          ['agreements reported', say('agreements')],
        ],
        note: 'The yellow share of the column is not to scale: the sample holds far more of this one event than the corpus does.',
        source: CHINA,
        anchor: '6-temporal-dynamics',
      },
    },
  ],
};
