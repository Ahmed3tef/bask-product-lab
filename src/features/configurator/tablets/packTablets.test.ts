import assert from "node:assert/strict";
import { describe, test } from "node:test";
import type { TabletShape } from "../config/tablet.schema.ts";
import {
  coreDistance,
  minRadius,
  packTablets,
  PACK_DEFAULTS,
  placeCore,
  selectTablets,
  validatePacking,
  type Cavity,
  type PackSpec,
  type TabletPlacement,
} from "./packTablets.ts";
import { tabletFootprint } from "./tabletModel.ts";

/*
 * Run with `npm test` (Node's built-in runner, TypeScript stripped natively).
 * Units are bottle units, as in the app: 1 unit = 100 mm.
 */

const MM = 0.01;

/**
 * A packer bottle's inside: flat floor, rounded inner heel, straight wall,
 * then a shoulder narrowing to the neck bore. Mirrors the app's profile.
 */
function bottleCavity({ radius, height, heel = 0.05, shoulder = 0.12, neck = 0.65 }: {
  radius: number;
  height: number;
  heel?: number;
  shoulder?: number;
  /** Neck bore radius as a fraction of the body radius. */
  neck?: number;
}): Cavity {
  const floorY = 0.03;
  const topY = floorY + height;
  const shoulderStart = topY - shoulder;
  return {
    floorY,
    topY,
    radiusAt: (y) => {
      if (y <= floorY || y >= topY) return 0;
      if (y < floorY + heel) {
        const dy = floorY + heel - y;
        return radius - heel + Math.sqrt(Math.max(0, heel * heel - dy * dy));
      }
      if (y <= shoulderStart) return radius;
      const f = (y - shoulderStart) / shoulder;
      return radius * (1 - f * (1 - neck));
    },
  };
}

/** The app's two bottles are ≈ 0.26 inner radius, ≈ 0.76 usable height. */
const STANDARD = bottleCavity({ radius: 0.26, height: 0.76 });
const SMALL_BOTTLE = bottleCavity({ radius: 0.15, height: 0.4, heel: 0.03, shoulder: 0.07 });
const LARGE_BOTTLE = bottleCavity({ radius: 0.42, height: 1.2, heel: 0.06, shoulder: 0.18 });

type Case = { shape: TabletShape; length: number; width?: number; thickness: number };

function spec(c: Case, cavity: Cavity = STANDARD, maxCount = 150): PackSpec {
  const dims = { length: c.length, width: c.width ?? c.length, thickness: c.thickness };
  return { footprint: tabletFootprint(c.shape, dims, MM), thickness: c.thickness * MM, cavity, maxCount };
}

/**
 * Independent overlap check by sampling: points on the boundary of one
 * tablet's (tilt-grown) outline must not fall inside the other's outline
 * grown by the gap. Uses only placeCore + distance to the other core, not
 * the packer's core-to-core distance.
 */
function sampledOverlap(a: TabletPlacement, b: TabletPlacement, s: PackSpec): boolean {
  const gap = s.gap ?? PACK_DEFAULTS.gap;
  const coreA = placeCore(s.footprint.core, a.yaw, a.x, a.z);
  const coreB = placeCore(s.footprint.core, b.yaw, b.x, b.z);
  for (let k = 0; k < 96; k++) {
    const angle = (k / 96) * Math.PI * 2;
    const ux = Math.cos(angle);
    const uz = Math.sin(angle);
    // Support point of the outline in direction u: farthest core vertex + radius · u.
    let best = coreA[0];
    for (const v of coreA) if (v[0] * ux + v[1] * uz > best[0] * ux + best[1] * uz) best = v;
    const p: [number, number] = [best[0] + a.radius * ux, best[1] + a.radius * uz];
    if (coreDistance([p], coreB) < b.radius + gap - 1e-9) return true;
  }
  return false;
}

/** Everything a valid packing must satisfy. */
function assertValid(s: PackSpec, placements: TabletPlacement[]) {
  assert.deepEqual(validatePacking(placements, s), []);
  for (let i = 0; i < placements.length; i++) {
    for (let j = i + 1; j < placements.length; j++) {
      const a = placements[i];
      const b = placements[j];
      const gap = s.gap ?? PACK_DEFAULTS.gap;
      if (a.top + gap <= b.bottom || b.top + gap <= a.bottom) continue;
      assert.ok(!sampledOverlap(a, b, s) && !sampledOverlap(b, a, s), `tablets ${i} and ${j} overlap (sampled)`);
    }
  }
}

function assertLayers(s: PackSpec, result: ReturnType<typeof packTablets>) {
  const gap = s.gap ?? PACK_DEFAULTS.gap;
  let previousTop = -Infinity;
  for (const layer of result.layers) {
    assert.ok(layer.end > layer.start, "no empty layers");
    assert.ok(layer.bottom >= previousTop + gap - 1e-12, "layers stack without intersecting");
    for (let i = layer.start; i < layer.end; i++) {
      const p = result.placements[i];
      assert.equal(p.bottom, layer.bottom);
      assert.ok(p.top <= layer.top + 1e-12);
    }
    previousTop = layer.top;
  }
}

