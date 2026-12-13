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
};

export const DEFAULT_TABLET: TabletConfig = {
  shape: "round",
  color: "#F4F3F0",
  score: "single",
  imprint: "PV",
};

export const DEFAULT_CARTON: CartonConfig = {
  size: "standard",
  finish: "matte",
  primaryColor: "#1B365D",
  accentColor: "#1E8E6E",
  copy: {
    brandName: "PUREVITA",
    brandSubline: "HEALTH",
    productName: "DAILY BALANCE",
    highlight: "Sample",
    descriptor: "Concept visualization only",
    count: "30 Tablets",
    countDetail: "3 blister packs of 10 tablets",
  },
  blister: { rows: 2, columns: 5, foil: "silver" },
  tablet: { shape: "oblong", color: "#F4F3F0", score: "single", imprint: "" },
};

export const DEFAULT_CONFIG: LabConfig = {
  schemaVersion: SCHEMA_VERSION,
  activeProduct: "bottle",
  bottle: DEFAULT_BOTTLE,
  carton: DEFAULT_CARTON,
  tablet: DEFAULT_TABLET,
};
