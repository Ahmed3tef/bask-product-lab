import type { Footprint } from "./tabletModel";

/*
 * Tablets poured into a bottle, packed without physics and without overlaps.
 *
 * Model
 * - Each tablet's outline from above is its exact Footprint: a convex core
 *   (point, segment or rectangle) grown by a radius. Two outlines are
 *   separated exactly when the distance between their cores is at least
 *   the sum of their radii; an outline is inside a circle of radius R
 *   exactly when its farthest core vertex is at most R − radius away.
 * - A tablet tilted by θ is bounded by a box: its outline grows by at most
 *   (t/2)·sin θ sideways, and it spans t·cos θ + 2b·sin θ vertically
 *   (b = the outline's bounding radius). Both bounds are conservative, so
 *   checks made on them are safe for the real, domed tablet inside.
 *
 * Packing (deterministic, layer by layer, bottom up)
 * - A layer is a horizontal slab. Its usable radius is the smallest cavity
 *   radius over the slab's full height (this is what keeps tablets out of
 *   the rounded heel at the bottom and the narrowing shoulder at the top),
 *   minus the wall clearance.
 * - Candidate centers are scanned row by row on a fine grid (1/8 of the
 *   tablet's width) in a frame rotated randomly per layer, each nudged by a
 *   small random offset. A candidate is accepted if its footprint, at a
 *   small random tilt and yaw, is inside the usable radius and keeps the
 *   minimum gap to every tablet already in the layer (found via a spatial
 *   hash). Elongated tablets try lengthwise first, then across, then
 *   diagonally; alternate layers swap lengthwise and across, as poured
 *   tablets cross-stack. Row-by-row greedy acceptance on a fine grid
 *   settles round tablets into a near-hexagonal arrangement and elongated
 *   ones into staggered rows, without fixed spacing constants.
 * - The next layer starts above the highest tablet of this one, plus the
 *   gap, so layers never intersect. Packing stops when a layer no longer
 *   fits under the cavity top, or nothing fits in it.
 *
 * The full packing (every layer up to `maxCount`) is computed once per
 * tablet and bottle; selectTablets() then picks how many to show. Changing
 * only the quantity never re-packs and never moves a tablet that stays.
 */

type Vec = [number, number];

/** The bottle's inside, in container units (y up, axis at x = z = 0). */
export type Cavity = {
  /** Inner wall radius at height y (0 outside the cavity). */
  radiusAt: (y: number) => number;
  /** The inner floor. */
  floorY: number;
  /** The top of the usable cavity (where the shoulder meets the neck). */
  topY: number;
};

export type PackSpec = {
  footprint: Footprint;
  /** Tablet thickness, container units. */
  thickness: number;
  cavity: Cavity;
  /** Stop once at least this many fit (whole layers are always completed). */
  maxCount: number;
  /** Minimum space between two tablets. Default 0.25 mm in bottle units. */
  gap?: number;
  /** Minimum space between a tablet and the wall, floor or top. Default 0.4 mm. */
  wallClearance?: number;
  /** Largest tilt from horizontal, radians. */
  maxTilt?: number;
  seed?: number;
};

export type TabletPlacement = {
  /** Center of the tablet. */
  x: number;
  y: number;
  z: number;
  /** Rotation about the vertical axis (three.js convention). */
  yaw: number;
  /** Tilt angle and the horizontal direction of its axis. */
  tilt: number;
  tiltDirection: number;
  layer: number;
  /** Conservative vertical extent (bounding box of the tilted tablet). */
  bottom: number;
  top: number;
  /** Footprint radius grown for the tilt; with the yawed core, the conservative outline. */
  radius: number;
  /** Fixed per-tablet rank used to pick a partial top layer (see selectTablets). */
  rank: number;
};

export type PackLayer = { start: number; end: number; bottom: number; top: number; radius: number };

