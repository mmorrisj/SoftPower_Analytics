export interface Address {
  /** The scene asked for, 1 to `sceneCount`, or null when the address names none. */
  scene: number | null;
  t: number;
  low: boolean;
  motion: 'reduce' | null;
  /** The plain-text version was asked for. */
  text: boolean;
}

/** Reads the page address. Anything out of range becomes the nearest thing that works, never a blank page. */
export function readAddress(search: string, sceneCount: number): Address {
  const query = new URLSearchParams(search);
  const asked = query.get('scene');
  let scene: number | null = null;
  if (asked !== null) {
    const n = Math.floor(Number(asked));
    scene = Number.isFinite(n) && asked.trim() !== '' ? Math.min(Math.max(n, 1), sceneCount) : 1;
  }
  const time = Number(query.get('t'));
  return {
    scene,
    t: Number.isFinite(time) && time > 0 ? time : 0,
    low: query.get('low') === '1',
    motion: query.get('motion') === 'reduce' ? 'reduce' : null,
    text: query.get('text') === '1',
  };
}

/** The address for a scene and a time, to the nearest tenth of a second, with the settings that belong in a shared link. */
export function writeAddress(scene: number, t: number, { low = false, motion = null }: Partial<Pick<Address, 'low' | 'motion'>> = {}): string {
  const tenths = Math.round(t * 10) / 10;
  return `?scene=${scene}${tenths > 0 ? `&t=${tenths}` : ''}${low ? '&low=1' : ''}${motion ? `&motion=${motion}` : ''}`;
}
