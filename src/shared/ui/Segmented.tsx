"use client";

import { useId } from "react";
import { cx } from "../utils/cx";

type Option<T extends string> = { value: T; label: string };

type SegmentedProps<T extends string> = {
  legend: string;
  hideLegend?: boolean;
  value: T;
  options: Option<T>[];
  onChange: (value: T) => void;
  disabled?: boolean;
  className?: string;
};

/** Single-choice control built on native radios: keyboard and screen-reader friendly. */
export function Segmented<T extends string>({
  legend,
  hideLegend,
  value,
  options,
  onChange,
  disabled,
  className,
}: SegmentedProps<T>) {
  const name = useId();
  return (
    <fieldset className={cx("min-w-0", className)} disabled={disabled}>
      <legend className={cx("mb-2 text-sm font-medium text-ink", hideLegend && "sr-only")}>{legend}</legend>
      <div className="grid auto-cols-fr grid-flow-col gap-2">
        {options.map((option) => (
          <label key={option.value} className="relative cursor-pointer">
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={option.value === value}
              onChange={() => onChange(option.value)}
              className="peer sr-only"
            />
            <span
              className={cx(
                "block truncate rounded-xl border border-line bg-white px-3 py-2 text-center text-sm text-muted transition",
                "hover:border-accent/40 hover:text-ink",
                "peer-checked:border-accent peer-checked:bg-accent-soft peer-checked:font-medium peer-checked:text-accent",
                "peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent",
                "peer-disabled:cursor-not-allowed peer-disabled:opacity-50",
              )}
            >
              {option.label}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
