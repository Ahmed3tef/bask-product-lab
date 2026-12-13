import { z } from "zod";
import { blisterConfigSchema } from "./blister.schema";
import { hexColorSchema, labelTextSchema } from "./common.schema";
import { tabletConfigSchema } from "./tablet.schema";

/** Outer carton dimensions in millimetres (the reference is 82 × 120 × 50). */
export const CARTON_DIMENSIONS_MM = {
  width: { min: 40, max: 140 },
  height: { min: 60, max: 180 },
  depth: { min: 15, max: 90 },
} as const;

export const cartonFinishSchema = z.enum(["matte", "satin", "gloss"]);
/** Crisp: tight creased folds. Soft: visibly rounded vertical edges. */
export const cartonEdgeSchema = z.enum(["crisp", "soft"]);
export const cartonTypographySchema = z.enum(["sans", "serif", "mono"]);
export const textAlignSchema = z.enum(["left", "center"]);

/**
 * Fictional demo copy only: no real substances, doses or regulatory marks.
 * The tablet count lines are not copy: they are generated from `quantity`.
 */
export const cartonCopySchema = z.object({
  brandName: labelTextSchema(18),
  brandSubline: labelTextSchema(18),
  productName: labelTextSchema(22),
  highlight: labelTextSchema(16),
  description: labelTextSchema(90),
});

/** Packs per carton the quantity slider allows (each pack holds rows × columns tablets). */
export const CARTON_PACKS = { min: 1, max: 8 } as const;

export const cartonConfigSchema = z.object({
  dimensions: z.object({
    width: z.number().min(CARTON_DIMENSIONS_MM.width.min).max(CARTON_DIMENSIONS_MM.width.max),
    height: z.number().min(CARTON_DIMENSIONS_MM.height.min).max(CARTON_DIMENSIONS_MM.height.max),
    depth: z.number().min(CARTON_DIMENSIONS_MM.depth.min).max(CARTON_DIMENSIONS_MM.depth.max),
  }),
  finish: cartonFinishSchema,
  edgeStyle: cartonEdgeSchema,
  /** Main brand color: product name, emblem, the left of the color bar. */
  primaryColor: hexColorSchema,
  /** Secondary color: highlight line, emblem accent, the right of the color bar. */
  accentColor: hexColorSchema,
  typography: cartonTypographySchema,
  textAlign: textAlignSchema,
  copy: cartonCopySchema,
  blister: blisterConfigSchema,
  tablet: tabletConfigSchema,
  /** Tablets in the carton; fills whole blister packs. Drives the printed count. */
  quantity: z.number().int().min(1).max(120),
});

export type CartonFinish = z.infer<typeof cartonFinishSchema>;
export type CartonEdge = z.infer<typeof cartonEdgeSchema>;
export type CartonTypography = z.infer<typeof cartonTypographySchema>;
export type TextAlign = z.infer<typeof textAlignSchema>;
export type CartonCopy = z.infer<typeof cartonCopySchema>;
export type CartonConfig = z.infer<typeof cartonConfigSchema>;
