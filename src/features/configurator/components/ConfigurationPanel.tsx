"use client";

import { Droplets, ListChecks, Package, Palette, Ruler, Settings2 } from "lucide-react";
import { Accordion } from "@/shared/ui/Accordion";
import { Button } from "@/shared/ui/Button";
import { Segmented } from "@/shared/ui/Segmented";
import { Slider } from "@/shared/ui/Slider";
import { SwatchPicker } from "@/shared/ui/SwatchPicker";
import { tabletsPerPack } from "../config/blister.schema";
import { TABLET_QUANTITY } from "../config/bottle.schema";
import { CARTON_DIMENSIONS_MM, CARTON_PACKS } from "../config/carton.schema";
import {
  BLISTER_FOIL_LABELS,
  BOTTLE_BODY_COLORS,
  BOTTLE_CONTENTS_LABELS,
  BOTTLE_MATERIAL_LABELS,
  CAP_COLORS,
  CARTON_BOARD_COLORS,
  CARTON_EDGE_LABELS,
  CARTON_FINISH_LABELS,
  GLASS_CAP_COLORS,
  LABEL_PAPER_COLORS,
  PLASTIC_FINISH_LABELS,
  swatchName,
  VIEWS,
} from "../config/catalog";
import { bottleQuantityText, cartonCountText, cartonPackCount } from "../config/quantityText";
import { useConfiguratorStore } from "../state/configuratorStore";
import { useExperienceStore } from "../state/experienceStore";
import { ProductSummary } from "./ProductSummary";
import { TabletsSection } from "./TabletsSection";
import { DesignFileSection } from "./DesignFileSection";
import { LayoutSection } from "./LayoutSection";
import { LabelSection, TypographySection } from "./TextSection";

function options<T extends string>(labels: Record<T, string>) {
  return (Object.keys(labels) as T[]).map((value) => ({ value, label: labels[value] }));
}

const icon = "size-4";

/** Bottle: Structure → Materials → Contents → Tablets (if any) → Label → Logo & Layout → Typography. */
function BottleControls() {
  const bottle = useConfiguratorStore((s) => s.bottle);
  const updateBottle = useConfiguratorStore((s) => s.updateBottle);
  const updatePlastic = useConfiguratorStore((s) => s.updateBottlePlastic);
  const updateGlass = useConfiguratorStore((s) => s.updateBottleGlass);
  const fill = useExperienceStore((s) => s.tabletFill);
  const plastic = bottle.material === "plastic";
  const full = fill !== null && fill.requested > fill.capacity;

  return (
    <>
      <Accordion
        title="Structure"
        icon={<Ruler className={icon} />}
        summary={plastic ? "Molded plastic packer bottle" : "Amber glass packer bottle"}
        defaultOpen
      >
        <Segmented
          legend="Bottle type"
          value={bottle.material}
          options={options(BOTTLE_MATERIAL_LABELS)}
          onChange={(material) => updateBottle({ material })}
        />
        <p className="text-xs text-muted">
          {plastic
            ? "Frosted or opaque molded bottle with a ribbed screw cap."
            : "Amber glass with a ribbed screw cap."}
        </p>
      </Accordion>

      <Accordion
        title="Materials"
        icon={<Palette className={icon} />}
        summary={
          plastic
            ? `${PLASTIC_FINISH_LABELS[bottle.plastic.finish]} plastic · ${swatchName(CAP_COLORS, bottle.plastic.capColor).toLowerCase()} cap`
            : `Amber glass · ${swatchName(GLASS_CAP_COLORS, bottle.glass.capColor).toLowerCase()} cap`
        }
      >
        {!plastic && (
          <SwatchPicker
            legend="Cap color"
            value={bottle.glass.capColor}
            swatches={GLASS_CAP_COLORS}
            onChange={(capColor) => updateGlass({ capColor })}
          />
        )}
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
      </Accordion>

      <Accordion
        title="Contents"
        icon={<Droplets className={icon} />}
        summary={`${BOTTLE_CONTENTS_LABELS[bottle.contents]} · ${bottleQuantityText(bottle)}`}
      >
        <Segmented
          legend="Medicine type"
          value={bottle.contents}
          options={options(BOTTLE_CONTENTS_LABELS)}
          onChange={(contents) => updateBottle({ contents })}
        />
        {bottle.contents === "liquid" && (
          <p className="text-xs text-muted">Choose Tablets to design the tablets and set a quantity.</p>
        )}
      </Accordion>

      {bottle.contents === "tablets" && (
        <TabletsSection
          title="Tablets"
          quantity={{
            value: bottle.quantity,
            min: TABLET_QUANTITY.min,
            max: TABLET_QUANTITY.max,
            step: TABLET_QUANTITY.step,
            format: (n) => `${n} tablets`,
            onChange: (quantity) => updateBottle({ quantity }),
            hint: full ? `This bottle holds at most ${fill.capacity} tablets of this size, so ${fill.capacity} are shown.` : undefined,
          }}
        />
      )}

      <LabelSection product="bottle" quantity={{ label: "Quantity", value: bottleQuantityText(bottle) }} />
      <LayoutSection product="bottle" />
      <TypographySection product="bottle" />
    </>
  );
}

