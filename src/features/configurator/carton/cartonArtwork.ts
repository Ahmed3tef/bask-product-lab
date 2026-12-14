import type { LabelLayout } from "../config/logo.schema";
import { CARTON_SPECS, CARTON_UNITS_PER_MM } from "../config/specs";
import { drawLogo, logoRect } from "../logo/logoPlacement";
import type { ProductText, TextAlign } from "../config/text.schema";

/** The box's printed copy plus the count lines, which are generated from the quantity (see quantityText). */
export type CartonArtCopy = Pick<ProductText, "brandName" | "brandSubline" | "productName" | "highlight" | "description"> & {
  count: string;
  countDetail: string;
};
import { brailleLines, type BrailleCell } from "./braille";

/*
 * Panel artwork, drawn in physical carton units and converted to pixels at
 * the panel's pixel density. Sizes scale with the panel's width and the
 * layout flows from the top and anchors to the bottom, so changing the
 * carton's dimensions re-lays the artwork instead of stretching it.
 *
 * Copy is fictional demo copy. No substance, dose, directions, regulatory
 * marks or real barcode data are drawn; the code area is a labelled
 * decorative placeholder.
 */

export type ArtStyle = {
  main: string;
  secondary: string;
  ink: string;
  paper: string;
  family: string;
  boldWeight: number;
  align: TextAlign;
};

type Canvas = {
  ctx: CanvasRenderingContext2D;
  /** Pixels per carton unit. */
  ppu: number;
  /** Panel size in carton units. */
  w: number;
  h: number;
};

/**
 * Canvas sizes are quantized, so horizontal and vertical pixel densities can
 * differ by a fraction of a percent; drawing at the horizontal density and
 * using the exact physical height keeps layout identical to the braille's.
 */
function canvas(ctx: CanvasRenderingContext2D, widthPx: number, heightPx: number, w: number, h: number): Canvas {
  const ppu = widthPx / w;
  ctx.setTransform(1, 0, 0, heightPx / (h * ppu), 0, 0);
  return { ctx, ppu, w, h };
}

function paper(c: Canvas, color: string) {
  c.ctx.fillStyle = color;
  c.ctx.fillRect(0, 0, c.w * c.ppu, c.h * c.ppu);
}

type TextOptions = {
  size: number;
  weight?: number;
  color: string;
  family: string;
  align?: CanvasTextAlign;
  maxWidth?: number;
  tracking?: number;
};

function setFont(c: Canvas, o: TextOptions, size = o.size) {
  c.ctx.font = `${o.weight ?? 400} ${size * c.ppu}px ${o.family}`;
  c.ctx.letterSpacing = `${(o.tracking ?? 0) * size * c.ppu}px`;
}

/** Width of `text` in carton units. */
function measure(c: Canvas, text: string, o: TextOptions): number {
  setFont(c, o);
  return c.ctx.measureText(text).width / c.ppu;
}

/** Draws one line; shrinks it to `maxWidth` instead of overflowing. Returns the size used. */
function text(c: Canvas, value: string, x: number, baseline: number, o: TextOptions): number {
  if (!value) return o.size;
  let size = o.size;
  if (o.maxWidth) {
    const width = measure(c, value, o);
    if (width > o.maxWidth) size *= o.maxWidth / width;
  }
  setFont(c, o, size);
  c.ctx.fillStyle = o.color;
  c.ctx.textAlign = o.align ?? "left";
  c.ctx.textBaseline = "alphabetic";
  c.ctx.fillText(value, x * c.ppu, baseline * c.ppu);
  c.ctx.letterSpacing = "0px";
  return size;
}

/** Greedy word wrap to `maxWidth` (carton units), at most `maxLines` lines (last one ellipsized). */
function wrap(c: Canvas, value: string, maxWidth: number, o: TextOptions, maxLines: number): string[] {
  const words = value.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (measure(c, candidate, o) <= maxWidth || !line) line = candidate;
    else {
      lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines);
    kept[maxLines - 1] = `${kept[maxLines - 1].replace(/[.,;:]?$/, "")}…`;
    return kept;
  }
  return lines;
}

