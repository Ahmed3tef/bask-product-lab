"use client";

import { useCallback } from "react";
import type { BufferGeometry } from "three";
import { drawTop } from "../cartonArtwork";
import { CartonPanel, PANEL_DENSITY, type SharedPanelProps } from "../CartonPanel";

/**
 * Top: the lid's printed plate. Positioned in the lid's hinge space (origin
 * at the back top edge), so it swings open with the lid.
 */
export function TopPanel({ shared, geometry }: { shared: SharedPanelProps; geometry: BufferGeometry }) {
  const { dims, copy, style } = shared;
  const draw = useCallback(
    (ctx: CanvasRenderingContext2D, wPx: number, hPx: number) => drawTop(ctx, wPx, hPx, dims.W, dims.D, copy, style),
    [dims.W, dims.D, copy, style],
  );
  return (
    <CartonPanel
      name="TopPanel"
      geometry={geometry}
      position={[0, -dims.t, dims.D / 2]}
      artWidth={dims.W}
      artHeight={dims.D}
      pxPerUnit={PANEL_DENSITY.detailed}
      draw={draw}
      {...shared}
    />
  );
}
