"use client";

import { useState } from "react";
import type { Typography } from "../config/text.schema";

export type FontSpec = { family: string; bold: number };

/** CSS font stacks for canvas artwork, resolved from the next/font variables on <html>. */
function readFonts(): Record<Typography, FontSpec> {
  const css = getComputedStyle(document.documentElement);
  const sans = css.getPropertyValue("--font-geist-sans").trim();
  const mono = css.getPropertyValue("--font-geist-mono").trim();
  return {
    sans: { family: `${sans || "system-ui"}, system-ui, sans-serif`, bold: 700 },
    serif: { family: 'Georgia, "Times New Roman", serif', bold: 700 },
    mono: { family: `${mono || "ui-monospace"}, ui-monospace, monospace`, bold: 600 },
  };
}

/** Font stacks for packaging artwork (read once per mount). */
export function useArtworkFonts(): Record<Typography, FontSpec> {
  const [fonts] = useState(readFonts);
  return fonts;
}
