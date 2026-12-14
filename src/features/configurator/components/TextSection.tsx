"use client";

import { Tag, Type } from "lucide-react";
import { Accordion } from "@/shared/ui/Accordion";
import { ReadOnlyField } from "@/shared/ui/ReadOnlyField";
import { Segmented } from "@/shared/ui/Segmented";
import { Select } from "@/shared/ui/Select";
import { SwatchPicker } from "@/shared/ui/SwatchPicker";
import { TextField } from "@/shared/ui/TextField";
import { TEXT_ALIGN_LABELS, TEXT_COLORS, TYPOGRAPHY_LABELS } from "../config/catalog";
import type { ProductId } from "../config/product.schema";
import type { ProductText, Typography } from "../config/text.schema";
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

/** The product's text and a typed updater, shared by both sections. */
function useProductText(product: ProductId) {
  const text = useConfiguratorStore((s) => s[product].text);
  const updateText = useConfiguratorStore((s) => s.updateText);
  return { text, update: (patch: Partial<ProductText>) => updateText(product, patch) };
}

type LabelSectionProps = {
  product: ProductId;
  /** The generated quantity line, shown read-only. */
  quantity: { label: string; value: string };
};

/** What's printed: the same section for the bottle label and the box artwork. */
export function LabelSection({ product, quantity }: LabelSectionProps) {
  const { text, update } = useProductText(product);
  return (
    <Accordion title="Label" icon={<Tag className="size-4" />} summary={`${text.brandName} · ${text.productName}`}>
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
    </Accordion>
  );
}

/** How it's printed: font family, alignment and the two text colors. */
export function TypographySection({ product }: { product: ProductId }) {
  const { text, update } = useProductText(product);
  return (
    <Accordion
      title="Typography"
      icon={<Type className="size-4" />}
      summary={`${TYPOGRAPHY_LABELS[text.typography]} · ${TEXT_ALIGN_LABELS[text.textAlign]}`}
    >
      <Select
        label="Font family"
        value={text.typography}
        options={options(TYPOGRAPHY_LABELS)}
        optionFont={(value) => FONT_PREVIEW[value]}
        onChange={(typography) => update({ typography })}
      />
      <Segmented
        legend="Alignment"
        value={text.textAlign}
        options={options(TEXT_ALIGN_LABELS)}
        onChange={(textAlign) => update({ textAlign })}
      />
      <SwatchPicker legend="Main color" value={text.primaryColor} swatches={TEXT_COLORS} onChange={(primaryColor) => update({ primaryColor })} />
      <SwatchPicker
        legend="Secondary color"
        value={text.accentColor}
        swatches={TEXT_COLORS}
        onChange={(accentColor) => update({ accentColor })}
      />
    </Accordion>
  );
}
