import { say, SCOPE_NOTE } from '../data/facts';
import { question } from '../data/illustrative';
import { OUTPUT_NODES, REPORTS_NODE } from '../field/layouts';
import { Arc, ExampleLabel, Label, Node, shown } from '../scene/parts';
import { palette } from '../theme';
import { progressAt } from '../timeline/easing';
import { front, PAPER } from './shared';
import type { SceneScript, Vec3 } from './types';

const NAMES = ['summaries', 'reports', 'dashboard', 'assistant'];
const ASK_AT = 10;
const VERIFY_AT = 20;
const TRACE_AT = 29;
const ASSISTANT = OUTPUT_NODES[3];
const REPORTS_AT = OUTPUT_NODES[REPORTS_NODE];
const CHAIN_Y = 3.1;
const CHAIN: { at: Vec3; name: string }[] = [
  { at: [REPORTS_AT[0], CHAIN_Y, 0], name: 'a finding in a report' },
  { at: [REPORTS_AT[0] + 2.6, CHAIN_Y, 0], name: 'master event' },
  { at: [REPORTS_AT[0] + 5.0, CHAIN_Y, 0], name: 'daily mentions' },
  { at: [REPORTS_AT[0] + 7.4, CHAIN_Y, 0], name: 'source articles' },
];

function Extras({ t }: { t: number }) {
  return (
    <>
      {OUTPUT_NODES.map((at, index) => {
        const visible = shown(t, 1.5 + index * 0.4);
        return (
          <group key={NAMES[index]}>
            <Node at={at} radius={1.35} colour={index === REPORTS_NODE ? palette.caseDoc : palette.document} opacity={visible} />
            <Label at={[at[0], at[1] - 1.85, 0]} opacity={visible} tone="strong">
              {NAMES[index]}
            </Label>
          </group>
        );
      })}
      <ExampleLabel at={[ASSISTANT[0] - 1.2, ASSISTANT[1] + 2.1, 0]} opacity={shown(t, ASK_AT + 1.5, VERIFY_AT)} tone="strong" item={question} prefix="question: " keepInView />
      <Label at={[REPORTS_AT[0], REPORTS_AT[1] + 2.0, 0]} opacity={shown(t, VERIFY_AT + 1.5, TRACE_AT)} tone="case">
        every finding checked before it ships
      </Label>
      {CHAIN.map((link, index) => (
        <group key={link.name}>
          <Label at={[link.at[0], link.at[1] + (index % 2 ? 0.95 : 0.45), 0]} opacity={shown(t, TRACE_AT + 1 + index * 0.9)} tone={index === 0 ? 'case' : 'plain'}>
            {link.name}
          </Label>
          {index > 0 && <Arc from={CHAIN[index - 1].at} to={link.at} lift={-0.35} colour={palette.caseDoc} progress={progressAt(t, TRACE_AT + 0.6 + index * 0.9, 0.8)} />}
        </group>
      ))}
    </>
  );
}

const camera = front(20, 0, 0.5);
const subjects: Vec3[] = [
  [-6.8, 0, 0],
  [6.8, 0, 0],
  [0, CHAIN_Y + 0.6, 0],
];

export const outputs: SceneScript = {
  id: 'outputs',
  number: 10,
  title: 'What comes out',
  principle: 'Summaries, reports, a dashboard and an assistant, each traceable back to the articles it rests on.',
  duration: 40,
  Extras,
  steps: [
    {
      id: 'four',
      at: 0,
      caption: 'Everything built so far feeds four things an analyst actually uses: summaries, reports, a dashboard and an assistant.',
      camera,
      layout: 'outputs',
      subjects,
      panel: {
        title: 'Outputs',
        rows: [
          ['summaries', 'daily, weekly, monthly and yearly, per country'],
          ['reports', 'written assessments by actor, category and recipient'],
          ['dashboard', 'from country level down to a single article'],
          ['assistant', 'questions in plain language, answered from this data'],
        ],
        source: PAPER,
      },
    },
    {
      id: 'ask',
      at: ASK_AT,
      caption: 'The assistant answers in layers: fixed strategic context first, then the events and documents nearest in meaning to the question.',
      camera,
      layout: 'outputs',
      subjects,
      panel: {
        title: 'Layered retrieval',
        rows: [
          ['layer one', 'strategic context, by direct database lookup'],
          ['layer two', 'event summaries, by semantic search'],
          ['layer three', 'document chunks, by semantic search'],
          ['service', 'services/chat/rag_service.py'],
        ],
        source: PAPER,
      },
    },
    {
      id: 'verify',
      at: VERIFY_AT,
      caption: 'Reports are not one pass of a model. Each finding faces a second, adversarial pass that tries to refute it before it is published.',
      camera,
      layout: 'outputs',
      subjects,
      panel: {
        title: 'Verification',
        rows: [
          ['findings checked', say('findings')],
          ['refuted', say('refuted')],
          ['revised with corrections', say('revised')],
        ],
        source: PAPER,
      },
    },
    {
      id: 'trace',
      at: TRACE_AT,
      caption: 'And every number can be walked back: finding, event, daily mention, article. That chain is the reason to trust the picture.',
      camera,
      layout: 'outputs',
      subjects,
      panel: {
        title: 'Traceability',
        rows: [['kept at every stage', 'the ids of the source articles']],
        code: 'report finding\n  -> canonical_events\n  -> daily_event_mentions.doc_ids\n  -> documents',
        note: SCOPE_NOTE,
        source: PAPER,
      },
    },
  ],
};
