import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function Panel({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("rounded-[18px] border border-line bg-white p-4 shadow-sm sm:p-6", className)}>
      {children}
    </div>
  );
}
