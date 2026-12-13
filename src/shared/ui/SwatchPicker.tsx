"use client";

import { useId } from "react";
import { cx } from "../utils/cx";

type Swatch = { name: string; value: string };

type SwatchPickerProps = {
  legend: string;
  value: string;
  swatches: readonly Swatch[];
  onChange: (value: string) => void;
};

/** Color choice; the selected color's name is shown as text, never by color alone. */
export function SwatchPicker({ legend, value, swatches, onChange }: SwatchPickerProps) {
  const name = useId();
  const selected = swatches.find((s) => s.value.toLowerCase() === value.toLowerCase());
  return (
    <fieldset>
      <legend className="mb-2 flex w-full justify-between text-xs font-medium text-muted">
        <span>{legend}</span>
        <span className="text-ink">{selected?.name ?? value}</span>
      </legend>
      <div className="flex flex-wrap gap-2">
        {swatches.map((swatch) => (
          <label key={swatch.value} className="relative cursor-pointer" title={swatch.name}>
            <input
              type="radio"
              name={name}
              value={swatch.value}
              checked={swatch.value === selected?.value}
              onChange={() => onChange(swatch.value)}
              className="peer sr-only"
              aria-label={swatch.name}
            />
            <span
              className={cx(
                "block size-8 rounded-full border border-black/10 shadow-inner",
                "ring-offset-2 ring-offset-surface peer-checked:ring-2 peer-checked:ring-ink",
                "peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-accent",
              )}
              style={{ backgroundColor: swatch.value }}
            />
          </label>
        ))}
      </div>
    </fieldset>
  );
}
