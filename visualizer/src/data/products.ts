import type { Vec3 } from '../scenes/types';

/**
 * The workflow behind each product line, as the repository runs it. `file` is
 * the code for a stage, where it has a file of its own; products.test.ts checks
 * that it exists, and for the report workflow that `model` is right.
 */
export interface Stage {
  name: string;
  at: Vec3;
  /** A language model does the work here. Otherwise it is plain code. */
  model?: true;
  /** Stages this one hands on to, by position in the list. Left out, it is the next one. */
  to?: readonly number[];
  file?: string;
  /** The batch job a model runs, for a stage of a refresh. */
  job?: string;
}

export interface Flow {
  id: string;
  /** The name in the overview. */
  name: string;
  stages: readonly Stage[];
  /** What comes out, and where it ends up. */
  product: { title: string; where: string; at: Vec3 };
  /** Data sources it reads (none for a refresh), by position in SOURCES (field/layouts.ts), and the stages they feed. */
  sources: readonly number[];
  feeds: readonly number[];
  /** The stages the marker visits, in order. */
  route: readonly number[];
}

export interface ProductLine extends Flow {
  id: 'summaries' | 'publications' | 'insight' | 'report';
}

const SUMMARIES = 'services/pipeline/summaries/';
const PUBLICATION = 'services/publication/';
const REPORT = 'agent/workflows/report/stages/';
const ROW = 2.2;
const row = (index: number): Vec3 => [-7 + index * 2.15, ROW, 0];
const lower = (index: number): Vec3 => [-7 + index * 2.15, 0, 0];

export const PRODUCT_LINES: readonly ProductLine[] = [
  {
    id: 'summaries',
    name: 'period summaries',
    stages: [
      { name: 'each day', at: row(0), model: true, file: `${SUMMARIES}generate_daily_summaries.py` },
      { name: 'each week', at: row(1), model: true, file: `${SUMMARIES}generate_weekly_summaries.py` },
      { name: 'each month', at: row(2), model: true, file: `${SUMMARIES}generate_monthly_summaries.py` },
      { name: 'each year', at: row(3), model: true, file: `${SUMMARIES}generate_yearly_summaries.py` },
      { name: 'score', at: row(4), model: true, file: `${SUMMARIES}score_materiality.py` },
      { name: 'index', at: row(5), file: 'services/pipeline/embeddings/embed_event_summaries.py', to: [] },
    ],
    product: { title: 'Summaries', where: 'in the app and in search', at: [6.6, ROW, 0] },
    sources: [3, 5],
    feeds: [0],
    route: [0, 1, 2, 3, 4, 5],
  },
  {
    id: 'publications',
    name: 'Word publications',
    stages: [
      { name: 'fetch summaries', at: row(0), file: `${PUBLICATION}query_builder.py` },
      { name: 'group by category', at: row(1), file: `${PUBLICATION}publication_service.py` },
      { name: 'merge repeats', at: row(2), model: true, file: `${PUBLICATION}summary_generator.py` },
      { name: 'find sources', at: row(3), model: true, file: `${PUBLICATION}summary_generator.py` },
      { name: 'write title', at: row(4), model: true, file: `${PUBLICATION}summary_generator.py` },
      { name: 'build files', at: row(5), file: `${PUBLICATION}document_builder.py`, to: [] },
    ],
    product: { title: 'Two Word files', where: 'one for reviewers, one to send', at: [6.6, ROW, 0] },
    sources: [3, 5],
    feeds: [0, 3],
    route: [0, 1, 2, 3, 4, 5],
  },
  {
    id: 'insight',
    name: 'insight reports',
    stages: [
      { name: 'rebuild tables', at: [-7, ROW, 0], file: 'docs/reports/_derived/build_analytics.py' },
      { name: 'set baseline', at: [-4.6, ROW, 0], model: true, to: [2, 3, 4, 5, 6] },
      { name: 'influence', at: [-1.7, ROW + 2.2, 0], model: true, to: [7] },
      { name: 'rivals', at: [-1.7, ROW + 1.1, 0], model: true, to: [7] },
      { name: 'networks', at: [-1.7, ROW, 0], model: true, to: [7] },
      { name: 'timing', at: [-1.7, ROW - 1.1, 0], model: true, to: [7] },
      { name: 'initiatives', at: [-1.7, ROW - 2.2, 0], model: true, to: [7] },
      { name: 'try to refute', at: [1.2, ROW, 0], model: true },
      { name: 'write up', at: [3.1, ROW + 1.1, 0], model: true },
      { name: 'look for gaps', at: [3.8, ROW - 1.4, 0], model: true, to: [] },
    ],
    product: { title: 'Insight reports', where: 'in the app, with their evidence', at: [6.8, ROW, 0] },
    sources: [1, 2, 3, 4, 5],
    feeds: [0],
    route: [0, 1, 6, 7, 8, 9],
  },
  {
    id: 'report',
    name: 'reports on request',
    stages: [
      { name: 'read request', at: [-7, 3.3, 0], file: `${REPORT}query_interpreter.py` },
      { name: 'check data', at: [-4.6, 3.3, 0], file: `${REPORT}data_qa.py`, to: [2, 4, 5] },
      { name: 'rank events', at: [-1.7, 4.4, 0], file: `${REPORT}event_prioritizer.py`, to: [3, 6] },
      { name: 'spot anomalies', at: [1.6, 4.4, 0], file: `${REPORT}anomaly.py`, to: [] },
      { name: 'compare', at: [-1.7, 3.3, 0], file: `${REPORT}comparative_context.py`, to: [] },
      { name: 'direction', at: [-1.7, 2.2, 0], file: `${REPORT}trajectory.py`, to: [] },
      { name: 'write events', at: lower(0), model: true, file: `${REPORT}event_narrator.py` },
      { name: 'list claims', at: lower(1), model: true, file: `${REPORT}claim_extractor.py` },
      { name: 'cite claims', at: lower(2), model: true, file: `${REPORT}sourcing_claims.py` },
      { name: 'pick people', at: lower(3), model: true, file: `${REPORT}entity_curator.py` },
      { name: 'cite people', at: lower(4), model: true, file: `${REPORT}sourcing_entities.py` },
      { name: 'validate', at: lower(5), file: `${REPORT}validator.py`, to: [] },
    ],
    product: { title: 'Validated report', where: 'streamed to the agent page', at: [6.6, 0, 0] },
    sources: [3, 4, 5],
    feeds: [6],
    route: [0, 1, 2, 6, 7, 8, 9, 10, 11],
  },
];

