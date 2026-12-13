"use client";

import type { ReactNode } from "react";
import { Button } from "@/shared/ui/Button";
import { Segmented } from "@/shared/ui/Segmented";
import { SwatchPicker } from "@/shared/ui/SwatchPicker";
import { Slider } from "@/shared/ui/Slider";
import { TextField } from "@/shared/ui/TextField";
import { ReadOnlyField } from "@/shared/ui/ReadOnlyField";
import { tabletsPerPack } from "../config/blister.schema";
import { TABLET_QUANTITY, type BottleLabelCopy } from "../config/bottle.schema";
import { CARTON_DIMENSIONS_MM, CARTON_PACKS } from "../config/carton.schema";
import { bottleQuantityText, cartonCountText, cartonPackCount } from "../config/quantityText";
import {
  BOTTLE_BODY_COLORS,
  BOTTLE_VARIANT_LABELS,
  CAP_COLORS,
  LABEL_PAPER_COLORS,
  PLASTIC_FINISH_LABELS,
  CARTON_COLORS,
  CARTON_FINISH_LABELS,
  CARTON_EDGE_LABELS,
  CARTON_TYPOGRAPHY_LABELS,
  TEXT_ALIGN_LABELS,
  INK_COLORS,
  LABEL_TEMPLATE_LABELS,
  PRODUCTS,
} from "../config/catalog";
import { useConfiguratorStore } from "../state/configuratorStore";
import { useExperienceStore } from "../state/experienceStore";
import { ProductSummary } from "./ProductSummary";
import { TabletsSection } from "./TabletsSection";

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
  const tablets = bottle.variant === "tablet";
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
          {BOTTLE_LABEL_FIELDS.filter((field) => !(tablets && field.key === "footerRight")).map((field) => (
            <TextField
              key={field.key}
              label={field.label}
              value={label[field.key]}
              maxLength={field.max}
              onChange={(value) => updateBottleLabel(bottle.variant, { [field.key]: value })}
            />
          ))}
        </div>
        {tablets && (
          <ReadOnlyField
            label="Quantity"
            value={bottleQuantityText(bottle.tabletBottle.quantity)}
            note="Printed from the tablet quantity above."
          />
        )}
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
      <TabletsSection
        title="Tablets"
        tablet={config.tablet}
        onChange={updateTabletBottleTablet}
        focusTablets
        note={opaque ? "Shown through the bottle while you edit them." : undefined}
        quantity={{
          value: config.quantity,
          min: TABLET_QUANTITY.min,
          max: TABLET_QUANTITY.max,
          step: TABLET_QUANTITY.step,
          format: (n) => `${n} tablets`,
          onChange: (quantity) => updateTabletBottle({ quantity }),
          hint: full ? `Bottle is full at ${fill.shown} tablets of this size.` : undefined,
        }}
      />
    </>
  );
}

function CartonControls() {
  const carton = useConfiguratorStore((s) => s.carton);
  const updateCarton = useConfiguratorStore((s) => s.updateCarton);
  const updateCartonCopy = useConfiguratorStore((s) => s.updateCartonCopy);
  const updateCartonTablet = useConfiguratorStore((s) => s.updateCartonTablet);
  const fill = useExperienceStore((s) => s.cartonFill);
  const perPack = tabletsPerPack(carton.blister);
  const countText = cartonCountText(carton.quantity, carton.blister);
  const fillHint = !fill
    ? undefined
    : !fill.fits
      ? "These tablets don't fit a blister card in this carton. Make the carton larger or the tablets smaller."
      : fill.packs < fill.needed
        ? `This carton's depth holds ${fill.packs} blister ${fill.packs === 1 ? "pack" : "packs"} of these tablets.`
        : undefined;
  const open = useExperienceStore((s) => s.cartonOpen);
  const setCartonOpen = useExperienceStore((s) => s.setCartonOpen);
  const { dimensions } = carton;
  const setDimension = (key: keyof typeof dimensions) => (value: number) =>
    updateCarton({ dimensions: { ...dimensions, [key]: value } });
  return (
    <>
      <Section title="Carton">
        <Button variant="outline" aria-pressed={open} onClick={() => setCartonOpen(!open)} className="w-full">
          {open ? "Close carton" : "Open carton"}
        </Button>
        {(["width", "height", "depth"] as const).map((key) => (
          <Slider
            key={key}
            label={key[0].toUpperCase() + key.slice(1)}
            value={dimensions[key]}
            min={CARTON_DIMENSIONS_MM[key].min}
            max={CARTON_DIMENSIONS_MM[key].max}
            step={1}
            format={(mm) => `${mm} mm`}
            onChange={setDimension(key)}
          />
        ))}
        <Segmented
          legend="Surface finish"
          value={carton.finish}
          options={options(CARTON_FINISH_LABELS)}
          onChange={(finish) => updateCarton({ finish })}
        />
        <Segmented
          legend="Edges"
          value={carton.edgeStyle}
          options={options(CARTON_EDGE_LABELS)}
          onChange={(edgeStyle) => updateCarton({ edgeStyle })}
        />
      </Section>
      <TabletsSection
        title="Tablets"
        tablet={carton.tablet}
        onChange={updateCartonTablet}
        focusTablets
        note="The carton opens and lifts a blister pack while you edit them."
        quantity={{
          value: carton.quantity,
          min: perPack * CARTON_PACKS.min,
          max: perPack * CARTON_PACKS.max,
          step: perPack,
          format: (n) => `${n} tablets · ${cartonPackCount(n, carton.blister)} packs of ${perPack}`,
          onChange: (quantity) => updateCarton({ quantity }),
          hint: fillHint,
        }}
      />
      <Section title="Colors">
        <SwatchPicker
          legend="Main color"
          value={carton.primaryColor}
          swatches={CARTON_COLORS}
          onChange={(primaryColor) => updateCarton({ primaryColor })}
        />
        <SwatchPicker
          legend="Secondary color"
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
        <TextField
          label="Description"
          value={carton.copy.description}
          maxLength={90}
          onChange={(description) => updateCartonCopy({ description })}
        />
        <ReadOnlyField
          label="Count"
          value={`${countText.count} · ${countText.detail}`}
          note="Printed from the tablet quantity above."
        />
        <Segmented
          legend="Typography"
          value={carton.typography}
          options={options(CARTON_TYPOGRAPHY_LABELS)}
          onChange={(typography) => updateCarton({ typography })}
        />
        <Segmented
          legend="Text alignment"
          value={carton.textAlign}
          options={options(TEXT_ALIGN_LABELS)}
          onChange={(textAlign) => updateCarton({ textAlign })}
        />
      </Section>
    </>
  );
}

function StandaloneTabletControls() {
  const tablet = useConfiguratorStore((s) => s.tablet);
  const updateTablet = useConfiguratorStore((s) => s.updateTablet);
  return <TabletsSection title="Tablet" tablet={tablet} onChange={updateTablet} />;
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
