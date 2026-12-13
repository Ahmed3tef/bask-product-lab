"use client";

import { Segmented } from "@/shared/ui/Segmented";
import { PRODUCT_ORDER, PRODUCTS } from "../config/catalog";
import { useConfiguratorStore } from "../state/configuratorStore";

const OPTIONS = PRODUCT_ORDER.map((id) => ({ value: id, label: PRODUCTS[id].label }));

export function ProductSelector() {
  const activeProduct = useConfiguratorStore((s) => s.activeProduct);
  const setActiveProduct = useConfiguratorStore((s) => s.setActiveProduct);
  return (
    <Segmented
      legend="Product"
      hideLegend
      value={activeProduct}
      options={OPTIONS}
      onChange={setActiveProduct}
      className="w-full max-w-sm"
    />
  );
}
