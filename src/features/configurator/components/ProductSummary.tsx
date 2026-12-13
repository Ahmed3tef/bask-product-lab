"use client";

import { cx } from "@/shared/utils/cx";
import {
  BOTTLE_VARIANT_LABELS,
  CARTON_FINISH_LABELS,
  CARTON_EDGE_LABELS,
  CARTON_TYPOGRAPHY_LABELS,
  TEXT_ALIGN_LABELS,
  LABEL_TEMPLATE_LABELS,
  PLASTIC_FINISH_LABELS,
  PRODUCTS,
  SCORE_LINE_LABELS,
  TABLET_SHAPE_LABELS,
} from "../config/catalog";
import type { LabConfig } from "../config/product.schema";
import { bottleQuantityText, cartonCountText } from "../config/quantityText";
import { normalizeDimensions } from "../tablets/tabletModel";
import type { TabletConfig } from "../config/tablet.schema";
import { selectLabConfig, useConfiguratorStore } from "../state/configuratorStore";
import { useShallow } from "zustand/react/shallow";

/** "11 mm round" or "14 × 7 mm oblong", 4.5 mm thick. */
function tabletSize(tablet: TabletConfig): string {
  const d = normalizeDimensions(tablet.shape, tablet.dimensions);
  const face = tablet.shape === "round" ? `Ø ${d.length} mm` : `${d.length} × ${d.width} mm`;
  return `${face}, ${d.thickness} mm thick`;
}

function tabletRows(tablet: TabletConfig): Array<[string, string]> {
  return [
    ["Tablet shape", TABLET_SHAPE_LABELS[tablet.shape]],
    ["Tablet size", tabletSize(tablet)],
    ["Tablet color", tablet.color.toUpperCase()],
    ["Surface", `Roughness ${tablet.roughness.toFixed(2)}`],
    ["Score line", SCORE_LINE_LABELS[tablet.score]],
  ];
}

function summaryRows(config: LabConfig): Array<[string, string]> {
  switch (config.activeProduct) {
    case "bottle": {
      const { bottle } = config;
      const label = bottle.labels[bottle.variant];
      const rows: Array<[string, string]> = [
        ["Type", BOTTLE_VARIANT_LABELS[bottle.variant]],
        ["Label template", LABEL_TEMPLATE_LABELS[bottle.template]],
        ["Brand", `${label.brandName} ${label.brandSubline}`.trim()],
        ["Title", `${label.titleLine1} ${label.titleLine2}`.trim()],
        [
          "Footer",
          `${label.footerLeft} | ${bottle.variant === "tablet" ? bottleQuantityText(bottle.tabletBottle.quantity) : label.footerRight}`,
        ],
      ];
      if (bottle.variant === "tablet") {
        const { tabletBottle: tb } = bottle;
        rows.push(
          ["Plastic", PLASTIC_FINISH_LABELS[tb.finish]],
          ["Body color", tb.bodyColor.toUpperCase()],
          ["Cap color", tb.capColor.toUpperCase()],
          ["Label paper", tb.labelColor.toUpperCase()],
          ["Contents", `${tb.quantity} tablets`],
          ...tabletRows(tb.tablet),
        );
      }
      return rows;
    }
    case "carton": {
      const { carton } = config;
      return [
        [
          "Dimensions",
          `${carton.dimensions.width} × ${carton.dimensions.height} × ${carton.dimensions.depth} mm`,
        ],
        ["Finish", CARTON_FINISH_LABELS[carton.finish]],
        ["Edges", CARTON_EDGE_LABELS[carton.edgeStyle]],
        ["Typography", `${CARTON_TYPOGRAPHY_LABELS[carton.typography]}, ${TEXT_ALIGN_LABELS[carton.textAlign].toLowerCase()}`],
        ["Brand", carton.copy.brandName],
        ["Product", carton.copy.productName],
        ["Contents", Object.values(cartonCountText(carton.quantity, carton.blister)).join(" · ")],
        ...tabletRows(carton.tablet),
      ];
    }
    case "tablet":
      return tabletRows(config.tablet);
  }
}

/** The current configuration as text: the accessible record, and the WebGL fallback. */
export function ProductSummary({ className }: { className?: string }) {
  const config = useConfiguratorStore(useShallow(selectLabConfig));
  return (
    <section aria-label="Configuration summary" className={cx("rounded-xl bg-line/40 p-4", className)}>
      <h3 className="mb-3 text-xs font-semibold tracking-[0.12em] text-ink uppercase">
        Summary · {PRODUCTS[config.activeProduct].label}
      </h3>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
        {summaryRows(config).map(([term, value]) => (
          <div key={term} className="contents">
            <dt className="text-muted">{term}</dt>
            <dd className="truncate text-ink">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
