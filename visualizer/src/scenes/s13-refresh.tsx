import { run, say, SCOPE_NOTE, type FactId } from '../data/facts';
import { NEW_BATCH, REBUILD } from '../data/products';
import { BATCH_AT, CORPUS_AT } from '../field/layouts';
import { Label, MiniBars, Pin, Ring, Segment, shown } from '../scene/parts';
import { PHONE_KEY_Y, Workflow } from '../scene/Workflow';
import { palette } from '../theme';
import { progressAt } from '../timeline/easing';
import { isNarrow } from '../ui/narrow';
import { front, MANIFEST, REPORTS, RUNBOOK, THEATER } from './shared';
import { MONTHS } from './s01-watch';
import type { SceneScript, Vec3 } from './types';

const PROCESS_AT = 11;
const WINDOW_AT = 25;
const REBUILD_AT = 36;
const VERDICT_AT = 49;
const DURATION = 63;

/** The corpus after each refresh the log records. */
const SIZES: { when: string; fact: FactId }[] = [
  { when: 'July', fact: 'corpusJuly' },
  { when: 'early Aug', fact: 'corpusAugust' },
  { when: 'late Aug', fact: 'corpusLateAugust' },
  { when: 'early Sep', fact: 'corpusSeptember' },
  { when: 'late Sep', fact: 'corpusLateSeptember' },
];

const WINDOW_MONTHS = [
  { name: 'June', at: -5.4 },
  { name: 'July', at: -1.8 },
  { name: 'August', at: 1.8 },
  { name: 'September', at: 5.4 },
];

const VERDICTS: { title: string; fact: FactId; verdict: string; x: number }[] = [
  { title: 'Turkey → Egypt', fact: 'trendEgypt', verdict: 'confirmed', x: -6 },
  { title: 'China → Iraq', fact: 'trendIraq', verdict: 'easing', x: -2 },
  { title: 'China → Libya', fact: 'trendLibya', verdict: 'stalled', x: 2 },
  { title: 'Iran → Yemen', fact: 'trendYemen', verdict: 'reversed', x: 6 },
];

function Extras({ t }: { t: number }) {
  const narrow = isNarrow();
  const batch = shown(t, 0.8, PROCESS_AT);
  const months = shown(t, WINDOW_AT + 0.8, REBUILD_AT);
  const closed = shown(t, WINDOW_AT + 4.5, REBUILD_AT);
  const verdicts = shown(t, VERDICT_AT + 0.8);
  return (
    <>
      <Ring at={CORPUS_AT} radius={2.8} opacity={batch * 0.7} colour={palette.document} />
      <Label at={[CORPUS_AT[0], CORPUS_AT[1] - 3.3, 0]} opacity={batch} tone="strong">
        already processed
      </Label>
      <Ring at={BATCH_AT} radius={1.1} opacity={batch} dashed />
      <Label at={[BATCH_AT[0], BATCH_AT[1] - 1.6, 0]} opacity={batch} tone="event">
        a new batch
      </Label>
      <Segment from={[BATCH_AT[0] - 1.3, BATCH_AT[1], 0]} to={[CORPUS_AT[0] + 3, CORPUS_AT[1], 0]} opacity={batch * 0.6} dashed />
      {SIZES.map((size, k) => (
        <Label key={size.when} at={[-6 + k * 3, (narrow ? 7 : 4.5) + (narrow && k % 2 ? 1.9 : 0), 0]} opacity={shown(t, 2 + k * 0.7, PROCESS_AT)} tone={k === SIZES.length - 1 ? 'event' : 'plain'}>
          {say(size.fact)}
          <span className="label-line size-when">{size.when}</span>
        </Label>
      ))}

      <Label at={[0, narrow ? PHONE_KEY_Y : 5.2, 0]} opacity={Math.max(shown(t, PROCESS_AT + 0.6, WINDOW_AT), shown(t, REBUILD_AT + 0.6, VERDICT_AT))}>
        <span className="key-model">green: a model does the work</span> · grey: plain code
      </Label>
      <Workflow line={NEW_BATCH} t={t} from={PROCESS_AT} to={WINDOW_AT} />

      {WINDOW_MONTHS.map((month, k) => {
        const partial = k === 3;
        const counted = k < 2 || (k === 2 && closed > 0.5);
        return months > 0.01 ? (
          <Pin key={month.name} at={[month.at, 0.8, 0]} opacity={months}>
            <div className={`month-box${counted ? ' counted' : ''}${partial ? ' partial' : ''}`}>
              {month.name}
              <small>{partial ? 'days so far' : counted ? 'counted' : 'still open'}</small>
            </div>
          </Pin>
        ) : null;
      })}
      <Label at={[-1.8, 3.2, 0]} opacity={closed} tone="event">
        the reporting window: full months only
      </Label>
      <Label at={[4.6, -1.6, 0]} opacity={closed} tone="muted" keepInView>
        quoted as context, not counted
      </Label>

      <Workflow line={REBUILD} t={t} from={REBUILD_AT} to={VERDICT_AT} />

      <Label at={[0, narrow ? 10 : 4.4, 0]} opacity={verdicts} tone="muted">
        what the reports were watching, and what the August refresh found
      </Label>
      {VERDICTS.map((item, k) => (
        <MiniBars
          key={item.title}
          at={narrow ? [k % 2 ? 3.7 : -3.7, k < 2 ? 4.6 : -4.4, 0] : [item.x, 0.4, 0]}
          title={item.title}
          values={run(item.fact)}
          months={MONTHS}
          verdict={item.verdict}
          grow={progressAt(t, VERDICT_AT + 1.4 + k * 0.7, 2.4)}
          opacity={verdicts}
        />
      ))}
    </>
  );
}

