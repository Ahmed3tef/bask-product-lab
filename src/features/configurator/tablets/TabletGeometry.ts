import { BufferGeometry, Float32BufferAttribute, Shape, Vector2 } from "three";
import { TABLET_SPECS } from "../config/specs";
import type { ScoreLine, TabletShape } from "../config/tablet.schema";

/**
 * Procedural biconvex tablets, shared by the tablet configurator, the
 * tablets inside the white bottle and (later) the carton samples.
 *
 * Construction, in tablet space (max span 1, resting on y = 0):
 * 1. Sample the outline (circle, rounded square or stadium) at even arc
 *    length, with outward normals.
 * 2. Stack rings of that outline from the bottom center to the top center:
 *    bottom dome → bottom bevel → straight side band → top bevel → top dome.
 *    Bevel rings are *inset* along the normals (constant bevel width all the
 *    way round); dome rings are *scaled* toward the center.
 * 3. Score lines are real grooves: top-face vertices near the score line are
 *    pushed down with a smooth U profile.
 *
 * ExtrudeGeometry isn't used because its caps have no interior vertices, so
 * neither a dome nor a groove could be shaped into them.
 */

export type TabletDetail = "high" | "low";

const DETAIL = {
  // outline samples, bevel rings, dome rings
  high: { outline: 192, bevel: 6, dome: 28 },
  low: { outline: 32, bevel: 2, dome: 3 },
} as const;

type Outline = { points: Vector2[]; normals: Vector2[] };

