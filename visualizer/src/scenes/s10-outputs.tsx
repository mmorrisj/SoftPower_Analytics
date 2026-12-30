import { say, SCOPE_NOTE } from '../data/facts';
import { agentAsks } from '../data/illustrative';
import { SOURCE_NODES, SOURCE_RADIUS, SOURCES } from '../field/layouts';
import { Arc, ExampleLabel, Label, Node, Ring, Segment, shown } from '../scene/parts';
import { palette } from '../theme';
import { progressAt } from '../timeline/easing';
import { AGENT, front, PAPER } from './shared';
import { isNarrow } from '../ui/narrow';
import type { SceneScript, Vec3 } from './types';

const WORKFLOW_AT = 10;
const AGENT_AT = 21;
const ANOTHER_AT = 32;
const DOCTRINE_AT = 43;
const TRACE_AT = 54;

/** The report workflow's stages, in the order agent/workflows/report/pipeline.py runs them. */
const STAGES = ['query_interpreter', 'data_qa', 'event_prioritizer', 'anomaly', 'comparative_context', 'trajectory', 'event_narrator', 'claim_extractor', 'sourcing_claims', 'entity_curator', 'sourcing_entities', 'validator'];
const TRACK_Y = 3.3;
const LEFT = SOURCE_NODES[0][0];
const RIGHT = SOURCE_NODES[SOURCE_NODES.length - 1][0];
const stations: Vec3[] = STAGES.map((_, index) => [LEFT + ((RIGHT - LEFT) * index) / (STAGES.length - 1), TRACK_Y, 0]);
/** Seconds between one stage lighting and the next. */
const STAGE_EVERY = 0.45;

const AGENT_NODE: Vec3 = [0, -3.5, 0];
const ASK: Vec3 = [0, -5.0, 0];
/** The corner the report offer turns at, on its way from the agent up to the start of the workflow. */
const OFFER_X = LEFT - 1.9;

const CHAIN: { at: Vec3; name: string }[] = [
  { at: [-3.9, TRACK_Y, 0], name: 'a finding' },
  { at: [-1.3, TRACK_Y, 0], name: 'master event' },
  { at: [1.3, TRACK_Y, 0], name: 'daily mentions' },
  { at: [3.9, TRACK_Y, 0], name: 'source articles' },
];

const top = (node: Vec3): Vec3 => [node[0], node[1] + SOURCE_RADIUS, 0];
/** Where a line from the agent stops: under the source's name, so it never crosses it. */
const under = (node: Vec3, drop: number): Vec3 => [node[0], node[1] - SOURCE_RADIUS - drop, 0];

