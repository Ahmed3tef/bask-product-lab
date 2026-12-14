import { z } from "zod";
import { hexColorSchema, labelTextSchema } from "./common.schema";

/** Font families for printed text (loaded with next/font, see FONT_FAMILIES). */
export const typographySchema = z.enum(["inter", "manrope", "dm-sans", "lora", "playfair-display", "space-grotesk"]);
export const textAlignSchema = z.enum(["left", "center"]);

/**
 * Printed text and its styling, shared by the bottle label and the medicine
 * box. Fictional demo copy only: no real substances, doses or regulatory
 * marks. Quantity lines are not copy: they are generated (see quantityText).
 */
export const productTextSchema = z.object({
  brandName: labelTextSchema(18),
  brandSubline: labelTextSchema(18),
  productName: labelTextSchema(32),
  highlight: labelTextSchema(16),
  description: labelTextSchema(90),
  /** Main color: brand, product name, emblem. */
  primaryColor: hexColorSchema,
  /** Secondary color: highlight line and accents. */
  accentColor: hexColorSchema,
  typography: typographySchema,
  textAlign: textAlignSchema,
});

export type Typography = z.infer<typeof typographySchema>;
export type TextAlign = z.infer<typeof textAlignSchema>;
export type ProductText = z.infer<typeof productTextSchema>;
