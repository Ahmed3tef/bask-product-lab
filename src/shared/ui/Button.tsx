import type { ButtonHTMLAttributes } from "react";
import { cx } from "../utils/cx";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "ghost" | "outline";
  size?: "sm" | "md";
};

export function Button({ variant = "ghost", size = "md", className, type, ...props }: ButtonProps) {
  return (
    <button
      type={type ?? "button"}
      className={cx(
        "inline-flex items-center justify-center gap-1.5 rounded-lg font-medium transition-colors",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
        "disabled:cursor-not-allowed disabled:opacity-40",
        size === "sm" ? "h-8 px-2.5 text-xs" : "h-9 px-3 text-sm",
        variant === "outline"
          ? "border border-line bg-surface text-ink hover:border-ink/30"
          : "text-muted hover:bg-ink/5 hover:text-ink aria-pressed:bg-ink aria-pressed:text-surface",
        className,
      )}
      {...props}
    />
  );
}
