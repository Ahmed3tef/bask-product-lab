import { useId } from "react";

type ReadOnlyFieldProps = { label: string; value: string; note: string };

/** A value shown like a text field but not editable, with the reason underneath. */
export function ReadOnlyField({ label, value, note }: ReadOnlyFieldProps) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-xs font-medium text-muted">
        {label}
      </label>
      <output
        id={id}
        aria-describedby={`${id}-note`}
        className="block w-full rounded-lg border border-dashed border-line bg-line/30 px-3 py-2 text-sm text-ink"
      >
        {value}
      </output>
      <p id={`${id}-note`} className="mt-1 text-xs text-muted">
        {note}
      </p>
    </div>
  );
}