const BATCH = 'services/pipeline/';
const upper = (index: number): Vec3 => [-7 + index * 2.7, 3, 0];
const under = (index: number): Vec3 => [-7 + index * 2.7, 0, 0];

/** What a new batch goes through (docs/PIPELINE_REFRESH_RUNBOOK.md). */
export const NEW_BATCH: Flow = {
  id: 'batch',
  name: 'a new batch',
  stages: [
    { name: 'load', at: upper(0), file: `${BATCH}ingestion/dsr.py` },
    { name: 'embed', at: upper(1), file: `${BATCH}embeddings/embed_missing_documents.py` },
    { name: 'name events', at: upper(2), model: true, job: 'event_rename' },
    { name: 'cluster days', at: upper(3), file: `${BATCH}events/batch_cluster_events.py` },
    { name: 'check clusters', at: upper(4), model: true, job: 'cluster_deconflict' },
    { name: 'link days', at: under(0), file: `${BATCH}events/consolidate_all_events.py` },
    { name: 'check links', at: under(1), model: true, job: 'canonical_deconflict' },
    { name: 'score', at: under(2), model: true, job: 'score_materiality' },
    { name: 'people', at: under(3), model: true, job: 'daily_entity_extract' },
    { name: 'summaries', at: under(4), model: true, job: 'score_summary_materiality', to: [] },
  ],
  product: { title: 'Updated events', where: 'the old ones, plus what is new', at: [6.7, 0, 0] },
  sources: [],
  feeds: [],
  route: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
};

export const REBUILD: Flow = {
  id: 'rebuild',
  name: 'the reports',
  stages: [
    { name: 'move the window', at: row(0) },
    { name: 'rebuild tables', at: row(1), file: 'docs/reports/_derived/build_analytics.py' },
    { name: 'redraw charts', at: row(2), file: 'docs/reports/_derived/analyze_theater.py' },
    { name: 'review the text', at: row(3), model: true },
    { name: 'note changes', at: row(4), file: 'docs/reports/_derived/manifest.md' },
    { name: 'release', at: row(5), file: 'scripts/docker/push-to-registry.sh', to: [] },
  ],
  product: { title: 'New edition', where: 'every report, same address', at: [6.6, ROW, 0] },
  sources: [],
  feeds: [],
  route: [0, 1, 2, 3, 4, 5],
};

export const productLine = (id: ProductLine['id']): ProductLine => PRODUCT_LINES.find((line) => line.id === id)!;
/** The stages a stage hands on to. */
export const nextOf = (line: Pick<Flow, 'stages'>, index: number): readonly number[] => line.stages[index].to ?? [index + 1];
