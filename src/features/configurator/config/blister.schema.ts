import { z } from "zod";

export const blisterFoilSchema = z.enum(["silver", "white"]);

/**
 * Blister pack layout: `rows` tablets across the card, `columns` down it.
 * Tablets per pack = rows × columns; the carton's quantity fills whole packs.
 */
export const blisterConfigSchema = z.object({
  rows: z.number().int().min(1).max(3),
  columns: z.number().int().min(2).max(6),
  foil: blisterFoilSchema,
});

export const tabletsPerPack = (b: { rows: number; columns: number }) => b.rows * b.columns;

export type BlisterFoil = z.infer<typeof blisterFoilSchema>;
export type BlisterConfig = z.infer<typeof blisterConfigSchema>;
