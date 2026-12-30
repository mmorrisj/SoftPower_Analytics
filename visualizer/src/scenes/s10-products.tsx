import { say } from '../data/facts';
import { nextOf, PRODUCT_LINES, productLine, type ProductLine } from '../data/products';
import { SOURCE_RADIUS, SOURCES, SUPPLY_NODES } from '../field/layouts';
import { Label, Marker, Node, ProductCard, Ring, Segment, shown, StageBox } from '../scene/parts';
import { palette } from '../theme';
import { easeInOut, progressAt } from '../timeline/easing';
import { isNarrow } from '../ui/narrow';
import { AGENT, front, PAPER, PUBLICATION, RUNBOOK } from './shared';
import type { SceneScript, Vec3 } from './types';

const SUMMARIES_AT = 11;
const PUBLICATIONS_AT = 24;
const INSIGHT_AT = 37;
const REPORT_AT = 52;
const DURATION = 68;

/** Seconds after a step begins before its marker sets off, and the time it takes over the whole route. */
const SET_OFF = 2.6;
const TRAVEL = 6.4;

/** A phone held upright has height to spare and no width, so there the workflow is stretched upwards. */
const stretch = (y: number): number => (y + 0.7) * 1.9 - 1;
const PHONE_PRODUCT_Y = 7.6;
const PHONE_KEY_Y = 10.6;

/** The boxes in a long row take turns to sit higher and lower, or they would not fit side by side. A phone needs it for short rows too. */
const placeOf = (line: ProductLine, index: number, narrow: boolean): Vec3 => {
  const [x, row, z] = line.stages[index].at;
  const longRow = line.id === 'summaries' || line.id === 'publications' || (line.id === 'report' && index >= 6);
  const y = longRow || (narrow && index < 2) ? row + (index % 2 ? -0.7 : 0.7) : row;
  return [x, narrow ? stretch(y) : y, z];
};
const productAt = ({ product }: ProductLine, narrow: boolean): Vec3 => (narrow ? [product.at[0], PHONE_PRODUCT_Y, 0] : product.at);

/** One product line's workflow, with the visit travelling through it. */
function Workflow({ line, t, from, to }: { line: ProductLine; t: number; from: number; to: number }) {
  const narrow = isNarrow();
  const opacity = shown(t, from + 0.6, to);
  if (opacity <= 0.01) return null;
  const spots = line.stages.map((_, index) => placeOf(line, index, narrow));
  const end = productAt(line, narrow);
  const stops = [...line.route.map((stage) => spots[stage]), end];
  const along = progressAt(t, from + SET_OFF, TRAVEL) * (stops.length - 1);
  const leg = Math.min(Math.floor(along), stops.length - 2);
  const p = easeInOut(along - leg);
  const at: Vec3 = [stops[leg][0] + (stops[leg + 1][0] - stops[leg][0]) * p, stops[leg][1] + (stops[leg + 1][1] - stops[leg][1]) * p, 0];
  // A stage off the marker's route lights with the stage that hands on to it.
  const reached = (stage: number): number => {
    const onRoute = line.route.indexOf(stage);
    if (onRoute >= 0) return onRoute;
    const before = line.stages.findIndex((_, index) => nextOf(line, index).includes(stage));
    return before >= 0 ? reached(before) + 1 : 0;
  };
  const done = along >= stops.length - 1.4;
  return (
    <>
      {line.sources.map((source) =>
        line.feeds.map((stage) => <Segment key={`${source}-${stage}`} from={[SUPPLY_NODES[source][0], SUPPLY_NODES[source][1] + SOURCE_RADIUS, 0]} to={spots[stage]} colour={palette.document} opacity={opacity * 0.35} dashed />),
      )}
      {line.stages.map((_, index) => nextOf(line, index).map((next) => <Segment key={`${index}-${next}`} from={spots[index]} to={spots[next]} opacity={opacity * (along >= reached(index) ? 0.9 : 0.3)} width={1.5} />))}
      <Segment from={spots[line.route[line.route.length - 1]]} to={end} opacity={opacity * (done ? 0.9 : 0.3)} width={1.5} />
      <Marker at={at} opacity={opacity} />
      {line.stages.map((stage, index) => (
        <StageBox key={stage.name} at={spots[index]} name={stage.name} model={stage.model} lit={along + 0.05 >= reached(index) && t >= from + SET_OFF ? 1 : 0} opacity={opacity} />
      ))}
      <ProductCard at={end} title={line.product.title} where={line.product.where} opacity={opacity * (done ? 1 : 0.35)} />
    </>
  );
}

