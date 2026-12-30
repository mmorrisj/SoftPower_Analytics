import { say } from '../data/facts';
import { article, extracted, headline, TAG } from '../data/illustrative';
import { FOCUS } from '../field/layouts';
import { Pin, Segment, shown } from '../scene/parts';
import { palette } from '../theme';
import { front, PAPER, RUNBOOK } from './shared';
import type { SceneScript, Vec3 } from './types';

const CARD: Vec3 = [1.7, 0.3, 4];
const FIELDS_FROM = 10.8;
const FIELD_EVERY = 0.9;
const NAME_AT = 20;

/** The article as a card, with the fields extraction writes appearing one by one. */
function Extras({ t }: { t: number }) {
  const card = shown(t, 1.6);
  const last = extracted.rows.length - 1;
  return (
    <>
      <Segment from={[FOCUS[0] + 0.3, FOCUS[1], FOCUS[2]]} to={[CARD[0] - 2.1, CARD[1], CARD[2]]} colour={palette.caseDoc} opacity={card * 0.7} dashed />
      {card > 0.01 && (
        <Pin at={CARD} opacity={card} keepInView>
          <div className="doc-card">
            <span className="tag">{TAG}</span>
            <p className="doc-headline">{headline.text}</p>
            <dl>
              {extracted.rows.map(([name, value], index) => {
                const visible = shown(t, FIELDS_FROM + index * FIELD_EVERY);
                const lit = index === last && t >= NAME_AT;
                return (
                  <div key={name} className={lit ? 'doc-field lit' : 'doc-field'} style={{ opacity: visible }}>
                    <dt>{name}</dt>
                    <dd>{value}</dd>
                  </div>
                );
              })}
            </dl>
          </div>
        </Pin>
      )}
    </>
  );
}

const camera = front(17, 0, 0.3);
const subjects: Vec3[] = [FOCUS, [CARD[0] + 2.2, CARD[1], CARD[2]]];

export const extract: SceneScript = {
  id: 'extract',
  number: 3,
  title: 'Extraction',
  principle: 'One article becomes structured facts: what kind of activity, who acts on whom, where, and a named event.',
  duration: 30,
  Extras,
  steps: [
    {
      id: 'article',
      at: 0,
      caption: 'Take one article about the visit. To a reader it is a news story. To the pipeline it is still only text.',
      camera,
      layout: 'cardFocus',
      subjects,
      panel: {
        title: 'One article',
        rows: [
          ['input', 'the article text and its source outlet'],
          ['next', 'the extraction prompt'],
        ],
        example: article,
        source: PAPER,
        anchor: 'step-2-extraction-run',
      },
    },
    {
      id: 'fields',
      at: 10,
      caption: 'A second model call turns it into structured facts: the kind of activity, who is acting, on whom, and where.',
      camera,
      layout: 'cardFocus',
      subjects,
      panel: {
        title: 'Extraction',
        rows: [
          ['model', 'GPT-5 nano with the extraction prompt'],
          ['recorded in', 'documents.gai_engine, for every document'],
          ['categories', `${say('categories')} instrument categories`],
          ['initiators', `${say('initiators')} initiating powers, the United States among them`],
          ['recipients', `${say('recipients')} states in the Middle East and North Africa`],
          ['also writes', 'a distilled text holding only the relevant content'],
          ['proof of concept', `an earlier model, GPT-4, reached category F1 ${say('categoryF1')}`],
        ],
        example: extracted,
        source: PAPER,
        anchor: 'step-2-extraction-run',
      },
    },
    {
      id: 'name',
      at: NAME_AT,
      caption: 'It also names the specific event the article is about. That name is what lets many articles be recognised as one event.',
      camera,
      layout: 'cardFocus',
      subjects,
      panel: {
        title: 'The event name',
        rows: [
          ['field', 'raw_events.specific_event_name'],
          ['generic names', 'recurring umbrella labels are renamed by the event_rename batch stage before clustering'],
          ['why it matters', 'skip the rename and same-name duplicates pile up downstream'],
        ],
        code: '-- what clustering reads\nCOALESCE(specific_event_name, event_name)',
        source: RUNBOOK,
        anchor: '3-rename-generic-event-names---the-historically-skipped-stage',
      },
    },
  ],
};
