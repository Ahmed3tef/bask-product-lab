"use client";

import { useConfiguratorStore } from "../state/configuratorStore";
import { GlassBottle } from "./GlassBottle";
import { PlasticBottle } from "./PlasticBottle";

/** Picks the vessel from the chosen material; either holds liquid or tablets. */
export function Bottle() {
  const material = useConfiguratorStore((s) => s.bottle.material);
  return material === "glass" ? <GlassBottle /> : <PlasticBottle />;
}
