"use client";

import { useCallback, useMemo, useState } from "react";
import type { BufferGeometry } from "three";
import { createNoiseTexture } from "@/shared/three/noiseTexture";
import { useCanvasTexture } from "@/shared/three/useCanvasTexture";
import { useDisposable } from "@/shared/three/useDisposable";
import type { LabelLayout } from "../config/logo.schema";
import type { BottleShape } from "../config/specs";
import type { ProductText } from "../config/text.schema";
import { useLogoBitmap } from "../logo/useLogoBitmap";
import { useArtworkFont } from "../scene/fonts";
import { useConfiguratorStore } from "../state/configuratorStore";
import { createLabelMaterial } from "./bottleMaterials";
import { labelSize } from "./bottleGeometry";
import { drawBottleLabel, type PrintedText } from "./drawBottleLabel";

/** Label canvas width in pixels; height follows the label's physical aspect ratio. */
const CANVAS_WIDTH = 3072;
const RULE_COLOR = "#8D9399";

type BottleLabelProps = {
  shape: BottleShape;
  geometry: BufferGeometry;
  text: ProductText;
  /** Generated quantity line ("90 TABLETS" / "250 mL"). */
  quantity: string;
  paperColor: string;
  layout: LabelLayout;
};

/**
 * Paper label: separate mesh with its own CanvasTexture, drawn from the
 * shared product text. Repainted in place only when copy, styling, paper
 * or quantity change, or once when a newly chosen font has loaded (not when
 * it is merely selected, so a font switch paints once, in the right font).
 */
export function BottleLabel({ shape, geometry, text, quantity, paperColor, layout }: BottleLabelProps) {
  const logo = useLogoBitmap(useConfiguratorStore((s) => s.logo?.dataUrl ?? null));
  const [{ width, height }] = useState(() => labelSize(shape));
  const font = useArtworkFont(text.typography);
  const { brandName, brandSubline, productName, highlight, description, primaryColor, accentColor, textAlign } = text;
  const printed = useMemo<PrintedText>(
    () => ({ brandName, brandSubline, productName, highlight, description, primaryColor, accentColor, textAlign }),
    [brandName, brandSubline, productName, highlight, description, primaryColor, accentColor, textAlign],
  );

  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, w: number, h: number) =>
      drawBottleLabel(ctx, w, h, printed, quantity, {
        paper: paperColor,
        rule: RULE_COLOR,
        family: font.family,
        boldWeight: font.bold,
        arcDegrees: shape.label.arcDegrees,
      }, layout, logo),
    [printed, quantity, paperColor, font, shape, layout, logo],
  );
  const map = useCanvasTexture(CANVAS_WIDTH, Math.round((CANVAS_WIDTH * height) / width), draw);

  // The grain texture is returned too, so it is disposed along with the material.
  const { material } = useDisposable(() => {
    const grain = createNoiseTexture(256, 7);
    grain.repeat.set(24, 9); // fine paper tooth: many repeats across the label
    return { grain, material: createLabelMaterial(map, grain) };
  });

  return <mesh name="BottleLabel" geometry={geometry} material={material} dispose={null} />;
}