export type PackResult = {
  placements: TabletPlacement[];
  layers: PackLayer[];
  /** How many tablets fit (never more than were packed). */
  capacity: number;
  /** True when packing stopped at maxCount: the bottle could hold even more. */
  capped: boolean;
};

/** Defaults in bottle units (1 unit = 100 mm). */
export const PACK_DEFAULTS = { gap: 0.0025, wallClearance: 0.004, maxTilt: 0.14, seed: 11 } as const;

/** Lattice offsets tried per layer. */
const LATTICE_TRIES = 10;
/** A wall ring is also tried when the usable radius is under this many tablet half-widths. */
const RING_SPAN = 8;

/* ------------------------------------------------------------------ */
/* Deterministic randomness                                            */
/* ------------------------------------------------------------------ */

function mulberry32(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ------------------------------------------------------------------ */
/* 2D geometry of convex cores                                         */
/* ------------------------------------------------------------------ */

/** Core vertices rotated by `yaw` about the vertical axis (three.js: x' = x cos + z sin, z' = −x sin + z cos) and moved to (x, z). */
export function placeCore(core: Footprint["core"], yaw: number, x: number, z: number): Vec[] {
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  return core.map(([px, pz]) => [x + px * c + pz * s, z - px * s + pz * c]);
}

function pointSegmentDistance(p: Vec, a: Vec, b: Vec): number {
  const abx = b[0] - a[0];
  const abz = b[1] - a[1];
  const len2 = abx * abx + abz * abz;
  const t = len2 > 0 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * abx + (p[1] - a[1]) * abz) / len2)) : 0;
  return Math.hypot(p[0] - (a[0] + t * abx), p[1] - (a[1] + t * abz));
}

const cross = (o: Vec, a: Vec, b: Vec) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);

function segmentsCross(a: Vec, b: Vec, c: Vec, d: Vec): boolean {
  const d1 = cross(c, d, a);
  const d2 = cross(c, d, b);
  const d3 = cross(a, b, c);
  const d4 = cross(a, b, d);
  return ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0));
}

/** Inside a convex polygon of ≥ 3 vertices (either winding). */
function insideConvex(p: Vec, poly: Vec[]): boolean {
  if (poly.length < 3) return false;
  let sign = 0;
  for (let i = 0; i < poly.length; i++) {
    const c = cross(poly[i], poly[(i + 1) % poly.length], p);
    if (c !== 0) {
      if (sign === 0) sign = Math.sign(c);
      else if (Math.sign(c) !== sign) return false;
    }
  }
  return true;
}

/** Edge i of a core: a point is one degenerate edge, a segment one edge, a polygon n edges. */
function edgeCount(poly: Vec[]): number {
  return poly.length < 3 ? 1 : poly.length;
}
function edgeEnd(poly: Vec[], i: number): Vec {
  return poly.length === 1 ? poly[0] : poly[(i + 1) % poly.length];
}

/** Exact distance between two convex cores (point, segment or polygon); 0 if they touch or overlap. */
export function coreDistance(a: Vec[], b: Vec[]): number {
  const na = edgeCount(a);
  const nb = edgeCount(b);
  for (let i = 0; i < na; i++) {
    for (let j = 0; j < nb; j++) if (segmentsCross(a[i], edgeEnd(a, i), b[j], edgeEnd(b, j))) return 0;
  }
  for (const p of a) if (insideConvex(p, b)) return 0;
  for (const p of b) if (insideConvex(p, a)) return 0;
  let best = Infinity;
  for (const p of a) for (let j = 0; j < nb; j++) best = Math.min(best, pointSegmentDistance(p, b[j], edgeEnd(b, j)));
  for (const p of b) for (let i = 0; i < na; i++) best = Math.min(best, pointSegmentDistance(p, a[i], edgeEnd(a, i)));
  return best;
}

/** Farthest distance of the outline from the vertical axis. */
export function outlineReach(core: Vec[], radius: number): number {
  let far = 0;
  for (const [x, z] of core) far = Math.max(far, Math.hypot(x, z));
  return far + radius;
}

