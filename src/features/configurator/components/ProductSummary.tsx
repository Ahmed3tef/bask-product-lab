"use client";

import { useShallow } from "zustand/react/shallow";
import { cx } from "@/shared/utils/cx";
import {
  BOTTLE_CONTENTS_LABELS,
  BOTTLE_MATERIAL_LABELS,
  CAP_COLORS,
  CARTON_BOARD_COLORS,
  CARTON_EDGE_LABELS,
  CARTON_FINISH_LABELS,
  GLASS_CAP_COLORS,
  PLASTIC_FINISH_LABELS,
  SCORE_LINE_LABELS,
  TABLET_SHAPE_LABELS,
  TEXT_ALIGN_LABELS,
  swatchName,
  TYPOGRAPHY_LABELS,
  VIEWS,
} from "../config/catalog";
import type { LabelLayout, LogoAsset } from "../config/logo.schema";
import type { LabConfig } from "../config/product.schema";
import { bottleQuantityText, cartonCountText } from "../config/quantityText";
import type { TabletConfig } from "../config/tablet.schema";
import type { ProductText } from "../config/text.schema";
import { selectLabConfig, useConfiguratorStore } from "../state/configuratorStore";
import { normalizeDimensions } from "../tablets/tabletModel";

type Row = [string, string];

/** "Ø 11 mm" or "14 × 7 mm", plus thickness. */
function tabletSize(tablet: TabletConfig): string {
  const d = normalizeDimensions(tablet.shape, tablet.dimensions);
  const face = tablet.shape === "round" ? `Ø ${d.length} mm` : `${d.length} × ${d.width} mm`;
  return `${face}, ${d.thickness} mm thick`;
}

function tabletRows(tablet: TabletConfig): Row[] {
  return [
    ["Tablet shape", TABLET_SHAPE_LABELS[tablet.shape]],
    ["Tablet size", tabletSize(tablet)],
    ["Tablet color", tablet.color.toUpperCase()],
    ["Surface", `Roughness ${tablet.roughness.toFixed(2)}`],
    ["Score line", SCORE_LINE_LABELS[tablet.score]],
  ];
}

function textRows(text: ProductText, layout: LabelLayout, logo: LogoAsset | null): Row[] {
  return [
    ["Brand", `${text.brandName} ${text.brandSubline}`.trim()],
    ["Product", text.productName],
    ["Font", `${TYPOGRAPHY_LABELS[text.typography]}, ${TEXT_ALIGN_LABELS[text.textAlign].toLowerCase()}`],
    ["Logo", logo ? `${logo.name}${layout.logo.visible ? "" : " (hidden)"}` : "None"],
  ];
}

function summaryRows(config: LabConfig): Row[] {
  if (config.activeProduct === "bottle") {
    const { bottle } = config;
    const rows: Row[] = [
      [
        "Bottle",
        bottle.material === "plastic"
          ? `${BOTTLE_MATERIAL_LABELS.plastic}, ${PLASTIC_FINISH_LABELS[bottle.plastic.finish].toLowerCase()}`
          : "Amber glass",
      ],
      [
        "Cap",
        bottle.material === "plastic"
          ? swatchName(CAP_COLORS, bottle.plastic.capColor)
          : swatchName(GLASS_CAP_COLORS, bottle.glass.capColor),
      ],
      ["Medicine", BOTTLE_CONTENTS_LABELS[bottle.contents]],
      ["Quantity", bottleQuantityText(bottle)],
      ...textRows(bottle.text, bottle.layout, config.logo),
    ];
    return bottle.contents === "tablets" ? [...rows, ...tabletRows(config.tablet)] : rows;
  }
  const { carton } = config;
  return [
    ["Dimensions", `${carton.dimensions.width} × ${carton.dimensions.height} × ${carton.dimensions.depth} mm`],
    ["Board", `${swatchName(CARTON_BOARD_COLORS, carton.boardColor)}, ${CARTON_FINISH_LABELS[carton.finish].toLowerCase()}`],
    ["Edges", CARTON_EDGE_LABELS[carton.edgeStyle]],
    ["Contents", Object.values(cartonCountText(carton.quantity, carton.blister)).join(" · ")],
    ...textRows(carton.text, carton.layout, config.logo),
    ...tabletRows(config.tablet),
  ];
}

/** The current configuration as text: the accessible record, and the WebGL fallback. */
export function ProductSummary({ className, showTitle = false }: { className?: string; showTitle?: boolean }) {
  const config = useConfiguratorStore(useShallow(selectLabConfig));
  return (
    <section aria-label="Configuration summary" className={cx("rounded-xl bg-canvas/70 p-4", className)}>
      {showTitle && (
        <h3 className="mb-3 text-sm font-semibold text-ink">Summary · {VIEWS[config.activeProduct].label}</h3>
      )}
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
