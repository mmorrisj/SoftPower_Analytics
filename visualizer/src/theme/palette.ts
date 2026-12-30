/**
 * Every colour in the viewer. Components never write a colour literal.
 *
 * Shared with the other visualizer modules. The hues are based on the
 * Okabe-Ito set, which stays distinguishable for the common kinds of
 * colour-blindness (palette.test.ts). Colour is never the only cue: each hue
 * is paired with a shape or a label.
 */
export const hues = {
  /** A document moving through the pipeline. */
  document: '#78C6FF',
  /** The case the story follows: the documents about one state visit. */
  caseDoc: '#F0E442',
  /** An event: documents grouped into one thing that happened. */
  event: '#12A678',
  /** A person or organisation. */
  entity: '#D98BB9',
  /** Coverage from the acting country's own media. */
  selfReported: '#E69F00',
} as const;

export type HueName = keyof typeof hues;

export const neutrals = {
  background: '#070B14',
  /** Documents that were set aside, and quiet structure. */
  quiet: '#5C6B87',
  edge: '#B8C4D9',
  tile: '#12233D',
  track: '#2A3550',
  text: '#F2F5FA',
  textMuted: '#9AA7BD',
  panel: 'rgba(12, 18, 32, 0.86)',
  labelBacking: 'rgba(7, 11, 20, 0.62)',
  panelBorder: 'rgba(143, 163, 196, 0.28)',
} as const;

export const palette = { ...hues, ...neutrals } as const;
