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

/** Rounded-square corner radius, as a fraction of the half-width (spec). Shared with TabletGeometry. */
export const ROUNDED_SQUARE_CORNER = 0.3;

/**
 * A tablet's outline seen from above, exactly as TabletGeometry draws it:
 * a convex core (a point, a segment or a rectangle) grown by `radius` in
 * every direction (a Minkowski sum). Circle = point + radius; stadium =
 * segment + half-width; rounded rectangle = smaller rectangle + corner
 * radius. Local x is the length axis, local z the width axis; centered.
 */
export type Footprint = {
  core: Array<[x: number, z: number]>;
  radius: number;
};

/** The footprint of a tablet of these dimensions, scaled by `unitsPerMm`. */
export function tabletFootprint(shape: TabletShape, d: TabletDimensions, unitsPerMm = 1): Footprint {
  const n = normalizeDimensions(shape, d);
  const halfL = (n.length / 2) * unitsPerMm;
  const halfW = (n.width / 2) * unitsPerMm;
  if (shape === "round") return { core: [[0, 0]], radius: halfL };
  const r = shape === "oblong" ? halfW : ROUNDED_SQUARE_CORNER * halfW;
  const cx = halfL - r;
  const cz = halfW - r;
  if (cz <= 1e-9) return { core: cx <= 1e-9 ? [[0, 0]] : [[-cx, 0], [cx, 0]], radius: r };
  return { core: [[-cx, -cz], [cx, -cz], [cx, cz], [-cx, cz]], radius: r };
}
