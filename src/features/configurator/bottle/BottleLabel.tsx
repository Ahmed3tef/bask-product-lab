"use client";

import { useCallback, useState } from "react";
import type { BufferGeometry } from "three";
import { createNoiseTexture } from "@/shared/three/noiseTexture";
import { useCanvasTexture } from "@/shared/three/useCanvasTexture";
import { useDisposable } from "@/shared/three/useDisposable";
import type { BottleLabelCopy } from "../config/bottle.schema";
import type { BottleShape } from "../config/specs";
import { createLabelMaterial } from "./bottleMaterials";
import { labelSize } from "./bottleGeometry";
import { drawBottleLabel } from "./drawBottleLabel";

/** Label canvas width in pixels; height follows the label's physical aspect ratio. */
const CANVAS_WIDTH = 3072;
const RULE_COLOR = "#8D9399";

function readFontFamily(): string {
  const geist = getComputedStyle(document.documentElement).getPropertyValue("--font-geist-sans").trim();
  return geist ? `${geist}, system-ui, sans-serif` : "system-ui, sans-serif";
}

type BottleLabelProps = {
  shape: BottleShape;
  geometry: BufferGeometry;
  copy: BottleLabelCopy;
  inkColor: string;
  paperColor: string;
};

/**
 * Paper label: separate mesh with its own CanvasTexture. The texture is
 * repainted in place only when the copy, ink or paper color changes. The
 * paper color is painted into the artwork, so the material stays untouched.
 */
export function BottleLabel({ shape, geometry, copy, inkColor, paperColor }: BottleLabelProps) {
  const [{ width, height }] = useState(() => labelSize(shape));
  const [fontFamily] = useState(readFontFamily);

  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, w: number, h: number) =>
      drawBottleLabel(ctx, w, h, copy, {
        paper: paperColor,
        ink: inkColor,
        rule: RULE_COLOR,
        fontFamily,
        arcDegrees: shape.label.arcDegrees,
      }),
    [copy, inkColor, paperColor, fontFamily, shape],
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