/** Bounding radius of a footprint about its own center. */
export function footprintBound(footprint: Footprint): number {
  return outlineReach(footprint.core, footprint.radius);
}

/** Half-extents of a footprint along its length and width axes. */
function halfExtents(footprint: Footprint): { along: number; across: number } {
  let along = 0;
  let across = 0;
  for (const [x, z] of footprint.core) {
    along = Math.max(along, Math.abs(x));
    across = Math.max(across, Math.abs(z));
  }
  return { along: along + footprint.radius, across: across + footprint.radius };
}

/** Smallest cavity radius over [y0, y1] (sampled densely; the wall profile is smooth). */
export function minRadius(cavity: Cavity, y0: number, y1: number, samples = 24): number {
  let min = Infinity;
  for (let i = 0; i <= samples; i++) min = Math.min(min, cavity.radiusAt(y0 + ((y1 - y0) * i) / samples));
  return min;
}

/** Vertical extent of a tilted tablet's bounding box: t·cos θ + 2b·sin θ. */
export function tiltedHeight(thickness: number, bound: number, tilt: number): number {
  return thickness * Math.cos(tilt) + 2 * bound * Math.sin(tilt);
}

/* ------------------------------------------------------------------ */
/* Packing                                                             */
/* ------------------------------------------------------------------ */

type Placed = { x: number; z: number; core: Vec[]; radius: number };

