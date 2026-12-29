import { describe, expect, it } from 'vitest';
import { printed } from './printed';

describe('printed', () => {
  it('finds a phrase that stands by itself', () => {
    expect(printed('there were 24 reported bilateral agreements', '24 reported')).toBe(true);
    expect(printed('| **Iran** | 85,595 |', '85,595')).toBe(true);
    expect(printed('a mean near 4.7.', '4.7')).toBe(true);
  });
  it('does not find a figure inside a longer one', () => {
    expect(printed('there were 124 reported bilateral agreements', '24 reported')).toBe(false);
    expect(printed('10 refuted', '0 refuted')).toBe(false);
    expect(printed('a mean near 4.75', '4.7')).toBe(false);
    expect(printed('1,385,595 documents', '85,595')).toBe(false);
    expect(printed('scored 0.83', '83')).toBe(false);
  });
  it('finds a later clean occurrence after a false one', () => {
    expect(printed('124 reported, then 24 reported', '24 reported')).toBe(true);
  });
});
