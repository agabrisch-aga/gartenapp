import { getLayoutFootprint, type BedLayout } from "./bed-layout";

export type GardenContainerElement = {
  elementType: "bed" | "path" | "object";
  id: string;
  objectType?: string | null;
  containerBedId?: string | null;
  containerObjectId?: string | null;
};

export function isDirectContainerRelationship(
  child: GardenContainerElement,
  parent: GardenContainerElement,
) {
  if (child.objectType !== "plant_sack") {
    return false;
  }
  if (child.containerBedId && parent.elementType === "bed") {
    return child.containerBedId === parent.id;
  }
  return Boolean(
    child.containerObjectId
    && parent.elementType === "object"
    && parent.objectType === "greenhouse"
    && child.containerObjectId === parent.id,
  );
}

export function isLayoutInside(child: BedLayout, parent: BedLayout) {
  const childFootprint = getLayoutFootprint(child);
  const parentFootprint = getLayoutFootprint(parent);
  return childFootprint.layoutX >= parentFootprint.layoutX
    && childFootprint.layoutY >= parentFootprint.layoutY
    && childFootprint.layoutX + childFootprint.layoutWidth <= parentFootprint.layoutX + parentFootprint.layoutWidth
    && childFootprint.layoutY + childFootprint.layoutHeight <= parentFootprint.layoutY + parentFootprint.layoutHeight;
}
