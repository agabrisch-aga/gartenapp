import { and, eq, sql } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { beds, gardenPaths, plants } from "@/db/schema";
import { AuthError } from "@/lib/auth-error";
import { getLayoutFootprint, getLayoutEntries, rectanglesOverlap, type BedLayout } from "@/lib/bed-layout";
import { getDb } from "@/lib/db";
import { requireGarden } from "@/lib/garden-access";
import { isDirectContainerRelationship, isLayoutInside } from "@/lib/garden-containers";
import { getGardenLayoutItems } from "@/lib/garden-layout-server";
import { findNearestAvailableLayout, getDuplicateName } from "@/lib/garden-plan-editor";
import { errorResponse } from "@/lib/http";
import { idSchema } from "@/lib/validations";

export const dynamic = "force-dynamic";

const duplicateRequestSchema = z.object({
  elementType: z.enum(["bed", "path", "object"]),
  id: idSchema,
});

function getEntriesOrConflict(items: Awaited<ReturnType<typeof getGardenLayoutItems>>, gridRows: number, gridColumns: number) {
  try {
    return getLayoutEntries(items, gridRows, gridColumns);
  } catch (error) {
    throw new AuthError(409, error instanceof Error ? error.message : "Das Duplikat konnte nicht platziert werden.");
  }
}

function findContainerDuplicateLayout(
  entries: Awaited<ReturnType<typeof getEntriesOrConflict>>,
  sourceId: string,
  sourceLayout: BedLayout,
  parentLayout: BedLayout,
  parentId: string,
  gridRows: number,
  gridColumns: number,
) {
  const parent = getLayoutFootprint(parentLayout);
  const occupied = entries.filter((entry) => entry.bed.id !== sourceId && entry.bed.id !== parentId).map((entry) => entry.layout);
  for (let y = parent.layoutY; y < parent.layoutY + parent.layoutHeight; y += 1) {
    for (let x = parent.layoutX; x < parent.layoutX + parent.layoutWidth; x += 1) {
      const candidate = { ...sourceLayout, layoutX: x, layoutY: y };
      if (x < 0 || y < 0 || x >= gridColumns || y >= gridRows || !isLayoutInside(candidate, parentLayout)) {
        continue;
      }
      if (!occupied.some((layout) => rectanglesOverlap(layout, candidate))) {
        return candidate;
      }
    }
  }
  throw new AuthError(409, "Im Behälter ist kein freier Platz für das Duplikat.");
}

export async function POST(request: NextRequest) {
  try {
    const auth = await requireGarden(request);
    const body = duplicateRequestSchema.parse(await request.json());
    const result = await getDb().transaction(async (tx) => {
      await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${auth.garden.id}))`);
      const items = await getGardenLayoutItems(auth.garden.id, tx);
      const entries = getEntriesOrConflict(items, auth.garden.gridRows, auth.garden.gridColumns);
      const sourceEntry = entries.find((entry) => entry.bed.id === body.id && entry.bed.elementType === body.elementType);
      if (!sourceEntry) {
        throw new AuthError(404, "Element nicht gefunden.");
      }
      const source = sourceEntry.bed;
      const occupied = entries.filter((entry) => entry.bed.id !== body.id || entry.bed.elementType !== body.elementType).map((entry) => entry.layout);
      let layout;
      let name;
      try {
        const parent = body.elementType === "object"
          ? entries.find((entry) => isDirectContainerRelationship(source, entry.bed))
          : undefined;
        layout = parent
          ? findContainerDuplicateLayout(entries, body.id, sourceEntry.layout, parent.layout, parent.bed.id, auth.garden.gridRows, auth.garden.gridColumns)
          : findNearestAvailableLayout(occupied, sourceEntry.layout, auth.garden.gridRows, auth.garden.gridColumns);
        name = getDuplicateName(source.name, items.filter((item) => item.elementType === body.elementType).map((item) => item.name));
      } catch (error) {
        throw new AuthError(409, error instanceof Error ? error.message : "Das Duplikat konnte nicht platziert werden.");
      }

      if (body.elementType === "path") {
        if (source.elementType !== "path") {
          throw new AuthError(404, "Weg nicht gefunden.");
        }
        const [created] = await tx.insert(gardenPaths).values({
          gardenId: auth.garden.id,
          name,
          surface: source.surface,
          objectType: "path",
          volumeLiters: null,
          containerBedId: null,
          containerObjectId: null,
          color: "#D7CDBB",
          rotation: 0,
          ...layout,
        }).returning();
        return { elementType: "path" as const, element: created };
      }

      if (body.elementType === "object") {
        if (source.elementType !== "object") {
          throw new AuthError(404, "Objekt nicht gefunden.");
        }
        const [created] = await tx.insert(gardenPaths).values({
          gardenId: auth.garden.id,
          name,
          surface: "erde",
          objectType: source.objectType,
          volumeLiters: source.volumeLiters,
          containerBedId: source.containerBedId,
          containerObjectId: source.containerObjectId,
          color: source.color,
          ...layout,
        }).returning();
        return { elementType: "object" as const, element: created };
      }

      if (source.elementType !== "bed") {
        throw new AuthError(404, "Beet nicht gefunden.");
      }
      const [created] = await tx.insert(beds).values({
        gardenId: auth.garden.id,
        name,
        color: source.color,
        sunExposure: source.sunExposure,
        soilMoisture: source.soilMoisture,
        soilType: source.soilType,
        ...layout,
      }).returning();
      const sourcePlants = await tx.select().from(plants).where(and(eq(plants.bedId, source.id), eq(plants.gardenId, auth.garden.id)));
      const copiedPlants = [];
      for (const plant of sourcePlants) {
        const [copied] = await tx.insert(plants).values({
          gardenId: auth.garden.id,
          bedId: created.id,
          locationType: "beet",
          name: plant.name,
          emoji: plant.emoji,
          planted: plant.planted,
          bedUntil: plant.bedUntil,
          harvestStart: plant.harvestStart,
          harvestEnd: plant.harvestEnd,
          waterNeeds: plant.waterNeeds,
          status: plant.status,
          sunNeed: plant.sunNeed,
          height: plant.height,
          spacing: plant.spacing,
          companion: plant.companion,
          category: plant.category,
          variety: plant.variety,
          seedId: plant.seedId,
        }).returning();
        copiedPlants.push(copied);
      }
      return { elementType: "bed" as const, element: created, plants: copiedPlants };
    });
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
