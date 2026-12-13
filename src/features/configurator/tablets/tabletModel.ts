import type { TabletDimensions, TabletShape } from "../config/tablet.schema";

/*
 * Pure tablet maths shared by the UI and the 3D code (no three.js here).
 *
 * Geometry is generated in "tablet space": length = 1, so a tablet is fully
 * described by its shape and two proportions. Every consumer scales the same
 * geometry by the real length, which keeps the cache small.
 */

/** Shape-independent proportions of one tablet (length = 1). */
export interface TabletProportions {
  /** width / length (1 for round and rounded-square tablets of equal sides). */
  widthRatio: number;
  /** thickness / length. */
  thicknessRatio: number;
}

/** Typical proportions per shape, used when a tablet changes shape. */
const TYPICAL: Record<TabletShape, { widthRatio: number; thicknessRatio: number }> = {
  round: { widthRatio: 1, thicknessRatio: 0.36 },
  "rounded-square": { widthRatio: 1, thicknessRatio: 0.42 },
  oblong: { widthRatio: 0.5, thicknessRatio: 0.34 },
};

const round1 = (mm: number) => Math.round(mm * 2) / 2;

/** Sensible dimensions for `shape` at the given length (mm). */
export function typicalDimensions(shape: TabletShape, length: number): TabletDimensions {
  const t = TYPICAL[shape];
  return { length, width: round1(length * t.widthRatio), thickness: round1(Math.max(2, length * t.thicknessRatio)) };
}

/** Round tablets are circular: their width always follows their length. */
export function normalizeDimensions(shape: TabletShape, d: TabletDimensions): TabletDimensions {
  const width = shape === "round" ? d.length : Math.min(d.width, d.length);
  return { ...d, width };
}

export function tabletProportions(shape: TabletShape, d: TabletDimensions): TabletProportions {
  const n = normalizeDimensions(shape, d);
  return { widthRatio: n.width / n.length, thicknessRatio: n.thickness / n.length };
}
