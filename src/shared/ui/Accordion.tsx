"use client";

import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";
import { cx } from "../utils/cx";

type AccordionProps = {
  title: string;
  /** Short text shown under the title, e.g. the current choice. */
  summary?: string;
  icon?: ReactNode;
  defaultOpen?: boolean;
  /** Disabled sections stay visible but can't open; `summary` should say why. */
  disabled?: boolean;
  children: ReactNode;
};

/**
 * One collapsible panel section, on native <details>/<summary>: keyboard,
 * screen-reader and find-in-page support come for free, and several
 * sections can be open at once.
 */
export function Accordion({ title, summary, icon, defaultOpen, disabled, children }: AccordionProps) {
  return (
    <details
      open={disabled ? false : defaultOpen}
      onToggle={(event) => {
        if (disabled && event.currentTarget.open) event.currentTarget.open = false;
      }}
      className="group border-b border-line last:border-b-0"
    >
      <summary
        aria-disabled={disabled || undefined}
        className={cx(
          "flex cursor-pointer list-none items-center gap-3 py-4 [&::-webkit-details-marker]:hidden",
          "focus-visible:rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
          disabled && "cursor-not-allowed opacity-50",
        )}
      >
        {icon && (
          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-accent-soft text-accent">{icon}</span>
        )}
        <span className="min-w-0 flex-1">
          <span className="block text-[15px] font-semibold text-ink">{title}</span>
          {summary && <span className="block truncate text-xs text-muted">{summary}</span>}
        </span>
        <ChevronDown
          aria-hidden
          className="size-4 shrink-0 text-muted transition-transform duration-200 group-open:rotate-180"
        />
      </summary>
      <div className="accordion-body space-y-5 pb-5">{children}</div>
    </details>
  );
}