function Extras({ t }: { t: number }) {
  const sources = shown(t, 1.2);
  const workflow = shown(t, WORKFLOW_AT + 0.5, TRACE_AT);
  const agent = shown(t, AGENT_AT + 0.5, TRACE_AT);
  // Which question is being asked decides which sources are lit.
  const asks = [shown(t, AGENT_AT + 1.5, ANOTHER_AT), shown(t, ANOTHER_AT + 1.5, DOCTRINE_AT)];
  const offer = shown(t, DOCTRINE_AT + 2, TRACE_AT);
  // Six names do not fit side by side on a phone, so every other one sits a line lower there.
  const narrow = isNarrow();
  return (
    <>
      {SOURCES.map((source, index) => {
        const at = SOURCE_NODES[index];
        const drop = 0.45 + (narrow && index % 2 ? 0.85 : 0);
        const lit = Math.max(...asks.map((ask, which) => (agentAsks[which].sources.some((called) => called === index) ? ask : 0)));
        return (
          <group key={source.name}>
            <Node at={at} radius={SOURCE_RADIUS} colour={palette.document} opacity={sources} />
            <Ring at={at} radius={SOURCE_RADIUS + 0.12} colour={palette.event} opacity={lit} width={2} />
            <Label at={[at[0], at[1] - SOURCE_RADIUS - drop, 0]} opacity={sources} tone={lit > 0.5 ? 'event' : 'plain'}>
              {source.name}
            </Label>
            {/* The fixed workflow always draws on everything. */}
            <Segment from={top(at)} to={[at[0], TRACK_Y - 0.25, 0]} colour={palette.edge} opacity={workflow * 0.5} />
            {agentAsks.map((ask, which) =>
              ask.sources.some((called) => called === index) ? (
                <Arc key={which} from={AGENT_NODE} to={under(at, drop + 0.35)} lift={0} colour={palette.event} progress={progressAt(t, (which ? ANOTHER_AT : AGENT_AT) + 2 + ask.sources.indexOf(index as never) * 0.7, 0.8)} opacity={asks[which]} />
              ) : null,
            )}
          </group>
        );
      })}

      <Segment from={stations[0]} to={stations[stations.length - 1]} colour={palette.edge} opacity={workflow} />
      {stations.map((at, index) => (
        <Ring key={index} at={at} radius={0.16} colour={palette.caseDoc} opacity={Math.min(workflow, 0.25 + 0.75 * progressAt(t, WORKFLOW_AT + 2 + index * STAGE_EVERY, 0.4))} width={2} />
      ))}
      <Label at={[0, TRACK_Y + 0.75, 0]} opacity={workflow} tone="case">
        report workflow: fixed stages, in a fixed order
      </Label>
      <Label at={[RIGHT + 0.2, TRACK_Y - 0.6, 0]} opacity={Math.min(workflow, shown(t, WORKFLOW_AT + 2 + STAGES.length * STAGE_EVERY))} tone="strong" keepInView>
        validated report
      </Label>

      <Node at={AGENT_NODE} radius={0.6} colour={palette.event} opacity={agent * 2} />
      <Ring at={AGENT_NODE} radius={0.6} colour={palette.event} opacity={agent} width={2} />
      <Label at={[AGENT_NODE[0] + 1.3, AGENT_NODE[1], 0]} opacity={agent} tone="event">
        agent
      </Label>
      {agentAsks.map((ask, which) => (
        <ExampleLabel key={which} at={ASK} opacity={asks[which]} tone="strong" item={ask} prefix="question: " keepInView />
      ))}

      <Segment from={[AGENT_NODE[0] - 0.6, AGENT_NODE[1] - 0.25, 0]} to={[OFFER_X, AGENT_NODE[1] - 0.25, 0]} colour={palette.caseDoc} opacity={offer} dashed />
      <Segment from={[OFFER_X, AGENT_NODE[1] - 0.25, 0]} to={[OFFER_X, TRACK_Y, 0]} colour={palette.caseDoc} opacity={offer} dashed />
      <Segment from={[OFFER_X, TRACK_Y, 0]} to={stations[0]} colour={palette.caseDoc} opacity={offer} dashed />
      <Label at={[OFFER_X + 3.2, AGENT_NODE[1] - (narrow ? 1.7 : 0.9), 0]} opacity={offer} tone="case" keepInView>
        offers the full report; it runs only when the analyst says so
      </Label>

      {CHAIN.map((link, index) => (
        <group key={link.name}>
          <Label at={[link.at[0], link.at[1] + (index % 2 ? (narrow ? 1.35 : 0.95) : 0.45), 0]} opacity={shown(t, TRACE_AT + 1 + index * 0.9)} tone={index === 0 ? 'case' : 'plain'}>
            {link.name}
          </Label>
          {index > 0 && <Arc from={CHAIN[index - 1].at} to={link.at} lift={-0.35} colour={palette.caseDoc} progress={progressAt(t, TRACE_AT + 0.6 + index * 0.9, 0.8)} />}
        </group>
      ))}
    </>
  );
}

const camera = front(23, 0, -0.5);
const subjects: Vec3[] = [
  [OFFER_X, 0, 0],
  [RIGHT + 1.1, 0, 0],
  [0, TRACK_Y + 0.9, 0],
  [0, ASK[1] - 0.2, 0],
];

