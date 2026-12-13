import { z } from "zod";
import { hexColorSchema, labelTextSchema } from "./common.schema";

/**
 * The variant decides the vessel: liquid → amber glass with a black cap,
 * tablet → frosted white plastic with a white cap. Vessel geometry and
 * materials are not user-editable; they come from `specs.ts`.
 */
export const bottleVariantSchema = z.enum(["liquid", "tablet"]);

export const labelTemplateSchema = z.enum(["minimal", "clinical", "premium"]);

export const bottleLabelCopySchema = z.object({
  brandName: labelTextSchema(18),
  brandSubline: labelTextSchema(18),
  titleLine1: labelTextSchema(22),
  titleLine2: labelTextSchema(22),
  footerLeft: labelTextSchema(26),
  footerRight: labelTextSchema(14),
});

export const bottleConfigSchema = z.object({
  variant: bottleVariantSchema,
  template: labelTemplateSchema,
  inkColor: hexColorSchema,
  /** Copy is kept per variant so switching variant never loses edits. */
  labels: z.object({
    liquid: bottleLabelCopySchema,
    tablet: bottleLabelCopySchema,
  }),
});

export type BottleVariant = z.infer<typeof bottleVariantSchema>;
export type LabelTemplate = z.infer<typeof labelTemplateSchema>;
export type BottleLabelCopy = z.infer<typeof bottleLabelCopySchema>;
export type BottleConfig = z.infer<typeof bottleConfigSchema>;
