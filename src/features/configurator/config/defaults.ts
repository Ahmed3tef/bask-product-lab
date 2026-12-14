import type { BottleConfig } from "./bottle.schema";
import type { CartonConfig } from "./carton.schema";
import type { LabelLayout } from "./logo.schema";
import { SCHEMA_VERSION, type LabConfig } from "./product.schema";
import type { TabletConfig } from "./tablet.schema";

/**
 * Default layouts print every text block. The logo's default spot is free
 * space in each reference layout: the bottle's middle band (right of the
 * left-aligned text) and the box's top-right corner.
 */
export const DEFAULT_BOTTLE_LAYOUT: LabelLayout = {
  logo: { visible: true, size: 0.3, align: "right", position: 0.42 },
  showBrand: true,
  showProductName: true,
  showDescription: true,
};

export const DEFAULT_CARTON_LAYOUT: LabelLayout = {
  logo: { visible: true, size: 0.3, align: "right", position: 0 },
  showBrand: true,
  showProductName: true,
  showDescription: true,
};

/**
 * Demo copy. "PureVita Health" is the fictional brand of the approved
 * references. No substance, dose, directions or regulatory marks.
 */
export const DEFAULT_BOTTLE: BottleConfig = {
  // The approved amber reference.
  material: "glass",
  contents: "liquid",
  // The approved amber reference's black cap.
  glass: { capColor: "#1C1D20" },
  // The approved white reference, for when plastic is chosen.
  plastic: { finish: "translucent", bodyColor: "#EEF1F3", capColor: "#F4F5F6" },
  labelColor: "#EFEEEA",
  quantity: 90,
  text: {
    brandName: "PUREVITA",
    brandSubline: "HEALTH",
    productName: "ADVANCED FORMULA",
    highlight: "",
    description: "DIETARY SUPPLEMENT",
    primaryColor: "#2B3640",
    accentColor: "#1E8E6E",
    typography: "inter",
    textAlign: "left",
  },
  layout: DEFAULT_BOTTLE_LAYOUT,
};

/** The one tablet: white round tablets, as in the approved references. */
export const DEFAULT_TABLET: TabletConfig = {
  shape: "round",
  dimensions: { length: 11, width: 11, thickness: 4 },
  color: "#F4F3F0",
  roughness: 0.85,
  score: "single",
  imprint: "",
};

export const DEFAULT_CARTON: CartonConfig = {
  // Proportions of the approved reference carton (0.68 : 1 : 0.42).
  dimensions: { width: 82, height: 120, depth: 50 },
  finish: "matte",
  boardColor: "#F4F4F1",
  edgeStyle: "crisp",
  text: {
    brandName: "PUREVITA",
    brandSubline: "HEALTH",
    productName: "DAILY BALANCE",
    highlight: "Sample",
    description: "Concept visualization only. Not a medicinal product.",
    primaryColor: "#1B365D",
    accentColor: "#1E8E6E",
    typography: "inter",
    textAlign: "left",
  },
  layout: DEFAULT_CARTON_LAYOUT,
  blister: { rows: 2, columns: 5, foil: "silver" },
  // As on the reference: 30 tablets, 3 packs of 10.
  quantity: 30,
};

export const DEFAULT_CONFIG: LabConfig = {
  schemaVersion: SCHEMA_VERSION,
  activeProduct: "bottle",
  bottle: DEFAULT_BOTTLE,
  carton: DEFAULT_CARTON,
  tablet: DEFAULT_TABLET,
  logo: null,
};
