import { z } from "zod";
import { bottleConfigSchema } from "./bottle.schema";
import { cartonConfigSchema } from "./carton.schema";
import { tabletConfigSchema } from "./tablet.schema";

/** v2: tablet size, and the tablet bottle's colors, contents and quantity. */
export const SCHEMA_VERSION = 2;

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
