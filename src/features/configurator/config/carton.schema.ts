import { z } from "zod";
import { blisterConfigSchema } from "./blister.schema";
import { hexColorSchema } from "./common.schema";
import { labelLayoutSchema } from "./logo.schema";
import { productTextSchema } from "./text.schema";

/** Outer box dimensions in millimetres (the reference is 82 × 120 × 50). */
export const CARTON_DIMENSIONS_MM = {
  width: { min: 40, max: 140 },
  height: { min: 60, max: 180 },
  depth: { min: 15, max: 90 },
} as const;

export const cartonFinishSchema = z.enum(["matte", "satin", "gloss"]);
/** Crisp: tight creased folds. Soft: visibly rounded vertical edges. */
export const cartonEdgeSchema = z.enum(["crisp", "soft"]);

/** Packs per box the quantity slider allows (each pack holds rows × columns tablets). */
export const CARTON_PACKS = { min: 1, max: 8 } as const;

/** The medicine box ("carton" in code). */
export const cartonConfigSchema = z.object({
  dimensions: z.object({
    width: z.number().min(CARTON_DIMENSIONS_MM.width.min).max(CARTON_DIMENSIONS_MM.width.max),
    height: z.number().min(CARTON_DIMENSIONS_MM.height.min).max(CARTON_DIMENSIONS_MM.height.max),
    depth: z.number().min(CARTON_DIMENSIONS_MM.depth.min).max(CARTON_DIMENSIONS_MM.depth.max),
  }),
  finish: cartonFinishSchema,
  /** Printed face of the board (see CARTON_BOARD_COLORS for its inner side and cut edge). */
  boardColor: hexColorSchema,
  edgeStyle: cartonEdgeSchema,
  text: productTextSchema,
  /** Front panel layout: logo placement and which text blocks print. */
  layout: labelLayoutSchema,
  blister: blisterConfigSchema,
  /** Tablets in the box; fills whole blister packs. Drives the printed count. */
  quantity: z.number().int().min(1).max(120),
});

export type CartonFinish = z.infer<typeof cartonFinishSchema>;
export type CartonEdge = z.infer<typeof cartonEdgeSchema>;
export type CartonConfig = z.infer<typeof cartonConfigSchema>;
