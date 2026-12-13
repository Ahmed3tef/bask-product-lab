import { tabletsPerPack, type BlisterConfig } from "../config/blister.schema";
import { CARTON_UNITS_PER_MM } from "../config/specs";
import type { TabletConfig } from "../config/tablet.schema";
import { normalizeDimensions } from "../tablets/tabletModel";

/*
 * Blister pack layout inside the carton. Pure maths (no three.js), so the
 * panel can use it to explain what fits.
 *
 * Packs stand upright inside the carton, printed foil facing the back and
 * clear cavities facing the front, stacked from the front wall backwards.
 * Units are carton units (1 = 120 mm).
 */

const mm = CARTON_UNITS_PER_MM;

/** Real-world blister allowances (mm). */
const GAP = 4; // between neighbouring cavities
const CAVITY_CLEARANCE = 1.2; // cavity wall around the tablet, each side
const CAVITY_HEADROOM = 0.8; // above the tablet
const CARD_MARGIN = 3; // card edge to the first cavity
const CARD_THICKNESS = 0.25; // laminated foil card
const PACK_SPACING = 1; // air between packs

export interface InnerSpace {
  /** Inner width (x), height (y), depth (z) of the carton, and its floor height. */
  width: number;
  height: number;
  depth: number;
  floorY: number;
}

export interface BlisterLayout {
  /** Card size (x, y) and thickness (z). */
  card: { width: number; height: number; thickness: number };
  /** Cavity centers on the card, relative to the card center (x, y). */
  cells: Array<[number, number]>;
  /** true: tablets lie with their length along y instead of x. */
  rotated: boolean;
  /** Cavity size: lateral scale (= cavity length) and proportions, for the shared tablet geometry. */
  cavity: { length: number; widthRatio: number; heightRatio: number };
  /** Tablet length and thickness in carton units. */
  tablet: { length: number; thickness: number };
  /** Front-to-back distance between pack planes. */
  pitch: number;
  /** Packs that fit the carton's depth. */
  capacity: number;
  /** Whether the cavity grid fits on a card inside this carton. */
  fits: boolean;
}

export function blisterLayout(inner: InnerSpace, tablet: TabletConfig, blister: BlisterConfig): BlisterLayout {
  const d = normalizeDimensions(tablet.shape, tablet.dimensions);
  const across = blister.rows;
  const down = blister.columns;

  const cardWidth = inner.width - 2 * mm;
  const cardHeight = inner.height - 6 * mm;
  const need = (along: number, cross: number) => ({
    x: across * (along + GAP) + 2 * CARD_MARGIN - GAP,
    y: down * (cross + GAP) + 2 * CARD_MARGIN - GAP,
  });
  // Prefer tablets lying across the card; turn them if that's what fits.
  const flat = need(d.length, d.width);
  const turned = need(d.width, d.length);
  const flatFits = flat.x * mm <= cardWidth && flat.y * mm <= cardHeight;
  const turnedFits = turned.x * mm <= cardWidth && turned.y * mm <= cardHeight;
  const rotated = !flatFits && turnedFits;
  const along = (rotated ? d.width : d.length) * mm;
  const cross = (rotated ? d.length : d.width) * mm;

  const cells: Array<[number, number]> = [];
  const pitchX = along + GAP * mm;
  const pitchY = cross + GAP * mm;
  for (let j = 0; j < down; j++) {
    for (let i = 0; i < across; i++) {
      cells.push([(i - (across - 1) / 2) * pitchX, ((down - 1) / 2 - j) * pitchY]);
    }
  }

  const cavityLength = (d.length + 2 * CAVITY_CLEARANCE) * mm;
  const packDepth = (CARD_THICKNESS + d.thickness + CAVITY_HEADROOM) * mm;
  const pitch = packDepth + PACK_SPACING * mm;
  return {
    card: { width: cardWidth, height: cardHeight, thickness: CARD_THICKNESS * mm },
    cells: cells.slice(0, tabletsPerPack(blister)),
    rotated,
    cavity: {
      length: cavityLength,
      widthRatio: (d.width + 2 * CAVITY_CLEARANCE) / (d.length + 2 * CAVITY_CLEARANCE),
      // Top-half geometry: its height is heightRatio / 2 of the length.
      heightRatio: (2 * (d.thickness + CAVITY_HEADROOM)) / (d.length + 2 * CAVITY_CLEARANCE),
    },
    tablet: { length: d.length * mm, thickness: d.thickness * mm },
    pitch,
    capacity: Math.max(0, Math.floor((inner.depth - 2 * mm) / pitch)),
    fits: flatFits || turnedFits,
  };
}

/** Inner space of a carton from its outer size (mm) and board thickness (mm). */
export function innerSpaceMm(dimensions: { width: number; height: number; depth: number }, boardMm: number): InnerSpace {
  return {
    width: (dimensions.width - 2 * boardMm) * mm,
    height: (dimensions.height - 2 * boardMm) * mm,
    depth: (dimensions.depth - 2 * boardMm) * mm,
    floorY: boardMm * mm,
  };
}
