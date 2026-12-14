import { z } from "zod";

/**
 * Uploaded brand logos are never stored as the original file. They are
 * decoded, scaled to fit LOGO_LIMITS.maxPixels and re-encoded (WebP, or PNG
 * where the browser can't encode WebP), then kept as a data URL inside the
 * configuration. That one copy is what localStorage, JSON export and the 3D
 * artwork use, so its size is capped here and checked on every load.
 */
export const LOGO_LIMITS = {
  /** Largest file accepted from the user, before processing. */
  uploadBytes: 2 * 1024 * 1024,
  /** SVG is text: a smaller cap keeps parsing and checks cheap. */
  svgBytes: 512 * 1024,
  /** Smallest side a logo may have, so it doesn't print as a blur. */
  minPixels: 16,
  /** Longest side after processing: sharp at the label's print size. */
  maxPixels: 768,
  /** Largest stored data URL (characters). ~384 KB of image. */
  dataUrlChars: 512 * 1024,
} as const;

/** Only re-encoded raster images are stored (never SVG markup). */
const LOGO_DATA_URL = /^data:image\/(png|webp|jpeg);base64,[A-Za-z0-9+/]+={0,2}$/;

export const logoAssetSchema = z.object({
  dataUrl: z.string().max(LOGO_LIMITS.dataUrlChars).regex(LOGO_DATA_URL, "Expected a base64 PNG, WebP or JPEG data URL"),
  /** Pixel size of the stored image; the aspect ratio comes from these. */
  width: z.number().int().min(1).max(LOGO_LIMITS.maxPixels),
  height: z.number().int().min(1).max(LOGO_LIMITS.maxPixels),
  /** Original file name, shown in the panel. */
  name: z.string().max(120),
});

export const logoAlignSchema = z.enum(["left", "center", "right"]);

/** Logo size: its width as a fraction of the printable width. */
export const LOGO_SIZE = { min: 0.15, max: 0.8 } as const;

/** Where a product prints the logo. Each product has its own. */
export const logoPlacementSchema = z.object({
  visible: z.boolean(),
  size: z.number().min(LOGO_SIZE.min).max(LOGO_SIZE.max),
  align: logoAlignSchema,
  /** Vertical position in the printable area: 0 = top, 1 = bottom. */
  position: z.number().min(0).max(1),
});

/** The label's layout: logo placement and which text blocks print. */
export const labelLayoutSchema = z.object({
  logo: logoPlacementSchema,
  showBrand: z.boolean(),
  showProductName: z.boolean(),
  showDescription: z.boolean(),
});

export type LogoAsset = z.infer<typeof logoAssetSchema>;
export type LogoAlign = z.infer<typeof logoAlignSchema>;
export type LogoPlacement = z.infer<typeof logoPlacementSchema>;
export type LabelLayout = z.infer<typeof labelLayoutSchema>;
