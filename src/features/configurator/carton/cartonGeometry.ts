import { BoxGeometry, BufferGeometry, Float32BufferAttribute, ShapeUtils, Vector2 } from "three";
import type { CartonConfig } from "../config/carton.schema";
import { CARTON_SPECS, CARTON_UNITS_PER_MM } from "../config/specs";

/*
 * Carton construction (carton space: 1 unit = 120 mm, base on y = 0):
 *
 *   - Four walls form a tube with rounded vertical edges. Each wall owns its
 *     flat face plus half of each neighbouring corner arc, so the walls meet
 *     exactly on the 45° plane through each corner: separate meshes, one
 *     continuous surface. Each wall has real board thickness: an outer
 *     (printed) surface, an inner (uncoated) surface and thin top/bottom rims.
 *   - Top and bottom are rounded-rectangle plates of the same footprint,
 *     closing the tube. The top plate is the lid, hinged at the back edge.
 *   - The tuck flap (on the lid's front edge) and two dust flaps (on the side
 *     walls) only show when the carton is opened.
 *
 * Material groups on walls and plates: 0 = printed face, 1 = inner board, 2 = cut edge.
 */

export type CartonDims = {
  /** Outer width (x), height (y) and depth (z). */
  W: number;
  H: number;
  D: number;
  /** Board thickness. */
  t: number;
  /** Vertical edge radius. */
  r: number;
  /** Walls run between the plates: y ∈ [t, H − t]. */
  wallHeight: number;
  tuck: number;
  dustFlap: number;
};

export function cartonDims(
  dimensions: CartonConfig["dimensions"],
  edgeStyle: CartonConfig["edgeStyle"],
): CartonDims {
  const u = CARTON_UNITS_PER_MM;
  const { width, height, depth } = dimensions;
  const t = CARTON_SPECS.boardMm * u;
  const D = depth * u;
  return {
    W: width * u,
    H: height * u,
    D,
    t,
    r: CARTON_SPECS.edgeRadiusMm[edgeStyle] * u,
    wallHeight: height * u - 2 * t,
    tuck: Math.min(CARTON_SPECS.tuckFlapMm * u, D * 0.8),
    dustFlap: D * CARTON_SPECS.dustFlapRatio,
  };
}

const ARC_SEGMENTS = 6;

/**
 * Cross-section of one wall (in its own frame: facing +z, centered on x),
 * from the 45° point of the left corner to the 45° point of the right one.
 * `a` = half the wall's span, `b` = distance from the center to its face.
 */
function wallSection(a: number, b: number, r: number) {
  const points: Vector2[] = [];
  const normals: Vector2[] = [];
  const arc = (cx: number, cz: number, from: number, to: number) => {
    for (let i = 0; i <= ARC_SEGMENTS; i++) {
      const angle = from + ((to - from) * i) / ARC_SEGMENTS;
      const nx = Math.cos(angle);
      const nz = Math.sin(angle);
      points.push(new Vector2(cx + nx * r, cz + nz * r));
      normals.push(new Vector2(nx, nz));
    }
  };
  arc(-a + r, b - r, (3 * Math.PI) / 4, Math.PI / 2);
  arc(a - r, b - r, Math.PI / 2, Math.PI / 4);
  return { points, normals };
}

/** Printed width of a wall: its flat face plus the two half-arcs. */
export function wallArtWidth(a: number, r: number): number {
  return 2 * (a - r) + (Math.PI / 2) * r;
}

/**
 * One wall with real thickness. UVs on the printed face run u = 0 → 1 from
 * the left 45° seam to the right one (as seen from outside), v = 0 → 1 from
 * bottom to top, so artwork drawn on a canvas of wallArtWidth × height maps 1:1.
 */
