import type { ViewId } from "../config/product.schema";
import { CARTON_UNITS_PER_MM } from "../config/specs";

/** How the box stands on the studio floor. Viewer state, not product configuration. */
export type Orientation = "upright" | "horizontal";

/**
 * A product's outline in its side plane (z = depth, toward the viewer; y up;
 * origin at the bottom center): enough to rest it on the floor at any tilt
 * about the x axis. Only the box lies flat; other views stay upright.
 */
export type Silhouette = ReadonlyArray<readonly [z: number, y: number]>;

/** Views that can lie flat. The bottle stays upright. */
export function canLieFlat(view: ViewId): boolean {
  return view === "carton";
}

/**
 * The box's side outline (depth × height) from the same dimensions its
 * geometry is built from. Null for views that don't lie flat.
 */
export function productSilhouette(view: ViewId, carton: { depth: number; height: number }): Silhouette | null {
  if (!canLieFlat(view)) return null;
  const d = (carton.depth * CARTON_UNITS_PER_MM) / 2;
  const h = carton.height * CARTON_UNITS_PER_MM;
  return [
    [d, 0],
    [d, h],
    [-d, 0],
    [-d, h],
  ];
}

export type OrientationPose = {
  /** Rotation about x (negative: the front tips up to face the ceiling, the top points away). */
  rotationX: number;
  /** Translation that rests the lowest point on the floor and centers the product over the origin. */
  y: number;
  z: number;
  /** Height of the rotated product above the floor. */
  height: number;
};

/**
 * The pose at tilt `angle` (0 = upright, π/2 = lying on its back, front
 * panel facing up, top away from the viewer). The box is only rotated and
 * moved, never scaled: at every angle its lowest edge sits on the floor (so
 * it can't sink through it mid-turn) and it stays centered over the pivot.
 */
export function orientationPose(silhouette: Silhouette, angle: number): OrientationPose {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  let minZ = Infinity;
  let maxZ = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const [z, y] of silhouette) {
    // three.js rotation.x = −angle: y' = y cos + z sin, z' = −y sin + z cos.
    const ry = y * c + z * s;
    const rz = -y * s + z * c;
    minZ = Math.min(minZ, rz);
    maxZ = Math.max(maxZ, rz);
    minY = Math.min(minY, ry);
    maxY = Math.max(maxY, ry);
  }
  return { rotationX: -angle, y: -minY, z: -(minZ + maxZ) / 2, height: maxY - minY };
}

export const ORIENTATION_ANGLE: Record<Orientation, number> = { upright: 0, horizontal: Math.PI / 2 };
