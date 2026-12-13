import { BufferGeometry, LatheGeometry, Path, Vector2 } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/**
 * Samples a 2D profile path (x = radius, y = height) into points, dropping
 * consecutive duplicates: LatheGeometry derives normals from neighbouring
 * points, and a zero-length segment would produce NaN normals.
 */
export function sampleProfile(path: Path, divisions = 12): Vector2[] {
  const points: Vector2[] = [];
  for (const p of path.getPoints(divisions)) {
    const last = points[points.length - 1];
    if (!last || last.distanceToSquared(p) > 1e-12) points.push(p.clone());
  }
  return points;
}

/** Revolves one or more profile paths and merges them into a single geometry. */
export function revolve(profiles: Vector2[][], segments: number): BufferGeometry {
  const parts = profiles.map((points) => new LatheGeometry(points, segments));
  if (parts.length === 1) return parts[0];
  const merged = mergeGeometries(parts);
  for (const part of parts) part.dispose();
  if (!merged) throw new Error("revolve: could not merge lathe parts");
  return merged;
}

/** Radius of a profile (ascending or descending in y) at height `y`, by linear interpolation. */
export function radiusAt(points: Vector2[], y: number): number {
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i];
    const b = points[i + 1];
    if ((y - a.y) * (y - b.y) <= 0 && a.y !== b.y) {
      return a.x + ((y - a.y) / (b.y - a.y)) * (b.x - a.x);
    }
  }
  throw new Error(`radiusAt: height ${y} is outside the profile`);
}
