import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { facts, number, type FactId } from './facts';
import { printed } from './printed';

const root = resolve(__dirname, '../../..');
const read = (path: string) => readFileSync(resolve(root, path), 'utf8');
const ids = Object.keys(facts) as FactId[];

describe('facts', () => {
  it.each(ids)('%s is still printed in the document it cites', (id) => {
    const { value, find, source } = facts[id];
    expect(existsSync(resolve(root, source)), `${id}: ${source} does not exist`).toBe(true);
    const phrase = find ?? value;
    expect(phrase, `${id}: the phrase searched for must contain the value shown`).toContain(value.replace(/^about /, ''));
    expect(printed(read(source), phrase), `${id}: "${phrase}" not found in ${source}`).toBe(true);
  });

  it('reads a printed figure as a number', () => {
    expect(number('rawIran')).toBe(85595);
    expect(number('selfIran')).toBe(0.83);
  });
});
