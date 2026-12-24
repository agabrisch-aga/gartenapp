import type { BedLayout } from "./bed-layout";

type BedPlant = {
  id: string;
  updatedAt: string;
};

export function getBedPlantVisibility<T extends BedPlant>(plants: readonly T[], layout?: BedLayout) {
  const capacity = layout ? Math.max(1, layout.layoutWidth * layout.layoutHeight - 1) : 7;
  const orderedPlants = [...plants].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const visiblePlants = orderedPlants.slice(0, Math.min(8, capacity));
  return {
    visiblePlants,
    hiddenPlants: plants.length - visiblePlants.length,
  };
}
