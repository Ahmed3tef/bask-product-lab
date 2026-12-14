import type { LabelLayout } from "../config/logo.schema";
import type { ProductText } from "../config/text.schema";
import { drawLogo, logoRect } from "../logo/logoPlacement";

export type PrintedText = Omit<ProductText, "typography">;

export type LabelStyle = {
  paper: string;
  rule: string;
  family: string;
  boldWeight: number;
  /** Angular span of the label around the bottle, in degrees. */
  arcDegrees: number;
};

/**
 * Layout measured from the reference label. Horizontal positions are angles
 * around the bottle (0° = front), vertical positions are fractions of the
 * label height from its top edge. Type sizes are cap heights as fractions of
 * the label height. Angles survive the cylinder wrap; pixels would not.
 */
const LAYOUT = {
  frameAngle: 53.4,
  textAngle: -44.4,
  frameTop: 0.126,
  frameBottom: 0.849,
  /** The logo stays this far inside the frame (degrees, label-height fraction). */
  logoInset: { angle: 3, height: 0.02 },
  brand: { baseline: 0.257, cap: 0.0985, maxAngle: 76 },
  subline: { baseline: 0.35, cap: 0.057, tracking: 0.2, maxAngle: 60 },
  highlight: { baseline: 0.52, cap: 0.045, maxAngle: 92 },
  title: { baselines: [0.663, 0.75], cap: 0.049, maxAngle: 92 },
  rule: 0.774,
  footer: { baseline: 0.869, cap: 0.033, maxAngle: 92 },
};

/** Approximate cap height of a neutral grotesk, as a fraction of the em. */
const CAP_RATIO = 0.7;

/**
 * Draws the label artwork from the shared product text: brand and subline,
 * an optional highlight in the secondary color, the product name over up to
 * two lines, and a footer of description | generated quantity. `layout`
 * hides text blocks and places the logo (if any) inside the frame.
 */
export function drawBottleLabel(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  /** The copy and colors; the font comes in through `style`. */
  text: PrintedText,
  quantity: string,
  style: LabelStyle,
  layout: LabelLayout,
  /** The decoded logo (see useLogoBitmap), or null. */
  logo: ImageBitmap | null,
) {
  const arc = style.arcDegrees;
  const xAt = (degrees: number) => ((degrees + arc / 2) / arc) * width;
  const pxPerDegree = width / arc;

  ctx.fillStyle = style.paper;
  ctx.fillRect(0, 0, width, height);

  // Frame: thin vertical rules either side, plus the rule above the footer.
  const left = xAt(-LAYOUT.frameAngle);
  const right = xAt(LAYOUT.frameAngle);
  ctx.strokeStyle = style.rule;
  ctx.lineWidth = Math.max(2, height * 0.0026);
  ctx.beginPath();
  ctx.moveTo(left, height * LAYOUT.frameTop);
  ctx.lineTo(left, height * LAYOUT.frameBottom);
  ctx.moveTo(right, height * LAYOUT.frameTop);
  ctx.lineTo(right, height * LAYOUT.frameBottom);
  ctx.moveTo(left, height * LAYOUT.rule);
  ctx.lineTo(right, height * LAYOUT.rule);
  ctx.stroke();

  const center = text.textAlign === "center";
  const x = center ? xAt(0) : xAt(LAYOUT.textAngle);
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = center ? "center" : "left";

  const font = (cap: number, weight: number, tracking = 0) => {
    const size = (cap * height) / CAP_RATIO;
    ctx.font = `${weight} ${size}px ${style.family}`;
    ctx.letterSpacing = `${tracking * size}px`;
    return size;
  };
  const line = (
    value: string,
    baseline: number,
    spec: { cap: number; maxAngle: number; tracking?: number },
    weight: number,
    color: string,
  ) => {
    if (!value) return;
    let size = font(spec.cap, weight, spec.tracking);
    // Long custom copy shrinks to stay inside the frame instead of overflowing.
    const maxWidth = spec.maxAngle * pxPerDegree;
    const measured = ctx.measureText(value).width;
    if (measured > maxWidth) {
      size *= maxWidth / measured;
      ctx.font = `${weight} ${size}px ${style.family}`;
      ctx.letterSpacing = `${(spec.tracking ?? 0) * size}px`;
    }
    ctx.fillStyle = color;
    ctx.fillText(value, x, height * baseline);
  };

  if (layout.showBrand) {
    line(text.brandName, LAYOUT.brand.baseline, LAYOUT.brand, 500, text.primaryColor);
    line(text.brandSubline, LAYOUT.subline.baseline, LAYOUT.subline, 400, text.primaryColor);
  }
  line(text.highlight, LAYOUT.highlight.baseline, LAYOUT.highlight, style.boldWeight, text.accentColor);

  // Product name: up to two lines, broken between words.
  font(LAYOUT.title.cap, 500);
  const titleWidth = LAYOUT.title.maxAngle * pxPerDegree;
  const lines = layout.showProductName ? wrapTwo(ctx, text.productName, titleWidth) : [];
  const baselines = lines.length === 1 ? [LAYOUT.title.baselines[1]] : LAYOUT.title.baselines;
  lines.forEach((value, i) => line(value, baselines[i], LAYOUT.title, 500, text.primaryColor));

  const footer = [layout.showDescription ? text.description : "", quantity].filter(Boolean).join("  |  ");
  line(footer, LAYOUT.footer.baseline, LAYOUT.footer, 400, text.primaryColor);
  ctx.letterSpacing = "0px";

  if (logo && layout.logo.visible) {
    // Inside the frame, above the footer rule. Pixels are physically square on the label, so the logo keeps its proportions on the bottle.
    const { angle, height: inset } = LAYOUT.logoInset;
    const x0 = xAt(-LAYOUT.frameAngle + angle);
    const y0 = height * (LAYOUT.frameTop + inset);
    const area = { x: x0, y: y0, width: xAt(LAYOUT.frameAngle - angle) - x0, height: height * (LAYOUT.rule - inset) - y0 };
    drawLogo(ctx, logo, logoRect(area, layout.logo, logo.width, logo.height));
  }
}

/** Splits into at most two lines that fit `maxWidth` (the second line may still be shrunk). */
function wrapTwo(ctx: CanvasRenderingContext2D, value: string, maxWidth: number): string[] {
  const words = value.split(/\s+/).filter(Boolean);
  if (words.length <= 1 || ctx.measureText(value).width <= maxWidth) return value ? [value] : [];
  let first = words[0];
  let i = 1;
  while (i < words.length && ctx.measureText(`${first} ${words[i]}`).width <= maxWidth) first += ` ${words[i++]}`;
  return [first, words.slice(i).join(" ")];
}
