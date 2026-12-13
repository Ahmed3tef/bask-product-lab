/**
 * Fixed geometric and material specs, taken from
 * `.claude/pharmaceutical_3d_technical_modeling_specification.md`.
 *
 * These are design constants, not user configuration. Every product is
 * modeled in its own normalized space: 1.0 = its reference dimension,
 * resting on y = 0.
 */

type Profile = ReadonlyArray<readonly [radius: number, height: number]>;

/** Everything the shared bottle geometry builders need. */
export type BottleShape = {
  body: {
    radius: number;
    /** Rounded heel: elliptical, from the base contact ring up to the straight wall. */
    heel: { radius: number; height: number };
    /** Center of the base sits slightly higher than the contact ring (push-up). */
    pushUp: number;
    straightTop: number;
  };
  /** Measured outer shoulder silhouette (radius, height), bottom to top. */
  shoulder: Profile;
  neck: { radius: number; top: number; lipRadius: number; innerRadius: number };
  wall: { side: number; base: number };
  cap: {
    radius: number;
    top: number;
    topEdgeRadius: number;
    ribs: { count: number; depth: number; bottom: number; top: number };
    skirt: { radius: number; bottom: number; top: number };
    groove: { radius: number; height: number };
    innerRadius: number;
  };
  label: { bottom: number; top: number; arcDegrees: number; offset: number };
};

/** Bottle space: total height 1.0 ≈ 100 mm for these packer bottles. */
export const BOTTLE_UNITS_PER_MM = 0.01;

/**
 * Amber liquid bottle. Proportions were measured from the silhouette of
 * `images/Liquid Pharmaceutical Bottle.jpeg` (camera ≈ 7° elevation),
 * normalized so the cap top is at y = 1. They override the written spec
 * where the two disagree (the spec's 0.31 body radius reads too wide
 * against the photo; the measured value is 0.2685).
 */
export const LIQUID_BOTTLE = {
  body: { radius: 0.2685, heel: { radius: 0.06, height: 0.065 }, pushUp: 0.005, straightTop: 0.68 },
  shoulder: [
    [0.2685, 0.68],
    [0.2675, 0.7],
    [0.264, 0.714],
    [0.2595, 0.726],
    [0.253, 0.738],
    [0.245, 0.75],
    [0.234, 0.762],
    [0.219, 0.774],
    [0.203, 0.784],
    [0.1935, 0.794],
    [0.19, 0.806],
  ],
  neck: { radius: 0.19, top: 0.965, lipRadius: 0.01, innerRadius: 0.17 },
  wall: { side: 0.012, base: 0.03 },
  cap: {
    radius: 0.2137,
    top: 1,
    topEdgeRadius: 0.009,
    ribs: { count: 90, depth: 0.0035, bottom: 0.846, top: 0.986 },
    skirt: { radius: 0.2077, bottom: 0.817, top: 0.839 },
    groove: { radius: 0.2045, height: 0.004 },
    innerRadius: 0.196,
  },
  label: { bottom: 0.086, top: 0.666, arcDegrees: 330, offset: 0.0015 },
  liquid: { fill: 0.73, gap: 0.0025, meniscus: 0.005 },
  colors: { cap: "#1C1D20", label: "#EFEEEA", ink: "#2B3640", rule: "#8D9399" },
} as const satisfies BottleShape & Record<string, unknown>;

/**
 * White plastic tablet bottle, measured from
 * `images/Pharmaceutical Tablet Bottle.jpeg` the same way. The same packer
 * family as the liquid bottle: slightly wider body, softer, longer shoulder,
 * thinner molded walls, and a deeper-ribbed cap.
 */
export const TABLET_BOTTLE = {
  body: { radius: 0.2705, heel: { radius: 0.055, height: 0.06 }, pushUp: 0.004, straightTop: 0.68 },
  shoulder: [
    [0.2705, 0.68],
    [0.269, 0.693],
    [0.2672, 0.705],
    [0.2636, 0.717],
    [0.2587, 0.729],
    [0.2515, 0.741],
    [0.2437, 0.753],
    [0.2292, 0.765],
    [0.2105, 0.777],
    [0.198, 0.788],
    [0.19, 0.8],
  ],
  neck: { radius: 0.19, top: 0.965, lipRadius: 0.008, innerRadius: 0.176 },
  wall: { side: 0.008, base: 0.02 },
  cap: {
    radius: 0.2147,
    top: 1,
    topEdgeRadius: 0.011,
    ribs: { count: 96, depth: 0.004, bottom: 0.848, top: 0.982 },
    skirt: { radius: 0.2087, bottom: 0.818, top: 0.84 },
    groove: { radius: 0.2055, height: 0.004 },
    innerRadius: 0.196,
  },
  label: { bottom: 0.082, top: 0.668, arcDegrees: 330, offset: 0.0015 },
  colors: { ink: "#2B3640", rule: "#8D9399" },
} as const satisfies BottleShape & Record<string, unknown>;

/** Carton space: 1.0 = the reference carton's 120 mm height. */
export const CARTON_UNITS_PER_MM = 1 / 120;

/**
 * Folding carton, from the reference and real folding-boxboard values:
 * ~0.45 mm board (visible at the open lid and flaps), creased folds of
 * ~0.6 mm radius (crisp) or a visibly rounded 3 mm (soft).
 */
export const CARTON_SPECS = {
  boardMm: 0.45,
  edgeRadiusMm: { crisp: 0.6, soft: 3 },
  tuckFlapMm: 16,
  /** Dust flap height as a fraction of carton depth. */
  dustFlapRatio: 0.32,
  colors: {
    board: "#F4F4F1",
    /** Uncoated inside of the board, slightly gray-warm. */
    inner: "#E3DFD5",
    /** Cut edge of the board core. */
    edge: "#D6D0C2",
    ink: "#25303B",
  },
  /** Physical braille: 1.5 mm dots, 2.5 mm apart, 6 mm cells, 10 mm lines. */
  braille: { dotMm: 1.5, dotHeightMm: 0.5, dotPitchMm: 2.5, cellPitchMm: 6, linePitchMm: 10, maxLines: 2 },
} as const;

export const STUDIO = {
  background: "#E4E3DF",
} as const;
