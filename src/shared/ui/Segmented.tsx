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
  className?: string;
};

/** Single-choice control built on native radios: keyboard and screen-reader friendly. */
export function Segmented<T extends string>({
  legend,
  hideLegend,
  value,
  options,
  onChange,
  className,
}: SegmentedProps<T>) {
  const name = useId();
  return (
    <fieldset className={cx("min-w-0", className)}>
      <legend className={cx("mb-2 text-xs font-medium text-muted", hideLegend && "sr-only")}>
        {legend}
      </legend>
      <div className="grid auto-cols-fr grid-flow-col gap-1 rounded-lg bg-line/60 p-1">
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
                "block truncate rounded-md px-3 py-1.5 text-center text-sm text-muted transition-colors",
                "hover:text-ink",
                "peer-checked:bg-surface peer-checked:font-medium peer-checked:text-ink peer-checked:shadow-sm",
                "peer-focus-visible:outline-2 peer-focus-visible:outline-offset-1 peer-focus-visible:outline-accent",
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
