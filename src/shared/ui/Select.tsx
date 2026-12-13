"use client";

import { ChevronDown } from "lucide-react";
import { useId } from "react";

type SelectProps<T extends string> = {
  label: string;
  value: T;
  options: Array<{ value: T; label: string }>;
  onChange: (value: T) => void;
  /** Optional per-option CSS font-family, so each choice previews itself. */
  optionFont?: (value: T) => string | undefined;
};

/** Native dropdown, styled to match the panel. */
export function Select<T extends string>({ label, value, options, onChange, optionFont }: SelectProps<T>) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-ink">
        {label}
      </label>
      <div className="relative">
        <select
          id={id}
          value={value}
          onChange={(event) => onChange(event.target.value as T)}
          style={{ fontFamily: optionFont?.(value) }}
          className="w-full appearance-none rounded-xl border border-line bg-white py-2.5 pr-10 pl-3.5 text-sm text-ink outline-none transition-colors focus:border-accent focus-visible:ring-3 focus-visible:ring-accent/15"
        >
          {options.map((option) => (
            <option key={option.value} value={option.value} style={{ fontFamily: optionFont?.(option.value) }}>
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDown aria-hidden className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted" />
      </div>
    </div>
  );
}
