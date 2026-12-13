"use client";

import { useId } from "react";

type SliderProps = {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  /** Text shown for the current value, e.g. "11 mm". */
  format: (value: number) => string;
  onChange: (value: number) => void;
  hint?: string;
  disabled?: boolean;
};

/** Native range input with a visible label and value (keyboard and screen-reader friendly). */
export function Slider({ label, value, min, max, step, format, onChange, hint, disabled }: SliderProps) {
  const id = useId();
  return (
    <div className={disabled ? "opacity-50" : undefined}>
      <div className="mb-1.5 flex justify-between text-sm">
        <label htmlFor={id} className="font-medium text-ink">
          {label}
        </label>
        <span className="text-muted tabular-nums">{format(value)}</span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        aria-valuetext={format(value)}
        onChange={(event) => onChange(Number(event.target.value))}
        className="w-full accent-accent"
      />
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  );
}