const CASES: Record<string, Case> = {
  "small round": { shape: "round", length: 5, thickness: 2 },
  "large round": { shape: "round", length: 22, thickness: 8 },
  "rounded square": { shape: "rounded-square", length: 11, width: 11, thickness: 4.5 },
  "rectangular rounded square": { shape: "rounded-square", length: 16, width: 9, thickness: 5 },
  oblong: { shape: "oblong", length: 21.5, width: 9, thickness: 4.5 },
  "thin oblong": { shape: "oblong", length: 14, width: 5, thickness: 2 },
  "thick round": { shape: "round", length: 11, thickness: 8 },
  "thin round": { shape: "round", length: 11, thickness: 2 },
};

describe("packTablets: valid placements", () => {
  for (const [name, c] of Object.entries(CASES)) {
    test(name, () => {
      const s = spec(c);
      const result = packTablets(s);
      assert.ok(result.placements.length > 0, "something fits");
      assertValid(s, result.placements);
      assertLayers(s, result);
    });
  }
});

describe("packTablets: bottle sizes", () => {
  test("minimum bottle, every shape", () => {
    for (const c of Object.values(CASES)) {
      const s = spec(c, SMALL_BOTTLE);
      const result = packTablets(s);
      assertValid(s, result.placements);
      assertLayers(s, result);
    }
  });

  test("maximum bottle, every shape", () => {
    for (const c of Object.values(CASES)) {
      const s = spec(c, LARGE_BOTTLE);
      const result = packTablets(s);
      assertValid(s, result.placements);
      assertLayers(s, result);
    }
  });

  test("a tablet wider than the bottle doesn't fit at all", () => {
    const s = spec({ shape: "round", length: 22, thickness: 8 }, bottleCavity({ radius: 0.09, height: 0.4, heel: 0.02 }));
    const result = packTablets(s);
    assert.equal(result.capacity, 0);
    assert.deepEqual(selectTablets(result, 150), []);
  });

  test("bigger bottle holds at least as many", () => {
    for (const c of Object.values(CASES)) {
      const small = packTablets(spec(c, SMALL_BOTTLE, 2000)).capacity;
      const standard = packTablets(spec(c, STANDARD, 2000)).capacity;
      const large = packTablets(spec(c, LARGE_BOTTLE, 2000)).capacity;
      assert.ok(small <= standard && standard <= large, `${c.shape} ${c.length} mm: ${small} ≤ ${standard} ≤ ${large}`);
    }
  });
});

describe("packTablets: capacity", () => {
  test("high requested quantity: whole layers, valid, capped", () => {
    const s = spec({ shape: "round", length: 6, thickness: 2.5 }, STANDARD, 600);
    const result = packTablets(s);
    assert.ok(result.capped, "small tablets reach the cap");
    assert.equal(result.capacity, 600);
    assert.ok(result.placements.length >= 600, "the last layer is completed");
    assertValid(s, result.placements);
  });

  test("requested quantity above capacity shows exactly the capacity", () => {
    const s = spec({ shape: "round", length: 22, thickness: 8 });
    const result = packTablets(s);
    assert.ok(!result.capped && result.capacity < 150, `22 mm tablets don't reach 150 (${result.capacity})`);
    assert.equal(result.capacity, result.placements.length);
    const shown = selectTablets(result, 150);
    assert.equal(shown.length, result.capacity);
    assertValid(s, shown);
  });

  test("exact capacity in a one-tablet-wide tube", () => {
    // Flat-bottomed tube just wide enough for one 10 mm tablet; no tilt: one per layer, layers t + gap apart.
    const t = 0.03;
    const gap = PACK_DEFAULTS.gap;
    const c = PACK_DEFAULTS.wallClearance;
    const height = 0.5;
    const cavity: Cavity = { floorY: 0, topY: height, radiusAt: (y) => (y > 0 && y < height ? 0.05 + c + 0.001 : 0) };
    const s: PackSpec = { ...spec({ shape: "round", length: 10, thickness: 3 }, cavity, 1000), maxTilt: 0 };
    const result = packTablets(s);
    const expected = Math.floor((height - 2 * c + gap) / (t + gap));
    assert.equal(result.capacity, expected);
    result.layers.forEach((layer, i) => {
      assert.equal(layer.end - layer.start, 1);
      assert.ok(Math.abs(layer.bottom - (c + i * (t + gap))) < 1e-9, `layer ${i} height`);
    });
  });

  test("dense: a flat layer of round tablets reaches ≥ 90% of a hexagonal packing", () => {
    // Reference: a perfect hexagonal lattice whose centers fill the disc of radius R − d/2
    // (every tablet fully inside R). Boundary loss is real, so the reference includes it.
    for (const radius of [0.3, 0.6]) {
      const cavity: Cavity = { floorY: 0, topY: 0.04, radiusAt: (y) => (y > 0 && y < 0.04 ? radius : 0) };
      const s: PackSpec = { ...spec({ shape: "round", length: 8, thickness: 3 }, cavity, 10000), maxTilt: 0 };
      const result = packTablets(s);
      const R = radius - PACK_DEFAULTS.wallClearance;
      const d = 0.08 + PACK_DEFAULTS.gap;
      const hex = (0.9069 * (R - d / 2) ** 2) / ((d / 2) ** 2);
      assert.equal(result.layers.length, 1);
      assert.ok(result.capacity >= 0.9 * hex, `R ${radius}: ${result.capacity} of ≈ ${hex.toFixed(0)}`);
    }
  });

  test("large tablets: three side by side where a lattice would fit two", () => {
    // 22 mm tablets in a 50.8 mm usable circle: three fit around the wall (needs R ≥ 2.155 r).
    const cavity: Cavity = { floorY: 0, topY: 0.1, radiusAt: (y) => (y > 0 && y < 0.1 ? 0.254 + PACK_DEFAULTS.wallClearance : 0) };
    const s: PackSpec = { ...spec({ shape: "round", length: 22, thickness: 8 }, cavity, 100), maxTilt: 0 };
    const result = packTablets(s);
    assert.equal(result.layers[0].end - result.layers[0].start, 3);
    assertValid(s, result.placements);
  });

  test("smaller tablets fit at least as many", () => {
    let previous = Infinity;
    for (const length of [5, 8, 11, 14, 18, 22]) {
      const capacity = packTablets(spec({ shape: "round", length, thickness: Math.max(2, length * 0.36) }, STANDARD, 5000)).capacity;
      assert.ok(capacity <= previous, `${length} mm: ${capacity} ≤ ${previous}`);
      previous = capacity;
    }
  });
});

