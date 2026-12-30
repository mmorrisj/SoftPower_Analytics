/**
 * Every published figure the site shows. Each is copied as printed from a
 * document in this repository, and facts.test.ts fails if it is no longer
 * there. When a refresh changes a figure, update it here.
 */
export interface Fact {
  /** As shown on screen, exactly as the source prints it ("about" stands for the source's ~). */
  value: string;
  /** The exact text searched for in the source, when the value alone would be too short to be sure of. */
  find?: string;
  /** Path from the repository root. */
  source: string;
  asOf: string;
}

const PAPER = 'docs/Soft_Power_Analytics_White_Paper.md';
const REPORTS = 'docs/reports/README.md';
const CHINA = 'docs/reports/china/report.md';
const THEATER = 'docs/reports/mena_theater/report.md';
const RECIPIENTS = 'docs/reports/by_recipient/README.md';
const MANIFEST = 'docs/reports/_derived/manifest.md';
const AGENT = 'agent/README.md';
const FINDINGS = 'evals/FINDINGS.md';

const paper = (value: string, find?: string): Fact => ({ value, find, source: PAPER, asOf: 'White paper v6.1' });
const reports = (value: string, find?: string): Fact => ({ value, find, source: REPORTS, asOf: 'Reports, window to 2026-08-31' });
const agent = (value: string, find?: string): Fact => ({ value, find, source: AGENT, asOf: 'Agent README' });
const china = (value: string, find?: string): Fact => ({ value, find, source: CHINA, asOf: 'China report, window to 2026-08-31' });

const theater = (value: string, find?: string): Fact => ({ value, find, source: THEATER, asOf: 'Theater report, window to 2026-08-31' });
const manifest = (value: string, find?: string): Fact => ({ value, find, source: MANIFEST, asOf: 'Refresh log' });
const check = (value: string, find?: string): Fact => ({ value, find, source: FINDINGS, asOf: 'Evaluation, July 2026' });

