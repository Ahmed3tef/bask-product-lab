import type { BlisterFoil } from "./blister.schema";
import type { BottleContents, BottleMaterial, PlasticFinish } from "./bottle.schema";
import type { CartonEdge, CartonFinish } from "./carton.schema";
import type { LogoAlign } from "./logo.schema";
import type { LabConfig, ProductId, ViewId } from "./product.schema";
import { CARTON_UNITS_PER_MM } from "./specs";
import type { ScoreLine, TabletShape } from "./tablet.schema";
import type { TextAlign, Typography } from "./text.schema";

/** Camera presets. "side" is the three-quarter studio view (the default). */
export type CameraPresetId = "front" | "side" | "back";

/** A camera position on a sphere around `target`. Angles in degrees. */
export type CameraPreset = {
  azimuth: number;
  elevation: number;
  distance: number;
};

export type ViewDefinition = {
  id: ViewId;
  /** Presets for a product lying on its back (front panel up): views from above. */
  lyingPresets?: Record<CameraPresetId, CameraPreset>;
  label: string;
  description: string;
  /** Orbit pivot, in the view's normalized space. */
  target: [number, number, number];
  presets: Record<CameraPresetId, CameraPreset>;
  orbit: { minDistance: number; maxDistance: number; maxPolarAngle: number };
  /** Contact shadow area and reach; small objects can ask for a tighter, darker soft layer. */
  shadow: { scale: number; far: number; softBlur?: number; softOpacity?: number };
};

const DEG = Math.PI / 180;

export const CAMERA_PRESET_LABELS: Record<CameraPresetId, string> = {
  front: "Front",
  side: "Side",
  back: "Back",
};

/** Everything view-specific the UI and scene need: the two products and the tablet view. */
export const VIEWS: Record<ViewId, ViewDefinition> = {
  bottle: {
    id: "bottle",
    label: "Medicine Bottle",
    description: "Glass or plastic, for liquids or tablets.",
    target: [0, 0.5, 0],
    presets: {
      // Elevation matches the reference photo (≈7–8°).
      front: { azimuth: 0, elevation: 8, distance: 2.65 },
      side: { azimuth: 20, elevation: 10, distance: 2.65 },
      back: { azimuth: 180, elevation: 8, distance: 2.65 },
    },
    orbit: { minDistance: 1.4, maxDistance: 4.5, maxPolarAngle: 100 * DEG },
    shadow: { scale: 1.6, far: 0.6 },
  },
  carton: {
    id: "carton",
    label: "Medicine Box",
    description: "Folding paperboard box with blister packs inside.",
    target: [0, 0.5, 0],
    presets: {
      front: { azimuth: 0, elevation: 8, distance: 2.95 },
      side: { azimuth: 32, elevation: 16, distance: 2.95 },
      back: { azimuth: 180, elevation: 8, distance: 2.95 },
    },
    // Lying on its back: Front looks down onto the front panel (text upright),
    // Side is a high three-quarter view, Back looks from behind at the top end.
    lyingPresets: {
      front: { azimuth: 0, elevation: 62, distance: 2.95 },
      side: { azimuth: 32, elevation: 42, distance: 2.95 },
      back: { azimuth: 180, elevation: 30, distance: 2.95 },
    },
    orbit: { minDistance: 1.6, maxDistance: 5, maxPolarAngle: 100 * DEG },
    shadow: { scale: 2.2, far: 1.2 },
  },
  tablet: {
    id: "tablet",
    label: "Tablet",
    description: "The tablet on its own.",
    target: [0, 0.15, 0],
    presets: {
      front: { azimuth: 0, elevation: 20, distance: 3.6 },
      side: { azimuth: 12, elevation: 38, distance: 3.6 },
      back: { azimuth: 180, elevation: 20, distance: 3.6 },
    },
    orbit: { minDistance: 1.2, maxDistance: 5, maxPolarAngle: 85 * DEG },
    shadow: { scale: 2.5, far: 0.4, softBlur: 6, softOpacity: 0.5 },
  },
};

export const PRODUCT_ORDER: ProductId[] = ["bottle", "carton"];

/** Standard box (82 × 120 × 50 mm) bounding radius, in box units. */
const STANDARD_CARTON_RADIUS = 0.5 * Math.hypot(82, 120, 50) * CARTON_UNITS_PER_MM;
/** The tablet view is framed for an 11 mm tablet. */
const TABLET_FRAME_MM = 11;

