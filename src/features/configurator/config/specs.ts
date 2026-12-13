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

/** Carton height is the reference dimension (1.0 for the standard size). */
export const CARTON_SPECS = {
  sizes: {
    compact: { height: 0.82, width: 0.58, depth: 0.36 },
    standard: { height: 1, width: 0.68, depth: 0.42 },
    large: { height: 1.16, width: 0.76, depth: 0.48 },
  },
  colorBarHeight: 0.045,
  board: "#F3F3F1",
  roughness: { matte: 0.84, satin: 0.72 },
} as const;

/**
 * Tablet space: max lateral span = 1.0. Tablets are biconvex: a straight
 * side band, a rounded bevel, and a shallow dome, mirrored top and bottom.
 * Heights follow the spec (round 0.36, rounded-square 0.42, oblong 0.25).
 */
export const TABLET_SPECS = {
  round: { length: 1, width: 1, sideHalf: 0.1, bevelWidth: 0.05, bevelHeight: 0.045, crown: 0.035, groove: { depth: 0.03, halfWidth: 0.025 } },
  "rounded-square": { length: 1, width: 1, cornerRadius: 0.15, sideHalf: 0.11, bevelWidth: 0.05, bevelHeight: 0.05, crown: 0.05, groove: { depth: 0.035, halfWidth: 0.025 } },
  oblong: { length: 1, width: 0.5, sideHalf: 0.07, bevelWidth: 0.035, bevelHeight: 0.03, crown: 0.025, groove: { depth: 0.022, halfWidth: 0.02 } },
  roughness: 0.85,
  /** Size in the schema is the tablet's longest dimension in millimetres. */
  defaultSizeMm: 11,
} as const;

export const STUDIO = {
  background: "#E4E3DF",
} as const;
