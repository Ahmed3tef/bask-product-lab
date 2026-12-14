"use client";

import { useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo } from "react";
import { CanvasTexture, SRGBColorSpace } from "three";

export type CanvasDraw = (ctx: CanvasRenderingContext2D, width: number, height: number) => void;

/** Repaints the texture's canvas and flags it for re-upload. Returns false if there is no 2D context. */
function repaint(texture: CanvasTexture, draw: CanvasDraw): boolean {
  const canvas = texture.image as HTMLCanvasElement;
  const ctx = canvas.getContext("2d");
  if (!ctx) return false;
  draw(ctx, canvas.width, canvas.height);
  texture.needsUpdate = true;
  return true;
}

/**
 * One canvas and one CanvasTexture per size. `draw` (memoize it with
 * useCallback) repaints the same canvas in place whenever it changes, and
 * only then. Fonts are the caller's job: a canvas draws with whatever has
 * loaded, so draw only with fonts that have (see useArtworkFont), and
 * change `draw` when they do. A new size (e.g. a resized
 * carton panel) allocates a new texture and disposes the old one; callers
 * should quantize sizes so small changes reuse the texture.
 */
export function useCanvasTexture(width: number, height: number, draw: CanvasDraw): CanvasTexture {
  const gl = useThree((s) => s.gl);
  const invalidate = useThree((s) => s.invalidate);

  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    // Keep the artwork canvas in CPU memory. A default (GPU-accelerated) 2D
    // canvas is read back from the GPU on every WebGL upload: ~43 ms of GPU
    // time per repaint for the 3072 px bottle label, i.e. every keystroke in
    // a text field. From CPU memory the upload is a plain copy. The drawing
    // itself (a few text runs and fills) is just as cheap on the CPU.
    canvas.getContext("2d", { willReadFrequently: true });
    const tex = new CanvasTexture(canvas);
    tex.colorSpace = SRGBColorSpace;
    tex.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy());
    return tex;
  }, [width, height, gl]);

  // Painted in a layout effect: before the frame that first shows the texture.
  // A passive effect ran after that frame, so a newly mounted product was drawn
  // once with its blank canvas — all-zero pixels, i.e. black artwork.
  useLayoutEffect(() => {
    let cancelled = false;
    const paint = () => {
      if (!cancelled && repaint(texture, draw)) invalidate();
    };
    paint();
    return () => {
      cancelled = true;
    };
  }, [draw, texture, invalidate]);

  useEffect(() => () => texture.dispose(), [texture]);

  return texture;
}
