/**
 * Fixed geometric and material specs, taken from
 * `.claude/pharmaceutical_3d_technical_modeling_specification.md`.
 *
 * These are design constants, not user configuration. Every product is
 * modeled in its own normalized space: 1.0 = its reference dimension,
 * resting on y = 0.
 */

export const BOTTLE_SPECS = {
  liquid: {
    totalHeight: 1,
    bodyHeight: 0.77,
    bodyRadius: 0.31,
    neckRadius: 0.2,
    capRadius: 0.325,
    capHeight: 0.23,
    label: { yMin: 0.17, yMax: 0.6 },
    colors: { glass: "#6E3814", cap: "#1F2023", label: "#EFEFED" },
    roughness: { glass: 0.08, cap: 0.42, label: 0.84 },
  },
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