export const outputs: SceneScript = {
  id: 'outputs',
  number: 10,
  title: 'What comes out',
  principle: 'A fixed workflow writes the report. An agent decides which data each question needs. Both trace back to the articles.',
  duration: 65,
  Extras,
  steps: [
    {
      id: 'two',
      at: 0,
      caption: 'Everything built so far is now a set of data sources. It leaves the system one of two ways: a fixed report workflow, or an agent.',
      camera,
      layout: 'outputs',
      subjects,
      panel: {
        title: 'Two ways out',
        rows: [
          ['fixed workflow', 'a validated report, built the same way every time'],
          ['agent', 'an answer to whatever the analyst asks, built from the sources that question needs'],
          ['also', 'period summaries and the dashboard read the same tables directly'],
        ],
        note: 'Each disc is one kind of data the earlier scenes produced. The dots are the same documents as before.',
        source: AGENT,
        anchor: 'execution-paths',
        alsoSource: PAPER,
        alsoAnchor: 'interactive-visualization',
      },
    },
    {
      id: 'workflow',
      at: WORKFLOW_AT,
      caption: 'The report workflow runs the same stages in the same order every time, and ends by checking each claim against its sources.',
      camera,
      layout: 'outputs',
      subjects,
      panel: {
        title: 'The fixed workflow',
        rows: [
          ['endpoint', 'POST /api/agent/workflows/report/stream'],
          ['stages', `${say('reportStages')}, each run only after the ones it depends on`],
          ['order', 'retrieval, narration, sourcing, QA, hallucination validation'],
          ['code', 'agent/workflows/report/'],
        ],
        code: STAGES.join('\n'),
        source: AGENT,
        anchor: 'execution-paths',
      },
    },
    {
      id: 'agent',
      at: AGENT_AT,
      caption: 'The agent works the other way round. It reads the question first, then decides which data sources it needs to answer it.',
      camera,
      layout: 'outputsAsked',
      subjects,
      panel: {
        title: 'The agent',
        rows: [
          ['endpoint', 'POST /api/agent/converse/stream'],
          ['loop', 'reason, call a tool, read what comes back, repeat until it can answer'],
          ['tools', 'a curated registry that only pulls data; the model writes the answer itself'],
          ['code', 'agent/orchestrator.py, agent/tools/'],
        ],
        example: agentAsks[0].example,
        source: AGENT,
        anchor: 'execution-paths',
      },
    },
    {
      id: 'another',
      at: ANOTHER_AT,
      caption: 'A different question sends it to different sources. No route is fixed in advance, and every tool call it makes is recorded.',
      camera,
      layout: 'outputsAskedAgain',
      subjects,
      panel: {
        title: 'A different question',
        rows: [
          ['recorded in', 'agent_tool_calls, one row per call; agent_runs, one per run'],
          ['document_search', 'the hybrid search in services/chat/rag_service.py, used only when articles are needed'],
        ],
        example: agentAsks[1].example,
        source: AGENT,
        anchor: 'tool-registries-agenttools',
      },
    },
    {
      id: 'doctrine',
      at: DOCTRINE_AT,
      caption: 'Its tools carry the bias controls from the last scene, so it cannot answer from raw counts. And it can offer the full report workflow.',
      camera,
      layout: 'outputs',
      subjects,
      panel: {
        title: 'Doctrine in the tools',
        rows: [
          ['provenance_stats', 'the self-reported against third-party split'],
          ['initiative_ledger', 'named initiatives that pass the corroboration gate'],
          ['search_insight_reports', 'the verified reports, which the agent is told to check first'],
          ['propose_report', 'checks a report scope and offers it; the workflow runs only when the analyst clicks'],
        ],
        source: AGENT,
        anchor: 'tool-registries-agenttools',
      },
    },
    {
      id: 'trace',
      at: TRACE_AT,
      caption: 'Either way, every number can be walked back: finding, event, daily mention, article. That chain is the reason to trust the picture.',
      camera,
      layout: 'outputs',
      subjects,
      panel: {
        title: 'Traceability',
        rows: [
          ['kept at every stage', 'the ids of the source articles'],
          ['reports written with', 'Claude Fable'],
          ['published assessments', `${say('findings')} findings put to adversarial verification: ${say('revised')} revised, ${say('refuted')} refuted`],
        ],
        code: 'report finding\n  -> canonical_events\n  -> daily_event_mentions.doc_ids\n  -> documents',
        note: SCOPE_NOTE,
        source: PAPER,
        anchor: 'in-app-delivery-with-evidence-tracing',
      },
    },
  ],
};
