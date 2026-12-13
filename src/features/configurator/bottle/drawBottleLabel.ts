import type { BottleLabelCopy } from "../config/bottle.schema";

export type LabelStyle = {
  paper: string;
  ink: string;
  rule: string;
  fontFamily: string;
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
  brand: { baseline: 0.257, cap: 0.0985, weight: 500, maxAngle: 76 },
  subline: { baseline: 0.35, cap: 0.057, weight: 400, tracking: 0.2, maxAngle: 60 },
  title1: { baseline: 0.663, cap: 0.049, weight: 500, maxAngle: 92 },
  title2: { baseline: 0.75, cap: 0.049, weight: 500, maxAngle: 92 },
  rule: 0.774,
  footer: { baseline: 0.869, cap: 0.033, weight: 400, maxAngle: 92 },
};

/** Approximate cap height of a neutral grotesk, as a fraction of the em. */
const CAP_RATIO = 0.7;

/** Draws the label artwork. The canvas spans the full label arc. */
export function drawBottleLabel(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  copy: BottleLabelCopy,
  style: LabelStyle,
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

  ctx.fillStyle = style.ink;
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";
  const x = xAt(LAYOUT.textAngle);

  const line = (
    text: string,
    spec: { baseline: number; cap: number; weight: number; maxAngle: number; tracking?: number },
  ) => {
    if (!text) return;
    let size = (spec.cap * height) / CAP_RATIO;
    ctx.font = `${spec.weight} ${size}px ${style.fontFamily}`;
    ctx.letterSpacing = `${(spec.tracking ?? 0) * size}px`;
    // Long custom copy shrinks to stay inside the frame instead of overflowing.
    const maxWidth = spec.maxAngle * pxPerDegree;
    const measured = ctx.measureText(text).width;
    if (measured > maxWidth) {
      size *= maxWidth / measured;
      ctx.font = `${spec.weight} ${size}px ${style.fontFamily}`;
      ctx.letterSpacing = `${(spec.tracking ?? 0) * size}px`;
    }
    ctx.fillText(text, x, height * spec.baseline);
  };

  line(copy.brandName, LAYOUT.brand);
  line(copy.brandSubline, LAYOUT.subline);
  line(copy.titleLine1, LAYOUT.title1);
  line(copy.titleLine2, LAYOUT.title2);
  const footer = [copy.footerLeft, copy.footerRight].filter(Boolean).join("  |  ");
  line(footer, LAYOUT.footer);
  ctx.letterSpacing = "0px";
}
