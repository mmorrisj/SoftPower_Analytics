import { say } from '../data/facts';
import { GATE_X } from '../field/layouts';
import { Label, Sheet, shown } from '../scene/parts';
import { CHINA, front, PAPER, view } from './shared';
import type { SceneScript } from './types';

function Extras({ t }: { t: number }) {
  const gate = shown(t, 9, 20);
  return (
    <>
      <Label at={[0, 3.4, 0]} opacity={shown(t, 0.5, 9)} tone="muted">
        incoming articles
      </Label>
      <Sheet x={GATE_X} width={4.2} height={6.6} opacity={gate} />
      <Label at={[GATE_X, 3.9, 0]} opacity={gate} tone="strong">
        salience gate
      </Label>
      <Label at={[-4, -3.9, 0]} opacity={shown(t, 12, 20)} tone="muted">
        set aside
      </Label>
      <Label at={[4.2, 3.3, 0]} opacity={shown(t, 12, 20)}>
        kept
      </Label>
      <Label at={[0, 3.9, 0]} opacity={shown(t, 21)} tone="case">
        yellow: the articles about one state visit
      </Label>
    </>
  );
}

export const ingest: SceneScript = {
  id: 'ingest',
  number: 1,
  title: 'Ingest and the salience gate',
  principle: 'Most news is not about soft power. The tool keeps only what is.',
  duration: 30,
  Extras,
  steps: [
    {
      id: 'stream',
      at: 0,
      caption: 'News articles arrive in bulk from outlets across the region. Most of them have nothing to do with soft power.',
      camera: front(20, 0, 0.3),
      layout: 'stream',
      subjects: [
        [-7.4, 0, 0],
        [7.4, 0, 0],
      ],
      panel: {
        title: 'Ingest',
        rows: [
          ['scripts', 'services/pipeline/ingestion/atom_pipeline.py (raw exports), dsr.py (pre-extracted JSON)'],
          ['writes', 'documents (PostgreSQL)'],
          ['corpus', `${say('documents')} documents`],
        ],
        note: 'Each dot stands for a document. The dots are a fixed, made-up sample shaped like the real corpus, not the corpus itself, and the share kept at the gate is not to scale.',
        source: PAPER,
        anchor: 'the-system-at-a-glance',
      },
    },
    {
      id: 'gate',
      at: 9,
      caption: 'A language model reads each one and asks a single question: is this about one country trying to win influence in another?',
      camera: view([6.5, 2.6, 19], [0, -0.2, 0]),
      layout: 'gate',
      subjects: [
        [-6, -2.5, 0],
        [6.5, 0, 0],
        [0, 3.3, 0],
      ],
      panel: {
        title: 'The salience gate',
        rows: [
          ['model', 'GPT-4o-mini, run on ingest'],
          ['decides', 'whether the article is relevant to soft power'],
          ['kept', 'salient articles go on to extraction'],
          ['field', 'documents.salience'],
        ],
        source: PAPER,
        anchor: 'step-1-salience-run',
      },
    },
    {
      id: 'kept',
      at: 20,
      caption: 'What is left is the working corpus. The yellow dots are the case this walkthrough follows: one state visit, as the tool saw it.',
      camera: front(18),
      layout: 'kept',
      subjects: [
        [-5.4, 0, 0],
        [5.4, 0, 0],
      ],
      panel: {
        title: 'The case we follow',
        rows: [
          ['event', "King Abdullah II's state visit to Beijing"],
          ['when', say('caseMonth')],
          ['why this one', "it drove China's strongest month of the year in the reports"],
        ],
        note: 'The totals quoted for this case are published figures. The single articles, names and scores shown along the way are examples, and are tagged as such.',
        source: CHINA,
        anchor: '1-key-findings-bluf',
      },
    },
  ],
};
