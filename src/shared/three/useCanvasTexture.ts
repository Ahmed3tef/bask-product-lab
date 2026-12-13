"use client";

import { useThree } from "@react-three/fiber";
import { useEffect, useState } from "react";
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
 * One canvas and one CanvasTexture per mount. `draw` (memoize it with
 * useCallback) repaints the same canvas in place whenever it changes, and
 * once more after web fonts finish loading. Disposed on unmount.
 */
export function useCanvasTexture(width: number, height: number, draw: CanvasDraw): CanvasTexture {
  const gl = useThree((s) => s.gl);
  const invalidate = useThree((s) => s.invalidate);

  const [texture] = useState(() => {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const tex = new CanvasTexture(canvas);
    tex.colorSpace = SRGBColorSpace;
    tex.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy());
    return tex;
  });

  useEffect(() => {
    let cancelled = false;
    const paint = () => {
      if (!cancelled && repaint(texture, draw)) invalidate();
    };
    paint();
    void document.fonts.ready.then(paint);
    return () => {
      cancelled = true;
    };
  }, [draw, texture, invalidate]);

  useEffect(() => () => texture.dispose(), [texture]);

  return texture;
}
