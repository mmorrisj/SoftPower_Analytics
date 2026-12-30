import { say } from '../data/facts';
import { phases } from '../data/illustrative';
import { dayX, TIMELINE } from '../field/layouts';
import { Arc, ExampleList, Label, Segment, shown } from '../scene/parts';
import { palette } from '../theme';
import { progressAt } from '../timeline/easing';
import { caseEvent, front, PAPER } from './shared';
import type { SceneScript, Vec3 } from './types';

const y = TIMELINE.caseY;
const days = caseEvent.days;
const first = days[0];
const last = days[days.length - 1];
const AXIS_Y = -4.3;
const LINK_AT = 11;
const MERGE_AT = 22;
const DAYS_SHOWN = 14;
const ticks = Array.from({ length: DAYS_SHOWN }, (_, day) => day);
/** The three phases read left to right above the row, under one tag. */
const phaseSpot: Vec3 = [dayX((first + last) / 2), y + 0.9, 0];

function Extras({ t }: { t: number }) {
  // The last step moves in close, past the ends of the axis.
  const axis = shown(t, 1.5, MERGE_AT);
  return (
    <>
      <Segment from={[dayX(0) - 0.4, AXIS_Y, 0]} to={[dayX(DAYS_SHOWN - 1) + 0.4, AXIS_Y, 0]} opacity={axis * 0.6} />
      {ticks.map((day) => (
        <Segment key={day} from={[dayX(day), AXIS_Y, 0]} to={[dayX(day), AXIS_Y + 0.15, 0]} opacity={axis * 0.6} />
      ))}
      <Label at={[dayX(0), AXIS_Y - 0.4, 0]} opacity={axis} tone="muted">
        earlier
      </Label>
      <Label at={[dayX(DAYS_SHOWN - 1), AXIS_Y - 0.4, 0]} opacity={axis} tone="muted">
        later
      </Label>
      <Label at={[dayX(6.5), AXIS_Y - 0.4, 0]} opacity={axis} tone="muted" wideOnly>
        two weeks, one column a day; each row is one event
      </Label>
      <ExampleList at={phaseSpot} tone="case" inline items={phases} opacities={phases.map((_, index) => shown(t, 4 + index * 0.6, LINK_AT))} />
      {days.slice(0, -1).map((day, index) => (
        <Arc
          key={day}
          from={[dayX(day), y, 0]}
          to={[dayX(days[index + 1]), y, 0]}
          lift={0.42}
          colour={palette.caseDoc}
          progress={progressAt(t, LINK_AT + 3 + index * 0.45, 0.8)}
        />
      ))}
      <Label at={[dayX((first + last) / 2), y + 1.2, 0]} opacity={shown(t, LINK_AT + 6.5)} tone="case">
        one master event across many days
      </Label>
    </>
  );
}

export const link: SceneScript = {
  id: 'link',
  number: 7,
  title: 'Linking across days',
  principle: 'A visit is announced, happens and is followed up. That is one event over many days, not a new event each day.',
  duration: 33,
  Extras,
  steps: [
    {
      id: 'days',
      at: 0,
      caption: 'Lay the daily events out by date. A visit like this appears on several days: it is announced, it happens, it is followed up.',
      illustrative: true,
      camera: front(20, 0, -0.3),
      layout: 'timeline',
      subjects: [
        [dayX(0), 0, 0],
        [dayX(DAYS_SHOWN - 1), 0, 0],
        [0, AXIS_Y, 0],
      ],
      panel: {
        title: 'The problem',
        rows: [
          ['so far', 'one canonical event per event per day'],
          ['script', 'services/pipeline/events/consolidate_all_events.py'],
          ['compares', "every pair of a country's event embeddings, across all dates"],
        ],
        source: PAPER,
        anchor: 'step-5-cross-temporal-consolidation-stage-2a',
      },
    },
    {
      id: 'link',
      at: LINK_AT,
      caption: 'Events on different days that are close enough in meaning are linked under one master event, and a model checks each link.',
      camera: front(19, 0, -0.3),
      layout: 'linked',
      subjects: [
        [dayX(0), 0, 0],
        [dayX(DAYS_SHOWN - 1), 0, 0],
      ],
      panel: {
        title: 'Consolidation',
        rows: [
          ['threshold', `cosine similarity of at least ${say('eventSim')}`],
          ['marks', 'master_event_id on each child; NULL on the master'],
          ['validation', 'llm_deconflict_canonical_events.py confirms the group, picks the best name, splits wrong merges'],
        ],
        source: PAPER,
        anchor: 'step-5-cross-temporal-consolidation-stage-2a',
      },
    },
    {
      id: 'merge',
      at: MERGE_AT,
      caption: 'Mentions are merged onto the master. The visit is now one event spanning many days, still tied to every article behind it.',
      camera: front(11.5, dayX((first + last) / 2), y + 0.2),
      layout: 'linked',
      subjects: [
        [dayX(first) - 0.3, y, 0],
        [dayX(last) + 0.3, y, 0],
      ],
      panel: {
        title: 'Merging',
        rows: [
          ['script', 'services/pipeline/events/merge_canonical_events.py'],
          ['moves', 'daily_event_mentions from each child to its master'],
          ['result', `${say('events')} canonical events from ${say('documents')} documents`],
        ],
        source: PAPER,
        anchor: 'step-7-daily-mention-merging-stage-2c',
      },
    },
  ],
};
