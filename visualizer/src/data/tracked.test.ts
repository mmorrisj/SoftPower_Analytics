import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { number } from './facts';
import { KINDS, POWERS, RECIPIENTS } from './tracked';

const config = readFileSync(resolve(__dirname, '../../../shared/config/config.yaml'), 'utf8').replace(/\r/g, '');
const listOf = (key: string): string[] => [...(config.match(new RegExp(`^${key}:\\n((?: +- .*\\n)+)`, 'm'))?.[1] ?? '').matchAll(/- "?([^"\n]+?)"? *\n/g)].map((match) => match[1]);

describe('what is tracked', () => {
  it('names the powers in the configuration', () => {
    expect(POWERS.map((power) => power.name).toSorted()).toEqual(listOf('influencers').toSorted());
    expect(POWERS).toHaveLength(number('initiators'));
  });

  it('names the states in the configuration, which spells one of them two ways', () => {
    const states = listOf('recipients').filter((name) => name !== 'United Arab Emirates');
    expect(RECIPIENTS.map((state) => state.name).toSorted()).toEqual(states.toSorted());
    expect(RECIPIENTS).toHaveLength(number('recipients'));
  });

  it('names the categories in the configuration', () => {
    expect(KINDS.map((kind) => kind.name).toSorted()).toEqual(listOf('categories').toSorted());
    expect(KINDS).toHaveLength(number('categories'));
  });
});
