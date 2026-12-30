import type { Vec3 } from '../scenes/types';
import type { Actor } from './corpus';

/** What the tool follows. tracked.test.ts checks each list against shared/config/config.yaml. */
export const POWERS: readonly { name: string; at: Vec3; actor?: Actor }[] = [
  { name: 'China', at: [-6.4, 3.4, 0], actor: 'China' },
  { name: 'Iran', at: [-6.4, 1.7, 0], actor: 'Iran' },
  { name: 'Russia', at: [-6.4, 0, 0], actor: 'Russia' },
  { name: 'Turkey', at: [-6.4, -1.7, 0], actor: 'Turkey' },
  { name: 'United States', at: [-6.4, -3.4, 0] },
];

const LEFT = ['Bahrain', 'Egypt', 'Iraq', 'Jordan', 'Lebanon', 'Oman', 'Qatar', 'Syria', 'UAE'];
const RIGHT = ['Cyprus', 'Iran', 'Israel', 'Kuwait', 'Libya', 'Palestine', 'Saudi Arabia', 'Turkey', 'Yemen'];
const ROW = 0.92;
export const RECIPIENTS: readonly { name: string; at: Vec3 }[] = [
  ...LEFT.map((name, k) => ({ name, at: [3.9, 3.9 - k * ROW, 0] as Vec3 })),
  ...RIGHT.map((name, k) => ({ name, at: [6.5, 3.9 - k * ROW - ROW / 2, 0] as Vec3 })),
];

/** The kinds of influence, each with some of the finer types filed under it. */
export const KINDS: readonly { name: string; types: string; at: Vec3 }[] = [
  { name: 'Economic', types: 'trade, infrastructure, energy, finance', at: [-1.2, 3, 0] },
  { name: 'Social', types: 'education, culture, healthcare, media', at: [-1.2, 1, 0] },
  { name: 'Diplomacy', types: 'agreements, negotiations, conflict resolution', at: [-1.2, -1, 0] },
  { name: 'Military', types: 'sales, joint exercises, training', at: [-1.2, -3, 0] },
];
