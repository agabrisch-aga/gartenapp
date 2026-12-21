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
        "inline-flex items-center justify-center rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50",
        variant === "primary" && "bg-forest text-white hover:bg-forest-soft",
        variant === "secondary" &&
          "border border-line bg-white text-ink hover:bg-paper",
        variant === "danger" && "bg-terracotta text-white hover:bg-terracotta-dark",
        className,
      )}
      {...props}
    />
  );
}
