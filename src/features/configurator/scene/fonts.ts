"use client";

import { useEffect, useState } from "react";
import { FONT_FAMILIES } from "../config/catalog";
import type { Typography } from "../config/text.schema";

export type FontSpec = { family: string; bold: number };

/**
 * Weights the artwork draws with: regular, medium (bottle brand and title),
 * and each family's bold. All six are variable fonts, so in practice one
 * file per family; loading by weight keeps this correct either way.
 */
const ARTWORK_WEIGHTS = [400, 500] as const;
/** Latin sample, so the check covers the subset the artwork prints. */
const SAMPLE = "PureVita 0123 mL";

/**
 * The CSS font stack for canvas artwork. next/font exposes each family on
 * <html> as a CSS variable holding its generated family name plus a
 * metric-matched local fallback ("Arial"/"Times New Roman" based).
 */
export function resolveArtworkFont(typography: Typography): FontSpec {
  const font = FONT_FAMILIES[typography];
  const stack = getComputedStyle(document.documentElement).getPropertyValue(font.cssVariable).trim();
  return { family: stack ? `${stack}, ${font.fallback}` : font.fallback, bold: font.bold };
}

const loading = new Map<Typography, Promise<void>>();
const loaded = new Set<Typography>();

/**
 * Loads a family's font files before any canvas draws with it. A canvas
 * never waits for a font: drawing with one that hasn't loaded silently
 * uses the fallback, and the texture keeps that until something repaints
 * it. Web fonts also only download once something asks for them, which a
 * canvas alone doesn't reliably do. So: ask explicitly, once per family.
 * Resolves (never rejects) even if a file fails; the fallback is used then.
 */
export function loadArtworkFont(typography: Typography): Promise<void> {
  let promise = loading.get(typography);
  if (!promise) {
    const { family, bold } = resolveArtworkFont(typography);
    const weights = [...new Set([...ARTWORK_WEIGHTS, bold])];
    promise = Promise.all(weights.map((w) => document.fonts.load(`${w} 64px ${family}`, SAMPLE))).then(
      () => void loaded.add(typography),
      () => void loaded.add(typography),
    );
    loading.set(typography, promise);
  }
  return promise;
}

export function isArtworkFontLoaded(typography: Typography): boolean {
  return loaded.has(typography);
}

/** Starts loading every family (for the font dropdown's previews). */
export function preloadArtworkFonts() {
  for (const typography of Object.keys(FONT_FAMILIES) as Typography[]) void loadArtworkFont(typography);
}

type FontState = { typography: Typography; spec: FontSpec };

/**
 * The font to draw artwork with. A newly chosen family is returned only
 * once its files have loaded; until then the previous family is kept, so
 * the artwork repaints once, in the right font, instead of flashing the
 * fallback first. On first mount (nothing to keep) it returns the requested
 * family straight away and a fresh spec when it has loaded, which triggers
 * the one repaint that replaces any fallback rendering.
 */
export function useArtworkFont(typography: Typography): FontSpec {
  const [state, setState] = useState<FontState & { ready: boolean }>(() => ({
    typography,
    spec: resolveArtworkFont(typography),
    ready: isArtworkFontLoaded(typography),
  }));

  useEffect(() => {
    if (state.typography === typography && state.ready) return;
    let cancelled = false;
    void loadArtworkFont(typography).then(() => {
      if (!cancelled) setState({ typography, spec: resolveArtworkFont(typography), ready: true });
    });
    return () => {
      cancelled = true;
    };
  }, [typography, state.typography, state.ready]);

  return state.spec;
}
