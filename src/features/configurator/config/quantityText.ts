import { tabletsPerPack, type BlisterConfig } from "./blister.schema";

/*
 * Printed quantity lines are generated from the configured quantity, never
 * typed: the artwork can't disagree with what the 3D pack contains.
 */

/** Tablet bottle label, e.g. "90 TABLETS". */
export function bottleQuantityText(quantity: number): string {
  return `${quantity} ${quantity === 1 ? "TABLET" : "TABLETS"}`;
}

export function cartonPackCount(quantity: number, blister: BlisterConfig): number {
  return Math.ceil(quantity / tabletsPerPack(blister));
}

/** Carton count lines, e.g. "30 Tablets" / "3 blister packs of 10 tablets". */
export function cartonCountText(quantity: number, blister: BlisterConfig): { count: string; detail: string } {
  const perPack = tabletsPerPack(blister);
  const packs = cartonPackCount(quantity, blister);
  const count = `${quantity} ${quantity === 1 ? "Tablet" : "Tablets"}`;
  const detail =
    packs === 1
      ? `1 blister pack of ${quantity} tablets`
      : quantity % perPack === 0
        ? `${packs} blister packs of ${perPack} tablets`
        : `${packs} blister packs`;
  return { count, detail };
}
