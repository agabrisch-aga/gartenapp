import { and, eq, inArray, sql } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { beds, gardenPaths, harvestEntries, journalEntries, photos, plants } from "@/db/schema";
import { AuthError } from "@/lib/auth-error";
import { readBedLayout } from "@/lib/bed-layout";
import { getDb } from "@/lib/db";
import { assertGardenSeed, requireGarden } from "@/lib/garden-access";
import { getGardenLayoutItems } from "@/lib/garden-layout-server";
import { getGardenElementDefaultLayout } from "@/lib/garden-objects";
import { resolveGardenLayoutAssignments } from "@/lib/garden-plan-editor";
import { errorResponse } from "@/lib/http";
import { gardenElementRestoreSchema } from "@/lib/validations";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const auth = await requireGarden(request);
    const body = gardenElementRestoreSchema.parse(await request.json());
    if (body.elementType === "bed") {
      for (const plant of body.plants) {
        await assertGardenSeed(auth.garden.id, plant.seedId ?? null);
      }
    }
    await getDb().transaction(async (tx) => {
      await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${auth.garden.id}))`);
      const table = body.elementType === "bed" ? beds : gardenPaths;
      const existing = await tx.select({ id: table.id }).from(table).where(eq(table.id, body.element.id));
      if (existing[0]) {
        throw new AuthError(409, "Das Element ist bereits vorhanden.");
      }
      if (body.elementType === "bed" && body.plants.length > 0) {
        const existingPlants = await tx.select({ id: plants.id }).from(plants).where(inArray(plants.id, body.plants.map((plant) => plant.id)));
        if (existingPlants[0]) {
          throw new AuthError(409, "Eine Pflanze ist bereits vorhanden.");
        }
      }

      const items = await getGardenLayoutItems(auth.garden.id, tx);
      const defaults = body.elementType === "bed"
        ? { width: 4, height: 2 }
        : getGardenElementDefaultLayout(body.elementType === "object" ? body.element.objectType : "path");
      const candidate = {
        ...body.element,
        elementType: body.elementType,
        createdAt: new Date().toISOString(),
        defaultLayoutWidth: defaults.width,
        defaultLayoutHeight: defaults.height,
      };
      const candidateLayout = readBedLayout(body.element);
      try {
        resolveGardenLayoutAssignments(
          [...items, candidate],
          candidateLayout ? [{ elementType: body.elementType, id: body.element.id, layout: candidateLayout }] : [],
          auth.garden.gridRows,
          auth.garden.gridColumns,
        );
      } catch (error) {
        throw new AuthError(409, error instanceof Error ? error.message : "Das Element konnte nicht platziert werden.");
      }

      if (body.elementType === "object") {
        await tx.insert(gardenPaths).values({ ...body.element, surface: "erde", gardenId: auth.garden.id });
        return;
      }
      if (body.elementType === "path") {
        await tx.insert(gardenPaths).values({
          ...body.element,
          objectType: "path",
          volumeLiters: null,
          containerBedId: null,
          containerObjectId: null,
          color: "#D7CDBB",
          rotation: 0,
          gardenId: auth.garden.id,
        });
        return;
      }
      await tx.insert(beds).values({ ...body.element, gardenId: auth.garden.id });
      for (const plant of body.plants) {
        if (plant.bedId !== body.element.id) {
          throw new AuthError(400, "Eine Pflanze verweist auf ein ungültiges Beet.");
        }
        await tx.insert(plants).values({ ...plant, gardenId: auth.garden.id, bedId: body.element.id });
      }
    });
    return NextResponse.json({ success: true }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const auth = await requireGarden(request);
    const body = gardenElementRestoreSchema.parse(await request.json());
    await getDb().transaction(async (tx) => {
      await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${auth.garden.id}))`);
      const table = body.elementType === "bed" ? beds : gardenPaths;
      const existing = await tx.select({ id: table.id }).from(table).where(
        and(eq(table.id, body.element.id), eq(table.gardenId, auth.garden.id)),
      );
      if (!existing[0]) {
        throw new AuthError(404, "Element nicht gefunden.");
      }
      const containerChildren = await tx.select({ id: gardenPaths.id }).from(gardenPaths).where(
        and(
          eq(gardenPaths.gardenId, auth.garden.id),
          body.elementType === "bed"
            ? eq(gardenPaths.containerBedId, body.element.id)
            : eq(gardenPaths.containerObjectId, body.element.id),
        ),
      ).limit(1);
      if (containerChildren[0]) {
        throw new AuthError(409, "Zuerst die zugeordneten Pflanzsäcke entfernen.");
      }

      if (body.elementType === "bed") {
        const existingPlants = await tx.select({ id: plants.id }).from(plants).where(
          and(eq(plants.bedId, body.element.id), eq(plants.gardenId, auth.garden.id)),
        );
        const snapshotIds = new Set(body.plants.map((plant) => plant.id));
        if (existingPlants.length !== snapshotIds.size || existingPlants.some((plant) => !snapshotIds.has(plant.id))) {
          throw new AuthError(409, "Das Beet hat zwischenzeitlich weitere Pflanzen erhalten. Der Verlaufsschritt wird nicht ausgeführt.");
        }
        if (snapshotIds.size > 0) {
          const plantIds = [...snapshotIds];
          const linkedJournal = await tx.select({ id: journalEntries.id }).from(journalEntries).where(
            and(eq(journalEntries.gardenId, auth.garden.id), inArray(journalEntries.plantId, plantIds)),
          ).limit(1);
          const linkedHarvest = await tx.select({ id: harvestEntries.id }).from(harvestEntries).where(
            and(eq(harvestEntries.gardenId, auth.garden.id), inArray(harvestEntries.plantId, plantIds)),
          ).limit(1);
          const linkedPhotos = await tx.select({ id: photos.id }).from(photos).where(
            and(eq(photos.gardenId, auth.garden.id), inArray(photos.plantId, plantIds)),
          ).limit(1);
          if (linkedJournal[0] || linkedHarvest[0] || linkedPhotos[0]) {
            throw new AuthError(409, "Für dieses Beet existieren verknüpfte Tagebuch-, Ernte- oder Fotodaten. Der Verlaufsschritt wird nicht ausgeführt.");
          }
        }
      }

      const deleted = await tx.delete(table).where(
        and(eq(table.id, body.element.id), eq(table.gardenId, auth.garden.id)),
      ).returning({ id: table.id });
      if (!deleted[0]) {
        throw new AuthError(404, "Element nicht gefunden.");
      }
    });
    return NextResponse.json({ success: true });
  } catch (error) {
    return errorResponse(error);
  }
}
