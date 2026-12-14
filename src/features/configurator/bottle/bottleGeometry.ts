import { BufferGeometry, CylinderGeometry, Float32BufferAttribute, Path, Vector2 } from "three";
import { radiusAt, revolve, sampleProfile } from "@/shared/three/geometry";
import type { BottleShape } from "../config/specs";
import type { Cavity } from "../tablets/packTablets";

/*
 * Every builder takes a BottleShape (see config/specs.ts), so the amber
 * liquid bottle and the white tablet bottle share all of this code and
 * differ only in measured data.
 */

/** Radial segments: enough for a smooth silhouette at full-stage size. */
const GLASS_SEGMENTS = 96;
const CAP_SEGMENTS = 96;
const LABEL_SEGMENTS = 128;

const v = (x: number, y: number) => new Vector2(x, y);

/* ------------------------------------------------------------------ */
/* Glass profiles: one continuous cross-section split into three runs  */
/* that share their end points:                                        */
/*   outer body (base → neck)  |  neck (outer up, lip, inner down)  |  */
/*   inner body (neck → base)                                          */
/* ------------------------------------------------------------------ */

function outerBodyProfile(S: BottleShape): Vector2[] {
  const { radius: R, heel, pushUp, straightTop } = S.body;
  const contact = R - heel.radius;
  const path = new Path();
  path.moveTo(0, pushUp);
  // Slightly domed base: center raised, meeting the contact ring tangentially.
  path.quadraticCurveTo(contact * 0.55, pushUp, contact, 0);
  // Rounded heel: quarter ellipse from the contact ring to the vertical wall.
  path.absellipse(contact, heel.height, heel.radius, heel.height, -Math.PI / 2, 0, false);
  path.lineTo(R, straightTop);
  // Shoulder: Catmull-Rom spline through the measured silhouette.
  path.splineThru(S.shoulder.slice(1).map(([r, h]) => v(r, h)));
  return sampleProfile(path, 8);
}

function neckProfile(S: BottleShape): Vector2[] {
  const { radius, top, lipRadius, innerRadius } = S.neck;
  const shoulderTop = S.shoulder[S.shoulder.length - 1];
  const lipCenterX = (radius + innerRadius) / 2;
  const lipHalfWidth = (radius - innerRadius) / 2;
  const path = new Path();
  path.moveTo(shoulderTop[0], shoulderTop[1]);
  path.lineTo(radius, top - lipRadius);
  // Rounded lip over the top of the finish: the bottle's opening.
  path.absellipse(lipCenterX, top - lipRadius, lipHalfWidth, lipRadius, 0, Math.PI, false);
  // Inner bore of the neck, down to where the inner shoulder begins.
  path.lineTo(innerRadius, innerShoulderPoints(S)[0].y);
  return sampleProfile(path, 12);
}

/**
 * Inner shoulder, descending (top → bottom): starts where the neck bore
 * ends, then follows the outer silhouette moved inward by the wall
 * thickness. The top two outer points are skipped so the wall thickens
 * slightly where the shoulder turns into the neck, as molded bottles do.
 */
function innerShoulderPoints(S: BottleShape): Vector2[] {
  const t = S.wall.side;
  const shoulderTop = S.shoulder[S.shoulder.length - 1];
  const boreStart = v(S.neck.innerRadius, shoulderTop[1] - 0.014);
  const offset = S.shoulder
    .slice(0, -2)
    .map(([r, h]) => v(r - t, h - 0.004))
    .filter((p) => p.y < boreStart.y - 0.004 && p.x > boreStart.x + 0.004);
  return [boreStart, ...offset.reverse()];
}

function innerBodyProfile(S: BottleShape): Vector2[] {
  const t = S.wall.side;
  const innerR = S.body.radius - t;
  const baseTop = S.wall.base;
  const heel = 0.05;
  const shoulder = innerShoulderPoints(S);
  const path = new Path();
  path.moveTo(shoulder[0].x, shoulder[0].y);
  path.splineThru(shoulder.slice(1));
  path.lineTo(innerR, baseTop + heel);
  // Inner heel and floor (the base glass is thicker than the side wall).
  path.absellipse(innerR - heel, baseTop + heel, heel, heel, 0, -Math.PI / 2, true);
  path.lineTo(0, baseTop);
  return sampleProfile(path, 7);
}

/** Body: outer wall from the base to the shoulder top, plus the inner wall. */
export function createBottleBodyGeometry(S: BottleShape): BufferGeometry {
  return revolve([outerBodyProfile(S), innerBodyProfile(S)], GLASS_SEGMENTS);
}

