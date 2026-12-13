"use client";

import { Check } from "lucide-react";
import { useId } from "react";
import { cx } from "@/shared/utils/cx";
import { PRODUCT_ORDER, VIEWS } from "../config/catalog";
import type { ProductId } from "../config/product.schema";
import { useConfiguratorStore } from "../state/configuratorStore";
import { BottleThumbnail, BoxThumbnail } from "./ProductThumbnails";

const THUMBNAILS: Record<ProductId, () => React.JSX.Element> = {
  bottle: BottleThumbnail,
  carton: BoxThumbnail,
};

/** The two products as selectable cards (native radios underneath). */
export function ProductSelector({ className }: { className?: string }) {
  const name = useId();
  const activeProduct = useConfiguratorStore((s) => s.activeProduct);
  const setActiveProduct = useConfiguratorStore((s) => s.setActiveProduct);

  return (
    <fieldset className={cx("glass-card p-2", className)}>
      <legend className="sr-only">Product</legend>
      <div className="grid grid-cols-2 gap-2 lg:grid-cols-1">
        {PRODUCT_ORDER.map((id) => {
          const Thumbnail = THUMBNAILS[id];
          const checked = id === activeProduct;
          return (
            <label key={id} className="relative cursor-pointer">
              <input
                type="radio"
                name={name}
                value={id}
                checked={checked}
                onChange={() => setActiveProduct(id)}
                className="peer sr-only"
              />
              <span
                className={cx(
                  "flex items-center gap-3 rounded-2xl px-3 py-2.5 transition",
                  "hover:bg-accent-soft/60",
                  "peer-checked:bg-accent-soft",
                  "peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent",
                )}
              >
                <span className="grid w-12 shrink-0 place-items-center">
                  <Thumbnail />
                </span>
                <span className="flex-1 text-sm leading-tight font-semibold text-ink">{VIEWS[id].label}</span>
                <span
                  aria-hidden
                  className={cx(
                    "grid size-5 shrink-0 place-items-center rounded-full border transition",
                    checked ? "border-accent bg-accent text-white" : "border-ink/20 bg-white",
                  )}
                >
                  {checked && <Check className="size-3.5" strokeWidth={3} />}
                </span>
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
