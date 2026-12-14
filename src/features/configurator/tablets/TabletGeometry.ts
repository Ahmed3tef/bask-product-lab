import { BufferGeometry, Float32BufferAttribute, Shape, Vector2 } from "three";
import type { ScoreLine, TabletShape } from "../config/tablet.schema";
import { ROUNDED_SQUARE_CORNER, type TabletProportions } from "./tabletModel";

/**
 * Procedural biconvex tablets: one generator for the tablet configurator,
 * the bottle contents and the carton's blister packs.
 *
 * Built in tablet space: length = 1 along x, width along z, resting on
 * y = 0, thickness = `thicknessRatio`. Consumers scale uniformly by the real
 * length, so a tablet is fully defined by shape + two proportions.
 *
 * Construction:
 * 1. Sample the outline (circle, rounded rectangle or stadium) at even arc
 *    length, with outward normals.
 * 2. Stack rings of that outline from the bottom center to the top center:
 *    bottom dome → bottom bevel → straight side band → top bevel → top dome.
 *    Bevel rings are *inset* along the normals (constant bevel width all the
 *    way round); dome rings are *scaled* toward the center.
 * 3. Score lines are real grooves: top-face vertices near the line are pushed
 *    down with a smooth U profile, so the groove has soft shoulders and
 *    shades like a pressed score, not a painted stripe.
 *
 * ExtrudeGeometry isn't used because its caps have no interior vertices, so
 * neither a dome nor a groove could be shaped into them.
 */

export type TabletDetail = "high" | "medium" | "low";

export interface TabletGeometryOptions {
  shape: TabletShape;
  proportions: TabletProportions;
  score: ScoreLine;
  /** high: the configurator close-up. medium: blister packs. low: dozens inside a bottle. */
  detail: TabletDetail;
  /**
   * full: the whole biconvex tablet. top: only the upper half, open at the
   * bottom and sitting on y = 0 — the shape of a blister cavity.
   */
  part?: "full" | "top";
}

const DETAIL = {
  // outline samples, bevel rings, dome rings
  high: { outline: 192, bevel: 6, dome: 28 },
  medium: { outline: 64, bevel: 3, dome: 8 },
  low: { outline: 32, bevel: 2, dome: 3 },
} as const;

/**
 * Vertical profile per shape, as fractions of half the thickness: straight
 * side band, rounded bevel and dome crown (they sum to 1). From the spec:
 * round 0.36 thick, rounded-square 0.42 (stronger pillow), oblong 0.25.
 */
const PROFILE: Record<TabletShape, { side: number; bevel: number; crown: number }> = {
  round: { side: 0.556, bevel: 0.25, crown: 0.194 },
  "rounded-square": { side: 0.524, bevel: 0.238, crown: 0.238 },
  oblong: { side: 0.56, bevel: 0.24, crown: 0.2 },
};

type Outline = { points: Vector2[]; normals: Vector2[] };

