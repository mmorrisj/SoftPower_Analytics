import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { PerspectiveCamera, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { AS_OF, facts, number, SCOPE_NOTE } from '../data/facts';
import { PRODUCT_LINES } from '../data/products';
import { LAYOUTS, SOURCES } from '../field/layouts';
import { fovForAspect } from '../scene/Stage';
import { look, timings } from '../theme';
import { stepEnd } from '../timeline/playback';
import { scenes } from './index';
import type { Panel, Step } from './types';

const root = resolve(__dirname, '../../..');
const steps = scenes.flatMap((scene) => scene.steps.map((step, index) => ({ scene, step, index, name: `${scene.number}.${index + 1} ${step.id}` })));

/** Every piece of text a panel shows, apart from code copied from the repository and tagged examples. */
const panelText = (panel: Panel): string[] => [panel.title, panel.note ?? '', ...(panel.rows ?? []).flat()];
/** Whole numbers as written: digits with any commas or decimal point inside, and a percent sign if one follows. */
const figures = (text: string): string[] => text.match(/(?<![A-Za-z\d.])\d+(?:,\d{3})*(?:\.\d+)?%?/g) ?? [];
const published = new Set(Object.values(facts).flatMap((f) => figures(`${f.value} ${f.find ?? ''}`)));
/** Words in a caption that only the made-up examples can vouch for. */
const MADE_UP = [/Amman/, /trade forum/, /announced/, /three (of these )?names/, /lands high/, /passes the test/];

/** The windows the site is checked at: a laptop with the panel open, and a phone held upright. */
const SHAPES = [
  ['a wide window', 1.66],
  ['a tall window', 0.7],
] as const;
const EDGE = 0.94;

function inView(step: Step, aspect: number, point: readonly [number, number, number]): boolean {
  const camera = new PerspectiveCamera(fovForAspect(aspect), aspect, look.camera.near, look.camera.far);
  camera.position.set(...step.camera.position);
  camera.lookAt(...step.camera.target);
  camera.updateMatrixWorld();
  camera.updateProjectionMatrix();
  const p = new Vector3(...point).project(camera);
  return Math.abs(p.x) <= EDGE && Math.abs(p.y) <= EDGE && p.z > -1 && p.z < 1;
}

/** The address GitHub gives each heading of a document. A repeated heading gets a number on the end. */
function anchorsOf(path: string): string[] {
  const seen = new Map<string, number>();
  return readFileSync(resolve(root, path), 'utf8')
    .replace(/^```[\s\S]*?^```/gm, '')
    .split('\n')
    .filter((line) => /^#{1,6} /.test(line))
    .map((line) => {
      const slug = line.replace(/^#+ /, '').trim().toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, '').replace(/ /g, '-');
      const times = seen.get(slug) ?? 0;
      seen.set(slug, times + 1);
      return times ? `${slug}-${times}` : slug;
    });
}

describe('the story', () => {
  it('has fourteen scenes, numbered in order', () => {
    expect(scenes.map((s) => s.number)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14]);
    expect(new Set(scenes.map((s) => s.id)).size).toBe(scenes.length);
  });

  it.each(scenes)('scene $number has a title, a principle and steps in time order', (scene) => {
    expect(scene.title.length).toBeGreaterThan(3);
    expect(scene.principle.length).toBeGreaterThan(20);
    expect(scene.steps.length).toBeGreaterThanOrEqual(3);
    expect(scene.steps[0].at).toBe(0);
    scene.steps.forEach((step, index) => {
      const length = stepEnd(scene, index) - step.at;
      expect(length, `${step.id} is on screen long enough to read and for the documents to settle`).toBeGreaterThanOrEqual(Math.max(timings.leastStep, timings.move + timings.moveSpread));
    });
  });

  it.each(steps)('$name has a short caption and a technical panel', ({ step }) => {
    expect(step.caption.length).toBeGreaterThan(20);
    expect(step.caption.length).toBeLessThanOrEqual(170);
    expect(step.panel.title.length).toBeGreaterThan(3);
    expect((step.panel.rows?.length ?? 0) + (step.panel.code ? 1 : 0)).toBeGreaterThan(0);
    expect(LAYOUTS).toContain(step.layout);
  });

  it.each(steps)('$name cites a document that exists', ({ step }) => {
    expect(step.panel.source, 'every panel names where its facts come from').toBeTruthy();
    for (const path of [step.panel.source!, step.panel.alsoSource].filter(Boolean)) expect(existsSync(resolve(root, path!)), `${path} does not exist`).toBe(true);
  });

  it.each(steps)('$name links to a heading its document has', ({ step }) => {
    const { source, anchor, alsoSource, alsoAnchor } = step.panel;
    expect(anchor, 'every source names the section it means').toBeTruthy();
    expect(anchorsOf(source!)).toContain(anchor);
    if (alsoSource) expect(anchorsOf(alsoSource)).toContain(alsoAnchor);
  });

  it.each(steps)('$name shows no figure that is not a published fact', ({ step }) => {
    for (const text of [step.caption, ...panelText(step.panel)]) {
      for (const figure of figures(text)) expect(published.has(figure), `"${figure}" in "${text}" is not in facts.ts`).toBe(true);
    }
  });

  it('shows the workflow behind every product line, then the agent', () => {
    const products = scenes.find((scene) => scene.id === 'products')!;
    const agent = scenes.find((scene) => scene.id === 'agent')!;
    expect(products.steps.map((step) => step.id)).toEqual(['lines', ...PRODUCT_LINES.map((line) => line.id)]);
    expect(agent.steps.map((step) => step.id)).toEqual(['agent', 'another', 'doctrine', 'trace']);
    const panel = (scene: (typeof scenes)[number], id: string) => scene.steps.find((step) => step.id === id)!.panel;
    expect(JSON.stringify(panel(products, 'report'))).toContain(facts.reportStages.value);
    expect(JSON.stringify(panel(agent, 'agent'))).toContain('/api/agent/converse/stream');
    expect(panel(agent, 'agent').example).toBeDefined();
    expect(panel(agent, 'another').example).toBeDefined();
  });

  it('names only agent tools that exist in the repository', () => {
    const tools = new Set(readdirSync(resolve(root, 'agent/tools')).map((file) => file.replace(/\.py$/, '')));
    const readme = readFileSync(resolve(root, 'agent/README.md'), 'utf8');
    for (const source of SOURCES) {
      expect(readme, source.tool).toContain(`\`${source.tool}\``);
      expect(tools.has(source.tool) || source.tool === 'search_insight_reports', source.tool).toBe(true);
    }
  });

  it.each(steps)('$name marks its caption when it narrates a made-up example', ({ step }) => {
    if (MADE_UP.some((word) => word.test(step.caption))) expect(step.illustrative, `"${step.caption}"`).toBe(true);
  });

  it.each(steps)('$name leaves room for its picture to settle and its labels to be read', ({ scene, step, index }) => {
    expect(stepEnd(scene, index) - step.at).toBeGreaterThanOrEqual(timings.move + timings.moveSpread + 2 * timings.appear);
  });

  for (const [shape, aspect] of SHAPES) {
    it.each(steps.filter(({ step }) => step.subjects?.length))(`$name keeps its subjects in sight in ${shape}`, ({ step }) => {
      for (const point of step.subjects!) expect(inView(step, aspect, point), `${point.join(', ')} is out of sight`).toBe(true);
    });
  }

  it.each(steps)('$name names its subjects', ({ step }) => {
    expect(step.subjects?.length ?? 0).toBeGreaterThan(0);
  });
});

describe('the published findings the story rests on', () => {
  it('rank the four actors by raw volume with Iran first', () => {
    expect(number('rawIran')).toBeGreaterThan(number('rawTurkey'));
    expect(number('rawTurkey')).toBeGreaterThan(number('rawChina'));
    expect(number('rawChina')).toBeGreaterThan(number('rawRussia'));
  });

  it('rank them by corroborated volume with Turkey first and Iran last', () => {
    expect(number('corTurkey')).toBeGreaterThan(number('corChina'));
    expect(number('corChina')).toBeGreaterThan(number('corRussia'));
    expect(number('corRussia')).toBeGreaterThan(number('corIran'));
  });

  it('have only Iran change place, as the caption says', () => {
    const order = (basis: 'raw' | 'cor') => (['Iran', 'Turkey', 'China', 'Russia'] as const).toSorted((a, b) => number(`${basis}${b}`) - number(`${basis}${a}`));
    expect(order('raw').filter((actor) => actor !== 'Iran')).toEqual(order('cor').filter((actor) => actor !== 'Iran'));
    expect(order('raw')[0]).toBe('Iran');
    expect(order('cor')[3]).toBe('Iran');
  });

  it('are dated as their documents date themselves', () => {
    const paper = readFileSync(resolve(root, 'docs/Soft_Power_Analytics_White_Paper.md'), 'utf8');
    expect(AS_OF['docs/Soft_Power_Analytics_White_Paper.md']).toBe('v6.1, 23 months of coverage');
    expect(paper).toContain('**Version:** 6.1');
    expect(paper).toContain('23 months of coverage');
  });

  it('carry the scope note exactly as the reports print it', () => {
    const reports = readFileSync(resolve(root, 'docs/reports/README.md'), 'utf8').replace(/\n> /g, ' ').replace(/\s+/g, ' ');
    expect(reports).toContain(SCOPE_NOTE);
  });

  it('end on the scope note', () => {
    const last = scenes[scenes.length - 1];
    expect(last.steps[last.steps.length - 1].panel.note).toBe(SCOPE_NOTE);
  });
});