const RAIL_TOP = 4.3;
const RAIL_GAP = 1.15;
const RAIL_FROM = -1.6;
const RAIL_TO = 6.8;
const rails = PRODUCT_LINES.map((line, index) => ({
  line,
  y: RAIL_TOP - index * RAIL_GAP,
  stops: line.stages.map((_, k): Vec3 => [RAIL_FROM + ((RAIL_TO - RAIL_FROM) * k) / (line.stages.length - 1), RAIL_TOP - index * RAIL_GAP, 0]),
}));
const AGENT_Y = RAIL_TOP - PRODUCT_LINES.length * RAIL_GAP;

/** All the lines at once: a rail each, with a ring for every stage. */
function Overview({ t, narrow }: { t: number; narrow: boolean }) {
  const lift = (y: number) => (narrow ? stretch(y) : y);
  const opacity = shown(t, 1, SUMMARIES_AT);
  if (opacity <= 0.01) return null;
  return (
    <>
      {rails.map(({ line, y: railY, stops: flat }, index) => {
        const y = lift(railY);
        const stops = flat.map(([x]): Vec3 => [x, y, 0]);
        const run = progressAt(t, 2.4 + index * 0.5, 5.5);
        return (
          <group key={line.id}>
            <Label at={[-4.9, y, 0]} opacity={opacity} tone="strong">
              {line.name}
            </Label>
            <Segment from={stops[0]} to={stops[stops.length - 1]} opacity={opacity * 0.6} />
            {stops.map((at, k) => (
              <Ring key={k} at={at} radius={0.17} colour={line.stages[k].model ? palette.event : palette.edge} opacity={opacity * (run >= k / (stops.length - 1) ? 1 : 0.35)} width={2} />
            ))}
            <Marker at={[RAIL_FROM + (RAIL_TO - RAIL_FROM) * run, y, 0]} opacity={opacity} />
          </group>
        );
      })}
      <Label at={[-4.9, lift(AGENT_Y), 0]} opacity={opacity} tone="strong">
        agent answers
      </Label>
      <Label at={[(RAIL_FROM + RAIL_TO) / 2, lift(AGENT_Y), 0]} opacity={opacity} tone="muted">
        no fixed route: the next scene
      </Label>
    </>
  );
}

const STEPS_AT: Record<ProductLine['id'], [number, number]> = {
  summaries: [SUMMARIES_AT, PUBLICATIONS_AT],
  publications: [PUBLICATIONS_AT, INSIGHT_AT],
  insight: [INSIGHT_AT, REPORT_AT],
  report: [REPORT_AT, DURATION + 1],
};

function Extras({ t }: { t: number }) {
  const narrow = isNarrow();
  const sources = shown(t, 0.6);
  return (
    <>
      {SOURCES.map((source, index) => (
        <group key={source.name}>
          <Node at={SUPPLY_NODES[index]} radius={SOURCE_RADIUS} colour={palette.document} opacity={sources} />
          <Label at={[SUPPLY_NODES[index][0], SUPPLY_NODES[index][1] - SOURCE_RADIUS - 0.45 - (narrow && index % 2 ? 0.85 : 0), 0]} opacity={sources}>
            {source.name}
          </Label>
        </group>
      ))}
      <Label at={[0, narrow ? PHONE_KEY_Y : 5.6, 0]} opacity={sources}>
        <span className="key-model">green: a model does the work</span> · grey: plain code
      </Label>
      <Overview t={t} narrow={narrow} />
      {PRODUCT_LINES.map((line) => (
        <Workflow key={line.id} line={line} t={t} from={STEPS_AT[line.id][0]} to={STEPS_AT[line.id][1]} />
      ))}
    </>
  );
}

const camera = front(23.5, 0, 0.2);
const subjects: Vec3[] = [
  [-7.6, 0, 0],
  [7.4, 0, 0],
  [0, 5.8, 0],
  [0, SUPPLY_NODES[0][1] - 1.5, 0],
];
const stagesOf = (id: ProductLine['id'], model: boolean): string =>
  productLine(id)
    .stages.filter((stage) => (stage.model === true) === model)
    .map((stage) => stage.name)
    .join(', ');

