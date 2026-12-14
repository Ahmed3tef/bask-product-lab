import { z } from "zod";
import { hexColorSchema } from "./common.schema";
import { labelLayoutSchema } from "./logo.schema";
import { productTextSchema } from "./text.schema";

/** Glass: amber glass with a ribbed screw cap. Plastic: molded bottle. Both have configurable cap colors. */
export const bottleMaterialSchema = z.enum(["glass", "plastic"]);
/** What the bottle holds. Either material can hold either. */
export const bottleContentsSchema = z.enum(["liquid", "tablets"]);
/** Translucent: frosted, contents visible. Opaque: solid plastic, contents hidden. */
export const plasticFinishSchema = z.enum(["translucent", "opaque"]);

export const TABLET_QUANTITY = { min: 10, max: 150, step: 10 } as const;

export const bottleConfigSchema = z.object({
  material: bottleMaterialSchema,
  contents: bottleContentsSchema,
  /** Glass-only appearance: the amber glass is fixed, the cap color is not. */
  glass: z.object({
    capColor: hexColorSchema,
  }),
  /** Plastic-only appearance. */
  plastic: z.object({
    finish: plasticFinishSchema,
    bodyColor: hexColorSchema,
    capColor: hexColorSchema,
  }),
  labelColor: hexColorSchema,
  /** Tablets in the bottle (when contents = tablets). Drives the printed count. */
  quantity: z.number().int().min(TABLET_QUANTITY.min).max(TABLET_QUANTITY.max),
  text: productTextSchema,
  /** Label layout: logo placement and which text blocks print. */
  layout: labelLayoutSchema,
});

export type BottleMaterial = z.infer<typeof bottleMaterialSchema>;
export type BottleContents = z.infer<typeof bottleContentsSchema>;
export type PlasticFinish = z.infer<typeof plasticFinishSchema>;
export type BottleConfig = z.infer<typeof bottleConfigSchema>;