/**
 * Framing for views whose size is configurable. Camera distances, orbit
 * limits and shadow size in VIEWS are written for the default size and
 * multiplied by `scale`; `targetY` replaces the preset target height.
 */
export function viewFrame(config: LabConfig, view: ViewId): { scale: number; targetY: number } {
  if (view === "carton") {
    const { width, height, depth } = config.carton.dimensions;
    const radius = 0.5 * Math.hypot(width, height, depth) * CARTON_UNITS_PER_MM;
    return { scale: radius / STANDARD_CARTON_RADIUS, targetY: (height * CARTON_UNITS_PER_MM) / 2 };
  }
  if (view === "tablet") {
    const scale = Math.max(0.6, config.tablet.dimensions.length / TABLET_FRAME_MM);
    return { scale, targetY: VIEWS.tablet.target[1] * scale };
  }
  return { scale: 1, targetY: VIEWS[view].target[1] };
}

export const BOTTLE_MATERIAL_LABELS: Record<BottleMaterial, string> = {
  glass: "Glass",
  plastic: "Plastic",
};

export const BOTTLE_CONTENTS_LABELS: Record<BottleContents, string> = {
  liquid: "Liquid",
  tablets: "Tablets",
};

export const PLASTIC_FINISH_LABELS: Record<PlasticFinish, string> = {
  translucent: "Translucent",
  opaque: "Opaque",
};

export const CARTON_FINISH_LABELS: Record<CartonFinish, string> = {
  matte: "Matte",
  satin: "Satin",
  gloss: "Gloss",
};

export const CARTON_EDGE_LABELS: Record<CartonEdge, string> = {
  crisp: "Crisp",
  soft: "Soft",
};

/**
 * Font families for printed text. Each is a Google font self-hosted by
 * next/font (see app/layout.tsx), exposed on <html> as `cssVariable`.
 * `bold` is the weight used for brand and product names; `fallback` is the
 * generic family used only if the font file cannot load.
 */
export type FontFamilyDefinition = {
  label: string;
  cssVariable: `--font-${string}`;
  fallback: "sans-serif" | "serif";
  bold: number;
};

export const FONT_FAMILIES: Record<Typography, FontFamilyDefinition> = {
  inter: { label: "Inter", cssVariable: "--font-inter", fallback: "sans-serif", bold: 700 },
  manrope: { label: "Manrope", cssVariable: "--font-manrope", fallback: "sans-serif", bold: 700 },
  "dm-sans": { label: "DM Sans", cssVariable: "--font-dm-sans", fallback: "sans-serif", bold: 700 },
  lora: { label: "Lora", cssVariable: "--font-lora", fallback: "serif", bold: 700 },
  "playfair-display": { label: "Playfair Display", cssVariable: "--font-playfair-display", fallback: "serif", bold: 700 },
  "space-grotesk": { label: "Space Grotesk", cssVariable: "--font-space-grotesk", fallback: "sans-serif", bold: 600 },
};

export const TYPOGRAPHY_LABELS = Object.fromEntries(
  Object.entries(FONT_FAMILIES).map(([id, font]) => [id, font.label]),
) as Record<Typography, string>;

/** CSS font-family for a font choice, for DOM previews. */
export function fontFamilyCss(typography: Typography): string {
  const font = FONT_FAMILIES[typography];
  return `var(${font.cssVariable}), ${font.fallback}`;
}

export const TEXT_ALIGN_LABELS: Record<TextAlign, string> = {
  left: "Left",
  center: "Center",
};

export const LOGO_ALIGN_LABELS: Record<LogoAlign, string> = {
  left: "Left",
  center: "Center",
  right: "Right",
};

export const BLISTER_FOIL_LABELS: Record<BlisterFoil, string> = {
  silver: "Silver",
  white: "White",
};

export const TABLET_SHAPE_LABELS: Record<TabletShape, string> = {
  round: "Round",
  "rounded-square": "Rounded square",
  oblong: "Oblong",
};

export const SCORE_LINE_LABELS: Record<ScoreLine, string> = {
  none: "None",
  single: "Single",
  cross: "Cross",
};

export const TABLET_COLORS = [
  { name: "Chalk white", value: "#F4F3F0" },
  { name: "Ivory", value: "#EFE6D2" },
  { name: "Pale yellow", value: "#F1E3A6" },
  { name: "Blush", value: "#EFC9C4" },
  { name: "Sky", value: "#BFD5E6" },
  { name: "Sage", value: "#C7D8C4" },
] as const;

