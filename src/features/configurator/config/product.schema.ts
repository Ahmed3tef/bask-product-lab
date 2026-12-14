import { z } from "zod";
import { bottleConfigSchema } from "./bottle.schema";
import { cartonConfigSchema } from "./carton.schema";
import { tabletConfigSchema } from "./tablet.schema";

/**
 * v2: tablet size, and the tablet bottle's colors, contents and quantity.
 * v3: carton dimensions, edge style, typography, alignment, description.
 * v4: tablet length/width/thickness/roughness; carton quantity (count text is generated).
 * v5: two products; bottle material × contents; one shared tablet; shared text model.
 * v6: glass cap color, carton board color, six font families (v5 still loads: see migrate).
 */
export const SCHEMA_VERSION = 6;

/** The two products the user configures. "carton" is shown as "Medicine box". */
export const productIdSchema = z.enum(["bottle", "carton"]);

/** The complete serializable lab configuration: what gets saved, shared and exported. */
export const labConfigSchema = z.object({
  schemaVersion: z.literal(SCHEMA_VERSION),
  activeProduct: productIdSchema,
  bottle: bottleConfigSchema,
  carton: cartonConfigSchema,
  /** One tablet, used everywhere tablets appear: bottle, box and the tablet view. */
  tablet: tabletConfigSchema,
});

export type ProductId = z.infer<typeof productIdSchema>;
/** What the stage can show: a product, or the tablet on its own. */
export type ViewId = ProductId | "tablet";
export type LabConfig = z.infer<typeof labConfigSchema>;