export function createWallGeometry(a: number, b: number, dims: CartonDims): BufferGeometry {
  const { r, t, wallHeight } = dims;
  const y0 = t;
  const y1 = t + wallHeight;
  const outer = wallSection(a, b, r);
  // Inner face: offset by the board thickness. With r > t the inner corner is
  // concentric (radius r − t); the inner 45° points stay on the seam plane either way.
  const ri = Math.max(r - t, 1e-4);
  const inner = wallSection(a - t, b - t, ri);
  const n = outer.points.length;

  // Arc length along the outer face, for UVs.
  const lengths = [0];
  for (let i = 1; i < n; i++) lengths.push(lengths[i - 1] + outer.points[i].distanceTo(outer.points[i - 1]));
  const total = lengths[n - 1];

  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const groups: Array<[start: number, count: number, material: number]> = [];

  const vertex = (x: number, y: number, z: number, nx: number, ny: number, nz: number, u = 0, v = 0) => {
    positions.push(x, y, z);
    normals.push(nx, ny, nz);
    uvs.push(u, v);
    return positions.length / 3 - 1;
  };
  const strip = (rowA: number[], rowB: number[], flip: boolean) => {
    for (let i = 0; i < rowA.length - 1; i++) {
      const [a0, a1, b0, b1] = [rowA[i], rowA[i + 1], rowB[i], rowB[i + 1]];
      if (flip) indices.push(a0, b0, a1, a1, b0, b1);
      else indices.push(a0, a1, b0, a1, b1, b0);
    }
  };
  const group = (material: number, build: () => void) => {
    const start = indices.length;
    build();
    groups.push([start, indices.length - start, material]);
  };

  group(0, () => {
    const bottom = outer.points.map((p, i) => vertex(p.x, y0, p.y, outer.normals[i].x, 0, outer.normals[i].y, lengths[i] / total, 0));
    const top = outer.points.map((p, i) => vertex(p.x, y1, p.y, outer.normals[i].x, 0, outer.normals[i].y, lengths[i] / total, 1));
    strip(bottom, top, false);
  });
  group(1, () => {
    const bottom = inner.points.map((p, i) => vertex(p.x, y0, p.y, -inner.normals[i].x, 0, -inner.normals[i].y));
    const top = inner.points.map((p, i) => vertex(p.x, y1, p.y, -inner.normals[i].x, 0, -inner.normals[i].y));
    strip(bottom, top, true);
  });
  group(2, () => {
    const outerTop = outer.points.map((p) => vertex(p.x, y1, p.y, 0, 1, 0));
    const innerTop = inner.points.map((p) => vertex(p.x, y1, p.y, 0, 1, 0));
    strip(outerTop, innerTop, false);
    const outerBottom = outer.points.map((p) => vertex(p.x, y0, p.y, 0, -1, 0));
    const innerBottom = inner.points.map((p) => vertex(p.x, y0, p.y, 0, -1, 0));
    strip(outerBottom, innerBottom, true);
  });

  return finish(positions, normals, uvs, indices, groups);
}

