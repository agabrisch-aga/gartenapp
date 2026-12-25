import type { CSSProperties } from "react";
import { getBedRotation, type BedLayout } from "@/lib/bed-layout";
import { getGardenObjectIcon, getGardenObjectLabel } from "@/lib/garden-objects";
import { cn } from "@/lib/utils";
import type { GardenPath } from "@/types";

export function GardenObjectSurface({
  object,
  layout,
  className,
}: {
  object: GardenPath;
  layout: BedLayout;
  className?: string;
}) {
  const rotation = getBedRotation(layout);
  const quarterTurn = rotation % 180 !== 0;
  const style = {
    borderColor: `${object.color}99`,
    backgroundColor: `${object.color}18`,
    width: quarterTurn ? "100cqh" : "100%",
    height: quarterTurn ? "100cqw" : "100%",
    transform: `rotate(${rotation}deg)`,
  } as CSSProperties;

  return (
    <div className={cn("relative h-full min-h-0 w-full overflow-hidden rounded-[8px]", className)} style={{ containerType: "size", containerName: "garden-object-surface" }}>
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="relative shrink-0 overflow-hidden rounded-[8px] border-2" style={style}>
          <span className="absolute inset-0 flex items-center justify-center text-xl leading-none" aria-hidden="true">
            {getGardenObjectIcon(object.objectType)}
          </span>
          {object.volumeLiters !== null && (
            <span className="absolute inset-x-1 top-1 z-10 truncate rounded bg-paper/85 px-1 text-center text-[9px] font-medium leading-4 text-forest">
              {object.volumeLiters.toLocaleString("de-DE")} l
            </span>
          )}
          <span className="absolute inset-x-1 bottom-1 z-10 truncate rounded bg-paper/85 px-1 text-center text-[10px] font-medium leading-4 text-ink" title={`${getGardenObjectLabel(object.objectType)}: ${object.name}`}>
            {object.name}
          </span>
        </div>
      </div>
    </div>
  );
}
