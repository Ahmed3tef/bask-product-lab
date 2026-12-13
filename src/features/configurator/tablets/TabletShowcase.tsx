"use client";

import { useConfiguratorStore } from "../state/configuratorStore";
import { Tablet } from "./Tablet";

/** The standalone tablet configurator scene. */
export function TabletShowcase() {
  const tablet = useConfiguratorStore((s) => s.tablet);
  return <Tablet config={tablet} />;
}
