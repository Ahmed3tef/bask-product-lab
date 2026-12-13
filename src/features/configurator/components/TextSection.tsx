"use client";

import { Type } from "lucide-react";
import { Accordion } from "@/shared/ui/Accordion";
import { ReadOnlyField } from "@/shared/ui/ReadOnlyField";
import { Segmented } from "@/shared/ui/Segmented";
import { Select } from "@/shared/ui/Select";
import { SwatchPicker } from "@/shared/ui/SwatchPicker";
import { TextField } from "@/shared/ui/TextField";
import { TEXT_ALIGN_LABELS, TEXT_COLORS, TYPOGRAPHY_LABELS } from "../config/catalog";
import type { ProductId } from "../config/product.schema";
import type { Typography } from "../config/text.schema";
import { useConfiguratorStore } from "../state/configuratorStore";

function options<T extends string>(labels: Record<T, string>) {
  return (Object.keys(labels) as T[]).map((value) => ({ value, label: labels[value] }));
}

/** Font previews for the dropdown (same stacks the artwork uses). */
const FONT_PREVIEW: Record<Typography, string> = {
  sans: "var(--font-geist-sans), system-ui, sans-serif",
  serif: 'Georgia, "Times New Roman", serif',
  mono: "var(--font-geist-mono), ui-monospace, monospace",
};

type TextSectionProps = {
  product: ProductId;
  /** The generated quantity line, shown read-only. */
  quantity: { label: string; value: string };
};

/**
 * The one text section, identical for the bottle label and the box: copy,
 * main and secondary colors, font family and alignment.
 */
export function TextSection({ product, quantity }: TextSectionProps) {
  const text = useConfiguratorStore((s) => s[product].text);
  const updateText = useConfiguratorStore((s) => s.updateText);
  const update = (patch: Parameters<typeof updateText>[1]) => updateText(product, patch);

  return (
    <Accordion title="Text & colors" icon={<Type className="size-4" />} summary={`${text.brandName} · ${text.productName}`}>
      <div className="grid grid-cols-2 gap-3">
        <TextField label="Brand" value={text.brandName} maxLength={18} onChange={(brandName) => update({ brandName })} />
        <TextField
          label="Brand subline"
          value={text.brandSubline}
          maxLength={18}
          onChange={(brandSubline) => update({ brandSubline })}
        />
      </div>
      <TextField label="Product name" value={text.productName} maxLength={32} onChange={(productName) => update({ productName })} />
      <TextField label="Highlight" value={text.highlight} maxLength={16} onChange={(highlight) => update({ highlight })} />
      <TextField label="Description" value={text.description} maxLength={90} onChange={(description) => update({ description })} />
      <ReadOnlyField label={quantity.label} value={quantity.value} note="Printed automatically from the contents." />
      <SwatchPicker legend="Main color" value={text.primaryColor} swatches={TEXT_COLORS} onChange={(primaryColor) => update({ primaryColor })} />
      <SwatchPicker
        legend="Secondary color"
        value={text.accentColor}
        swatches={TEXT_COLORS}
        onChange={(accentColor) => update({ accentColor })}
      />
      <Select
        label="Font family"
        value={text.typography}
        options={options(TYPOGRAPHY_LABELS)}
        optionFont={(value) => FONT_PREVIEW[value]}
        onChange={(typography) => update({ typography })}
      />
      <Segmented
        legend="Text alignment"
        value={text.textAlign}
        options={options(TEXT_ALIGN_LABELS)}
        onChange={(textAlign) => update({ textAlign })}
      />
    </Accordion>
  );
}
