import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { facts } from './facts';
import { NEW_BATCH, nextOf, PRODUCT_LINES, productLine, REBUILD } from './products';

const root = resolve(__dirname, '../../..');
const read = (path: string) => readFileSync(resolve(root, path), 'utf8');

describe.each([...PRODUCT_LINES, NEW_BATCH, REBUILD])('the $id workflow', (line) => {
  it('names only code that exists', () => {
    for (const { name, file } of line.stages) if (file) expect(existsSync(resolve(root, file)), `${name}: ${file}`).toBe(true);
  });

  it('hands on only to stages it has, and the marker follows those links', () => {
    line.stages.forEach((_, index) => nextOf(line, index).forEach((next) => expect(line.stages[next]).toBeDefined()));
    line.route.slice(1).forEach((stage, k) => expect(nextOf(line, line.route[k]), `${line.stages[line.route[k]].name} to ${line.stages[stage].name}`).toContain(stage));
  });
});

describe('the report workflow', () => {
  const { stages } = productLine('report');
  const fileOf = (id: string) => stages.findIndex((stage) => stage.file!.endsWith(`/${id}.py`));

  it('has the stages the pipeline registers, in its order', () => {
    const registered = [...read('agent/workflows/report/pipeline.py').matchAll(/^ {4}(\w+)\.STAGE,$/gm)].map((match) => match[1]);
    expect(stages.map((stage) => stage.file!.match(/(\w+)\.py$/)![1])).toEqual(registered);
    expect(String(stages.length)).toBe(facts.reportStages.value);
  });

  it('marks a model exactly where the code calls one', () => {
    for (const { name, file, model } of stages) expect(/provider\.complete\(/.test(read(file!)), name).toBe(model === true);
  });

  it('never runs a stage ahead of one it depends on', () => {
    stages.forEach(({ file }, index) => {
      const needs = [...(read(file!).match(/depends_on[^=]*= \[([^\]]*)\]/)?.[1] ?? '').matchAll(/"(\w+)"/g)].map((match) => fileOf(match[1]));
      for (const need of needs) expect(need).toBeLessThan(index);
    });
  });
});

describe('a new batch', () => {
  it('runs jobs the runbook lists, in its order, and a model for each', () => {
    const runbook = read('docs/PIPELINE_REFRESH_RUNBOOK.md');
    const jobs = NEW_BATCH.stages.flatMap((stage) => stage.job ?? []);
    const places = jobs.map((job) => runbook.indexOf(job, runbook.indexOf('## 3.')));
    expect(Math.min(...places)).toBeGreaterThan(-1);
    expect(places).toEqual(places.toSorted((a, b) => a - b));
    for (const stage of NEW_BATCH.stages) expect(Boolean(stage.job), stage.name).toBe(stage.model === true);
  });
});

describe('the publication workflow', () => {
  it('asks a model to merge, source and title, as the code does', () => {
    const code = read('services/publication/publication_service.py');
    for (const call of ['consolidate_duplicate_events', 'generate_publication_title', 'build_reviewer_version', 'build_summary_version']) expect(code).toContain(`.${call}(`);
    expect(code).toContain('identify_source_documents');
  });
});
