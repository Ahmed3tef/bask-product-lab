"use client";

import { useCallback } from "react";
import type { BufferGeometry, Material } from "three";
import type { LabelLayout } from "../../config/logo.schema";
import { BrailleDots } from "../BrailleDots";
import { drawFront, frontBraille } from "../cartonArtwork";
import { wallArtWidth } from "../cartonGeometry";
import { CartonPanel, PANEL_DENSITY, type SharedPanelProps } from "../CartonPanel";

type Props = {
  shared: SharedPanelProps;
  geometry: BufferGeometry;
  brailleMaterial: Material;
  /** Front-only: which blocks print, and the logo placement. */
  layout: LabelLayout;
  logo: ImageBitmap | null;
};

/** Front: brand (or the uploaded logo), embossed braille, product name, highlight, description, count and color bar. */
export function FrontPanel({ shared, geometry, brailleMaterial, layout, logo }: Props) {
  const { dims, copy, style } = shared;
  const artWidth = wallArtWidth(dims.W / 2, dims.r);
  const artHeight = dims.wallHeight;
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, wPx: number, hPx: number) => drawFront(ctx, wPx, hPx, artWidth, artHeight, copy, style, layout, logo),
    [artWidth, artHeight, copy, style, layout, logo],
  );
  const braille = frontBraille(artWidth, artHeight, copy, style.align, layout);

  return (
    <CartonPanel
      name="FrontPanel"
      geometry={geometry}
      artWidth={artWidth}
      artHeight={artHeight}
      pxPerUnit={PANEL_DENSITY.detailed}
      draw={draw}
      {...shared}
    >
      <BrailleDots block={braille} dims={dims} material={brailleMaterial} />
    </CartonPanel>
  );
}
