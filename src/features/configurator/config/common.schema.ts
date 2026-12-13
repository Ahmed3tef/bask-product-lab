import { z } from "zod";

/** `#RRGGBB` only: keeps colors serializable and safe to hand to canvas and three. */
export const hexColorSchema = z
  .string()
  .regex(/^#[0-9a-fA-F]{6}$/, "Expected a #RRGGBB color");

/** Short single-line copy printed on packaging artwork. */
export const labelTextSchema = (max: number) => z.string().trim().max(max);