/** Neck: neck wall, rounded lip and the open bore. */
export function createBottleNeckGeometry(S: BottleShape): BufferGeometry {
  return revolve([neckProfile(S)], GLASS_SEGMENTS);
}

/**
 * The inner cavity surface, pulled in slightly from the wall. Rendered with
 * only its far side visible (normals face the axis), it stands in for the dim inside of a translucent bottle:
 * three.js refracts only opaque objects through a transmissive wall, so
 * without it the contents would sit in front of the bright studio backdrop.
 */
export function createInteriorGeometry(S: BottleShape): BufferGeometry {
  const cavity = innerBodyProfile(S).map((p) => v(Math.max(0, p.x - 0.002), p.y + (p.x === 0 ? 0.002 : 0)));
  // Descending profile: normals face the axis, so with FrontSide only the far wall renders.
  return revolve([cavity], 64);
}

/**
 * The bottle's inside, for packing contents: the inner wall radius at any
 * height, taken from the same profile the glass/plastic inner wall is built
 * from (flat inner floor at the base thickness, rounded inner heel, straight
 * wall, inner shoulder), the floor height, and the top of the usable cavity
 * where the inner shoulder meets the neck bore.
 */
export function createCavity(S: BottleShape): Cavity {
  const profile = innerBodyProfile(S).reverse(); // ascending: floor → shoulder
  const wall = profile.filter((p) => p.x > 0);
  const floorY = S.wall.base;
  const topY = profile[profile.length - 1].y;
  return { floorY, topY, radiusAt: (y) => (y <= floorY || y >= topY ? 0 : radiusAt(wall, y)) };
}

/**
 * Liquid: the inner cavity shrunk by a small gap, cut at the fill height
 * and closed by a meniscus (the surface rises slightly where it meets the
 * glass), so the fill line reads as a soft curved boundary.
 */
export function createLiquidGeometry(
  S: BottleShape,
  { fill, gap, meniscus }: { fill: number; gap: number; meniscus: number },
): BufferGeometry {
  const cavity = innerBodyProfile(S).reverse(); // ascending: floor → shoulder
  const wallRadius = radiusAt(cavity, fill) - gap;

  const points: Vector2[] = [];
  for (const p of cavity) {
    if (p.y >= fill) break;
    points.push(v(Math.max(0, p.x - gap), p.y + gap));
  }
  points.push(v(wallRadius, fill));
  const path = new Path(points);
  // Meniscus: curve from the wall down to the flat surface.
  path.quadraticCurveTo(wallRadius - meniscus * 0.6, fill - meniscus, wallRadius - meniscus * 2.5, fill - meniscus);
  path.lineTo(0, fill - meniscus);
  return revolve([sampleProfile(path, 8)], GLASS_SEGMENTS);
}

/* ------------------------------------------------------------------ */
/* Cap                                                                 */
/* ------------------------------------------------------------------ */

/**
 * Cap shell without the ribbed band: skirt ring, groove, then (after the
 * ribs) the rounded top edge and the top face with an injection-gate dimple.
 * The two runs leave a gap exactly where CapRidges sits.
 */
export function createCapBodyGeometry(S: BottleShape): BufferGeometry {
  const { radius, top, topEdgeRadius, ribs, skirt, groove, innerRadius } = S.cap;
  const valley = radius - ribs.depth;

  const lower = new Path();
  lower.moveTo(innerRadius, skirt.bottom);
  lower.lineTo(skirt.radius - 0.002, skirt.bottom);
  lower.quadraticCurveTo(skirt.radius, skirt.bottom, skirt.radius, skirt.bottom + 0.002);
  lower.lineTo(skirt.radius, skirt.top);
  // Groove separating the tamper band from the ribbed grip.
  lower.lineTo(groove.radius, skirt.top + 0.001);
  lower.lineTo(groove.radius, skirt.top + groove.height);
  lower.lineTo(valley, skirt.top + groove.height + 0.001);
  lower.lineTo(valley, ribs.bottom);

  const upper = new Path();
  upper.moveTo(valley, ribs.top);
  upper.lineTo(radius, ribs.top + 0.002);
  upper.lineTo(radius, top - topEdgeRadius);
  upper.absarc(radius - topEdgeRadius, top - topEdgeRadius, topEdgeRadius, 0, Math.PI / 2, false);
  // Top face, very slightly domed, with a small central gate mark.
  upper.lineTo(0.03, top);
  upper.quadraticCurveTo(0.012, top, 0.008, top - 0.0015);
  upper.quadraticCurveTo(0.004, top - 0.0025, 0, top - 0.0025);

  return revolve([sampleProfile(lower, 4), sampleProfile(upper, 8)], CAP_SEGMENTS);
}

