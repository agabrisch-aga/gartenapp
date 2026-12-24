import { eq } from "drizzle-orm";
import { beds, gardenPaths } from "@/db/schema";
import {
  BED_DEFAULT_HEIGHT,
  BED_DEFAULT_WIDTH,
  BED_GRID_COLUMNS,
  BED_GRID_MAX_ROWS,
  getLayoutEntries,
  rectanglesOverlap,
  type BedLayout,
} from "@/lib/bed-layout";
import { getDb } from "@/lib/db";

export type GardenElementType = "bed" | "path";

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
    ...pathRows.map((path) => ({
      ...path,
      elementType: "path" as const,
      defaultLayoutWidth: 2,
      defaultLayoutHeight: 1,
    })),
  ];
}

export async function hasGardenLayoutConflict(
  gardenId: string,
  candidate: BedLayout,
  exclude?: { elementType: GardenElementType; id: string },
  gridRows = BED_GRID_MAX_ROWS,
  gridColumns = BED_GRID_COLUMNS,
) {
  const items = (await getGardenLayoutItems(gardenId)).filter((item) => (
    item.id !== exclude?.id || item.elementType !== exclude.elementType
  ));
  return getLayoutEntries(items, gridRows, gridColumns).some((entry) => rectanglesOverlap(entry.layout, candidate));
}
