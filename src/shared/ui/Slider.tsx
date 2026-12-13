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
};

/** Native range input with a visible label and value (keyboard and screen-reader friendly). */
export function Slider({ label, value, min, max, step, format, onChange, hint }: SliderProps) {
  const id = useId();
  return (
    <div>
      <div className="mb-1.5 flex justify-between text-xs font-medium">
        <label htmlFor={id} className="text-muted">
          {label}
        </label>
        <span className="text-ink tabular-nums">{format(value)}</span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={format(value)}
        onChange={(event) => onChange(Number(event.target.value))}
        className="w-full accent-ink"
      />
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  );
}
