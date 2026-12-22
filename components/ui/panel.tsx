import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function Panel({
  children,
  className,
  tone = "default",
}: {
  children: ReactNode;
  className?: string;
  tone?: "default" | "forest";
}) {
  return (
    <div className={cn(
      "rounded-[10px] border p-4 sm:p-6",
      tone === "forest" ? "border-forest bg-forest text-paper" : "border-line bg-white",
      className,
    )}>
      {children}
    </div>
  );
}