export function packTablets(spec: PackSpec): PackResult {
  const { footprint, thickness, cavity, maxCount } = spec;
  const gap = spec.gap ?? PACK_DEFAULTS.gap;
  const clearance = spec.wallClearance ?? PACK_DEFAULTS.wallClearance;
  const maxTilt = spec.maxTilt ?? PACK_DEFAULTS.maxTilt;
  const seed = spec.seed ?? PACK_DEFAULTS.seed;

  const bound = footprintBound(footprint);
  const { along, across } = halfExtents(footprint);
  const elongated = along > across * 1.15;
  const round = footprint.core.length === 1;
  const squareish = !elongated && !round;
  const step = Math.max((2 * across) / 8, 1e-5);
  // Slabs are sized for the steepest allowed tilt; tablets sit on the slab floor.
  const slab = tiltedHeight(thickness, bound, maxTilt);
  const yawTries = elongated ? [0, Math.PI / 2, Math.PI / 4, -Math.PI / 4] : squareish ? [0, Math.PI / 4] : [0];
  const cell = 2 * (bound + (thickness / 2) * Math.sin(maxTilt)) + gap;

  const placements: TabletPlacement[] = [];
  const layers: PackLayer[] = [];
  let bottom = cavity.floorY + clearance;

  for (let layer = 0; placements.length < maxCount; layer++) {
    if (!(bottom + slab <= cavity.topY - clearance)) break;
    const R = minRadius(cavity, bottom, bottom + slab) - clearance;
    if (!(R > 0) || outlineReach(footprint.core, footprint.radius) > R) break;

    /**
     * Packs one layer with a strategy; returns its tablets and highest top.
     * Both strategies then fill the gaps on a fine grid and try the center.
     */
    const packLayer = (strategy: "lattice" | "ring") => {
      const random = mulberry32((seed * 7919 + layer * 104729) >>> 0);
      const phi = random() * Math.PI;
      const baseYaw = phi + (elongated && layer % 2 === 1 ? Math.PI / 2 : 0);
      // The layer's frame turns with the tablets' base yaw (three.js convention, as placeCore), so rows run along their length.
      const cos = Math.cos(baseYaw);
      const sin = Math.sin(baseYaw);
      const toWorld = (lx: number, lz: number): Vec => [lx * cos + lz * sin, -lx * sin + lz * cos];
      const grid = new Map<number, Placed[]>();
      // Cell indices stay far below ±2^15, so this is unique.
      const key = (ix: number, iz: number) => (ix + 32768) * 65536 + (iz + 32768);
      const list: TabletPlacement[] = [];
      let layerTop = bottom;

      /** Tries to place one tablet with its center at (x, z); returns whether it was placed. */
      const tryPlace = (x: number, z: number, yaws: number[], tilt: number, tiltDirection: number, rank: number): boolean => {
        const radius = footprint.radius + (thickness / 2) * Math.sin(tilt);
        const gx = Math.floor(x / cell);
        const gz = Math.floor(z / cell);
        // Every outline contains a disc of radius `across` (its half-width) about its center,
        // so centers closer than two half-widths plus the gap collide at any yaw.
        for (let a = -1; a <= 1; a++) {
          for (let b = -1; b <= 1; b++) {
            for (const other of grid.get(key(gx + a, gz + b)) ?? []) {
              if (Math.hypot(other.x - x, other.z - z) < 2 * across + gap) return false;
            }
          }
        }
        for (const yaw of yaws) {
          const core = placeCore(footprint.core, yaw, x, z);
          if (outlineReach(core, radius) > R) continue;
          let clear = true;
          for (let a = -1; a <= 1 && clear; a++) {
            for (let b = -1; b <= 1 && clear; b++) {
              for (const other of grid.get(key(gx + a, gz + b)) ?? []) {
                const reach = radius + other.radius + gap;
                // Cheap bounding-circle reject before the exact core distance.
                if (Math.hypot(other.x - x, other.z - z) > 2 * bound + reach) continue;
                if (coreDistance(core, other.core) < reach) {
                  clear = false;
                  break;
                }
              }
            }
          }
          if (!clear) continue;

          const height = tiltedHeight(thickness, bound, tilt);
          const placed: Placed = { x, z, core, radius };
          const bucket = grid.get(key(gx, gz));
          if (bucket) bucket.push(placed);
          else grid.set(key(gx, gz), [placed]);
          list.push({ x, y: bottom + height / 2, z, yaw, tilt, tiltDirection, layer, bottom, top: bottom + height, radius, rank });
          layerTop = Math.max(layerTop, bottom + height);
          return true;
        }
        return false;
      };
      /** Random tilt, tilt direction, yaw jitter and rank for one candidate (always drawn, so the sequence is stable). */
      const draw = () => ({ tilt: random() * maxTilt, tiltDirection: random() * Math.PI * 2, jitter: (random() - 0.5) * 0.14, rank: random() });

      // 1b. Or a ring against the wall, as poured tablets settle there. For
      //     tablets large next to the bottle this beats any lattice (three
      //     22 mm tablets fit side by side in a 50 mm bottle; a lattice finds
      //     two). Elongated tablets lie along the wall first. The ring radius
      //     is the farthest out a tablet lying along the wall fits.
      const ring = () => {
        const coreAlong = along - footprint.radius;
        const coreAcross = across - footprint.radius;
        const ringRadius = Math.sqrt(Math.max(0, (R - footprint.radius) ** 2 - coreAlong ** 2)) - coreAcross - 1e-7;
        if (ringRadius <= step) return;
        const ringStep = step / ringRadius;
        const start = random() * Math.PI * 2;
        for (let angle = 0; angle < Math.PI * 2 - ringStep / 2; angle += ringStep) {
          const d = draw();
          const theta = start + angle;
          // Tangent yaw: three's yaw maps local x (the length) to (cos, −sin), i.e. along the wall here.
          const tangent = -theta - Math.PI / 2;
          const yaws = elongated ? [tangent, ...yawTries.map((y) => baseYaw + y)] : yawTries.map((y) => baseYaw + y);
          // Barely tilted: a tilted tablet grows and would not reach the wall.
          tryPlace(ringRadius * Math.cos(theta), ringRadius * Math.sin(theta), yaws.map((y) => y + d.jitter * 0.3), d.tilt * 0.3, d.tiltDirection, d.rank);
        }
      };

      if (strategy === "lattice") {
        // 1. A lattice that suits the outline: hexagonal for round tablets,
        //    staggered rows (brick bond) for the others, lying along the rows.
        //    The pitch is the tablet's size plus the gap, plus room for the
        //    tallest tilt and a little slack for each tablet to shift and turn,
        //    so the layer isn't machine-perfect. Several lattice offsets are
        //    tried; the one that fits the most whole tablets inside the wall wins.
        const tiltRoom = thickness * Math.sin(maxTilt);
        const slack = 0.06 * across;
        const pitchAlong = 2 * along + gap + tiltRoom + slack;
        const pitchAcross = round ? pitchAlong * (Math.sqrt(3) / 2) : 2 * across + gap + tiltRoom + slack;
        const rows = Math.ceil(R / pitchAcross) + 1;
        const cols = Math.ceil(R / pitchAlong) + 1;
        const lattice = (ox: number, oz: number) => {
          const points: Vec[] = [];
          for (let j = -rows; j <= rows; j++) {
            const shift = (j & 1) * pitchAlong * 0.5;
            for (let i = -cols; i <= cols; i++) {
              const lx = i * pitchAlong + shift + ox;
              const lz = j * pitchAcross + oz;
              const [x, z] = toWorld(lx, lz);
              if (outlineReach(placeCore(footprint.core, baseYaw, x, z), footprint.radius + tiltRoom / 2) <= R) points.push([x, z]);
            }
          }
          return points;
        };
        let best: Vec[] = [];
        for (let k = 0; k < LATTICE_TRIES; k++) {
          const points = lattice(random() * pitchAlong, random() * pitchAcross);
          if (points.length > best.length) best = points;
        }
        for (const [x, z] of best) {
          const d = draw();
          const dx = (random() - 0.5) * slack * 0.8;
          const dz = (random() - 0.5) * slack * 0.8;
          // Shifted and turned a little if that still fits; otherwise exactly on the lattice.
          if (!tryPlace(x + dx, z + dz, [baseYaw + d.jitter * 0.5], d.tilt, d.tiltDirection, d.rank)) {
            tryPlace(x, z, [baseYaw], d.tilt, d.tiltDirection, d.rank);
          }
        }
      } else {
        ring();
      }

      // 2. Fill what the lattice leaves near the wall: candidates row by row
      //    on a fine grid, any listed orientation, each exactly checked.
      const n = Math.ceil(R / step);
      for (let j = -n; j <= n; j++) {
        // Serpentine rows, so consecutive rows don't all start against the same side.
        for (let k = -n; k <= n; k++) {
          const i = j % 2 === 0 ? k : -k;
          const lx = i * step + (random() - 0.5) * step * 0.8;
          const lz = j * step + (random() - 0.5) * step * 0.8;
          const d = draw();
          if (lx * lx + lz * lz > R * R) continue;
          const [x, z] = toWorld(lx, lz);
          tryPlace(x, z, yawTries.map((y) => baseYaw + y + d.jitter), d.tilt, d.tiltDirection, d.rank);
        }
      }

      // 3. The exact center, for bottles barely wider than one tablet.
      {
        const d = draw();
        tryPlace(0, 0, yawTries.map((y) => baseYaw + y), 0, d.tiltDirection, d.rank);
      }
      return { list, top: layerTop };
    };

    // The ring only matters when few tablets span the bottle; otherwise the lattice wins anyway.
    let chosen = packLayer("lattice");
    if (R < RING_SPAN * across) {
      const ringLayer = packLayer("ring");
      if (ringLayer.list.length > chosen.list.length) chosen = ringLayer;
    }
    if (chosen.list.length === 0) break;
    const start = placements.length;
    placements.push(...chosen.list);
    layers.push({ start, end: placements.length, bottom, top: chosen.top, radius: R });
    bottom = chosen.top + gap;
  }

  return {
    placements,
    layers,
    capacity: Math.min(placements.length, maxCount),
    capped: placements.length >= maxCount,
  };
}

