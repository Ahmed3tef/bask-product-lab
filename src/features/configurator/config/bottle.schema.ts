import { z } from "zod";
import { hexColorSchema, labelTextSchema } from "./common.schema";
import { tabletConfigSchema } from "./tablet.schema";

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

export const TABLET_QUANTITY = { min: 10, max: 150, step: 10 } as const;

/** Translucent: frosted, contents visible. Opaque: solid plastic, contents hidden. */
export const plasticFinishSchema = z.enum(["translucent", "opaque"]);

/** The white tablet bottle's own appearance and contents. */
export const tabletBottleConfigSchema = z.object({
  // Defaulted so configurations saved before this option existed still load.
  finish: plasticFinishSchema.default("translucent"),
  bodyColor: hexColorSchema,
  capColor: hexColorSchema,
  labelColor: hexColorSchema,
  tablet: tabletConfigSchema,
  quantity: z.number().int().min(TABLET_QUANTITY.min).max(TABLET_QUANTITY.max),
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
  tabletBottle: tabletBottleConfigSchema,
});

export type BottleVariant = z.infer<typeof bottleVariantSchema>;
export type LabelTemplate = z.infer<typeof labelTemplateSchema>;
export type BottleLabelCopy = z.infer<typeof bottleLabelCopySchema>;
export type PlasticFinish = z.infer<typeof plasticFinishSchema>;
export type TabletBottleConfig = z.infer<typeof tabletBottleConfigSchema>;
export type BottleConfig = z.infer<typeof bottleConfigSchema>;
