/**
 * Fixed geometric and material specs, taken from
 * `.claude/pharmaceutical_3d_technical_modeling_specification.md`.
 *
 * These are design constants, not user configuration. Every product is
 * modeled in its own normalized space: 1.0 = its reference dimension,
 * resting on y = 0.
 */

/**
 * Amber liquid bottle. Proportions were measured from the silhouette of
 * `images/Liquid Pharmaceutical Bottle.jpeg` (camera ≈ 7° elevation),
 * normalized so the cap top is at y = 1. They override the written spec
 * where the two disagree (the spec's 0.31 body radius reads too wide
 * against the photo; the measured value is 0.2685).
 */
export const LIQUID_BOTTLE = {
  body: {
    radius: 0.2685,
    /** Rounded heel: elliptical, from the base contact ring up to the straight wall. */
    heel: { radius: 0.06, height: 0.065 },
    /** Center of the base sits slightly higher than the contact ring (push-up). */
    pushUp: 0.005,
    straightTop: 0.68,
  },
  /** Measured outer shoulder silhouette (radius, height), bottom to top. */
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
} as const;

export const BOTTLE_SPECS = {
  tablet: {
    totalHeight: 1,
    bodyHeight: 0.78,
    bodyRadius: 0.28,
    neckRadius: 0.2,
    capRadius: 0.295,
    capHeight: 0.22,
    label: { yMin: 0.16, yMax: 0.6 },
    colors: { glass: "#EEF1F3", cap: "#F4F5F6", label: "#EFEFED" },
    roughness: { glass: 0.5, cap: 0.43, label: 0.84 },
  },
} as const;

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

/** Per-tablet normalized space: max lateral span = 1.0. */
export const TABLET_SPECS = {
  round: { width: 1, depth: 1, height: 0.36 },
  "rounded-square": { width: 1, depth: 1, height: 0.42 },
  oblong: { width: 1, depth: 0.5, height: 0.25 },
  roughness: 0.85,
  showcaseSpacing: 1.45,
} as const;

export const STUDIO = {
  background: "#E4E3DF",
} as const;
