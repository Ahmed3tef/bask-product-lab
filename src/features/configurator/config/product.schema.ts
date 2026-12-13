import { z } from "zod";
import { bottleConfigSchema } from "./bottle.schema";
import { cartonConfigSchema } from "./carton.schema";
import { tabletConfigSchema } from "./tablet.schema";

/**
 * v2: tablet size, and the tablet bottle's colors, contents and quantity.
 * v3: carton dimensions, edge style, typography, alignment, description.
 * v4: tablet length/width/thickness/roughness; carton quantity (count text is generated).
 */
export const SCHEMA_VERSION = 4;

export const productIdSchema = z.enum(["bottle", "carton", "tablet"]);

/** The complete serializable lab configuration: what gets saved, shared and exported. */
export const labConfigSchema = z.object({
  schemaVersion: z.literal(SCHEMA_VERSION),
  activeProduct: productIdSchema,
  bottle: bottleConfigSchema,
  carton: cartonConfigSchema,
  tablet: tabletConfigSchema,
});

export type ProductId = z.infer<typeof productIdSchema>;
export type LabConfig = z.infer<typeof labConfigSchema>;
