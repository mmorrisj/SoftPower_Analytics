import { describe, expect, it } from 'vitest';
import { buildCorpus, CASE_EVENT, DAYS, LOOK_ALIKE_EVENT, SPLIT_DAY } from './corpus';
import { number } from './facts';

const corpus = buildCorpus(2000);
const share = (n: number, of: number) => n / of;

describe('buildCorpus', () => {
  it('builds the same documents every time', () => {
    expect(buildCorpus(2000)).toEqual(corpus);
  });

  it('gives low-effects mode the first documents of the same list', () => {
    expect(buildCorpus(700).docs).toEqual(corpus.docs.slice(0, 700));
  });

  it('keeps about six documents in ten at the salience gate', () => {
    const kept = corpus.docs.filter((d) => d.salient).length;
    expect(share(kept, corpus.docs.length)).toBeGreaterThan(0.55);
    expect(share(kept, corpus.docs.length)).toBeLessThan(0.65);
  });

  it('holds one case: 50 to 70 kept documents from China about one event', () => {
    const caseDocs = corpus.docs.filter((d) => d.caseDoc);
    expect(caseDocs.length).toBeGreaterThanOrEqual(50);
    expect(caseDocs.length).toBeLessThanOrEqual(70);
    expect(caseDocs.every((d) => d.salient && d.actor === 'China' && d.event === CASE_EVENT && !d.selfReported)).toBe(true);
  });

  it('keeps the case visible in low-effects mode', () => {
    expect(buildCorpus(700).docs.filter((d) => d.caseDoc).length).toBeGreaterThanOrEqual(20);
  });

  it('spreads the case over several days, including the day shown in the clustering scenes', () => {
    const days = new Set(corpus.docs.filter((d) => d.caseDoc).map((d) => d.day));
    expect(days.size).toBeGreaterThanOrEqual(5);
    expect(days.has(SPLIT_DAY)).toBe(true);
  });

  it('has a look-alike event on the same day as the case', () => {
    const lookAlike = corpus.docs.filter((d) => d.salient && d.event === LOOK_ALIKE_EVENT && d.day === SPLIT_DAY);
    expect(lookAlike.length).toBeGreaterThanOrEqual(4);
  });

  it('keeps every day inside the two weeks shown', () => {
    expect(corpus.docs.every((d) => d.day >= 0 && d.day < DAYS)).toBe(true);
  });

  it('shares documents among the four actors as the published raw counts do', () => {
    const kept = corpus.docs.filter((d) => d.salient);
    const total = number('rawIran') + number('rawTurkey') + number('rawChina') + number('rawRussia');
    const iran = kept.filter((d) => d.actor === 'Iran').length;
    expect(share(iran, kept.length)).toBeCloseTo(number('rawIran') / total, 1);
  });

  it("marks Iran's documents as self-reported at the published rate", () => {
    const iran = corpus.docs.filter((d) => d.salient && d.actor === 'Iran');
    expect(share(iran.filter((d) => d.selfReported).length, iran.length)).toBeCloseTo(number('selfIran'), 1);
  });

  it('gives every kept document an event that belongs to its actor', () => {
    for (const d of corpus.docs.filter((x) => x.salient)) expect(corpus.events[d.event].actor).toBe(d.actor);
  });
});
