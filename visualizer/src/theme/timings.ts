/** Every shared duration, in seconds. Motion only ever shows something happening. */
export const timings = {
  /** How long a thing takes to fade or grow in. */
  appear: 0.8,
  /** How long one document takes to fly to its place in a new layout. */
  move: 2.2,
  /** Documents set off over this long, so a layout change reads as a flow and not a jump. */
  moveSpread: 1.0,
  /** The longest one frame may count for, so a paused tab does not leap ahead when it returns. */
  maxFrame: 0.25,
  /** How long the camera takes to glide to a new step's view. */
  cameraMove: 1.8,
  /** Automatic low-effects: see ui/frameRate.ts. */
  lowFps: { below: 20, forSeconds: 3, settle: 2, ignoreAbove: 1 },
  /** The least time a step is on screen. */
  leastStep: 6,
} as const;
