import { describe, expect, it } from 'vitest';
import { contrastRatio, deltaE, simulate, type VisionKind } from './colourVision';
import { hues, neutrals, type HueName } from './palette';

/** Well above "just noticeable" (about 2): clearly different at a glance. */
const MIN_HUE_DISTANCE = 15;
const MIN_CONTRAST_ON_BACKGROUND = 3;

const kinds: VisionKind[] = ['normal', 'protan', 'deutan', 'tritan'];
const names = Object.keys(hues) as HueName[];
const pairs = names.flatMap((a, i) => names.slice(i + 1).map((b) => [a, b] as const));

describe('palette', () => {
  for (const kind of kinds) {
    it.each(pairs)(`%s and %s stay distinguishable with ${kind} vision`, (a, b) => {
      const distance = deltaE(simulate(hues[a], kind), simulate(hues[b], kind));
      expect(distance).toBeGreaterThanOrEqual(MIN_HUE_DISTANCE);
    });
  }

  it.each(names)('%s stands out against the background', (name) => {
    expect(contrastRatio(hues[name], neutrals.background)).toBeGreaterThanOrEqual(
      MIN_CONTRAST_ON_BACKGROUND,
    );
  });
});