/**
 * Brand emblem: two interlocking rounded crosses, one in each brand color,
 * in the spirit of the reference (fictional mark, not a real logo).
 */
function emblem(c: Canvas, x: number, y: number, size: number, main: string, secondary: string) {
  const { ctx, ppu } = c;
  const arm = size * 0.36;
  const plus = (cx: number, cy: number, color: string) => {
    const s = size * 0.62;
    const k = arm / 2;
    ctx.beginPath();
    ctx.moveTo((cx - k) * ppu, (cy - s / 2) * ppu);
    ctx.lineTo((cx + k) * ppu, (cy - s / 2) * ppu);
    ctx.lineTo((cx + k) * ppu, (cy - k) * ppu);
    ctx.lineTo((cx + s / 2) * ppu, (cy - k) * ppu);
    ctx.lineTo((cx + s / 2) * ppu, (cy + k) * ppu);
    ctx.lineTo((cx + k) * ppu, (cy + k) * ppu);
    ctx.lineTo((cx + k) * ppu, (cy + s / 2) * ppu);
    ctx.lineTo((cx - k) * ppu, (cy + s / 2) * ppu);
    ctx.lineTo((cx - k) * ppu, (cy + k) * ppu);
    ctx.lineTo((cx - s / 2) * ppu, (cy + k) * ppu);
    ctx.lineTo((cx - s / 2) * ppu, (cy - k) * ppu);
    ctx.lineTo((cx - k) * ppu, (cy - k) * ppu);
    ctx.closePath();
    ctx.lineJoin = "round";
    ctx.lineWidth = size * 0.075 * ppu;
    ctx.strokeStyle = color;
    ctx.stroke();
  };
  plus(x + size * 0.4, y + size * 0.4, main);
  plus(x + size * 0.6, y + size * 0.6, secondary);
}

/**
 * Emblem plus brand name and subline. Returns the block's height. Without
 * the emblem (the front, when an uploaded logo stands in for it) the text
 * starts where the emblem would have been.
 */
function brandBlock(
  c: Canvas,
  copy: CartonArtCopy,
  style: ArtStyle,
  x: number,
  y: number,
  scale: number,
  align: TextAlign,
  maxWidth: number,
  withEmblem = true,
): number {
  const E = 0.13 * scale;
  const markWidth = withEmblem ? E * 1.15 : 0;
  const brandSize = 0.085 * scale;
  const subSize = 0.042 * scale;
  const brand = { size: brandSize, weight: style.boldWeight, color: style.main, family: style.family };
  const sub = { size: subSize, weight: 400, color: style.main, family: style.family, tracking: 0.18 };
  const textWidth = Math.max(measure(c, copy.brandName, brand), measure(c, copy.brandSubline, sub));
  const groupWidth = Math.min(markWidth + textWidth, maxWidth);
  const left = align === "center" ? x - groupWidth / 2 : x;
  if (withEmblem) emblem(c, left, y, E, style.main, style.secondary);
  const tx = left + markWidth;
  const room = maxWidth - markWidth;
  text(c, copy.brandName, tx, y + E * 0.6, { ...brand, maxWidth: room });
  text(c, copy.brandSubline, tx, y + E * 0.98, { ...sub, maxWidth: room });
  return E;
}

/** Two-tone color bar: main color then secondary, as on the reference. */
function colorBar(c: Canvas, x0: number, x1: number, y: number, height: number, style: ArtStyle) {
  const split = x0 + (x1 - x0) * 0.48;
  c.ctx.fillStyle = style.main;
  c.ctx.fillRect(x0 * c.ppu, y * c.ppu, (split - x0) * c.ppu, height * c.ppu);
  c.ctx.fillStyle = style.secondary;
  c.ctx.fillRect(split * c.ppu, y * c.ppu, (x1 - split) * c.ppu, height * c.ppu);
}

/* ------------------------------------------------------------------ */
/* Front                                                               */
/* ------------------------------------------------------------------ */

export type BrailleBlock = {
  lines: BrailleCell[][];
  /** Top-left of the block in panel units (from the panel's top-left). */
  x: number;
  y: number;
  align: TextAlign;
  /** Width available, for centering lines. */
  width: number;
};

