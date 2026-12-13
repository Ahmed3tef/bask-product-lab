"use client";

import { useCallback, useState } from "react";
import type { BufferGeometry } from "three";
import { createNoiseTexture } from "@/shared/three/noiseTexture";
import { useCanvasTexture } from "@/shared/three/useCanvasTexture";
import { useDisposable } from "@/shared/three/useDisposable";
import type { BottleShape } from "../config/specs";
import type { ProductText } from "../config/text.schema";
import { useArtworkFonts } from "../scene/fonts";
import { createLabelMaterial } from "./bottleMaterials";
import { labelSize } from "./bottleGeometry";
import { drawBottleLabel } from "./drawBottleLabel";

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
};

/**
 * Paper label: separate mesh with its own CanvasTexture, drawn from the
 * shared product text. Repainted in place only when text, styling, paper
 * or quantity change.
 */
export function BottleLabel({ shape, geometry, text, quantity, paperColor }: BottleLabelProps) {
  const [{ width, height }] = useState(() => labelSize(shape));
  const fonts = useArtworkFonts();
  const font = fonts[text.typography];

  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, w: number, h: number) =>
      drawBottleLabel(ctx, w, h, text, quantity, {
        paper: paperColor,
        rule: RULE_COLOR,
        family: font.family,
        boldWeight: font.bold,
        arcDegrees: shape.label.arcDegrees,
      }),
    [text, quantity, paperColor, font, shape],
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
