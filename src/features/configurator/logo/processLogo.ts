import { LOGO_LIMITS, logoAssetSchema, type LogoAsset } from "../config/logo.schema";

/** A user-facing reason the file was refused. */
export class LogoError extends Error {}

type Kind = "png" | "jpeg" | "webp" | "svg";

const MIME: Record<string, Kind> = {
  "image/png": "png",
  "image/jpeg": "jpeg",
  "image/webp": "webp",
  "image/svg+xml": "svg",
};

export const LOGO_ACCEPT = ".png,.jpg,.jpeg,.webp,.svg,image/png,image/jpeg,image/webp,image/svg+xml";

const kb = (bytes: number) => `${Math.round(bytes / 1024)} KB`;

function declaredKind(file: File): Kind | null {
  if (MIME[file.type]) return MIME[file.type];
  // Some systems report no type; fall back to the extension (the content is checked next anyway).
  const ext = file.name.toLowerCase().split(".").pop();
  return ext === "png" ? "png" : ext === "jpg" || ext === "jpeg" ? "jpeg" : ext === "webp" ? "webp" : ext === "svg" ? "svg" : null;
}

/** The file's real format from its first bytes, so a renamed file can't pass as an image. */
function sniff(bytes: Uint8Array): Kind | null {
  const at = (i: number, ...values: number[]) => values.every((v, k) => bytes[i + k] === v);
  if (at(0, 0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) return "png";
  if (at(0, 0xff, 0xd8, 0xff)) return "jpeg";
  if (at(0, 0x52, 0x49, 0x46, 0x46) && at(8, 0x57, 0x45, 0x42, 0x50)) return "webp";
  return null;
}

/**
 * SVG is only ever rasterized, never inserted into the page: it is loaded
 * as an <img>, where browsers run no scripts and fetch nothing external,
 * then drawn to a canvas and re-encoded, so no markup is ever stored. On
 * top of that, files with active or external content are refused outright,
 * and only plain, self-contained vector artwork is accepted.
 */
const SVG_FORBIDDEN: Array<[RegExp, string]> = [
  [/<script[\s>]/i, "scripts"],
  [/<foreignObject[\s>]/i, "embedded HTML"],
  [/<!ENTITY/i, "entity declarations"],
  [/<(iframe|object|embed|audio|video|animate|set)[\s>/]/i, "embedded or animated content"],
  [/\son[a-z]+\s*=/i, "event handlers"],
  [/(?:href|src)\s*=\s*["']?\s*(?:https?:|\/\/|javascript:|file:|data:text)/i, "external or script links"],
  [/url\(\s*["']?\s*(?:https?:|\/\/|javascript:)/i, "external resources"],
  [/@import/i, "external styles"],
];

function checkSvg(markup: string): void {
  const start = markup.replace(/^﻿/, "").trimStart();
  if (!/^(<\?xml[^>]*>\s*)?(<!--[\s\S]*?-->\s*)*(<!DOCTYPE svg[^>]*>\s*)?<svg[\s>]/i.test(start)) {
    throw new LogoError("That file isn't a valid SVG image.");
  }
  for (const [pattern, what] of SVG_FORBIDDEN) {
    if (pattern.test(markup)) throw new LogoError(`SVGs with ${what} aren't supported. Export it as plain vector artwork, or upload a PNG.`);
  }
}

/** Intrinsic size of an SVG: width/height attributes, else the viewBox, else a square. */
function svgSize(markup: string): { width: number; height: number } {
  const tag = /<svg[^>]*>/i.exec(markup)?.[0] ?? "";
  const num = (attr: string) => {
    const m = new RegExp(`\\s${attr}\\s*=\\s*["']\\s*([0-9.]+)(px)?\\s*["']`, "i").exec(tag);
    return m ? Number(m[1]) : NaN;
  };
  const viewBox = /viewBox\s*=\s*["']\s*[-0-9.]+[\s,]+[-0-9.]+[\s,]+([0-9.]+)[\s,]+([0-9.]+)/i.exec(tag);
  const width = num("width") || (viewBox ? Number(viewBox[1]) : NaN);
  const height = num("height") || (viewBox ? Number(viewBox[2]) : NaN);
  return width > 0 && height > 0 ? { width, height } : { width: LOGO_LIMITS.maxPixels, height: LOGO_LIMITS.maxPixels };
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.decoding = "async";
    image.onload = () => resolve(image);
    image.onerror = () => reject(new LogoError("The image couldn't be read. It may be damaged."));
    image.src = url;
  });
}

/** Encodes the canvas, preferring WebP (smaller, keeps transparency); PNG where WebP encoding isn't available. */
function encode(canvas: HTMLCanvasElement): string {
  const webp = canvas.toDataURL("image/webp", 0.92);
  return webp.startsWith("data:image/webp") ? webp : canvas.toDataURL("image/png");
}

/**
 * Validates an uploaded logo and turns it into the stored form: scaled to
 * fit LOGO_LIMITS.maxPixels (aspect ratio kept), re-encoded, and checked
 * against the schema. Throws LogoError with a message for the user.
 */
export async function processLogo(file: File): Promise<LogoAsset> {
  const kind = declaredKind(file);
  if (!kind) throw new LogoError("Choose a PNG, JPEG, WebP or SVG image.");
  const limit = kind === "svg" ? LOGO_LIMITS.svgBytes : LOGO_LIMITS.uploadBytes;
  if (file.size > limit) throw new LogoError(`That file is ${kb(file.size)}. The limit is ${kb(limit)}.`);
  if (file.size === 0) throw new LogoError("That file is empty.");

  let source: CanvasImageSource | null = null;
  let width: number;
  let height: number;
  let objectUrl: string | null = null;
  try {
    if (kind === "svg") {
      const markup = await file.text();
      checkSvg(markup);
      ({ width, height } = svgSize(markup));
      objectUrl = URL.createObjectURL(new Blob([markup], { type: "image/svg+xml" }));
      source = await loadImage(objectUrl);
    } else {
      const real = sniff(new Uint8Array(await file.slice(0, 16).arrayBuffer()));
      if (real !== kind) throw new LogoError("That file's contents don't match its type. Choose a PNG, JPEG or WebP image.");
      const bitmap = await createImageBitmap(file).catch(() => {
        throw new LogoError("The image couldn't be read. It may be damaged.");
      });
      ({ width, height } = bitmap);
      source = bitmap;
    }

    const image = source;
    if (Math.min(width, height) < LOGO_LIMITS.minPixels) {
      throw new LogoError(`That image is too small (${Math.round(width)} × ${Math.round(height)} px).`);
    }

    // Fit the longest side to maxPixels (vector art is rendered at that size; rasters are only ever shrunk).
    const target = kind === "svg" ? LOGO_LIMITS.maxPixels : Math.min(LOGO_LIMITS.maxPixels, Math.max(width, height));
    const canvas = document.createElement("canvas");
    for (let scale = target / Math.max(width, height); ; scale *= 0.8) {
      canvas.width = Math.max(1, Math.round(width * scale));
      canvas.height = Math.max(1, Math.round(height * scale));
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new LogoError("Your browser couldn't process the image.");
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
      let dataUrl: string;
      try {
        dataUrl = encode(canvas);
      } catch {
        throw new LogoError("That SVG couldn't be converted. Upload it as a PNG instead.");
      }
      // Large photos can encode above the storage cap: shrink until they fit.
      if (dataUrl.length <= LOGO_LIMITS.dataUrlChars || canvas.width <= LOGO_LIMITS.minPixels * 4) {
        const asset = logoAssetSchema.safeParse({ dataUrl, width: canvas.width, height: canvas.height, name: file.name.slice(0, 120) });
        if (!asset.success) throw new LogoError("That image is too detailed to store. Try a simpler or smaller logo.");
        return asset.data;
      }
    }
  } finally {
    if (source instanceof ImageBitmap) source.close();
    if (objectUrl) URL.revokeObjectURL(objectUrl);
  }
}
