"use client";

import { cx } from "@/shared/utils/cx";
import {
  BOTTLE_VARIANT_LABELS,
  CARTON_FINISH_LABELS,
  CARTON_SIZE_LABELS,
  LABEL_TEMPLATE_LABELS,
  PLASTIC_FINISH_LABELS,
  PRODUCTS,
  SCORE_LINE_LABELS,
  TABLET_SHAPE_LABELS,
} from "../config/catalog";
import type { LabConfig } from "../config/product.schema";
import type { TabletConfig } from "../config/tablet.schema";
import { selectLabConfig, useConfiguratorStore } from "../state/configuratorStore";
import { useShallow } from "zustand/react/shallow";

function tabletRows(tablet: TabletConfig): Array<[string, string]> {
  return [
    ["Tablet shape", TABLET_SHAPE_LABELS[tablet.shape]],
    ["Score line", SCORE_LINE_LABELS[tablet.score]],
    ["Tablet color", tablet.color.toUpperCase()],
    ["Tablet size", `${tablet.size} mm`],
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
        ["Footer", `${label.footerLeft} | ${label.footerRight}`],
      ];
      if (bottle.variant === "tablet") {
        const { tabletBottle: tb } = bottle;
        rows.push(
          ["Plastic", PLASTIC_FINISH_LABELS[tb.finish]],
          ["Body color", tb.bodyColor.toUpperCase()],
          ["Cap color", tb.capColor.toUpperCase()],
          ["Label paper", tb.labelColor.toUpperCase()],
          ["Contents", `${tb.quantity} × ${TABLET_SHAPE_LABELS[tb.tablet.shape]} ${tb.tablet.size} mm`],
        );
      }
      return rows;
    }
    case "carton": {
      const { carton } = config;
      return [
        ["Size", CARTON_SIZE_LABELS[carton.size]],
        ["Finish", CARTON_FINISH_LABELS[carton.finish]],
        ["Brand", carton.copy.brandName],
        ["Product", carton.copy.productName],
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