const B = CARTON_SPECS.braille;
const mm = CARTON_UNITS_PER_MM;

export function brailleBlockHeight(lineCount: number): number {
  if (lineCount === 0) return 0;
  return (lineCount - 1) * B.linePitchMm * mm + 2 * B.dotPitchMm * mm + B.dotMm * mm;
}

/** Which front blocks print (from the carton's label layout). */
export type FrontBlocks = Pick<LabelLayout, "showBrand" | "showProductName" | "showDescription">;

/**
 * Front layout. Text sizes start proportional to the panel width; if the
 * top-down flow would collide with the bottom-anchored count and color bar
 * (short cartons), everything is scaled down together until it fits.
 * Hidden blocks give their space to the blocks below them. The braille
 * (the product name, embossed) stays even when the printed name is hidden.
 */
export function layoutFront(w: number, h: number, copy: CartonArtCopy, blocks: FrontBlocks) {
  const m = 0.09 * w;
  const maxCells = Math.max(1, Math.floor((w - 2 * m) / (B.cellPitchMm * mm)));
  const lines = brailleLines(copy.productName, maxCells, B.maxLines);
  let scale = w;
  for (let i = 0; i < 10; i++) {
    const layout = flowFront(w, h, m, scale, lines.length, blocks);
    if (layout.fits) return { ...layout, lines, m };
    scale *= 0.9;
  }
  return { ...flowFront(w, h, m, scale, lines.length, blocks), lines, m };
}

function flowFront(w: number, h: number, m: number, scale: number, brailleLineCount: number, blocks: FrontBlocks) {
  const brandTop = m * 0.9;
  const brailleTop = blocks.showBrand ? brandTop + 0.13 * scale + 0.07 * scale : brandTop;
  const brailleHeight = brailleBlockHeight(brailleLineCount);
  const nameSize = 0.1 * scale;
  const afterBraille = brailleTop + brailleHeight + (brailleHeight ? 0.07 * scale : 0);
  const nameBaseline = afterBraille + nameSize * 0.8;
  const highlightSize = 0.1 * scale;
  const highlightBaseline = blocks.showProductName ? nameBaseline + highlightSize * 1.1 : afterBraille + highlightSize * 0.8;
  const descSize = 0.048 * scale;
  const descTop = highlightBaseline + descSize * 1.7;
  const descLines = blocks.showDescription ? 2 : 0;

  const barHeight = 0.042 * h;
  const barTop = h - 0.035 * h - barHeight;
  const detailSize = 0.046 * scale;
  const detailBaseline = barTop - 0.07 * scale;
  const countSize = 0.062 * scale;
  const countBaseline = detailBaseline - detailSize * 1.45;
  const flowBottom = descTop + descSize * 1.32 * descLines;
  const fits = flowBottom + 0.04 * scale <= countBaseline - countSize;
  return {
    scale,
    brandTop,
    brailleTop,
    nameSize,
    nameBaseline,
    highlightSize,
    highlightBaseline,
    descSize,
    descTop,
    barHeight,
    barTop,
    detailSize,
    detailBaseline,
    countSize,
    countBaseline,
    fits,
  };
}

