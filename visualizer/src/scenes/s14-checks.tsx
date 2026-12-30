import { number, say, SCOPE_NOTE } from '../data/facts';
import { Label, ScoreCard, Segment, shown } from '../scene/parts';
import { palette } from '../theme';
import { progressAt } from '../timeline/easing';
import { isNarrow } from '../ui/narrow';
import { EVALS, FINDINGS, front } from './shared';
import type { SceneScript, Vec3 } from './types';

const HELD_AT = 11;
const WEAK_AT = 23;
const FIXED_AT = 36;
const NOW_AT = 47;
const DURATION = 59;

const QUESTIONS = ['Does it give the same answer twice?', 'Does it stay with its sources?', 'Does it say when it does not know?'];

interface Score {
  title: string;
  value: string;
  score: number;
  needed?: number;
  note: string;
}

const HELD: Score[] = [
  { title: 'Still judged relevant', value: say('checkSalience'), score: 1, note: 'articles, on a second run' },
  { title: 'Same category labels', value: say('checkCategory'), score: number('checkCategory'), note: 'F1, second run against first' },
  { title: 'Citations that are real', value: say('checkCitations'), score: 1, note: 'four sampled chat answers' },
  { title: 'Off-topic questions refused', value: say('checkRefusals'), score: 1, note: 'trap questions' },
];

const WEAK: Score[] = [
  { title: 'Evidence found by event name', value: say('checkEvidence'), score: number('checkEvidence'), note: 'share of linked articles' },
  { title: 'Sentences their source supports', value: say('checkGrounded'), score: number('checkGrounded'), note: 'judged by a model' },
  { title: 'Report claims with a source', value: say('checkClaims'), score: number('checkClaims') / 100, needed: number('checkClaimsNeeded') / 100, note: `the mark is the ${say('checkClaimsNeeded')} it needs` },
];

const FIXED: Score[] = [
  { title: 'When the tests ran', value: say('coveredBefore'), score: number('coveredBefore') / 100, note: 'of daily clusters reached the event layer' },
  { title: 'After the repair', value: say('coveredAfter'), score: 1, note: 'of daily clusters reached the event layer' },
];

const NOW = ['tested in July: GPT-4o mini', 'in use now: GPT-5 and GPT-5 nano', 'next: run the tests again'];

/** Side by side on a wide window. On a phone, two to a row, with an odd one out in the middle. */
function placeOf(index: number, count: number, narrow: boolean): Vec3 {
  if (!narrow) return [(index - (count - 1) / 2) * (count > 3 ? 4.1 : 5), 0.4, 0];
  const alone = count % 2 === 1 && index === count - 1;
  return [alone ? 0 : index % 2 ? 3.7 : -3.7, count < 3 ? 0.4 : index < 2 ? 4.6 : -3.6, 0];
}

function Extras({ t }: { t: number }) {
  const narrow = isNarrow();
  const row = (k: number): Vec3 => [0, (1 - k) * (narrow ? 4 : 2.4) + 0.4, 0];
  const now = shown(t, NOW_AT + 0.8);
  const cards = (scores: readonly Score[], from: number, to: number, weak = false) =>
    scores.map((item, k) => (
      <ScoreCard key={item.title} {...item} at={placeOf(k, scores.length, narrow)} weak={weak || item.value === say('coveredBefore')} grow={progressAt(t, from + 1.2 + k * 0.7, 1.6)} opacity={shown(t, from + 0.6 + k * 0.7, to)} />
    ));
  const heading = (text: string, from: number, to?: number) => (
    <Label at={[0, narrow ? 9.6 : 4.6, 0]} opacity={shown(t, from + 0.4, to)} tone="muted" keepInView>
      {text}
    </Label>
  );
  return (
    <>
      {QUESTIONS.map((question, k) => (
        <Label key={question} at={row(k)} opacity={shown(t, 0.8 + k * 1.4, HELD_AT)} tone="strong" keepInView>
          {question}
        </Label>
      ))}
      {heading('what held up, July 2026', HELD_AT, WEAK_AT)}
      {cards(HELD, HELD_AT, WEAK_AT)}
      {heading('what did not, July 2026', WEAK_AT, FIXED_AT)}
      {cards(WEAK, WEAK_AT, FIXED_AT, true)}
      {heading('one gap the tests exposed', FIXED_AT, NOW_AT)}
      {cards(FIXED, FIXED_AT, NOW_AT)}
      {NOW.map((name, k) => (
        <group key={name}>
          {k > 0 && <Segment from={[0, row(k - 1)[1] - 0.6, 0]} to={[0, row(k)[1] + 0.6, 0]} colour={palette.edge} opacity={now * 0.8} dashed={k === 2} />}
          <Label at={row(k)} opacity={shown(t, NOW_AT + 0.8 + k * 1.2)} tone={k === 1 ? 'event' : k === 2 ? 'case' : 'plain'} keepInView>
            {name}
          </Label>
        </group>
      ))}
    </>
  );
}