function outlineShape(shape: TabletShape): Shape {
  const s = new Shape();
  if (shape === "round") {
    s.absarc(0, 0, 0.5, 0, Math.PI * 2, false);
    return s;
  }
  const halfL = TABLET_SPECS[shape].length / 2;
  const halfW = TABLET_SPECS[shape].width / 2;
  const r = shape === "oblong" ? halfW : TABLET_SPECS["rounded-square"].cornerRadius;
  // Counter-clockwise rounded rectangle; with r = halfW it becomes a stadium.
  s.moveTo(-halfL + r, -halfW);
  s.lineTo(halfL - r, -halfW);
  s.absarc(halfL - r, -halfW + r, r, -Math.PI / 2, 0, false);
  s.lineTo(halfL, halfW - r);
  s.absarc(halfL - r, halfW - r, r, 0, Math.PI / 2, false);
  s.lineTo(-halfL + r, halfW);
  s.absarc(-halfL + r, halfW - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(-halfL, -halfW + r);
  s.absarc(-halfL + r, -halfW + r, r, Math.PI, Math.PI * 1.5, false);
  return s;
}

function sampleOutline(shape: TabletShape, count: number): Outline {
  const points = outlineShape(shape).getSpacedPoints(count).slice(0, count);
  const normals = points.map((_, i) => {
    const prev = points[(i - 1 + count) % count];
    const next = points[(i + 1) % count];
    // CCW outline: outward normal is the tangent rotated clockwise.
    return new Vector2(next.y - prev.y, -(next.x - prev.x)).normalize();
  });
  return { points, normals };
}

type Ring = { inset: number; scale: number; y: number };

/** Profile rings from the bottom center outward and up to the top center (centers excluded). */
function profileRings(shape: TabletShape, detail: TabletDetail): { rings: Ring[]; topY: number } {
  const spec = TABLET_SPECS[shape];
  const { bevel, dome } = DETAIL[detail];
  const { sideHalf, bevelWidth: bw, bevelHeight: bh, crown } = spec;

  const upper: Ring[] = [];
  upper.push({ inset: 0, scale: 1, y: 0 });
  upper.push({ inset: 0, scale: 1, y: sideHalf });
  for (let j = 1; j <= bevel; j++) {
    const phi = (j / bevel) * (Math.PI / 2);
    upper.push({ inset: bw * (1 - Math.cos(phi)), scale: 1, y: sideHalf + bh * Math.sin(phi) });
  }
  for (let k = 1; k < dome; k++) {
    const s = 1 - k / dome;
    upper.push({ inset: bw, scale: s, y: sideHalf + bh + crown * (1 - s * s) });
  }
  const topY = sideHalf + bh + crown;

  // Mirror for the lower half (skip the shared mid ring), ordered bottom → top.
  const lower = upper
    .slice(1)
    .reverse()
    .map((r) => ({ ...r, y: -r.y }));
  const rings = [...lower, ...upper].map((r) => ({ ...r, y: r.y + topY }));
  return { rings, topY };
}

/** Depth of the score groove at (x, z): a smooth U profile across the line. */
function grooveDepth(shape: TabletShape, score: ScoreLine, x: number, z: number): number {
  if (score === "none") return 0;
  const { depth, halfWidth } = TABLET_SPECS[shape].groove;
  // Single score crosses the short way (across the length for oblong);
  // cross adds the perpendicular line.
  const distance = score === "cross" ? Math.min(Math.abs(x), Math.abs(z)) : Math.abs(x);
  if (distance >= halfWidth) return 0;
  const t = distance / halfWidth;
  return depth * (1 - t * t) * (1 - t * t);
}

/**
 * Checks one side-band triangle against the outward direction and reverses
 * every triangle if needed, so front faces always point out of the tablet.
 */
function ensureOutwardWinding(positions: number[], indices: number[], midY: number) {
  // Find a triangle whose centroid sits on the side band (near mid height, away from the axis).
  for (let t = 0; t < indices.length; t += 3) {
    const [a, b, c] = [indices[t] * 3, indices[t + 1] * 3, indices[t + 2] * 3];
    const cy = (positions[a + 1] + positions[b + 1] + positions[c + 1]) / 3;
    const cx = (positions[a] + positions[b] + positions[c]) / 3;
    const cz = (positions[a + 2] + positions[b + 2] + positions[c + 2]) / 3;
    if (Math.abs(cy - midY) > 0.02 || Math.hypot(cx, cz) < 0.2) continue;
    const ux = positions[b] - positions[a], uy = positions[b + 1] - positions[a + 1], uz = positions[b + 2] - positions[a + 2];
    const vx = positions[c] - positions[a], vy = positions[c + 1] - positions[a + 1], vz = positions[c + 2] - positions[a + 2];
    const nx = uy * vz - uz * vy;
    const nz = ux * vy - uy * vx;
    if (nx * cx + nz * cz < 0) {
      for (let i = 0; i < indices.length; i += 3) {
        const tmp = indices[i + 1];
        indices[i + 1] = indices[i + 2];
        indices[i + 2] = tmp;
      }
    }
    return;
  }
}

function buildTabletGeometry(shape: TabletShape, score: ScoreLine, detail: TabletDetail): BufferGeometry {
  const { outline: count } = DETAIL[detail];
  const { points, normals } = sampleOutline(shape, count);
  const { rings, topY } = profileRings(shape, detail);
  const grooveFrom = topY + TABLET_SPECS[shape].sideHalf; // only the top face is scored

  const positions: number[] = [];
  const uvs: number[] = [];
  const push = (x: number, y: number, z: number) => {
    const g = y > grooveFrom ? grooveDepth(shape, score, x, z) : 0;
    positions.push(x, y - g, z);
    uvs.push(x + 0.5, z + 0.5);
  };

  push(0, 0, 0); // bottom center, index 0
  for (const ring of rings) {
    for (let i = 0; i < count; i++) {
      const p = points[i];
      const n = normals[i];
      // Outline lives in (x, y); tablet space maps it to (x, z).
      push((p.x - n.x * ring.inset) * ring.scale, ring.y, (p.y - n.y * ring.inset) * ring.scale);
    }
  }
  push(0, topY * 2, 0); // top center
  const top = positions.length / 3 - 1;

  const indices: number[] = [];
  const at = (ring: number, i: number) => 1 + ring * count + (i % count);
  // Outline is CCW in (x, y) = (x, z); seen from +y that ordering is clockwise,
  // so faces are wound (a, c, b) to point outward.
  for (let i = 0; i < count; i++) indices.push(0, at(0, i), at(0, i + 1));
  for (let r = 0; r < rings.length - 1; r++) {
    for (let i = 0; i < count; i++) {
      const a = at(r, i);
      const b = at(r, i + 1);
      const c = at(r + 1, i);
      const d = at(r + 1, i + 1);
      indices.push(a, c, b, b, c, d);
    }
  }
  const last = rings.length - 1;
  for (let i = 0; i < count; i++) indices.push(top, at(last, i + 1), at(last, i));

  ensureOutwardWinding(positions, indices, topY);

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}

/**
 * Shared, cached tablet geometry. There are at most 3 shapes × 3 scores ×
 * 2 details = 18 small geometries, built on first use and kept for the
 * session, so every consumer reuses the same GPU buffers. Meshes using them
 * must set `dispose={null}`.
 */
const cache = new Map<string, BufferGeometry>();

export function getTabletGeometry(shape: TabletShape, score: ScoreLine, detail: TabletDetail = "high"): BufferGeometry {
  const key = `${shape}|${score}|${detail}`;
  let geometry = cache.get(key);
  if (!geometry) {
    geometry = buildTabletGeometry(shape, score, detail);
    cache.set(key, geometry);
  }
  return geometry;
}

/** Tablet height in tablet space (span 1), for stacking and framing. */
export function tabletHeight(shape: TabletShape): number {
  const { sideHalf, bevelHeight, crown } = TABLET_SPECS[shape];
  return 2 * (sideHalf + bevelHeight + crown);
}
