import { z } from "zod";
import { hexColorSchema, labelTextSchema } from "./common.schema";

export const tabletShapeSchema = z.enum(["round", "rounded-square", "oblong"]);
export const scoreLineSchema = z.enum(["none", "single", "cross"]);

export const tabletConfigSchema = z.object({
  shape: tabletShapeSchema,
  color: hexColorSchema,
  score: scoreLineSchema,
  /** Debossed imprint on the top face, e.g. "PV". Empty for none. */
  imprint: labelTextSchema(4),
});

export type TabletShape = z.infer<typeof tabletShapeSchema>;
export type ScoreLine = z.infer<typeof scoreLineSchema>;
export type TabletConfig = z.infer<typeof tabletConfigSchema>;