describe("selectTablets", () => {
  const s = spec({ shape: "oblong", length: 14, width: 7, thickness: 5 });
  const result = packTablets(s);

  test("raising the count only adds tablets", () => {
    let previous: TabletPlacement[] = [];
    for (let count = 10; count <= result.capacity; count += 10) {
      const shown = selectTablets(result, count);
      assert.equal(shown.length, count);
      for (const p of previous) assert.ok(shown.includes(p), "a shown tablet never disappears or moves");
      previous = shown;
    }
  });

  test("fills from the bottom: whole layers below the partial one", () => {
    const count = Math.floor(result.capacity * 0.6);
    const shown = selectTablets(result, count);
    const topLayer = Math.max(...shown.map((p) => p.layer));
    for (const layer of result.layers.slice(0, topLayer)) {
      for (let i = layer.start; i < layer.end; i++) assert.ok(shown.includes(result.placements[i]));
    }
  });

  test("deterministic for the same configuration", () => {
    const again = packTablets(spec({ shape: "oblong", length: 14, width: 7, thickness: 5 }));
    assert.deepEqual(again.placements, result.placements);
  });
});

describe("geometry helpers", () => {
  test("core distance: point, segment, rectangle", () => {
    assert.equal(coreDistance([[0, 0]], [[3, 4]]), 5);
    assert.equal(coreDistance([[0, 1]], [[-1, 0], [1, 0]]), 1);
    assert.equal(coreDistance([[-1, -1], [1, 1]], [[-1, 1], [1, -1]]), 0, "crossing segments");
    assert.equal(coreDistance([[0, 0]], [[-1, -1], [1, -1], [1, 1], [-1, 1]]), 0, "point inside a square");
    assert.ok(Math.abs(coreDistance([[3, 0]], [[-1, -1], [1, -1], [1, 1], [-1, 1]]) - 2) < 1e-12);
  });

  test("footprints match the tablet outlines", () => {
    const round = tabletFootprint("round", { length: 10, width: 4, thickness: 3 });
    assert.deepEqual(round, { core: [[0, 0]], radius: 5 });
    const oblong = tabletFootprint("oblong", { length: 20, width: 8, thickness: 4 });
    assert.deepEqual(oblong, { core: [[-6, 0], [6, 0]], radius: 4 });
    const square = tabletFootprint("rounded-square", { length: 10, width: 10, thickness: 4 });
    assert.equal(square.radius, 1.5);
    assert.deepEqual(square.core[2], [3.5, 3.5]);
  });

  test("the wall check uses the narrowest radius over the tablet's height", () => {
    // The heel: just above the floor the cavity is narrower than the body.
    assert.ok(minRadius(STANDARD, STANDARD.floorY + 0.001, STANDARD.floorY + 0.05) < 0.26 - 0.02);
  });
});
