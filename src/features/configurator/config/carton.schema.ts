import { z } from "zod";
import { blisterConfigSchema } from "./blister.schema";
import { hexColorSchema, labelTextSchema } from "./common.schema";
import { tabletConfigSchema } from "./tablet.schema";

export const cartonSizeSchema = z.enum(["compact", "standard", "large"]);
export const cartonFinishSchema = z.enum(["matte", "satin"]);

/** Fictional demo copy only: no real substances, doses or regulatory marks. */
export const cartonCopySchema = z.object({
  brandName: labelTextSchema(18),
  brandSubline: labelTextSchema(18),
  productName: labelTextSchema(22),
  highlight: labelTextSchema(16),
  descriptor: labelTextSchema(40),
  count: labelTextSchema(20),
  countDetail: labelTextSchema(40),
});

export const cartonConfigSchema = z.object({
  size: cartonSizeSchema,
  finish: cartonFinishSchema,
  primaryColor: hexColorSchema,
  accentColor: hexColorSchema,
  copy: cartonCopySchema,
  blister: blisterConfigSchema,
  tablet: tabletConfigSchema,
});

export type CartonSize = z.infer<typeof cartonSizeSchema>;
export type CartonFinish = z.infer<typeof cartonFinishSchema>;
export type CartonCopy = z.infer<typeof cartonCopySchema>;
export type CartonConfig = z.infer<typeof cartonConfigSchema>;
