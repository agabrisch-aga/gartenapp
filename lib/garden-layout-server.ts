import { and, eq } from "drizzle-orm";
import { beds, gardenPaths } from "@/db/schema";
import {
  BED_DEFAULT_HEIGHT,
  BED_DEFAULT_WIDTH,
  BED_GRID_COLUMNS,
  BED_GRID_MAX_ROWS,
  getLayoutEntries,
  layoutsEqual,
  readBedLayout,
  rectanglesOverlap,
  type BedLayout,
  type BedLayoutValues,
} from "@/lib/bed-layout";
import { getDb } from "@/lib/db";
import { AuthError } from "@/lib/auth-error";
import { isDirectContainerRelationship, isLayoutInside, type GardenContainerElement } from "@/lib/garden-containers";
import { getGardenElementDefaultLayout, isGardenObjectType } from "@/lib/garden-objects";
import { mergeGardenLayoutItemValues, resolveGardenLayoutAssignments } from "@/lib/garden-plan-editor";

export type GardenElementType = "bed" | "path" | "object";

type GardenLayoutDb = Pick<ReturnType<typeof getDb>, "select">;

export async function getGardenLayoutItems(gardenId: string, db: GardenLayoutDb = getDb()) {
  const [bedRows, pathRows] = await Promise.all([
    db.select().from(beds).where(eq(beds.gardenId, gardenId)),
    db.select().from(gardenPaths).where(eq(gardenPaths.gardenId, gardenId)),
  ]);

  return [
    ...bedRows.map((bed) => ({
      ...bed,
      elementType: "bed" as const,
      defaultLayoutWidth: BED_DEFAULT_WIDTH,
      defaultLayoutHeight: BED_DEFAULT_HEIGHT,
    })),
    ...pathRows.map((path) => {
      const defaults = getGardenElementDefaultLayout(path.objectType);
      const base = {
        ...path,
        defaultLayoutWidth: defaults.width,
        defaultLayoutHeight: defaults.height,
      };
      return isGardenObjectType(path.objectType)
        ? { ...base, elementType: "object" as const }
        : { ...base, elementType: "path" as const };
    }),
  ];
}

export async function assertGardenObjectContainer(
  gardenId: string,
  candidate: GardenContainerElement & BedLayoutValues,
  excludeId?: string,
  db: GardenLayoutDb = getDb(),
) {
  if (candidate.objectType !== "plant_sack" || (!candidate.containerBedId && !candidate.containerObjectId)) {
    return;
  }
  const items = await getGardenLayoutItems(gardenId, db);
  const entries = getLayoutEntries(items);
  const containerId = candidate.containerBedId ?? candidate.containerObjectId;
  const containerType = candidate.containerBedId ? "bed" : "object";
  const parent = entries.find((entry) => entry.bed.id === containerId && entry.bed.elementType === containerType);
  const parentObjectType = parent && "objectType" in parent.bed ? parent.bed.objectType : null;
  if (!parent || parent.bed.id === excludeId || (containerType === "object" && parentObjectType !== "greenhouse")) {
    throw new AuthError(400, "Der ausgewählte Behälter wurde nicht gefunden.");
  }
  const candidateLayout = readBedLayout(candidate);
  if (!candidateLayout) {
    throw new AuthError(400, "Für einen zugeordneten Pflanzsack werden Position und Größe benötigt.");
  }
  if (!isLayoutInside(candidateLayout, parent.layout)) {
    throw new AuthError(409, "Der Pflanzsack muss vollständig innerhalb des Beets oder Gewächshauses liegen.");
  }
}

export async function hasGardenLayoutConflict(
  gardenId: string,
  candidate: BedLayout,
  exclude?: { elementType: GardenElementType; id: string },
  gridRows = BED_GRID_MAX_ROWS,
  gridColumns = BED_GRID_COLUMNS,
  candidateElement?: GardenContainerElement,
) {
  const items = (await getGardenLayoutItems(gardenId)).filter((item) => (
    item.id !== exclude?.id || item.elementType !== exclude.elementType
  ));
  return getLayoutEntries(items, gridRows, gridColumns).some((entry) => {
    if (!rectanglesOverlap(entry.layout, candidate)) {
      return false;
    }
    if (candidateElement && isDirectContainerRelationship(candidateElement, entry.bed)) {
      return !isLayoutInside(candidate, entry.layout);
    }
    if (candidateElement && isDirectContainerRelationship(entry.bed, candidateElement)) {
      return !isLayoutInside(entry.layout, candidate);
    }
    return true;
  });
}

type GardenLayoutWriteDb = Pick<ReturnType<typeof getDb>, "select" | "update">;
type GardenElementWriteValues = Partial<typeof beds.$inferInsert> & Partial<typeof gardenPaths.$inferInsert>;

export async function updateGardenElementLayout(
  gardenId: string,
  elementType: GardenElementType,
  elementId: string,
  layout: BedLayout,
  values: GardenElementWriteValues,
  gridRows = BED_GRID_MAX_ROWS,
  gridColumns = BED_GRID_COLUMNS,
  db: GardenLayoutWriteDb = getDb(),
) {
  const items = await getGardenLayoutItems(gardenId, db);
  const validationItems = mergeGardenLayoutItemValues(items, elementType, elementId, values);
  let resolved: Awaited<ReturnType<typeof getGardenLayoutItems>>;
  try {
    resolved = resolveGardenLayoutAssignments(validationItems, [{ elementType, id: elementId, layout }], gridRows, gridColumns);
  } catch (error) {
    throw new AuthError(409, error instanceof Error ? error.message : "Die Anordnung ist nicht gültig.");
  }
  const timestamp = new Date().toISOString();
  let target: typeof beds.$inferSelect | typeof gardenPaths.$inferSelect | null = null;
  for (const item of resolved) {
    const original = items.find((candidate) => candidate.id === item.id && candidate.elementType === item.elementType);
    const before = readBedLayout(original);
    const after = readBedLayout(item);
    const isTarget = item.id === elementId && item.elementType === elementType;
    if (!original || !after || (!isTarget && before && layoutsEqual(before, after))) {
      continue;
    }
    if (item.elementType === "bed") {
      const updated = await db.update(beds).set({
        ...(isTarget ? values : {}),
        ...after,
        updatedAt: timestamp,
      }).where(and(eq(beds.id, item.id), eq(beds.gardenId, gardenId))).returning();
      if (!updated[0]) {
        throw new AuthError(404, "Beet nicht gefunden.");
      }
      if (isTarget) {
        target = updated[0];
      }
    } else {
      const updated = await db.update(gardenPaths).set({
        ...(isTarget ? values : {}),
        ...after,
        updatedAt: timestamp,
      }).where(and(eq(gardenPaths.id, item.id), eq(gardenPaths.gardenId, gardenId))).returning();
      if (!updated[0]) {
        throw new AuthError(404, "Element nicht gefunden.");
      }
      if (isTarget) {
        target = updated[0];
      }
    }
  }
  if (!target) {
    throw new AuthError(404, "Element nicht gefunden.");
  }
  return target;
}
