"use client";

import type { ReactNode } from "react";
import { Button } from "@/shared/ui/Button";
import { Segmented } from "@/shared/ui/Segmented";
import { SwatchPicker } from "@/shared/ui/SwatchPicker";
import { TextField } from "@/shared/ui/TextField";
import type { BottleLabelCopy } from "../config/bottle.schema";
import {
  BOTTLE_VARIANT_LABELS,
  CARTON_COLORS,
  CARTON_FINISH_LABELS,
  CARTON_SIZE_LABELS,
  INK_COLORS,
  LABEL_TEMPLATE_LABELS,
  PRODUCTS,
  SCORE_LINE_LABELS,
  TABLET_COLORS,
  TABLET_SHAPE_LABELS,
} from "../config/catalog";
import type { TabletConfig } from "../config/tablet.schema";
import { useConfiguratorStore } from "../state/configuratorStore";
import { ProductSummary } from "./ProductSummary";

function options<T extends string>(labels: Record<T, string>) {
  return (Object.keys(labels) as T[]).map((value) => ({ value, label: labels[value] }));
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-4 border-t border-line py-5 first:border-t-0 first:pt-0">
      <h3 className="text-xs font-semibold tracking-[0.12em] text-ink uppercase">{title}</h3>
      {children}
    </section>
  );
}

const BOTTLE_LABEL_FIELDS: Array<{ key: keyof BottleLabelCopy; label: string; max: number }> = [
  { key: "brandName", label: "Brand", max: 18 },
  { key: "brandSubline", label: "Brand subline", max: 18 },
  { key: "titleLine1", label: "Title, line 1", max: 22 },
  { key: "titleLine2", label: "Title, line 2", max: 22 },
  { key: "footerLeft", label: "Footer", max: 26 },
  { key: "footerRight", label: "Quantity", max: 14 },
];

function BottleControls() {
  const bottle = useConfiguratorStore((s) => s.bottle);
  const updateBottle = useConfiguratorStore((s) => s.updateBottle);
  const updateBottleLabel = useConfiguratorStore((s) => s.updateBottleLabel);
  const label = bottle.labels[bottle.variant];
  return (
    <>
      <Section title="Product type">
        <Segmented
          legend="Contents"
          value={bottle.variant}
          options={options(BOTTLE_VARIANT_LABELS)}
          onChange={(variant) => updateBottle({ variant })}
        />
        <p className="text-xs text-muted">
          {bottle.variant === "liquid"
            ? "Amber glass bottle with black screw cap."
            : "Frosted white plastic bottle with white screw cap."}
        </p>
      </Section>
      <Section title="Label">
        <Segmented
          legend="Template"
          value={bottle.template}
          options={options(LABEL_TEMPLATE_LABELS)}
          onChange={(template) => updateBottle({ template })}
        />
        <SwatchPicker
          legend="Ink"
          value={bottle.inkColor}
          swatches={INK_COLORS}
          onChange={(inkColor) => updateBottle({ inkColor })}
        />
        <div className="grid grid-cols-2 gap-3">
          {BOTTLE_LABEL_FIELDS.map((field) => (
            <TextField
              key={field.key}
              label={field.label}
              value={label[field.key]}
              maxLength={field.max}
              onChange={(value) => updateBottleLabel(bottle.variant, { [field.key]: value })}
            />
          ))}
        </div>
      </Section>
    </>
  );
}

function TabletControls({
  tablet,
  onChange,
}: {
  tablet: TabletConfig;
  onChange: (patch: Partial<TabletConfig>) => void;
}) {
  return (
    <>
      <Segmented
        legend="Shape"
        value={tablet.shape}
        options={options(TABLET_SHAPE_LABELS)}
        onChange={(shape) => onChange({ shape })}
      />
      <Segmented
        legend="Score line"
        value={tablet.score}
        options={options(SCORE_LINE_LABELS)}
        onChange={(score) => onChange({ score })}
      />
      <SwatchPicker
        legend="Color"
        value={tablet.color}
        swatches={TABLET_COLORS}
        onChange={(color) => onChange({ color })}
      />
    </>
  );
}

function CartonControls() {
  const carton = useConfiguratorStore((s) => s.carton);
  const updateCarton = useConfiguratorStore((s) => s.updateCarton);
  const updateCartonCopy = useConfiguratorStore((s) => s.updateCartonCopy);
  const updateCartonTablet = useConfiguratorStore((s) => s.updateCartonTablet);
  return (
    <>
      <Section title="Carton">
        <Segmented
          legend="Size"
          value={carton.size}
          options={options(CARTON_SIZE_LABELS)}
          onChange={(size) => updateCarton({ size })}
        />
        <Segmented
          legend="Finish"
          value={carton.finish}
          options={options(CARTON_FINISH_LABELS)}
          onChange={(finish) => updateCarton({ finish })}
        />
        <SwatchPicker
          legend="Primary color"
          value={carton.primaryColor}
          swatches={CARTON_COLORS}
          onChange={(primaryColor) => updateCarton({ primaryColor })}
        />
        <SwatchPicker
          legend="Accent color"
          value={carton.accentColor}
          swatches={CARTON_COLORS}
          onChange={(accentColor) => updateCarton({ accentColor })}
        />
      </Section>
      <Section title="Artwork">
        <div className="grid grid-cols-2 gap-3">
          <TextField
            label="Brand"
            value={carton.copy.brandName}
            maxLength={18}
            onChange={(brandName) => updateCartonCopy({ brandName })}
          />
          <TextField
            label="Product name"
            value={carton.copy.productName}
            maxLength={22}
            onChange={(productName) => updateCartonCopy({ productName })}
          />
        </div>
      </Section>
      <Section title="Sample tablets">
        <TabletControls tablet={carton.tablet} onChange={updateCartonTablet} />
      </Section>
    </>
  );
}

function StandaloneTabletControls() {
  const tablet = useConfiguratorStore((s) => s.tablet);
  const updateTablet = useConfiguratorStore((s) => s.updateTablet);
  return (
    <Section title="Tablet">
      <TabletControls tablet={tablet} onChange={updateTablet} />
    </Section>
  );
}

export function ConfigurationPanel() {
  const activeProduct = useConfiguratorStore((s) => s.activeProduct);
  const resetProduct = useConfiguratorStore((s) => s.resetProduct);
  const product = PRODUCTS[activeProduct];
  return (
    <div className="flex flex-col gap-2 p-5 lg:p-6">
      <header className="mb-3 flex items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-ink">{product.label}</h2>
          <p className="text-sm text-muted">{product.description}</p>
        </div>
        <Button variant="outline" size="sm" onClick={() => resetProduct(activeProduct)}>
          Reset
        </Button>
      </header>
      {activeProduct === "bottle" && <BottleControls />}
      {activeProduct === "carton" && <CartonControls />}
      {activeProduct === "tablet" && <StandaloneTabletControls />}
      <ProductSummary className="mt-4" />
    </div>
  );
}
