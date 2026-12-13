"use client";

import { useConfiguratorStore } from "../state/configuratorStore";
import { LiquidBottle } from "./LiquidBottle";
import { TabletBottle } from "./TabletBottle";

/** Picks the vessel from the product type: amber glass for liquids, white plastic for tablets. */
export function Bottle() {
  const variant = useConfiguratorStore((s) => s.bottle.variant);
  return variant === "liquid" ? <LiquidBottle /> : <TabletBottle />;
}