export const BOTTLE_BODY_COLORS = [
  { name: "Frosted white", value: "#EEF1F3" },
  { name: "Opal white", value: "#F7F6F3" },
  { name: "Pale blue", value: "#CFE0EC" },
  { name: "Sage", value: "#D3E2CF" },
  { name: "Blush", value: "#EFD9D5" },
] as const;

/** Screw caps on the amber glass bottle: deep, classic pharmacy colors that sit well on amber. */
export const GLASS_CAP_COLORS = [
  { name: "Black", value: "#1C1D20" },
  { name: "White", value: "#F4F5F6" },
  { name: "Dark navy", value: "#1A2638" },
  { name: "Graphite", value: "#4A4F55" },
  { name: "Forest green", value: "#24423A" },
  { name: "Oxblood", value: "#5A2328" },
] as const;

/** Screw caps on the plastic bottle. */
export const CAP_COLORS = [
  { name: "White", value: "#F4F5F6" },
  { name: "Slate", value: "#3A4550" },
  { name: "Navy", value: "#1B365D" },
  { name: "Teal", value: "#1E8E6E" },
  { name: "Black", value: "#1C1D20" },
] as const;

export const LABEL_PAPER_COLORS = [
  { name: "Paper white", value: "#EFEEEA" },
  { name: "Bright white", value: "#F8F8F6" },
  { name: "Ivory", value: "#F0E9DA" },
  { name: "Mist", value: "#E1E5E8" },
  { name: "Mint", value: "#DDEBE2" },
] as const;

/**
 * Carton board: the printed face, plus the unprinted inside and the cut edge
 * of that stock, so the open lid, flaps and edges stay believable.
 * White, ivory and cream are coated board stocks (inside a shade warmer and
 * duller); kraft is brown through; gray, sage and mist are flood-printed
 * tints on white board, so their inside and core stay the white board's.
 */
export type BoardColor = { name: string; value: string; inner: string; edge: string };

const WHITE_BOARD_INNER = "#E3DFD5";
const WHITE_BOARD_EDGE = "#D6D0C2";

export const CARTON_BOARD_COLORS = [
  { name: "White", value: "#F4F4F1", inner: WHITE_BOARD_INNER, edge: WHITE_BOARD_EDGE },
  { name: "Warm white", value: "#F3EFE6", inner: "#E3DCCE", edge: "#D6CDBC" },
  { name: "Ivory", value: "#EFE7D5", inner: "#E0D7C3", edge: "#D2C7B0" },
  { name: "Light cream", value: "#EDE2C6", inner: "#DFD3B6", edge: "#D1C3A4" },
  { name: "Kraft brown", value: "#B48C62", inner: "#A47E57", edge: "#957150" },
  { name: "Light gray", value: "#E2E3E2", inner: WHITE_BOARD_INNER, edge: WHITE_BOARD_EDGE },
  { name: "Pale sage", value: "#DDE5D8", inner: WHITE_BOARD_INNER, edge: WHITE_BOARD_EDGE },
  { name: "Mist blue", value: "#DCE3EA", inner: WHITE_BOARD_INNER, edge: WHITE_BOARD_EDGE },
] as const satisfies readonly BoardColor[];

/** The board surfaces for a face color; colors outside the palette (e.g. a hand-edited link) get white board's inside. */
export function boardColor(value: string): BoardColor {
  const match = CARTON_BOARD_COLORS.find((c) => c.value.toLowerCase() === value.toLowerCase());
  return match ?? { name: value.toUpperCase(), value, inner: WHITE_BOARD_INNER, edge: WHITE_BOARD_EDGE };
}

/** Name of a color in a palette, or its hex if it isn't one. */
export function swatchName(palette: readonly { name: string; value: string }[], value: string): string {
  return palette.find((c) => c.value.toLowerCase() === value.toLowerCase())?.name ?? value.toUpperCase();
}

/** Text colors for both products (main and secondary). */
export const TEXT_COLORS = [
  { name: "Slate", value: "#2B3640" },
  { name: "Navy", value: "#1B365D" },
  { name: "Teal", value: "#1E8E6E" },
  { name: "Plum", value: "#5B3A5E" },
  { name: "Terracotta", value: "#B5573B" },
] as const;