/**
 * The first `count` tablets (at most the capacity): whole layers from the
 * bottom, then part of the next layer, chosen by each tablet's fixed rank so
 * the partial layer is scattered (as poured tablets are), and raising the
 * count only ever adds tablets.
 */
export function selectTablets(result: PackResult, count: number): TabletPlacement[] {
  const n = Math.max(0, Math.min(count, result.capacity));
  const out: TabletPlacement[] = [];
  for (const layer of result.layers) {
    const size = layer.end - layer.start;
    if (out.length + size <= n) {
      for (let i = layer.start; i < layer.end; i++) out.push(result.placements[i]);
      continue;
    }
    const rest = result.placements.slice(layer.start, layer.end).sort((a, b) => a.rank - b.rank);
    out.push(...rest.slice(0, n - out.length));
    break;
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Cache                                                               */
/* ------------------------------------------------------------------ */

const cache = new Map<string, PackResult>();
const CACHE_SIZE = 12;

/**
 * packTablets with a small LRU cache. `key` must identify everything the
 * spec depends on (bottle, tablet shape and size, options).
 */
export function packTabletsCached(key: string, spec: PackSpec): PackResult {
  const hit = cache.get(key);
  if (hit) {
    cache.delete(key);
    cache.set(key, hit);
    return hit;
  }
  const result = packTablets(spec);
  cache.set(key, result);
  if (cache.size > CACHE_SIZE) cache.delete(cache.keys().next().value as string);
  return result;
}

/* ------------------------------------------------------------------ */
/* Validation                                                          */
/* ------------------------------------------------------------------ */

/**
 * Checks a set of placements against the rules the packer promises, with
 * the same conservative bounds: finite numbers; inside the cavity (above
 * the floor, below the top, clear of the wall over the tablet's whole
 * height); and no two tablets whose vertical extents overlap closer than
 * the gap. Returns human-readable problems (empty = valid). O(n²): for
 * tests and development checks, not the render loop.
 */
export function validatePacking(
  placements: TabletPlacement[],
  spec: Pick<PackSpec, "footprint" | "cavity" | "gap" | "wallClearance">,
  tolerance = 1e-9,
): string[] {
  const gap = spec.gap ?? PACK_DEFAULTS.gap;
  const clearance = spec.wallClearance ?? PACK_DEFAULTS.wallClearance;
  const problems: string[] = [];
  const cores = placements.map((p) => placeCore(spec.footprint.core, p.yaw, p.x, p.z));

  placements.forEach((p, i) => {
    const values = [p.x, p.y, p.z, p.yaw, p.tilt, p.tiltDirection, p.bottom, p.top, p.radius];
    if (!values.every(Number.isFinite)) {
      problems.push(`tablet ${i}: non-finite value`);
      return;
    }
    if (p.bottom < spec.cavity.floorY + clearance - tolerance) problems.push(`tablet ${i}: below the floor`);
    if (p.top > spec.cavity.topY - clearance + tolerance) problems.push(`tablet ${i}: above the cavity top`);
    if (!(p.bottom <= p.y && p.y <= p.top)) problems.push(`tablet ${i}: center outside its own extent`);
    const wall = minRadius(spec.cavity, p.bottom, p.top) - clearance;
    if (outlineReach(cores[i], p.radius) > wall + tolerance) problems.push(`tablet ${i}: through the wall`);
  });

  for (let i = 0; i < placements.length; i++) {
    for (let j = i + 1; j < placements.length; j++) {
      const a = placements[i];
      const b = placements[j];
      if (a.top + gap <= b.bottom + tolerance || b.top + gap <= a.bottom + tolerance) continue;
      const d = coreDistance(cores[i], cores[j]);
      if (d < a.radius + b.radius + gap - tolerance) problems.push(`tablets ${i} and ${j} overlap`);
    }
  }
  return problems;
}
