import { buildCorpus, CASE_EVENT, SPLIT_DAY } from '../data/corpus';
import { clusterCentres, eventPlaces } from '../field/layouts';
import { effects } from '../theme';
import type { CameraPose, Vec3 } from './types';

/** Documents the panels cite. */
export const PAPER = 'docs/Soft_Power_Analytics_White_Paper.md';
export const REPORTS = 'docs/reports/README.md';
export const CHINA = 'docs/reports/china/report.md';
export const RUNBOOK = 'docs/PIPELINE_REFRESH_RUNBOOK.md';
export const PUBLICATION = 'services/publication/README.md';
export const THEATER = 'docs/reports/mena_theater/report.md';
export const MANIFEST = 'docs/reports/_derived/manifest.md';
export const AGENT = 'agent/README.md';
export const FINDINGS = 'evals/FINDINGS.md';
export const EVALS = 'evals/README.md';

/** A view from straight in front, `distance` away, centred on (x, y). */
export const front = (distance: number, x = 0, y = 0): CameraPose => ({ position: [x, y, distance], target: [x, y, 0] });
/** A view from wherever, at whatever. */
export const view = (position: Vec3, target: Vec3): CameraPose => ({ position, target });

/** Events sit in the same places whatever the effects mode, so scenes can measure from the full set. */
export const corpus = buildCorpus(effects.full.documents);
export const centres = clusterCentres(corpus);
export const places = eventPlaces(corpus);
export const caseEvent = corpus.events[CASE_EVENT];
export { CASE_EVENT, SPLIT_DAY };