const camera = front(22, 0, 0.3);
const subjects: Vec3[] = [
  [-7.6, 0, 0],
  [7.4, 0, 0],
  [0, 5, 0],
  [0, -4, 0],
];

export const refresh: SceneScript = {
  id: 'refresh',
  number: 13,
  title: 'When new data arrives',
  principle: 'Each new batch is worked into what is already there, the reports are rebuilt on it, and earlier judgments are checked against it.',
  duration: DURATION,
  Extras,
  steps: [
    {
      id: 'batch',
      at: 0,
      caption: 'The corpus keeps growing. New articles arrive in batches, and each refresh works them into everything already there.',
      camera,
      layout: 'batchWaiting',
      subjects,
      panel: {
        title: 'The corpus grows',
        rows: [
          ...SIZES.map((size) => [size.when, `${say(size.fact)} documents`] as const),
          ['latest in the log', `${say('lastBatch')} documents, added in late September`],
        ],
        note: 'Sizes are from the log kept with the reports, for 2026. The white paper quotes the July figure.',
        source: MANIFEST,
        anchor: 'derived-artifacts-manifest',
      },
    },
    {
      id: 'process',
      at: PROCESS_AT,
      caption: 'Only the new dates run through the pipeline. Any day the batch overlaps is redone, and events that gain articles are checked again.',
      camera,
      layout: 'backdrop',
      subjects,
      panel: {
        title: 'Working in a batch',
        rows: [
          ['every stage', 'runs on every refresh, because skipping one quietly weakens the next'],
          ['overlapping days', 'earlier events for those dates are rolled back and rebuilt'],
          ['linking', 'looks back a month before the new dates, so running stories connect'],
          ['checked again', 'any master event that gained new days'],
          ['summaries', 'any whose period overlaps the new dates are written again'],
        ],
        source: RUNBOOK,
        anchor: '5-events-stage-2-cross-day',
      },
    },
    {
      id: 'window',
      at: WINDOW_AT,
      caption: 'Reports count full months only. When August closed it joined the window. The first days of September were quoted as context.',
      camera,
      layout: 'backdrop',
      subjects,
      panel: {
        title: 'The reporting window',
        rows: [
          ['window', `${say('windowStart')} to ${say('windowEnd')}`],
          ['why full months', 'a half-finished month would look like a collapse'],
          ['what August added', `China to Jordan went from ${say('jordanBefore')} to ${say('jordanAfter')}, and Jordan passed Saudi Arabia`],
          ['what it left alone', 'the ranking of the four actors'],
        ],
        source: REPORTS,
        anchor: 'mena-soft-power-influence-assessments--china-iran-russia-turkey--us',
      },
    },
    {
      id: 'rebuild',
      at: REBUILD_AT,
      caption: 'Scripts rebuild the tables and charts. A model then reviews the text against the new numbers, and a note records what changed.',
      camera,
      layout: 'backdrop',
      subjects,
      panel: {
        title: 'A new edition',
        rows: [
          ['tables', 'rebuilt from the whole corpus, not patched'],
          ['charts', 'redrawn for every actor, category and recipient'],
          ['text', 'reviewed by Claude Fable against the new figures'],
          ['what changed', 'stated at the top of the reports, with details in the log'],
          ['this site', 'its tests fail until every quoted figure matches the new edition'],
        ],
        source: RUNBOOK,
        anchor: '8-analytics--reports',
      },
    },
    {
      id: 'verdicts',
      at: VERDICT_AT,
      caption: 'And the reports answer for themselves. What one edition flagged to watch, the next gives a verdict on, right or wrong.',
      camera,
      layout: 'backdrop',
      subjects,
      panel: {
        title: 'Keeping score',
        rows: [
          ['Turkey to Egypt', `${say('trendEgypt')}: growth confirmed`],
          ['China to Iraq', `${say('trendIraq')}: a silence easing`],
          ['China to Libya', `${say('trendLibya')}: a return that stalled`],
          ['Iran to Yemen', `${say('trendYemen')}: a return that reversed`],
        ],
        note: SCOPE_NOTE,
        source: THEATER,
        anchor: '7-temporal-dynamics--early-warning',
      },
    },
  ],
};
