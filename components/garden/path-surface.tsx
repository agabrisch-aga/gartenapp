import type { CSSProperties } from "react";
import type { BedLayout } from "@/lib/bed-layout";
import { formatGridLength } from "@/lib/garden-plan-layout";
import { cn } from "@/lib/utils";
import type { GardenPath } from "@/types";

const surfaceLabels: Record<GardenPath["surface"], string> = {
  erde: "Erde",
  kies: "Kies",
  rasen: "Rasen",
  pflaster: "Pflaster",
};

const surfaceStyles: Record<GardenPath["surface"], CSSProperties> = {
  erde: { backgroundColor: "#D7CDBB", backgroundImage: "repeating-linear-gradient(90deg, transparent 0, transparent 18px, rgba(97,88,73,.16) 18px, rgba(97,88,73,.16) 19px)" },
  kies: { backgroundColor: "#E5EDDA", backgroundImage: "radial-gradient(rgba(97,88,73,.28) 1px, transparent 1px)", backgroundSize: "9px 9px" },
  rasen: { backgroundColor: "#E5EDDA", backgroundImage: "repeating-linear-gradient(45deg, transparent 0, transparent 8px, rgba(40,85,72,.12) 8px, rgba(40,85,72,.12) 9px)" },
  pflaster: { backgroundColor: "#FAF7EF", backgroundImage: "linear-gradient(rgba(97,88,73,.16) 1px, transparent 1px), linear-gradient(90deg, rgba(97,88,73,.16) 1px, transparent 1px)", backgroundSize: "20px 20px" },
};

export function PathSurface({
  path,
  layout,
  gridCellSizeCm,
  className,
}: {
  path: GardenPath;
  layout: BedLayout;
  gridCellSizeCm?: number | null;
  className?: string;
}) {
  return (
    <div
      className={cn("relative h-full min-h-0 w-full overflow-hidden rounded-[8px] border-2 border-line", className)}
      style={{ ...(surfaceStyles[path.surface] ?? surfaceStyles.erde), containerType: "size", containerName: "path-surface" }}
    >
      <span className="absolute inset-x-1 top-1 z-10 truncate rounded bg-paper/85 px-1 text-center text-[10px] font-medium leading-4 text-ink" title={path.name}>
        {path.name}
      </span>
      <span className="path-surface-meta absolute inset-x-1 bottom-1 z-10 truncate rounded bg-paper/85 px-1 text-center text-[9px] leading-4 text-muted">
        {surfaceLabels[path.surface] ?? path.surface} · {formatGridLength(layout.layoutWidth, gridCellSizeCm)} breit
      </span>
    </div>
  );
}
