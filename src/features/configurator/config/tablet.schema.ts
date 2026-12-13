import { z } from "zod";
import { hexColorSchema, labelTextSchema } from "./common.schema";

export const tabletShapeSchema = z.enum(["round", "rounded-square", "oblong"]);
export const scoreLineSchema = z.enum(["none", "single", "cross"]);

export const TABLET_SIZE_MM = { min: 6, max: 16 } as const;

export const tabletConfigSchema = z.object({
  shape: tabletShapeSchema,
  color: hexColorSchema,
  score: scoreLineSchema,
  /** Longest dimension in millimetres (diameter, or length for oblong). */
  size: z.number().min(TABLET_SIZE_MM.min).max(TABLET_SIZE_MM.max),
  /** Debossed imprint on the top face, e.g. "PV". Empty for none. */
  imprint: labelTextSchema(4),
});

export type TabletShape = z.infer<typeof tabletShapeSchema>;
export type ScoreLine = z.infer<typeof scoreLineSchema>;
export type TabletConfig = z.infer<typeof tabletConfigSchema>;
