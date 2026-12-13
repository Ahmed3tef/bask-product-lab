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

/** Nominal liquid volume printed on the label (the amber reference reads 250 mL). */
export const LIQUID_VOLUME_ML = { glass: 250, plastic: 200 } as const;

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

/**
 * The photo studio, in one place. Modeled on a commercial tabletop setup:
 * a warm-neutral seamless sweep, one large soft key (upper front-left), a
 * dimmer fill (right), two narrow rim strips behind the product, an
 * overhead box, and a mid-gray floor for reflections to sit on.
 *
 * Direct lights shade the product; the Lightformers only exist in the baked
 * environment map, where they become the soft reflections in gloss and
 * glass. No shadow maps and no post-processing: grounding comes from two
 * baked contact-shadow layers.
 */
export const STUDIO = {
  /** Shown before WebGL starts (matches the backdrop's horizon and the page). */
  background: "#E8EAF2",
  backdrop: {
    /** Seamless sweep: overhead, horizon band, floor under the product (cool lavender-gray, matching the UI). */
    top: "#F1F2F8",
    horizon: "#E6E8F1",
    floor: "#E2E4ED",
    /** Darkening at the frame corners, so the product stays the brightest area. */
    vignette: 0.07,
  },
  /** Tone mapping exposure (Khronos PBR Neutral). */
  exposure: 1.02,
  lights: {
    ambient: { sky: "#F5F3EF", ground: "#BDB8AF", intensity: 0.45 },
    key: { position: [-2.6, 4, 3.2], intensity: 1.55, color: "#FFF9F0" },
    fill: { position: [3.2, 1.8, 2.4], intensity: 0.5, color: "#F2F5FA" },
    rim: { position: [0, 3, -4], intensity: 0.75, color: "#FFFFFF" },
  },
  environment: {
    /** The studio walls as seen in reflections: light warm gray, never black. */
    walls: "#8D8F98",
    /** The floor below the horizon, so reflections read as grounded. */
    floor: "#6A6C76",
    softbox: { key: 5.5, fill: 2, rim: 2.4, top: 2.6 },
  },
  /*
   * Contact shadows are a blurred footprint seen from below; the blur is what
   * lets them reach past the product's base. The soft layer is nudged back
   * and to the right, away from the front-left key, like a softbox shadow.
   */
  shadows: {
    color: "#2A2C3D",
    /** Tight occlusion where the product meets the floor. */
    contact: { opacity: 0.6, blur: 2.5, farRatio: 0.25 },
    /** Wide, soft penumbra from the large key (offset as a fraction of the shadow area). */
    soft: { opacity: 0.38, blur: 11, farRatio: 1, offset: [0.025, -0.025] },
  },
} as const;
