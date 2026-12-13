import { z } from "zod";

export const blisterFoilSchema = z.enum(["silver", "white"]);

/** Blister strip that slides out of the opened carton. */
export const blisterConfigSchema = z.object({
  rows: z.number().int().min(1).max(3),
  columns: z.number().int().min(2).max(6),
  foil: blisterFoilSchema,
});

export type BlisterFoil = z.infer<typeof blisterFoilSchema>;
export type BlisterConfig = z.infer<typeof blisterConfigSchema>;
