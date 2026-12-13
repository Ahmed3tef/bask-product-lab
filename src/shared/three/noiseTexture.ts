import { CanvasTexture, NoColorSpace, RepeatWrapping } from "three";

/**
 * Small tileable grayscale value noise, for paper tooth and micro-grain
 * (bump / roughness maps). Data texture, so no color space conversion.
 * The caller owns it and must dispose it.
 */
export function createNoiseTexture(size = 256, seed = 1): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("createNoiseTexture: 2D canvas unavailable");

  // Deterministic PRNG (mulberry32) so the grain never changes between loads.
  let state = seed >>> 0;
  const random = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const image = ctx.createImageData(size, size);
  for (let i = 0; i < size * size; i++) {
    const value = 112 + random() * 32;
    image.data[i * 4] = value;
    image.data[i * 4 + 1] = value;
    image.data[i * 4 + 2] = value;
    image.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(image, 0, 0);

  const texture = new CanvasTexture(canvas);
  texture.colorSpace = NoColorSpace;
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  return texture;
}
