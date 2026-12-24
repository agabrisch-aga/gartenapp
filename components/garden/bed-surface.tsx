import type { CSSProperties } from "react";
import { getBedRotation, type BedLayout } from "@/lib/bed-layout";
import { getPlantEmoji } from "@/lib/plant-emoji";
import { cn } from "@/lib/utils";
import type { BedWithPlants } from "@/types";

const plantPositions = [
  { left: "20%", top: "24%" },
  { left: "50%", top: "20%" },
  { left: "80%", top: "26%" },
  { left: "32%", top: "50%" },
  { left: "68%", top: "52%" },
  { left: "50%", top: "40%" },
  { left: "18%", top: "60%" },
  { left: "82%", top: "60%" },
];

export function BedSurface({
  bed,
  layout,
  className,
  showName = true,
}: {
  bed: Pick<BedWithPlants, "id" | "name" | "color" | "plants">;
  layout?: BedLayout;
  className?: string;
  showName?: boolean;
}) {
  const capacity = layout
    ? Math.max(1, layout.layoutWidth * layout.layoutHeight - 1)
    : 7;
  const visiblePlants = bed.plants.slice(0, Math.min(8, capacity));
  const hiddenPlants = bed.plants.length - visiblePlants.length;
  const offset = Array.from(bed.id).reduce((total, character) => total + character.charCodeAt(0), 0) % plantPositions.length;
  const rotation = layout ? getBedRotation(layout) : 0;
  const quarterTurn = rotation % 180 !== 0;
  const style = {
    borderColor: `${bed.color}99`,
    backgroundColor: `${bed.color}16`,
    width: quarterTurn ? "100cqh" : "100%",
    height: quarterTurn ? "100cqw" : "100%",
    transform: `rotate(${rotation}deg)`,
  } as CSSProperties;

  return (
    <div className={cn("relative h-full min-h-0 w-full overflow-hidden rounded-[8px]", className)} style={{ containerType: "size", containerName: "bed-surface" }}>
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="relative shrink-0 overflow-hidden rounded-[8px] border-2" style={style}>
          <div
            className="absolute inset-x-[8%] bottom-[26%] top-[14%] opacity-50"
            style={{ backgroundImage: "repeating-linear-gradient(to bottom, transparent 0, transparent 12px, rgba(132, 51, 29, 0.22) 12px, rgba(132, 51, 29, 0.22) 13px)" }}
            aria-hidden="true"
          />
          {visiblePlants.map((plant, index) => {
            const position = plantPositions[(index + offset) % plantPositions.length];
            return (
              <span
                key={plant.id}
                className="absolute z-10 -translate-x-1/2 -translate-y-1/2 text-lg leading-none drop-shadow-sm sm:text-2xl"
                style={position}
                title={plant.name}
                aria-hidden="true"
              >
                {getPlantEmoji(plant)}
              </span>
            );
          })}
          {hiddenPlants > 0 && (
            <span className="absolute bottom-6 right-1 z-10 rounded-full bg-paper/90 px-1.5 py-0.5 text-[9px] font-semibold text-forest">
              +{hiddenPlants}
            </span>
          )}
          {showName && (
            <span className="bed-surface-name absolute inset-x-1 bottom-1 z-10 truncate rounded bg-paper/85 px-1 text-center text-[10px] font-medium leading-4 text-ink" title={bed.name}>
              {bed.name}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
