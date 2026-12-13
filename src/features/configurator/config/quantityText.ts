import { tabletsPerPack, type BlisterConfig } from "./blister.schema";
import type { BottleConfig } from "./bottle.schema";
import { LIQUID_VOLUME_ML } from "./specs";

/*
 * Printed quantity lines are generated, never typed: the artwork can't
 * disagree with what the 3D product contains.
 */

/** Bottle label quantity: "90 TABLETS", or the bottle's liquid volume ("250 mL"). */
export function bottleQuantityText(bottle: Pick<BottleConfig, "material" | "contents" | "quantity">): string {
  if (bottle.contents === "liquid") return `${LIQUID_VOLUME_ML[bottle.material]} mL`;
  return `${bottle.quantity} ${bottle.quantity === 1 ? "TABLET" : "TABLETS"}`;
}

export function cartonPackCount(quantity: number, blister: BlisterConfig): number {
  return Math.ceil(quantity / tabletsPerPack(blister));
}

/** Box count lines, e.g. "30 Tablets" / "3 blister packs of 10 tablets". */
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
