import { z } from "zod";
import { hexColorSchema, labelTextSchema } from "./common.schema";

export const tabletShapeSchema = z.enum(["round", "rounded-square", "oblong"]);
export const scoreLineSchema = z.enum(["none", "single", "cross"]);

/** Allowed ranges, in millimetres (roughness is unitless). */
export const TABLET_LIMITS = {
  length: { min: 5, max: 22 },
  width: { min: 4, max: 22 },
  thickness: { min: 2, max: 8 },
  roughness: { min: 0.3, max: 0.95 },
} as const;

/**
 * Physical tablet size. `length` is the longest lateral dimension (the
 * diameter for round tablets, whose width always equals their length).
 */
export const tabletDimensionsSchema = z.object({
  length: z.number().min(TABLET_LIMITS.length.min).max(TABLET_LIMITS.length.max),
  width: z.number().min(TABLET_LIMITS.width.min).max(TABLET_LIMITS.width.max),
  thickness: z.number().min(TABLET_LIMITS.thickness.min).max(TABLET_LIMITS.thickness.max),
});

export const tabletConfigSchema = z.object({
  shape: tabletShapeSchema,
  dimensions: tabletDimensionsSchema,
  color: hexColorSchema,
  /** 0.3 ≈ glossy film coating, 0.95 ≈ chalky uncoated powder. */
  roughness: z.number().min(TABLET_LIMITS.roughness.min).max(TABLET_LIMITS.roughness.max),
  /** Optional central score: a real groove across the top face (cross = two). */
  score: scoreLineSchema,
  /** Debossed imprint on the top face, e.g. "PV". Empty for none. */
  imprint: labelTextSchema(4),
});

export type TabletShape = z.infer<typeof tabletShapeSchema>;
export type ScoreLine = z.infer<typeof scoreLineSchema>;
export type TabletDimensions = z.infer<typeof tabletDimensionsSchema>;
export type TabletConfig = z.infer<typeof tabletConfigSchema>;