export const facts = {
  // Scale of the corpus and what is derived from it.
  documents: paper('about 765K', '~765K documents'),
  events: paper('about 11K', '~11K canonical events'),
  entities: paper('about 13.5K', '~13.5K resolved entities'),
  embeddings: paper('659K+', '659K+ vector embeddings'),
  embedDim: paper('768', '768-dim'),
  categories: paper('4', '4 instrument categories'),
  initiators: paper('5', '5 initiating powers'),
  recipients: { value: '18', find: '18 recipient reports', source: RECIPIENTS, asOf: 'Reports by recipient' },
  categoryF1: paper('0.865', 'GPT-4 category F1 0.865'),
  batchTypes: paper('17', '17 batch job types'),
  // Thresholds.
  eps: paper('0.15', 'eps=0.15'),
  eventSim: paper('0.85', 'embedding similarity ≥0.85'),
  entitySim: paper('0.88', 'embedding similarity ≥0.88'),
  gateShare: paper('≥50%', '≥50% third-party coverage'),
  gateOutlets: paper('≥3', '≥3 independent outlets'),
  // Materiality.
  scoreScale: paper('1.0-10.0', 'material_score (1.0-10.0)'),
  scoreMean: paper('4.7', 'mean near 4.7'),
  band1: paper('< $1M', '| 1-2 | Routine diplomatic activity | < $1M |'),
  band2: paper('$1M - $50M', '| 3-4 | Notable but limited impact | $1M - $50M |'),
  band3: paper('$50M - $500M', '| 5-6 | Significant regional event | $50M - $500M |'),
  band4: paper('$500M - $5B', '| 7-8 | Major bilateral development | $500M - $5B |'),
  band5: paper('> $5B', '| 9-10 | Strategic/transformative event | > $5B |'),
  // What is watched for: corroborated documents a month, June to August 2026.
  trendJordan: theater('72 → 118 → 705', 'China→Jordan 72 → 118 → 705'),
  trendEgypt: theater('48 → 94 → 151', '(48 → 94 → 151 corroborated docs'),
  trendIraq: theater('16 → 26 → 28', '16 → 26 → 28 corroborated docs'),
  trendLibya: theater('33 → 32 → 15', '33 → 32 → 15 corroborated docs'),
  trendYemen: theater('15 → 52 → 13', '15 → 52 → 13 corroborated docs'),
  changeZ: theater('2.5', '|z|≥2.5'),
  // The corpus after each refresh.
  corpusJuly: manifest('765K', '(765K docs;'),
  corpusAugust: manifest('779K', '779K-doc corpus'),
  corpusLateAugust: manifest('796K', '796K-doc corpus'),
  corpusSeptember: manifest('804K', '804K-doc corpus'),
  corpusLateSeptember: manifest('811K', '811K-doc corpus'),
  lastBatch: manifest('6,968', '+6,968 from the 09-09'),
  // Entities.
  roles: paper('14', 'Role Labels (14 Types)'),
  relationTypes: paper('9', 'Relationship Types (9 Types)'),
  entityTypes: paper('5', '5 core entity types'),
  // Report verification.
  reportStages: agent('12', 'Fixed 12-stage validated report DAG'),
  findings: paper('57', '57 generated findings'),
  revised: paper('14', '14 revised'),
  refuted: paper('0', '0 refuted'),
  // Raw volume against corroborated volume.
  rawIran: reports('85,595', '| **Iran** | 85,595 |'),
  rawTurkey: reports('44,375', '| **Turkey** | 44,375 |'),
  rawChina: reports('31,664', '| **China** | 31,664 |'),
  rawRussia: reports('27,943', '| **Russia** | 27,943 |'),
  corTurkey: reports('37,636', '**37,636**'),
  corChina: reports('27,219', '**27,219**'),
  corRussia: reports('25,489', '**25,489**'),
  corIran: reports('14,376', '**14,376**'),
  selfIran: reports('0.83', '**0.83**'),
  selfShareIran: reports('83%', '83% of its footprint is Iranian state media'),
  iranOutlets: reports('82', '82 Iran-geofocus outlets'),
  windowStart: reports('2024-08-01', '2024-08-01 to 2026-08-31'),
  windowEnd: reports('2026-08-31', '2024-08-01 to 2026-08-31'),
  // The pipeline's checks on itself, July 2026.
  checkSalience: check('75/75', 'positive-salience stability 75/75'),
  checkCategory: check('0.87', 'category F1 0.87'),
  checkCitations: check('100%', 'citation validity 100%'),
  checkRefusals: check('2/2', 'out-of-corpus refusal 2/2'),
  checkEvidence: check('0.15', 'event-evidence recall@50 only 0.15'),
  checkEvidenceDepth: check('50', 'Event-evidence recall@50 = 0.15'),
  checkGrounded: check('0.69', 'groundedness mean 0.69'),
  checkClaims: check('40%', 'claim citation coverage 40% (<60% threshold)'),
  checkClaimsNeeded: check('60%', 'claim citation coverage 40% (<60% threshold)'),
  checkInvented: check('2', '2 hallucinated-citation attempts'),
  coveredBefore: check('23%', '(was 9,484 covering 23%)'),
  coveredAfter: check('100%', 'masters covering 100% of clustered'),
  // The case: King Abdullah II's state visit to Beijing.
  caseMonth: china('August 2026', 'August 2026 (now in-window)'),
  agreements: china('24', '24 reported bilateral agreements'),
  jordanBefore: china('118', 'from 118 to **705 corroborated docs**'),
  jordanAfter: china('705', 'from 118 to **705 corroborated docs**'),
  jordanTotal: china('2,607', '2,607 vs 2,511 in-window'),
  saudiTotal: china('2,511', '2,607 vs 2,511 in-window'),
  chinaAugust: china('1,214', '**1,214 docs (+61% on July\'s 753)**'),
  chinaJuly: china('753', '**1,214 docs (+61% on July\'s 753)**'),
  chinaRise: china('+61%', '**1,214 docs (+61% on July\'s 753)**'),
  potashStake: china('28%', '28% stake in Arab Potash Company'),
} as const satisfies Record<string, Fact>;

/** What period or edition each cited document describes, shown beside its link. */
export const AS_OF: Readonly<Record<string, string>> = {
  [PAPER]: 'v6.1, 23 months of coverage',
  [REPORTS]: 'window to 2026-08-31',
  [CHINA]: 'window to 2026-08-31',
  [THEATER]: 'window to 2026-08-31',
  [FINDINGS]: 'tests run in July 2026',
};

export type FactId = keyof typeof facts;

export const fact = (id: FactId): Fact => facts[id];

/** The printed value alone, for use inside a sentence or a table row. */
export const say = (id: FactId): string => facts[id].value;

/** The figures in a printed run, such as "72 → 118 → 705". */
export const run = (id: FactId): number[] => facts[id].value.split('→').map((part) => Number(part.replace(/[^0-9.]/g, '')));

/** A printed figure as a number, for sizing a bar. */
export function number(id: FactId): number {
  return Number(facts[id].value.replace(/[^0-9.]/g, ''));
}

/** The report's scope note, repeated wherever findings are shown. */
export const SCOPE_NOTE =
  'These are AI-assisted analytical products generated from open-source media with automated verification. They are not intelligence community products and do not represent IC tradecraft or review standards.';
