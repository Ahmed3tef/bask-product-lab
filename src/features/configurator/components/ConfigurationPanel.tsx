"use client";

import type { ReactNode } from "react";
import { Button } from "@/shared/ui/Button";
import { Segmented } from "@/shared/ui/Segmented";
import { SwatchPicker } from "@/shared/ui/SwatchPicker";
import { Slider } from "@/shared/ui/Slider";
import { TextField } from "@/shared/ui/TextField";
import { TABLET_QUANTITY, type BottleLabelCopy } from "../config/bottle.schema";
import {
  BOTTLE_BODY_COLORS,
  BOTTLE_VARIANT_LABELS,
  CAP_COLORS,
  LABEL_PAPER_COLORS,
  PLASTIC_FINISH_LABELS,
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
import { TABLET_SIZE_MM, type TabletConfig } from "../config/tablet.schema";
import { useConfiguratorStore } from "../state/configuratorStore";
import { useExperienceStore } from "../state/experienceStore";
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
            : "Frosted plastic bottle with ribbed screw cap."}
        </p>
      </Section>
      {bottle.variant === "tablet" && <TabletBottleControls />}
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

function TabletBottleControls() {
  const config = useConfiguratorStore((s) => s.bottle.tabletBottle);
  const updateTabletBottle = useConfiguratorStore((s) => s.updateTabletBottle);
  const updateTabletBottleTablet = useConfiguratorStore((s) => s.updateTabletBottleTablet);
  const fill = useExperienceStore((s) => s.tabletFill);
  const full = fill !== null && fill.shown < fill.requested;
  const opaque = config.finish === "opaque";
  return (
    <>
      <Section title="Bottle">
        <Segmented
          legend="Plastic"
          value={config.finish}
          options={options(PLASTIC_FINISH_LABELS)}
          onChange={(finish) => updateTabletBottle({ finish })}
        />
        <p className="-mt-2 text-xs text-muted">
          {opaque ? "Solid plastic: the tablets inside are hidden." : "Frosted plastic: the tablets inside show through."}
        </p>
        <SwatchPicker
          legend="Body"
          value={config.bodyColor}
          swatches={BOTTLE_BODY_COLORS}
          onChange={(bodyColor) => updateTabletBottle({ bodyColor })}
        />
        <SwatchPicker
          legend="Cap"
          value={config.capColor}
          swatches={CAP_COLORS}
          onChange={(capColor) => updateTabletBottle({ capColor })}
        />
        <SwatchPicker
          legend="Label paper"
          value={config.labelColor}
          swatches={LABEL_PAPER_COLORS}
          onChange={(labelColor) => updateTabletBottle({ labelColor })}
        />
      </Section>
      <Section title="Tablets inside">
        {opaque && <p className="-mt-2 text-xs text-muted">Hidden by the opaque bottle, but kept in the configuration.</p>}
        <TabletControls tablet={config.tablet} onChange={updateTabletBottleTablet} showScore={false} />
        <Slider
          label="Quantity"
          value={config.quantity}
          min={TABLET_QUANTITY.min}
          max={TABLET_QUANTITY.max}
          step={TABLET_QUANTITY.step}
          format={(n) => `${n} tablets`}
          onChange={(quantity) => updateTabletBottle({ quantity })}
          hint={!opaque && full ? `Bottle is full at ${fill.shown} tablets of this size.` : undefined}
        />
      </Section>
    </>
  );
}

function TabletControls({
  tablet,
  onChange,
  showScore = true,
}: {
  tablet: TabletConfig;
  onChange: (patch: Partial<TabletConfig>) => void;
  showScore?: boolean;
}) {
  return (
    <>
      <Segmented
        legend="Shape"
        value={tablet.shape}
        options={options(TABLET_SHAPE_LABELS)}
        onChange={(shape) => onChange({ shape })}
      />
      {showScore && (
        <Segmented
          legend="Score line"
          value={tablet.score}
          options={options(SCORE_LINE_LABELS)}
          onChange={(score) => onChange({ score })}
        />
      )}
      <SwatchPicker
        legend="Color"
        value={tablet.color}
        swatches={TABLET_COLORS}
        onChange={(color) => onChange({ color })}
      />
      <Slider
        label="Size"
        value={tablet.size}
        min={TABLET_SIZE_MM.min}
        max={TABLET_SIZE_MM.max}
        step={0.5}
        format={(mm) => `${mm} mm`}
        onChange={(size) => onChange({ size })}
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