function finish(
  positions: number[],
  normals: number[],
  uvs: number[],
  indices: number[],
  groups: Array<[number, number, number]>,
): BufferGeometry {
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("normal", new Float32BufferAttribute(normals, 3));
  geometry.setAttribute("uv", new Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  for (const [start, count, material] of groups) geometry.addGroup(start, count, material);
  geometry.computeBoundingSphere();
  return geometry;
}

/**
 * Rounded-rectangle outline (x, z), traversed with increasing angle
 * (cos → x, sin → z) round the corners, outward normals alongside.
 */
function roundedRect(W: number, D: number, r: number) {
  const points: Vector2[] = [];
  const normals: Vector2[] = [];
  const a = W / 2;
  const b = D / 2;
  const corners: Array<[number, number, number]> = [
    [a - r, b - r, 0],
    [-a + r, b - r, Math.PI / 2],
    [-a + r, -b + r, Math.PI],
    [a - r, -b + r, 1.5 * Math.PI],
  ];
  for (const [cx, cz, start] of corners) {
    for (let i = 0; i <= ARC_SEGMENTS; i++) {
      const angle = start + (Math.PI / 2) * (i / ARC_SEGMENTS);
      const nx = Math.cos(angle);
      const nz = Math.sin(angle);
      points.push(new Vector2(cx + nx * r, cz + nz * r));
      normals.push(new Vector2(nx, nz));
    }
  }
  return { points, normals };
}

/**
 * A plate (top or bottom panel) of the carton's footprint and board
 * thickness, from y = 0 to y = t. `printed` says which face carries the
 * artwork. Top-face UVs read correctly from the front (canvas top = back edge).
 */
export function createPlateGeometry(dims: CartonDims, printed: "top" | "bottom"): BufferGeometry {
  const { W, D, r, t } = dims;
  const outline = roundedRect(W, D, r);
  const triangles = ShapeUtils.triangulateShape(outline.points, []);

  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const groups: Array<[number, number, number]> = [];

  const face = (y: number, up: boolean, material: number, uv: (x: number, z: number) => [number, number]) => {
    const start = indices.length;
    const base = positions.length / 3;
    for (const p of outline.points) {
      positions.push(p.x, y, p.y);
      normals.push(0, up ? 1 : -1, 0);
      uvs.push(...uv(p.x, p.y));
    }
    for (const [i0, i1, i2] of triangles) {
      const p0 = outline.points[i0];
      const p1 = outline.points[i1];
      const p2 = outline.points[i2];
      // y component of (p1 − p0) × (p2 − p0) in (x, y, z) with the outline in (x, z).
      const cy = (p1.y - p0.y) * (p2.x - p0.x) - (p1.x - p0.x) * (p2.y - p0.y);
      if (cy > 0 === up) indices.push(base + i0, base + i1, base + i2);
      else indices.push(base + i0, base + i2, base + i1);
    }
    groups.push([start, indices.length - start, material]);
  };

  const topUv = (x: number, z: number): [number, number] => [(x + W / 2) / W, (D / 2 - z) / D];
  const bottomUv = (x: number, z: number): [number, number] => [(x + W / 2) / W, (z + D / 2) / D];
  face(t, true, printed === "top" ? 0 : 1, printed === "top" ? topUv : () => [0, 0]);
  face(0, false, printed === "bottom" ? 0 : 1, printed === "bottom" ? bottomUv : () => [0, 0]);

  // Side band: the cut edge of the board.
  const start = indices.length;
  const base = positions.length / 3;
  const n = outline.points.length;
  outline.points.forEach((p, i) => {
    const nn = outline.normals[i];
    positions.push(p.x, 0, p.y, p.x, t, p.y);
    normals.push(nn.x, 0, nn.y, nn.x, 0, nn.y);
    uvs.push(0, 0, 0, 0);
  });
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const b0 = base + i * 2;
    const t0 = b0 + 1;
    const b1 = base + j * 2;
    const t1 = b1 + 1;
    // With the outline traversed by increasing angle, (b0, t0, b1) faces outward.
    indices.push(b0, t0, b1, b1, t0, t1);
  }
  groups.push([start, indices.length - start, 2]);

  return finish(positions, normals, uvs, indices, groups);
}

/** Tuck flap: hangs from the lid's front edge (extends along −y from its hinge). */
export function createTuckFlapGeometry(dims: CartonDims): BufferGeometry {
  const geometry = new BoxGeometry(dims.W - 4 * dims.t, dims.tuck, dims.t);
  geometry.translate(0, -dims.tuck / 2, -dims.t / 2);
  return geometry;
}

/** Dust flap: stands up from its hinge (extends along +y), spanning the carton depth. */
export function createDustFlapGeometry(dims: CartonDims): BufferGeometry {
  const geometry = new BoxGeometry(dims.t, dims.dustFlap, dims.D - 4 * dims.t);
  geometry.translate(dims.t / 2, dims.dustFlap / 2, 0);
  return geometry;
}
