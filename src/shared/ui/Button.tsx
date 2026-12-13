import type { ButtonHTMLAttributes } from "react";
import { cx } from "../utils/cx";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "ghost" | "outline" | "primary";
  size?: "sm" | "md";
};

export function Button({ variant = "ghost", size = "md", className, type, ...props }: ButtonProps) {
  return (
    <button
      type={type ?? "button"}
      className={cx(
        "inline-flex items-center justify-center gap-2 rounded-xl font-medium transition-colors",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
        "disabled:cursor-not-allowed disabled:opacity-40",
        size === "sm" ? "h-9 px-3 text-sm" : "h-10 px-4 text-sm",
        variant === "primary" && "bg-accent text-white shadow-sm hover:bg-accent/90",
        variant === "outline" && "border border-line bg-white text-ink hover:border-accent/40 aria-pressed:border-accent aria-pressed:bg-accent-soft aria-pressed:text-accent",
        variant === "ghost" && "text-muted hover:bg-accent-soft hover:text-accent aria-pressed:text-accent",
        className,
      )}
      {...props}
    />
  );
}
