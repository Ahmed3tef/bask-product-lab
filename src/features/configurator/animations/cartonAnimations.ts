/**
 * Carton opening choreography as pure functions of one progress value
 * p ∈ [0, 1] (0 = closed, 1 = open). The lid lifts first, the tuck flap
 * swings free as it rises, then the dust flaps stand up. Running p back
 * down plays it in reverse, so closing needs no separate timeline.
 */

/** Seconds for a full open or close. */
export const CARTON_OPEN_DURATION = 1.1;

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const easeInOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const phase = (p: number, start: number, end: number) => easeInOut(clamp01((p - start) / (end - start)));

/** Lid opening angle: past vertical, so it rests leaning back. */
const LID_OPEN = -1.95;
/** Tuck flap swings out as the lid rises. */
const TUCK_OPEN = 1.25;
/** Dust flaps: folded flat under the lid (−90°) → standing, leaning slightly out. */
const DUST_CLOSED = -Math.PI / 2;
const DUST_OPEN = 0.18;

export type CartonPose = { lid: number; tuck: number; dust: number };

export function cartonPose(p: number): CartonPose {
  return {
    lid: LID_OPEN * phase(p, 0, 0.75),
    tuck: TUCK_OPEN * phase(p, 0.15, 0.75),
    dust: DUST_CLOSED + (DUST_OPEN - DUST_CLOSED) * phase(p, 0.35, 1),
  };
}