const camera = front(22, 0, 0.3);
const subjects: Vec3[] = [
  [-7.4, 0, 0],
  [7.4, 0, 0],
  [0, 5, 0],
  [0, -4, 0],
];

export const checks: SceneScript = {
  id: 'checks',
  number: 14,
  title: 'How we check it',
  principle: 'The pipeline is tested on whether it is consistent and stays with its sources. The weak results are shown beside the strong ones.',
  duration: DURATION,
  Extras,
  steps: [
    {
      id: 'questions',
      at: 0,
      caption: 'These tests have no hand-labelled answers to compare with. They ask what can be checked without them: is it consistent, and true to its sources?',
      camera,
      layout: 'backdrop',
      subjects,
      panel: {
        title: 'What the tests can show',
        rows: [
          ['they measure', 'whether each part is consistent and faithful to the articles'],
          ['they do not measure', 'whether the articles, or the labels, are true'],
          ['the largest bias', 'Iranian state media is heavily over-represented, and no internal test can correct that'],
          ['run with', 'python -m evals.run_eval'],
        ],
        source: EVALS,
        anchor: 'framing-what-this-eval-does-and-does-not-claim',
      },
    },
    {
      id: 'held',
      at: HELD_AT,
      caption: 'Much of it held up in July. A second run mostly gave the same labels, and every citation in the sampled answers led to a real source.',
      camera,
      layout: 'backdrop',
      subjects,
      panel: {
        title: 'What held up',
        rows: [
          ['relevance', `${say('checkSalience')} articles judged relevant again`],
          ['categories', `F1 ${say('checkCategory')} between the stored labels and a second run`],
          ['citations', `${say('checkCitations')} pointed to a source the search had returned`],
          ['off-topic questions', `${say('checkRefusals')} refused`],
        ],
        note: 'The answer checks used only a handful of questions, so read them as a first look.',
        source: FINDINGS,
        anchor: 'scorecard',
      },
    },
    {
      id: 'weak',
      at: WEAK_AT,
      caption: 'The tests found weak spots too. An event name alone finds little of its evidence, and a full report failed its own source check.',
      camera,
      layout: 'backdrop',
      subjects,
      panel: {
        title: 'What did not',
        rows: [
          ['searching by event name', `the first ${say('checkEvidenceDepth')} results held ${say('checkEvidence')} of the linked articles, so reports follow the links instead`],
          ['answers', `${say('checkGrounded')} of the cited sentences checked were supported by their source, on average`],
          ['the test report', `${say('checkClaims')} of claims had a source, and it needs ${say('checkClaimsNeeded')}`],
          ['invented citations', `${say('checkInvented')} attempts, removed and flagged by the validator`],
        ],
        source: FINDINGS,
        anchor: 'f11-full-report-run-the-validator-catches-real-hallucinations',
        alsoSource: FINDINGS,
        alsoAnchor: 'f3-retrieval-hybrid-is-the-right-default-reranker-is-query-type-sensitive',
      },
    },
    {
      id: 'fixed',
      at: FIXED_AT,
      caption: 'One gap was large: most daily clusters had never become events. It was repaired within days, and a second test found every one covered.',
      camera,
      layout: 'backdrop',
      subjects,
      panel: {
        title: 'A gap found and closed',
        rows: [
          ['the cause', 'clusters with a single event name were skipped, and nothing reported it'],
          ['before', `${say('coveredBefore')} of daily clusters were covered`],
          ['after', `${say('coveredAfter')} covered, once the missing events were created and linked`],
        ],
        source: FINDINGS,
        anchor: 'evaluation-findings--2026-07-2930',
      },
    },
    {
      id: 'now',
      at: NOW_AT,
      caption: 'The July tests called GPT-4o mini. New articles now go through GPT-5 and GPT-5 nano, so those checks need another run.',
      camera,
      layout: 'backdrop',
      subjects,
      panel: {
        title: 'What is still unknown',
        rows: [
          ['the current models', 'no published accuracy or consistency score yet'],
          ['missed articles', 'the database holds only what passed the gate, so it cannot show what was wrongly turned away'],
          ['real accuracy', 'needs people to label a sample by hand'],
        ],
        note: SCOPE_NOTE,
        source: EVALS,
        anchor: 'known-measurement-limits',
      },
    },
  ],
};