/** Box: Structure → Materials → Label → Logo & Front Layout → Typography → Tablet Design. */
function BoxControls() {
  const carton = useConfiguratorStore((s) => s.carton);
  const updateCarton = useConfiguratorStore((s) => s.updateCarton);
  const updateBlister = useConfiguratorStore((s) => s.updateCartonBlister);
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
        title="Structure"
        icon={<Ruler className={icon} />}
        summary={`${dimensions.width} × ${dimensions.height} × ${dimensions.depth} mm · ${CARTON_EDGE_LABELS[carton.edgeStyle]} edges`}
        defaultOpen
      >
        <Button variant="outline" aria-pressed={open} onClick={() => setCartonOpen(!open)} className="w-full">
          <Package aria-hidden className={icon} />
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
          legend="Edges"
          value={carton.edgeStyle}
          options={options(CARTON_EDGE_LABELS)}
          onChange={(edgeStyle) => updateCarton({ edgeStyle })}
        />
      </Accordion>

      <Accordion
        title="Materials"
        icon={<Palette className={icon} />}
        summary={`${swatchName(CARTON_BOARD_COLORS, carton.boardColor)} ${CARTON_FINISH_LABELS[carton.finish].toLowerCase()} board · ${BLISTER_FOIL_LABELS[carton.blister.foil]} foil`}
      >
        <SwatchPicker
          legend="Board color"
          value={carton.boardColor}
          swatches={CARTON_BOARD_COLORS}
          onChange={(boardColor) => updateCarton({ boardColor })}
        />
        <Segmented
          legend="Board finish"
          value={carton.finish}
          options={options(CARTON_FINISH_LABELS)}
          onChange={(finish) => updateCarton({ finish })}
        />
        <Segmented
          legend="Blister foil"
          value={carton.blister.foil}
          options={options(BLISTER_FOIL_LABELS)}
          onChange={(foil) => updateBlister({ foil })}
        />
      </Accordion>

      <LabelSection product="carton" quantity={{ label: "Count", value: `${countText.count} · ${countText.detail}` }} />
      <LayoutSection product="carton" />
      <TypographySection product="carton" />

      <TabletsSection
        title="Tablet Design"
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
    </>
  );
}

/** The customization card: context-aware sections for the active product. */
export function ConfigurationPanel() {
  const activeProduct = useConfiguratorStore((s) => s.activeProduct);
  const resetProduct = useConfiguratorStore((s) => s.resetProduct);

  return (
    <div className="flex flex-col">
      {/* Pinned while the sections scroll beneath it. */}
      <header className="sticky top-0 z-10 flex items-center gap-3 rounded-t-[1.25rem] border-b border-line bg-white/90 px-5 py-4 backdrop-blur-md">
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
        {/* Keyed so each product's sections start in their default open state. */}
        {activeProduct === "bottle" ? <BottleControls key="bottle" /> : <BoxControls key="carton" />}
        <Accordion title="Summary" icon={<ListChecks className={icon} />} summary="Everything you've chosen, as text">
          <ProductSummary />
        </Accordion>
        <DesignFileSection />
      </div>
    </div>
  );
}