function outlineShape(shape: TabletShape, widthRatio: number): Shape {
  const s = new Shape();
  if (shape === "round") {
    s.absarc(0, 0, 0.5, 0, Math.PI * 2, false);
    return s;
  }
  const halfL = 0.5;
  const halfW = widthRatio / 2;
  // Rounded square: corner radius ≈ 30% of the half-width (spec). Oblong: full stadium ends.
  const r = shape === "oblong" ? halfW : ROUNDED_SQUARE_CORNER * halfW;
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

function sampleOutline(shape: TabletShape, widthRatio: number, count: number): Outline {
  const points = outlineShape(shape, widthRatio).getSpacedPoints(count).slice(0, count);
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
function profileRings(options: TabletGeometryOptions): { rings: Ring[]; half: number } {
  const { shape, proportions, detail } = options;
  const { bevel, dome } = DETAIL[detail];
  const half = proportions.thicknessRatio / 2;
  const p = PROFILE[shape];
  const sideHalf = p.side * half;
  const bh = p.bevel * half;
  const crown = p.crown * half;
  const bw = 0.06 * Math.min(1, proportions.widthRatio);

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

  if (options.part === "top") return { rings: upper, half };
  // Mirror for the lower half (skip the shared mid ring), ordered bottom → top.
  const lower = upper
    .slice(1)
    .reverse()
    .map((r) => ({ ...r, y: -r.y }));
  const rings = [...lower, ...upper].map((r) => ({ ...r, y: r.y + half }));
  return { rings, half };
}

/** Depth of the score groove at (x, z): a smooth U profile across the line. */
function grooveDepth(options: TabletGeometryOptions, x: number, z: number): number {
  if (options.score === "none") return 0;
  const half = options.proportions.thicknessRatio / 2;
  const depth = 0.17 * half;
  const halfWidth = 0.03 * Math.min(1, options.proportions.widthRatio);
  // A single score crosses the short way (across the length); cross adds the perpendicular line.
  const distance = options.score === "cross" ? Math.min(Math.abs(x), Math.abs(z)) : Math.abs(x);
  if (distance >= halfWidth) return 0;
  const t = distance / halfWidth;
  return depth * (1 - t * t) * (1 - t * t);
}

/**
 * Checks one side-band triangle against the outward direction and reverses
 * every triangle if needed, so front faces always point out of the tablet.
 */
function ensureOutwardWinding(positions: number[], indices: number[], midY: number, band: number) {
  for (let t = 0; t < indices.length; t += 3) {
    const [a, b, c] = [indices[t] * 3, indices[t + 1] * 3, indices[t + 2] * 3];
    const cy = (positions[a + 1] + positions[b + 1] + positions[c + 1]) / 3;
    const cx = (positions[a] + positions[b] + positions[c]) / 3;
    const cz = (positions[a + 2] + positions[b + 2] + positions[c + 2]) / 3;
    if (Math.abs(cy - midY) > band || Math.hypot(cx, cz) < 0.1) continue;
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

function buildTabletGeometry(options: TabletGeometryOptions): BufferGeometry {
  const { outline: count } = DETAIL[options.detail];
  const { points, normals } = sampleOutline(options.shape, options.proportions.widthRatio, count);
  const { rings, half } = profileRings(options);
  const top = options.part === "top";
  // Only the top face is scored (the top part already starts at the mid plane).
  const grooveFrom = (top ? 0 : half) + PROFILE[options.shape].side * half;
  const topY = top ? half : half * 2;

  const positions: number[] = [];
  const uvs: number[] = [];
  const push = (x: number, y: number, z: number) => {
    const g = y > grooveFrom ? grooveDepth(options, x, z) : 0;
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
  push(0, topY, 0); // top center
  const topCenter = positions.length / 3 - 1;

  const indices: number[] = [];
  const at = (ring: number, i: number) => 1 + ring * count + (i % count);
  // The top part is open underneath (it sits on a blister card): no bottom fan.
  if (!top) for (let i = 0; i < count; i++) indices.push(0, at(0, i), at(0, i + 1));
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
  for (let i = 0; i < count; i++) indices.push(topCenter, at(last, i + 1), at(last, i));

  const sideHalf = PROFILE[options.shape].side * half;
  ensureOutwardWinding(positions, indices, top ? sideHalf / 2 : half, top ? sideHalf / 2 : sideHalf);

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}

/*
 * Shared geometry cache. Proportions are rounded to 0.01, so dragging a
 * size slider produces a handful of distinct geometries, not hundreds. The
 * cache keeps the most recently used ones and disposes the rest; a disposed
 * geometry that is still on screen is simply re-uploaded by three.js.
 * Meshes using cached geometry must set `dispose={null}`.
 */
const CACHE_LIMIT = 24;
const cache = new Map<string, BufferGeometry>();

const r2 = (x: number) => Math.round(x * 100) / 100;

export function getTabletGeometry(options: TabletGeometryOptions): BufferGeometry {
  const proportions: TabletProportions = {
    widthRatio: options.shape === "round" ? 1 : r2(options.proportions.widthRatio),
    thicknessRatio: r2(options.proportions.thicknessRatio),
  };
  const part = options.part ?? "full";
  const key = `${options.shape}|${options.score}|${options.detail}|${part}|${proportions.widthRatio}|${proportions.thicknessRatio}`;
  let geometry = cache.get(key);
  if (geometry) {
    cache.delete(key); // refresh recency
  } else {
    geometry = buildTabletGeometry({ ...options, proportions });
  }
  cache.set(key, geometry);
  if (cache.size > CACHE_LIMIT) {
    const [oldestKey, oldest] = cache.entries().next().value as [string, BufferGeometry];
    cache.delete(oldestKey);
    oldest.dispose();
  }
  return geometry;
}
