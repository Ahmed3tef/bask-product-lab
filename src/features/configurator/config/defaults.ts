import type { BottleConfig } from "./bottle.schema";
import type { CartonConfig } from "./carton.schema";
import { SCHEMA_VERSION, type LabConfig } from "./product.schema";
import type { TabletConfig } from "./tablet.schema";

/**
 * Demo copy. "PureVita Health" is the fictional brand of the approved
 * references. The carton deliberately uses neutral copy: no substance,
 * dose, directions or regulatory marks.
 */
export const DEFAULT_BOTTLE: BottleConfig = {
  variant: "liquid",
  template: "minimal",
  inkColor: "#2B3640",
  labels: {
    liquid: {
      brandName: "PUREVITA",
      brandSubline: "HEALTH",
      titleLine1: "ADVANCED",
      titleLine2: "LIQUID FORMULA",
      footerLeft: "DIETARY SUPPLEMENT",
      footerRight: "250 mL",
    },
    tablet: {
      brandName: "PUREVITA",
      brandSubline: "HEALTH",
      titleLine1: "ADVANCED",
      titleLine2: "MULTI-MINERAL",
      footerLeft: "DIETARY SUPPLEMENT",
      footerRight: "90 TABLETS",
    },
  },
  // Matches the approved reference: frosted white bottle and cap, white round tablets.
  tabletBottle: {
    finish: "translucent",
    bodyColor: "#EEF1F3",
    capColor: "#F4F5F6",
    labelColor: "#EFEEEA",
    tablet: {
      shape: "round",
      dimensions: { length: 11, width: 11, thickness: 4 },
      color: "#F4F3F0",
      roughness: 0.85,
      score: "none",
      imprint: "",
    },
    quantity: 90,
  },
};

export const DEFAULT_TABLET: TabletConfig = {
  shape: "round",
  dimensions: { length: 11, width: 11, thickness: 4 },
  color: "#F4F3F0",
  roughness: 0.85,
  score: "single",
  imprint: "PV",
};

export const DEFAULT_CARTON: CartonConfig = {
  // Proportions of the approved reference carton (0.68 : 1 : 0.42).
  dimensions: { width: 82, height: 120, depth: 50 },
  finish: "matte",
  edgeStyle: "crisp",
  primaryColor: "#1B365D",
  accentColor: "#1E8E6E",
  typography: "sans",
  textAlign: "left",
  copy: {
    brandName: "PUREVITA",
    brandSubline: "HEALTH",
    productName: "DAILY BALANCE",
    highlight: "Sample",
    description: "Concept visualization only. Not a medicinal product.",
  },
  blister: { rows: 2, columns: 5, foil: "silver" },
  // Film-coated caplets (smoother than the bottle's chalky tablets).
  tablet: {
    shape: "oblong",
    dimensions: { length: 14, width: 7, thickness: 4.5 },
    color: "#F4F3F0",
    roughness: 0.6,
    score: "single",
    imprint: "",
  },
  // As on the reference: 30 tablets, 3 packs of 10.
  quantity: 30,
};

export const DEFAULT_CONFIG: LabConfig = {
  schemaVersion: SCHEMA_VERSION,
  activeProduct: "bottle",
  bottle: DEFAULT_BOTTLE,
  carton: DEFAULT_CARTON,
  tablet: DEFAULT_TABLET,
};