export const products: SceneScript = {
  id: 'products',
  number: 10,
  title: 'How each product is made',
  principle: 'Five product lines, each with its own workflow over the same data. Some stages use a model, and the rest are plain code.',
  duration: DURATION,
  Extras,
  steps: [
    {
      id: 'lines',
      at: 0,
      caption: 'Everything built so far now feeds five product lines. Each has its own workflow, and only some of its stages use a model.',
      camera,
      layout: 'products',
      subjects,
      panel: {
        title: 'Five product lines',
        rows: [
          ['period summaries', 'what happened, by day, week, month and year'],
          ['Word publications', 'a country and a period, ready to review and send'],
          ['insight reports', 'long assessments by actor, category and recipient'],
          ['reports on request', 'a validated report on the scope an analyst picks'],
          ['agent answers', 'a reply to one question'],
        ],
        note: 'The discs are the data the earlier scenes built. The yellow marker stands for the visit, on its way into each product.',
        source: PAPER,
        anchor: 'generated-insight-reports',
        alsoSource: AGENT,
        alsoAnchor: 'execution-paths',
      },
    },
    {
      id: 'summaries',
      at: SUMMARIES_AT,
      caption: 'Summaries build upwards. The articles on an event become a daily summary, days become a week, weeks a month, and months a year.',
      camera,
      layout: 'madeSummaries',
      subjects,
      panel: {
        title: 'Period summaries',
        rows: [
          ['reads', 'master events and the articles behind them'],
          ['each level', 'is written from the level below it, not from the articles again'],
          ['scripts', 'generate_daily_summaries.py, then weekly, monthly and yearly'],
          ['then', 'each summary is scored for materiality and embedded for search'],
          ['writes', 'event_summaries, with event_source_links back to the articles'],
        ],
        source: RUNBOOK,
        anchor: '7-summaries',
        alsoSource: PAPER,
        alsoAnchor: 'step-9-summary-generation',
      },
    },
    {
      id: 'publications',
      at: PUBLICATIONS_AT,
      caption: 'The Word publication starts from those summaries. A model merges repeats and picks the supporting articles. Code builds the files.',
      camera,
      layout: 'madePublications',
      subjects,
      panel: {
        title: 'Word publications',
        rows: [
          ['script', 'services/publication/generate_publication.py'],
          ['by a model', stagesOf('publications', true)],
          ['by code', stagesOf('publications', false)],
          ['reviewer copy', 'citations shown under every section, for checking'],
          ['summary copy', 'clean text, with the citations as end notes'],
        ],
        source: PUBLICATION,
        anchor: 'step-by-step-process',
      },
    },
    {
      id: 'insight',
      at: INSIGHT_AT,
      caption: 'Insight reports are investigations. Threads work in parallel, then verifiers try to refute every finding before it is written up.',
      camera,
      layout: 'madeInsight',
      subjects,
      panel: {
        title: 'Insight reports',
        rows: [
          ['written with', 'Claude Fable, reading the database directly'],
          ['first', 'the tables that separate own media from third-party coverage are rebuilt'],
          ['each thread', 'returns findings with the queries and event ids behind them'],
          ['refuting', 'do the numbers reproduce, and could the mix of sources alone explain it?'],
          ['theater report', `${say('findings')} findings checked: ${say('revised')} revised, ${say('refuted')} refuted`],
        ],
        source: PAPER,
        anchor: 'the-agentic-investigation-pipeline',
      },
    },
    {
      id: 'report',
      at: REPORT_AT,
      caption: 'A report on request runs a fixed set of stages. Code ranks and compares, a model writes and cites, and code makes the last check.',
      camera,
      layout: 'madeReport',
      subjects,
      panel: {
        title: 'Reports on request',
        rows: [
          ['endpoint', 'POST /api/agent/workflows/report/stream'],
          ['stages', `${say('reportStages')}, each run only after the ones it depends on`],
          ['by a model', stagesOf('report', true)],
          ['by code', stagesOf('report', false)],
          ['last check', 'no model: it looks for citations to articles that do not exist'],
          ['code', 'agent/workflows/report/'],
        ],
        source: AGENT,
        anchor: 'execution-paths',
      },
    },
  ],
};