/**
 * Knurled grip band: a surface of revolution whose radius varies with angle,
 * r(θ, y) = valley + depth · rib(θ) · envelope(y).
 * The envelope fades the ribs to zero at both ends, so the band meets the
 * cap shell seamlessly. Built directly (not by displacing a CylinderGeometry)
 * so the ring has no duplicated seam vertices and normals are analytic.
 */
export function createCapRidgesGeometry(S: BottleShape, samplesPerRib = 8, rows = 10): BufferGeometry {
  const { radius, ribs } = S.cap;
  const valley = radius - ribs.depth;
  const columns = ribs.count * samplesPerRib;
  const height = ribs.top - ribs.bottom;
  const fade = 0.12; // fraction of the band height used to fade ribs in and out

  // Rib cross-section: rounded crest, narrow valley. u in [0, 1).
  const rib = (u: number) => Math.pow(0.5 - 0.5 * Math.cos(2 * Math.PI * u), 0.55);
  const ribSlope = (u: number) => {
    const e = 1e-4;
    return (rib(u + e) - rib(u - e)) / (2 * e);
  };
  const envelope = (t: number) => {
    const a = Math.min(1, t / fade, (1 - t) / fade);
    return a * a * (3 - 2 * a); // smoothstep
  };

  const positions: number[] = [];
  const normals: number[] = [];
  for (let row = 0; row <= rows; row++) {
    const t = row / rows;
    const y = ribs.bottom + t * height;
    const env = envelope(t);
    for (let col = 0; col < columns; col++) {
      const theta = (col / columns) * Math.PI * 2;
      const u = (col % samplesPerRib) / samplesPerRib;
      const r = valley + ribs.depth * rib(u) * env;
      const sin = Math.sin(theta);
      const cos = Math.cos(theta);
      positions.push(r * sin, y, r * cos);
      // Normal = radial − (∂r/∂θ / r) · tangential, with tangential = (cos θ, −sin θ)
      // and ∂u/∂θ = count / 2π. The vertical slope of the fade is negligible.
      const drdTheta = ribs.depth * env * ribSlope(u) * (ribs.count / (2 * Math.PI));
      const k = drdTheta / r;
      const nx = sin - k * cos;
      const nz = cos + k * sin;
      const len = Math.hypot(nx, nz);
      normals.push(nx / len, 0, nz / len);
    }
  }

  const indices: number[] = [];
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < columns; col++) {
      const next = (col + 1) % columns; // wraps: no seam
      const a = row * columns + col;
      const b = row * columns + next;
      const c = (row + 1) * columns + col;
      const d = (row + 1) * columns + next;
      indices.push(a, b, c, b, d, c);
    }
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("normal", new Float32BufferAttribute(normals, 3));
  geometry.setIndex(indices);
  return geometry;
}

/* ------------------------------------------------------------------ */
/* Label                                                               */
/* ------------------------------------------------------------------ */

/**
 * Wrap-around paper label: an open cylinder segment just outside the glass,
 * centered on the front (+Z) with the seam gap at the back. CylinderGeometry
 * UVs run u = 0 → 1 from the left edge to the right edge, v = 0 → 1 from
 * bottom to top, so the label canvas maps without any flipping.
 */
export function createLabelGeometry(S: BottleShape): BufferGeometry {
  const { bottom, top, arcDegrees, offset } = S.label;
  const r = S.body.radius + offset;
  const arc = (arcDegrees * Math.PI) / 180;
  // θ = 0 is the front (+Z); x = r·sin θ, so θ = −arc/2 is the left edge (u = 0).
  const geometry = new CylinderGeometry(r, r, top - bottom, LABEL_SEGMENTS, 1, true, -arc / 2, arc);
  geometry.translate(0, (top + bottom) / 2, 0);
  return geometry;
}

/** Physical label size, used to give the label canvas the right aspect ratio. */
export function labelSize(S: BottleShape) {
  const { bottom, top, arcDegrees, offset } = S.label;
  const width = ((arcDegrees * Math.PI) / 180) * (S.body.radius + offset);
  return { width, height: top - bottom };
}
