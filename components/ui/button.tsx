import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "danger";
};

export function Button({
  variant = "primary",
  className,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-control px-theme-button-x py-theme-control-y text-sm font-semibold transition-colors touch-manipulation disabled:cursor-not-allowed disabled:opacity-50",
        variant === "primary" && "min-h-[46px] bg-terracotta text-white shadow-[0_5px_14px_rgba(184,92,62,0.18)] hover:bg-terracotta-dark",
        variant === "secondary" && "border border-line bg-white text-forest hover:bg-paper",
        variant === "danger" && "bg-terracotta text-white hover:bg-terracotta-dark",
        className,
      )}
      {...props}
    />
  );
}
