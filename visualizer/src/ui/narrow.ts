/** Below this width, or this height, the technical panel sits folded under the caption instead of beside the scene. Matches the media query in styles.css. */
export const NARROW_WIDTH = 720;
export const SHORT_HEIGHT = 520;

export const isNarrow = (): boolean => window.innerWidth < NARROW_WIDTH || window.innerHeight < SHORT_HEIGHT;