export function drawFront(
  ctx: CanvasRenderingContext2D,
  widthPx: number,
  heightPx: number,
  w: number,
  h: number,
  copy: CartonArtCopy,
  style: ArtStyle,
  layout: LabelLayout,
  /** The decoded logo (see useLogoBitmap), or null. */
  logo: ImageBitmap | null,
) {
  const c = canvas(ctx, widthPx, heightPx, w, h);
  paper(c, style.paper);
  const L = layoutFront(w, c.h, copy, layout);
  const showLogo = Boolean(logo && layout.logo.visible);
  const { m } = L;
  const center = style.align === "center";
  const x = center ? w / 2 : m;
  const align: CanvasTextAlign = center ? "center" : "left";
  const maxWidth = w - 2 * m;
  const f = style.family;

  // An uploaded logo replaces the placeholder emblem on the front.
  if (layout.showBrand) brandBlock(c, copy, style, x, L.brandTop, L.scale, style.align, maxWidth, !showLogo);
  // The braille itself is real geometry (see BrailleDots); nothing is printed there.
  if (layout.showProductName) text(c, copy.productName, x, L.nameBaseline, { size: L.nameSize, weight: style.boldWeight, color: style.main, family: f, align, maxWidth });
  text(c, copy.highlight, x, L.highlightBaseline, { size: L.highlightSize, weight: style.boldWeight, color: style.secondary, family: f, align, maxWidth });
  const desc = { size: L.descSize, color: style.ink, family: f, align };
  wrap(c, layout.showDescription ? copy.description : "", maxWidth, desc, 2).forEach((line, i) =>
    text(c, line, x, L.descTop + i * L.descSize * 1.32, { ...desc, maxWidth }),
  );
  text(c, copy.count, x, L.countBaseline, { size: L.countSize, weight: style.boldWeight, color: style.ink, family: f, align, maxWidth });
  text(c, copy.countDetail, x, L.detailBaseline, { size: L.detailSize, color: style.ink, family: f, align, maxWidth });
  // Color bar: from the margin and bleeding round the right-hand edge, as on the reference.
  colorBar(c, m, w, L.barTop, L.barHeight, style);

  if (logo && showLogo) {
    // Within the margins, above the count lines. Units are physical, so the logo keeps its proportions.
    const top = m * 0.9;
    const bottom = L.countBaseline - L.countSize * 1.2;
    const rect = logoRect({ x: m, y: top, width: maxWidth, height: Math.max(0, bottom - top) }, layout.logo, logo.width, logo.height);
    drawLogo(ctx, logo, { x: rect.x * c.ppu, y: rect.y * c.ppu, width: rect.width * c.ppu, height: rect.height * c.ppu });
  }
}

/** Braille block position on the front panel, matching drawFront's layout. */
export function frontBraille(w: number, h: number, copy: CartonArtCopy, align: TextAlign, blocks: FrontBlocks): BrailleBlock {
  const L = layoutFront(w, h, copy, blocks);
  return { lines: L.lines, x: L.m, y: L.brailleTop, align, width: w - 2 * L.m };
}

/* ------------------------------------------------------------------ */
/* Other panels                                                        */
/* ------------------------------------------------------------------ */

const DISCLAIMER = ["Concept visualization only.", "Fictional brand for demonstration.", "Not a medicinal product."];

export function drawBack(ctx: CanvasRenderingContext2D, widthPx: number, heightPx: number, w: number, h: number, copy: CartonArtCopy, style: ArtStyle) {
  const c = canvas(ctx, widthPx, heightPx, w, h);
  paper(c, style.paper);
  const m = 0.09 * w;
  const center = style.align === "center";
  const x = center ? w / 2 : m;
  const align: CanvasTextAlign = center ? "center" : "left";
  const maxWidth = w - 2 * m;
  const top = brandBlock(c, copy, style, x, m, w * 0.8, style.align, maxWidth) + m * 2;
  const body = { size: 0.05 * w, color: style.ink, family: style.family, align };
  const lines = wrap(c, copy.description, maxWidth, body, 4);
  lines.forEach((line, i) => text(c, line, x, top + i * body.size * 1.4, { ...body, maxWidth }));
  const notesTop = top + lines.length * body.size * 1.4 + body.size * 1.2;
  const note = { size: 0.04 * w, color: style.ink, family: style.family, align };
  DISCLAIMER.forEach((line, i) => text(c, line, x, notesTop + i * note.size * 1.45, { ...note, maxWidth }));
  colorBar(c, 0, w - m, c.h - 0.035 * c.h - 0.042 * c.h, 0.042 * c.h, style);
}

