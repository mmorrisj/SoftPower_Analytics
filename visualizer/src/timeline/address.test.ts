import { describe, expect, it } from 'vitest';
import { readAddress, writeAddress } from './address';

describe('readAddress', () => {
  it('reads a scene and a time', () => {
    expect(readAddress('?scene=4&t=12.5', 10)).toEqual({ scene: 4, t: 12.5, low: false, motion: null, text: false });
  });
  it('gives no scene when the address names none', () => {
    expect(readAddress('', 10).scene).toBeNull();
  });
  it('takes a scene past the end as the last scene', () => {
    expect(readAddress('?scene=99', 10).scene).toBe(10);
  });
  it.each(['?scene=0', '?scene=abc', '?scene=-3', '?scene='])('takes %s as the first scene', (search) => {
    expect(readAddress(search, 10).scene).toBe(1);
  });
  it.each(['?scene=2&t=-5', '?scene=2&t=abc', '?scene=2&t=Infinity'])('takes the time in %s as the start', (search) => {
    expect(readAddress(search, 10).t).toBe(0);
  });
  it('reads low effects, reduced motion and the text version', () => {
    expect(readAddress('?low=1&motion=reduce&text=1', 10)).toMatchObject({ low: true, motion: 'reduce', text: true });
  });
});

describe('writeAddress', () => {
  it('writes a scene and a time that readAddress reads back', () => {
    expect(readAddress(writeAddress(3, 7.25), 10)).toMatchObject({ scene: 3, t: 7.3 });
  });
  it('leaves the time out at the start of a scene', () => {
    expect(writeAddress(3, 0)).toBe('?scene=3');
  });
  it('carries the settings a shared link should keep, and leaves the rest out', () => {
    expect(writeAddress(3, 7, { low: true, motion: 'reduce' })).toBe('?scene=3&t=7&low=1&motion=reduce');
    expect(writeAddress(3, 0, { low: false, motion: null })).toBe('?scene=3');
  });
});
