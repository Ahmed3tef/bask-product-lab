"use client";

import { useCallback } from "react";
import type { BufferGeometry } from "three";
import { drawBottom } from "../cartonArtwork";
import { CartonPanel, PANEL_DENSITY, type SharedPanelProps } from "../CartonPanel";

/** Bottom: sealed plate with a small brand mark. Its upper face is the inside floor. */
export function BottomPanel({ shared, geometry }: { shared: SharedPanelProps; geometry: BufferGeometry }) {
  const { dims, copy, style } = shared;
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, wPx: number, hPx: number) => drawBottom(ctx, wPx, hPx, dims.W, dims.D, copy, style),
    [dims.W, dims.D, copy, style],
  );
  return (
    <CartonPanel
      name="BottomPanel"
      geometry={geometry}
      artWidth={dims.W}
      artHeight={dims.D}
      pxPerUnit={PANEL_DENSITY.plain}
      draw={draw}
      {...shared}
    />
  );
}
