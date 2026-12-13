import type { BlisterFoil } from "./blister.schema";
import type { BottleVariant, LabelTemplate, PlasticFinish } from "./bottle.schema";
import type { CartonEdge, CartonFinish, CartonTypography, TextAlign } from "./carton.schema";
import type { LabConfig, ProductId } from "./product.schema";
import { CARTON_UNITS_PER_MM } from "./specs";
import type { ScoreLine, TabletShape } from "./tablet.schema";

export type CameraPresetId = "threeQuarter" | "front" | "side" | "back";

/** A camera position on a sphere around `target`. Angles in degrees. */
export type CameraPreset = {
  azimuth: number;
  elevation: number;
  distance: number;
};

export type ProductDefinition = {
  id: ProductId;
  label: string;
  description: string;
  /** Orbit pivot, in the product's normalized space. */
  target: [number, number, number];
  presets: Record<CameraPresetId, CameraPreset>;
  orbit: { minDistance: number; maxDistance: number; maxPolarAngle: number };
  /** Contact shadow area and reach; small products can ask for a tighter, darker soft layer. */
  shadow: { scale: number; far: number; softBlur?: number; softOpacity?: number };
};

const DEG = Math.PI / 180;

export const CAMERA_PRESET_LABELS: Record<CameraPresetId, string> = {
  threeQuarter: "3/4",
  front: "Front",
  side: "Side",
  back: "Back",
};

/** Central product registry: everything product-specific the UI and scene need. */
export const PRODUCTS: Record<ProductId, ProductDefinition> = {
  bottle: {
    id: "bottle",
    label: "Bottle",
    description: "Amber glass for liquids, white plastic for tablets.",
    target: [0, 0.5, 0],
    presets: {
      // Elevation matches the reference photo (≈7–8°).
      threeQuarter: { azimuth: 20, elevation: 10, distance: 2.3 },
      front: { azimuth: 0, elevation: 8, distance: 2.3 },
      side: { azimuth: 90, elevation: 8, distance: 2.3 },
      back: { azimuth: 180, elevation: 8, distance: 2.3 },
    },
    orbit: { minDistance: 1.4, maxDistance: 4.5, maxPolarAngle: 100 * DEG },
    shadow: { scale: 1.6, far: 0.6 },
  },
  carton: {
    id: "carton",
    label: "Carton",
    description: "Folding paperboard carton with printed artwork.",
    target: [0, 0.5, 0],
    presets: {
      threeQuarter: { azimuth: 32, elevation: 16, distance: 2.6 },
      front: { azimuth: 0, elevation: 8, distance: 2.6 },
      side: { azimuth: 90, elevation: 8, distance: 2.6 },
      back: { azimuth: 180, elevation: 8, distance: 2.6 },
    },
    orbit: { minDistance: 1.6, maxDistance: 5, maxPolarAngle: 100 * DEG },
    shadow: { scale: 2.2, far: 1.2 },
  },
  tablet: {
    id: "tablet",
    label: "Tablet",
    description: "Individual tablet shape, color and score line.",
    target: [0, 0.15, 0],
    presets: {
      threeQuarter: { azimuth: 12, elevation: 38, distance: 3.6 },
      front: { azimuth: 0, elevation: 20, distance: 3.6 },
      side: { azimuth: 90, elevation: 20, distance: 3.6 },
      back: { azimuth: 180, elevation: 20, distance: 3.6 },
    },
    orbit: { minDistance: 1.2, maxDistance: 5, maxPolarAngle: 85 * DEG },
    shadow: { scale: 2.5, far: 0.4, softBlur: 6, softOpacity: 0.5 },
  },
};

export const PRODUCT_ORDER: ProductId[] = ["bottle", "carton", "tablet"];

/** Standard carton (82 × 120 × 50 mm) bounding radius, in carton units. */
const STANDARD_CARTON_RADIUS = 0.5 * Math.hypot(82, 120, 50) * CARTON_UNITS_PER_MM;

/**
 * Framing for products whose size is configurable. Camera distances, orbit
 * limits and shadow size in PRODUCTS are written for the default size and
 * multiplied by `scale`; `targetY` replaces the preset target height.
 */
export function productFrame(config: LabConfig): { scale: number; targetY: number } {
  if (config.activeProduct === "carton") {
    const { width, height, depth } = config.carton.dimensions;
    const radius = 0.5 * Math.hypot(width, height, depth) * CARTON_UNITS_PER_MM;
    return { scale: radius / STANDARD_CARTON_RADIUS, targetY: (height * CARTON_UNITS_PER_MM) / 2 };
  }
  return { scale: 1, targetY: PRODUCTS[config.activeProduct].target[1] };
}

export const BOTTLE_VARIANT_LABELS: Record<BottleVariant, string> = {
  liquid: "Liquid",
  tablet: "Tablets",
};

export const LABEL_TEMPLATE_LABELS: Record<LabelTemplate, string> = {
  minimal: "Minimal",
  clinical: "Clinical",
  premium: "Premium",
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

export const CARTON_TYPOGRAPHY_LABELS: Record<CartonTypography, string> = {
  sans: "Sans",
  serif: "Serif",
  mono: "Mono",
};

export const TEXT_ALIGN_LABELS: Record<TextAlign, string> = {
  left: "Left",
  center: "Center",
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

export const INK_COLORS = [
  { name: "Slate", value: "#2B3640" },
  { name: "Navy", value: "#1B365D" },
  { name: "Teal", value: "#1E8E6E" },
  { name: "Charcoal", value: "#1D2227" },
] as const;

export const PLASTIC_FINISH_LABELS: Record<PlasticFinish, string> = {
  translucent: "Translucent",
  opaque: "Opaque",
};

export const BOTTLE_BODY_COLORS = [
  { name: "Frosted white", value: "#EEF1F3" },
  { name: "Opal white", value: "#F7F6F3" },
  { name: "Pale blue", value: "#CFE0EC" },
  { name: "Sage", value: "#D3E2CF" },
  { name: "Blush", value: "#EFD9D5" },
] as const;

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

export const CARTON_COLORS = [
  { name: "Navy", value: "#1B365D" },
  { name: "Teal", value: "#1E8E6E" },
  { name: "Plum", value: "#5B3A5E" },
  { name: "Terracotta", value: "#B5573B" },
  { name: "Slate", value: "#2B3640" },
] as const;
