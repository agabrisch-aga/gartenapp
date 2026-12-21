import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function StatusBadge({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?: "growing" | "ripe" | "neutral";
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold",
        tone === "growing" && "bg-sage-light text-forest-soft",
        tone === "ripe" && "bg-terracotta-light text-terracotta",
        tone === "neutral" && "bg-paper-deep text-muted",
      )}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {children}
    </span>
  );
}
