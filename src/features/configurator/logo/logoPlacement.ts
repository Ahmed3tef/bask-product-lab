import type { LogoPlacement } from "../config/logo.schema";

export type Rect = { x: number; y: number; width: number; height: number };

/** The logo box is half as tall as it is wide; the image is fitted inside it. */
const BOX_ASPECT = 0.5;

/**
 * Where the logo goes inside a printable area, in the area's own units.
 * The logo keeps its aspect ratio: it is fitted (never stretched) into a box
 * `size` × the area's width wide and half as tall, then shrunk further if
 * it would be taller than the area. The box is aligned left / center /
 * right, and `position` slides it from the area's top (0) to bottom (1).
 */
export function logoRect(area: Rect, placement: LogoPlacement, imageWidth: number, imageHeight: number): Rect {
  const boxWidth = placement.size * area.width;
  const boxHeight = Math.min(boxWidth * BOX_ASPECT, area.height);
  const aspect = imageWidth / imageHeight;
  let width = boxWidth;
  let height = width / aspect;
  if (height > boxHeight) {
    height = boxHeight;
    width = height * aspect;
  }
  const x =
    placement.align === "left"
      ? area.x
      : placement.align === "center"
        ? area.x + (area.width - width) / 2
        : area.x + area.width - width;
  const y = area.y + placement.position * (area.height - height);
  return { x, y, width, height };
}

/** Draws the logo into `rect` (canvas pixels), smoothly resampled. */
export function drawLogo(ctx: CanvasRenderingContext2D, image: CanvasImageSource, rect: Rect) {
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(image, rect.x, rect.y, rect.width, rect.height);
  ctx.restore();
}
