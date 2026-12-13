import { z } from "zod";
import { bottleConfigSchema } from "./bottle.schema";
import { cartonConfigSchema } from "./carton.schema";
import { tabletConfigSchema } from "./tablet.schema";

export const SCHEMA_VERSION = 1;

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
