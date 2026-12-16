import type { ButtonHTMLAttributes } from "react";
import { cx } from "../cx";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger" | "danger-outline";
export type ButtonSize = "md" | "lg";

const base =
  "inline-flex select-none items-center justify-center gap-2 rounded-control font-semibold whitespace-nowrap " +
  "transition-[background-color,border-color,color,transform,box-shadow] duration-(--dur-press) ease-out " +
  "disabled:pointer-events-none disabled:opacity-55";

const variants: Record<ButtonVariant, string> = {
  // Clean modern studio controls: crisp elevation, subtle press feedback, zero heavy block ledges.
  primary: "bg-brand text-white shadow-sm hover:bg-brand-strong active:scale-[0.985]",
  secondary:
    "border border-line bg-surface text-ink shadow-sm hover:border-line-edge hover:bg-surface-2 " +
    "active:scale-[0.985]",
  ghost: "text-ink-2 hover:bg-surface-2 hover:text-ink active:scale-[0.985]",
  danger: "bg-danger-strong text-white shadow-sm hover:brightness-110 active:scale-[0.985]",
  /** Opens a destructive flow without being the final, irreversible click. */
  "danger-outline":
    "border border-danger/45 bg-surface text-danger-strong shadow-sm " +
    "hover:border-danger hover:bg-danger-soft active:scale-[0.985]",
};

const sizes: Record<ButtonSize, string> = {
  md: "h-10 px-4 text-sm",
  lg: "h-11.5 px-5 text-sm sm:text-base",
};

/** Class string for links styled as buttons. */
export function buttonClasses(
  variant: ButtonVariant = "primary",
  size: ButtonSize = "lg",
  className?: string,
) {
  return cx(base, variants[variant], sizes[size], className);
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  block?: boolean;
};

export function Button({
  variant,
  size,
  block,
  className,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={buttonClasses(variant, size, cx(block && "w-full", className))}
      {...props}
    />
  );
}
