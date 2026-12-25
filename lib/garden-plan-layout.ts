import {
  BED_DEFAULT_HEIGHT,
  BED_DEFAULT_WIDTH,
  getLayoutEntries,
  type BedLayout,
  type BedLayoutEntry,
  type BedLayoutSource,
} from "./bed-layout";
import { formatCentimeters } from "./garden-grid";
import { getGardenElementDefaultLayout, isGardenObjectType } from "./garden-objects";
import type { BedWithPlants, GardenPath } from "@/types";

export type GardenPlanElement = BedLayoutSource & ({
  elementType: "bed";
  source: BedWithPlants;
} | {
  elementType: "path";
  source: GardenPath;
} | {
  elementType: "object";
  source: GardenPath;
});

export type GardenPlanEntry = BedLayoutEntry<GardenPlanElement>;

export type LayoutFormValue = {
  layoutX: string;
  layoutY: string;
  layoutWidth: string;
  layoutHeight: string;
};

export function getGardenPlanEntries(
  beds: readonly BedWithPlants[],
  paths: readonly GardenPath[],
  maximumRows?: number,
  maximumColumns?: number,
): GardenPlanEntry[] {
  const items: GardenPlanElement[] = [
    ...beds.map((bed) => ({
      ...bed,
      elementType: "bed" as const,
      source: bed,
      defaultLayoutWidth: BED_DEFAULT_WIDTH,
      defaultLayoutHeight: BED_DEFAULT_HEIGHT,
    })),
    ...paths.map((path): GardenPlanElement => {
      const defaults = getGardenElementDefaultLayout(path.objectType);
      const base = {
        ...path,
        source: path,
        defaultLayoutWidth: defaults.width,
        defaultLayoutHeight: defaults.height,
      };
      return isGardenObjectType(path.objectType)
        ? { ...base, elementType: "object" }
        : { ...base, elementType: "path" };
    }),
  ];
  return getLayoutEntries(items, maximumRows, maximumColumns);
}

export function getGardenPlanLists(
  beds: readonly BedWithPlants[],
  paths: readonly GardenPath[],
  maximumRows?: number,
  maximumColumns?: number,
) {
  const entries = getGardenPlanEntries(beds, paths, maximumRows, maximumColumns);
  return {
    entries,
    beds: entries.flatMap((entry) => entry.bed.elementType === "bed" ? [entry.bed.source] : []),
    paths: entries.flatMap((entry) => entry.bed.elementType === "path" ? [entry.bed.source] : []),
    objects: entries.flatMap((entry) => entry.bed.elementType === "object" ? [entry.bed.source] : []),
    elements: entries.flatMap((entry) => entry.bed.elementType === "bed" ? [] : [entry.bed.source]),
  };
}

export function layoutToFormValue(layout: BedLayout): LayoutFormValue {
  return {
    layoutX: String(layout.layoutX),
    layoutY: String(layout.layoutY),
    layoutWidth: String(layout.layoutWidth),
    layoutHeight: String(layout.layoutHeight),
  };
}

export function layoutFormValueToLayout(form: LayoutFormValue): BedLayout {
  return {
    layoutX: Number(form.layoutX),
    layoutY: Number(form.layoutY),
    layoutWidth: Number(form.layoutWidth),
    layoutHeight: Number(form.layoutHeight),
  };
}

export function formatGridLength(fields: number, gridCellSizeCm?: number | null) {
  if (gridCellSizeCm) {
    return formatCentimeters(fields * gridCellSizeCm);
  }
  return `${fields} ${fields === 1 ? "Feld" : "Felder"}`;
}
