import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";

type PanelProps = HTMLAttributes<HTMLDivElement> & {
  children: ReactNode;
  tone?: "default" | "forest";
};

export function Panel({
  children,
  className,
  tone = "default",
  ...props
}: PanelProps) {
  return (
    <div
      className={cn(
        "rounded-[20px] border p-5 shadow-[0_8px_26px_rgba(23,63,53,0.04)] sm:p-6",
        tone === "forest" ? "border-forest bg-forest text-white" : "border-line bg-white",
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}
