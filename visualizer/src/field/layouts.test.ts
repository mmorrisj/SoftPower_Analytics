import { describe, expect, it } from 'vitest';
import { buildCorpus, SPLIT_DAY, CASE_EVENT, LOOK_ALIKE_EVENT } from '../data/corpus';
import { number } from '../data/facts';
import { ACTORS, COLUMN, columnHeight, CORROBORATED_FIGURE, FIELDS, LAYOUTS, layoutOf, RAW_FIGURE, stateOf, type DocState, ENTITY_NODES, SOURCE_NODES } from './layouts';
import { effects } from '../theme';
import { agentAsks } from '../data/illustrative';

const corpus = buildCorpus(2000);
const all = (id: (typeof LAYOUTS)[number]): DocState[] => corpus.docs.map((d) => stateOf(layoutOf(id, corpus), d.i));
const kept = corpus.docs.filter((d) => d.salient);
const spread = (states: DocState[]) => Math.max(...states.map((s) => Math.hypot(s.x - states[0].x, s.y - states[0].y, s.z - states[0].z)));
const top = (states: DocState[]) => Math.max(...states.map((s) => s.y));

describe('layouts', () => {
  it.each(LAYOUTS)('%s places every document with finite numbers', (id) => {
    const values = layoutOf(id, corpus);
    expect(values.length).toBe(corpus.docs.length * FIELDS);
    expect(values.every(Number.isFinite)).toBe(true);
  });

  it.each(LAYOUTS.filter((id) => id !== 'stream' && id !== 'gate'))('%s hides the documents the gate set aside', (id) => {
    for (const d of corpus.docs) if (!d.salient) expect(stateOf(layoutOf(id, corpus), d.i).alpha).toBe(0);
  });

  const COLUMNS = ['actorsRaw', 'actorsMarked', 'actorsCorroborated'];

  // The backdrop is only a backdrop. The agent's second question is not about the case, so its sources go dark there, the case with them.
  it.each(LAYOUTS.filter((id) => id !== 'outputsAskedAgain' && id !== 'backdrop'))('%s keeps the case in sight', (id) => {
    for (const d of corpus.docs) if (d.caseDoc) expect(stateOf(layoutOf(id, corpus), d.i).alpha).toBeGreaterThan(0.5);
  });

  it.each(LAYOUTS.filter((id) => !COLUMNS.includes(id)))('%s draws the case in its own colour', (id) => {
    const states = all(id);
    const caseDoc = corpus.docs.find((d) => d.caseDoc)!;
    const other = corpus.docs.find((d) => d.salient && !d.caseDoc && !d.selfReported)!;
    expect([states[caseDoc.i].r, states[caseDoc.i].g, states[caseDoc.i].b]).not.toEqual([states[other.i].r, states[other.i].g, states[other.i].b]);
  });

  it('gives the same layout for the same documents every time', () => {
    expect(layoutOf('cloud', corpus)).toBe(layoutOf('cloud', corpus));
    expect(Array.from(layoutOf('cloud', buildCorpus(700)))).toEqual(Array.from(layoutOf('cloud', corpus).slice(0, 700 * FIELDS)));
  });

  it('pulls one day of the case into one tight cluster', () => {
    const states = all('clusters');
    const day = corpus.docs.filter((d) => d.caseDoc && d.day === SPLIT_DAY).map((d) => states[d.i]);
    expect(day.length).toBeGreaterThan(5);
    expect(spread(day)).toBeLessThan(1.5);
  });

  it('puts the look-alike event beside the case, then moves it clear when the cluster is split', () => {
    const centre = (id: 'clusters' | 'clustersSplit', event: number) => {
      const states = all(id);
      const docs = corpus.docs.filter((d) => d.salient && d.event === event && d.day === SPLIT_DAY).map((d) => states[d.i]);
      return [docs.reduce((s, d) => s + d.x, 0) / docs.length, docs.reduce((s, d) => s + d.y, 0) / docs.length] as const;
    };
    const gap = (id: 'clusters' | 'clustersSplit') => Math.hypot(centre(id, CASE_EVENT)[0] - centre(id, LOOK_ALIKE_EVENT)[0], centre(id, CASE_EVENT)[1] - centre(id, LOOK_ALIKE_EVENT)[1]);
    expect(gap('clusters')).toBeLessThan(1.2);
    expect(gap('clustersSplit')).toBeGreaterThan(2.5);
  });

  it('lays the timeline out by day, left to right', () => {
    const states = all('timeline');
    const early = kept.filter((d) => d.day === 1).map((d) => states[d.i].x);
    const late = kept.filter((d) => d.day === 12).map((d) => states[d.i].x);
    expect(Math.max(...early)).toBeLessThan(Math.min(...late));
  });

  it('lifts higher-scored events higher', () => {
    const states = all('scored');
    const low = kept.filter((d) => corpus.events[d.event].score <= 3).map((d) => states[d.i].y);
    const high = kept.filter((d) => corpus.events[d.event].score >= 7).map((d) => states[d.i].y);
    expect(Math.max(...low)).toBeLessThan(Math.min(...high));
  });

  it("stacks raw columns so Iran's is the tallest, as published", () => {
    const states = all('actorsRaw');
    const height = (actor: string) => top(kept.filter((d) => d.actor === actor).map((d) => states[d.i])) - COLUMN.floor;
    expect(height('Iran')).toBeGreaterThan(height('Turkey'));
    expect(height('Turkey')).toBeGreaterThan(height('China'));
    expect(height('Iran') / height('Turkey')).toBeCloseTo(number('rawIran') / number('rawTurkey'), 0);
  });

  it.each(COLUMNS)('%s does not pick the case out, so its yellow is not taken for self-reported orange', (id) => {
    const states = all(id as (typeof LAYOUTS)[number]);
    const caseDoc = corpus.docs.find((d) => d.caseDoc)!;
    const other = corpus.docs.find((d) => d.salient && !d.caseDoc && !d.selfReported)!;
    expect([states[caseDoc.i].r, states[caseDoc.i].g, states[caseDoc.i].b]).toEqual([states[other.i].r, states[other.i].g, states[other.i].b]);
  });

  it('gathers some of the case around every entity, so none stands empty', () => {
    const states = all('graph');
    for (const node of ENTITY_NODES) {
      const near = corpus.docs.filter((d) => d.caseDoc && Math.hypot(states[d.i].x - node[0], states[d.i].y - node[1]) < 1.5);
      expect(near.length).toBeGreaterThan(5);
    }
  });

  it('gathers documents at every data source in the last scene', () => {
    const states = all('outputs');
    for (const node of SOURCE_NODES) {
      const near = corpus.docs.filter((d) => d.salient && Math.hypot(states[d.i].x - node[0], states[d.i].y - node[1]) < 1.2);
      expect(near.length).toBeGreaterThan(40);
    }
  });

  it.each([
    ['outputsAsked', 0],
    ['outputsAskedAgain', 1],
  ] as const)('%s dims the sources the agent did not call for that question', (id, ask) => {
    const states = all(id);
    const called = agentAsks[ask].sources;
    SOURCE_NODES.forEach((node, index) => {
      const here = corpus.docs.filter((d) => d.salient && !d.caseDoc && Math.hypot(states[d.i].x - node[0], states[d.i].y - node[1]) < 1.2);
      const bright = here.filter((d) => states[d.i].alpha > 0.4).length;
      expect(bright, `source ${index}`).toBe(called.includes(index) ? here.length : 0);
      const caseHere = corpus.docs.filter((d) => d.caseDoc && Math.hypot(states[d.i].x - node[0], states[d.i].y - node[1]) < 1.2);
      if (!called.includes(index)) for (const d of caseHere) expect(states[d.i].alpha, `case in source ${index}`).toBeLessThan(0.4);
    });
  });

  it('puts the case only in sources the first question calls, since that question is about the case', () => {
    const states = all('outputs');
    for (const d of corpus.docs.filter((doc) => doc.caseDoc)) {
      const at = SOURCE_NODES.findIndex((node) => Math.hypot(states[d.i].x - node[0], states[d.i].y - node[1]) < 1.2);
      expect(agentAsks[0].sources).toContain(at);
    }
  });

  it('drops self-reported documents out of the corroborated columns, so Turkey leads and Iran is last', () => {
    const states = all('actorsCorroborated');
    for (const d of kept) if (d.selfReported) expect(states[d.i].alpha).toBeLessThanOrEqual(0.25);
    const height = (actor: string) => top(kept.filter((d) => d.actor === actor && !d.selfReported).map((d) => states[d.i])) - COLUMN.floor;
    expect(height('Turkey')).toBeGreaterThan(height('China'));
    expect(height('China')).toBeGreaterThan(height('Iran'));
    expect(height('Russia')).toBeGreaterThan(height('Iran'));
  });

  // Both effects modes, since each draws a different number of documents.
  for (const count of [effects.full.documents, effects.low.documents]) {
    it.each(ACTORS)(`fills %s's columns to their published outlines, with ${count} documents`, (actor) => {
      const sample = buildCorpus(count);
      const check = (id: 'actorsRaw' | 'actorsCorroborated', docs: typeof sample.docs, published: number) => {
        const rows = [...new Set(docs.map((d) => stateOf(layoutOf(id, sample), d.i).y))].sort((a, b) => a - b);
        const outline = COLUMN.floor + columnHeight(published);
        const row = columnHeight(published) / rows.length;
        expect(rows[rows.length - 1]).toBeLessThan(outline);
        expect(outline - rows[rows.length - 1]).toBeLessThanOrEqual(row / 2 + 1e-4);
      };
      const own = sample.docs.filter((d) => d.salient && d.actor === actor);
      check('actorsRaw', own, number(RAW_FIGURE[actor]));
      check('actorsCorroborated', own.filter((d) => !d.selfReported), number(CORROBORATED_FIGURE[actor]));
    });
  }
});
