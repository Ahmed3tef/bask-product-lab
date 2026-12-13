"use client";

import { Box, FlaskConical, ListChecks, Package, Settings2 } from "lucide-react";
import { Accordion } from "@/shared/ui/Accordion";
import { Button } from "@/shared/ui/Button";
import { Segmented } from "@/shared/ui/Segmented";
import { Slider } from "@/shared/ui/Slider";
import { SwatchPicker } from "@/shared/ui/SwatchPicker";
import { tabletsPerPack } from "../config/blister.schema";
import { TABLET_QUANTITY } from "../config/bottle.schema";
import { CARTON_DIMENSIONS_MM, CARTON_PACKS } from "../config/carton.schema";
import {
  BOTTLE_BODY_COLORS,
  BOTTLE_CONTENTS_LABELS,
  BOTTLE_MATERIAL_LABELS,
  CAP_COLORS,
  CARTON_EDGE_LABELS,
  CARTON_FINISH_LABELS,
  LABEL_PAPER_COLORS,
  PLASTIC_FINISH_LABELS,
  VIEWS,
} from "../config/catalog";
import { bottleQuantityText, cartonCountText, cartonPackCount } from "../config/quantityText";
import { useConfiguratorStore } from "../state/configuratorStore";
import { useExperienceStore } from "../state/experienceStore";
import { ProductSummary } from "./ProductSummary";
import { TabletsSection } from "./TabletsSection";
import { TextSection } from "./TextSection";

function options<T extends string>(labels: Record<T, string>) {
  return (Object.keys(labels) as T[]).map((value) => ({ value, label: labels[value] }));
}

function BottleControls() {
  const bottle = useConfiguratorStore((s) => s.bottle);
  const updateBottle = useConfiguratorStore((s) => s.updateBottle);
  const updatePlastic = useConfiguratorStore((s) => s.updateBottlePlastic);
  const fill = useExperienceStore((s) => s.tabletFill);
  const plastic = bottle.material === "plastic";
  const tablets = bottle.contents === "tablets";
  const full = fill !== null && fill.shown < fill.requested;

  return (
    <>
      <Accordion
        title="Bottle"
        icon={<FlaskConical className="size-4" />}
        summary={plastic ? `Plastic · ${PLASTIC_FINISH_LABELS[bottle.plastic.finish]}` : "Amber glass"}
        defaultOpen
      >
        <Segmented
          legend="Material"
          value={bottle.material}
          options={options(BOTTLE_MATERIAL_LABELS)}
          onChange={(material) => updateBottle({ material })}
        />
        {plastic && (
          <>
            <Segmented
              legend="Plastic"
              value={bottle.plastic.finish}
              options={options(PLASTIC_FINISH_LABELS)}
              onChange={(finish) => updatePlastic({ finish })}
            />
            <SwatchPicker
              legend="Body color"
              value={bottle.plastic.bodyColor}
              swatches={BOTTLE_BODY_COLORS}
              onChange={(bodyColor) => updatePlastic({ bodyColor })}
            />
            <SwatchPicker
              legend="Cap color"
              value={bottle.plastic.capColor}
              swatches={CAP_COLORS}
              onChange={(capColor) => updatePlastic({ capColor })}
            />
          </>
        )}
        <SwatchPicker
          legend="Label paper"
          value={bottle.labelColor}
          swatches={LABEL_PAPER_COLORS}
          onChange={(labelColor) => updateBottle({ labelColor })}
        />
        <Segmented
          legend="Medicine type"
          value={bottle.contents}
          options={options(BOTTLE_CONTENTS_LABELS)}
          onChange={(contents) => updateBottle({ contents })}
        />
      </Accordion>
      <TabletsSection
        enabled={tablets}
        disabledReason="Choose Tablets as the medicine type to configure them."
        quantity={{
          value: bottle.quantity,
          min: TABLET_QUANTITY.min,
          max: TABLET_QUANTITY.max,
          step: TABLET_QUANTITY.step,
          format: (n) => `${n} tablets`,
          onChange: (quantity) => updateBottle({ quantity }),
          hint: full ? `Bottle is full at ${fill.shown} tablets of this size.` : undefined,
        }}
      />
      <TextSection product="bottle" quantity={{ label: "Quantity", value: bottleQuantityText(bottle) }} />
    </>
  );
}

function BoxControls() {
  const carton = useConfiguratorStore((s) => s.carton);
  const updateCarton = useConfiguratorStore((s) => s.updateCarton);
  const fill = useExperienceStore((s) => s.cartonFill);
  const open = useExperienceStore((s) => s.cartonOpen);
  const setCartonOpen = useExperienceStore((s) => s.setCartonOpen);
  const perPack = tabletsPerPack(carton.blister);
  const countText = cartonCountText(carton.quantity, carton.blister);
  const { dimensions } = carton;
  const setDimension = (key: keyof typeof dimensions) => (value: number) =>
    updateCarton({ dimensions: { ...dimensions, [key]: value } });
  const fillHint = !fill
    ? undefined
    : !fill.fits
      ? "These tablets don't fit a blister card in this box. Make the box larger or the tablets smaller."
      : fill.packs < fill.needed
        ? `This box's depth holds ${fill.packs} blister ${fill.packs === 1 ? "pack" : "packs"} of these tablets.`
        : undefined;

  return (
    <>
      <Accordion
        title="Box"
        icon={<Box className="size-4" />}
        summary={`${dimensions.width} × ${dimensions.height} × ${dimensions.depth} mm · ${CARTON_FINISH_LABELS[carton.finish]}`}
        defaultOpen
      >
        <Button variant="outline" aria-pressed={open} onClick={() => setCartonOpen(!open)} className="w-full">
          <Package aria-hidden className="size-4" />
          {open ? "Close box" : "Open box"}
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
      </Accordion>
      <TabletsSection
        enabled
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
      <TextSection product="carton" quantity={{ label: "Count", value: `${countText.count} · ${countText.detail}` }} />
    </>
  );
}

/** The customization card: accordion sections for the active product. */
export function ConfigurationPanel() {
  const activeProduct = useConfiguratorStore((s) => s.activeProduct);
  const resetProduct = useConfiguratorStore((s) => s.resetProduct);

  return (
    <div className="flex flex-col">
      <header className="flex items-center gap-3 border-b border-line px-5 py-4">
        <Settings2 aria-hidden className="size-5 text-accent" />
        <div className="min-w-0 flex-1">
          <h2 className="text-base font-semibold text-ink">Customize Your Product</h2>
          <p className="truncate text-xs text-muted">{VIEWS[activeProduct].label}</p>
        </div>
        <Button size="sm" variant="ghost" onClick={() => resetProduct(activeProduct)}>
          Reset
        </Button>
      </header>
      <div className="px-5">
        {/* Keyed so each product's accordions start in their default open state. */}
        {activeProduct === "bottle" ? <BottleControls key="bottle" /> : <BoxControls key="carton" />}
        <Accordion title="Summary" icon={<ListChecks className="size-4" />} summary="Everything you've chosen, as text">
          <ProductSummary />
        </Accordion>
      </div>
    </div>
  );
}
