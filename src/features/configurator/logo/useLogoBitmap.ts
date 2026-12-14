"use client";

import { useEffect, useState } from "react";

async function decode(dataUrl: string): Promise<ImageBitmap> {
  const blob = await (await fetch(dataUrl)).blob();
  return createImageBitmap(blob);
}

type Decoded = { url: string; bitmap: ImageBitmap };

/**
 * The logo, decoded once per data URL, for drawing into the artwork canvas.
 *
 * - Async and race-free: a decode that finishes after the logo has changed
 *   again is closed and dropped, so a stale logo can never be drawn.
 * - No flash on replace: the previous bitmap stays until the new one is
 *   ready, so the artwork repaints once, with the new logo.
 * - No leaks: every superseded bitmap is closed (frees its decoded pixels),
 *   and so is the last one on unmount.
 *
 * The logo is drawn into the label's existing CanvasTexture, so uploading
 * logos never allocates GPU textures; it only repaints the artwork.
 */
export function useLogoBitmap(dataUrl: string | null): ImageBitmap | null {
  const [decoded, setDecoded] = useState<Decoded | null>(null);

  useEffect(() => {
    if (!dataUrl) return;
    let cancelled = false;
    decode(dataUrl).then(
      (bitmap) => {
        if (cancelled) bitmap.close();
        else setDecoded({ url: dataUrl, bitmap });
      },
      (error) => console.warn("Logo could not be decoded", error),
    );
    return () => {
      cancelled = true;
    };
  }, [dataUrl]);

  // Runs its cleanup when a newer bitmap replaces this one, and on unmount.
  useEffect(() => {
    if (!decoded) return;
    const { bitmap } = decoded;
    return () => bitmap.close();
  }, [decoded]);

  return dataUrl && decoded ? decoded.bitmap : null;
}