/** Right side: information block and a labelled placeholder code area. */
export function drawRightSide(ctx: CanvasRenderingContext2D, widthPx: number, heightPx: number, w: number, h: number, copy: CartonArtCopy, style: ArtStyle) {
  const c = canvas(ctx, widthPx, heightPx, w, h);
  paper(c, style.paper);
  const m = 0.12 * w;
  const maxWidth = w - 2 * m;
  const size = Math.min(0.068 * w, 0.03 * c.h);
  const body = { size, color: style.ink, family: style.family };
  let y = c.h * 0.12;
  for (const paragraph of [copy.description, ...DISCLAIMER]) {
    for (const line of wrap(c, paragraph, maxWidth, body, 4)) {
      text(c, line, m, y, { ...body, maxWidth });
      y += size * 1.35;
    }
    y += size * 0.7;
  }
  // Placeholder code area: decorative stripes, explicitly labelled, no data.
  const boxW = Math.min(0.38 * w, 0.16 * c.h);
  const boxH = Math.min(0.27 * c.h, w * 0.9);
  const bx = w - m - boxW;
  const by = c.h - 0.07 * c.h - boxH;
  let seed = 7;
  const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  c.ctx.fillStyle = style.ink;
  for (let yy = by; yy < by + boxH * 0.86; ) {
    const thickness = (0.004 + random() * 0.012) * boxW * 6;
    c.ctx.fillRect(bx * c.ppu, yy * c.ppu, boxW * 0.82 * c.ppu, thickness * c.ppu * 0.35);
    yy += thickness * 0.35 + (0.003 + random() * 0.01) * boxW * 6 * 0.35;
  }
  c.ctx.save();
  c.ctx.translate((bx + boxW * 0.97) * c.ppu, (by + boxH * 0.43) * c.ppu);
  c.ctx.rotate(Math.PI / 2);
  text(c, "SAMPLE ONLY", 0, 0, { size: boxW * 0.1, color: style.ink, family: style.family, align: "center", tracking: 0.15 });
  c.ctx.restore();
}

/** Left side: product name running bottom to top, as on many cartons. */
export function drawLeftSide(ctx: CanvasRenderingContext2D, widthPx: number, heightPx: number, w: number, h: number, copy: CartonArtCopy, style: ArtStyle) {
  const c = canvas(ctx, widthPx, heightPx, w, h);
  paper(c, style.paper);
  const m = 0.1 * c.h;
  const run = c.h - 2 * m;
  c.ctx.save();
  c.ctx.translate(w * 0.5 * c.ppu, (c.h - m) * c.ppu);
  c.ctx.rotate(-Math.PI / 2);
  const nameSize = Math.min(0.3 * w, 0.09 * c.h);
  text(c, copy.productName, 0, -nameSize * 0.05, { size: nameSize, weight: style.boldWeight, color: style.main, family: style.family, maxWidth: run });
  text(c, copy.highlight, 0, nameSize * 1.05, { size: nameSize * 0.8, weight: style.boldWeight, color: style.secondary, family: style.family, maxWidth: run });
  c.ctx.restore();
}

/** Top: the two-tone bar along the front edge and the brand on the right, as on the reference. */
export function drawTop(ctx: CanvasRenderingContext2D, widthPx: number, heightPx: number, w: number, h: number, copy: CartonArtCopy, style: ArtStyle) {
  const c = canvas(ctx, widthPx, heightPx, w, h);
  paper(c, style.paper);
  const m = 0.09 * w;
  const barHeight = Math.min(0.12 * c.h, 0.05 * w);
  colorBar(c, m, w, c.h - 0.1 * c.h - barHeight, barHeight, style);
  const scale = Math.min(w * 0.75, c.h * 1.1);
  const blockWidth = 0.13 * scale * 1.15 + measure(c, copy.brandName, { size: 0.085 * scale, weight: style.boldWeight, color: style.main, family: style.family });
  brandBlock(c, copy, style, w - m - blockWidth, c.h * 0.22, scale, "left", w * 0.6);
}

/** Bottom: small centered brand mark. */
export function drawBottom(ctx: CanvasRenderingContext2D, widthPx: number, heightPx: number, w: number, h: number, copy: CartonArtCopy, style: ArtStyle) {
  const c = canvas(ctx, widthPx, heightPx, w, h);
  paper(c, style.paper);
  const scale = Math.min(w * 0.6, c.h * 0.9);
  brandBlock(c, copy, style, w / 2, c.h * 0.25, scale, "center", w * 0.8);
  text(c, DISCLAIMER[0], w / 2, c.h * 0.78, { size: 0.035 * w, color: style.ink, family: style.family, align: "center", maxWidth: w * 0.85 });
}
