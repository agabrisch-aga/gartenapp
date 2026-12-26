import { eq, sql } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { beds, gardenPaths, plants } from "@/db/schema";
import { getLayoutEntries, rectanglesOverlap } from "@/lib/bed-layout";
import { getDb } from "@/lib/db";
import { today } from "@/lib/dates";
import { requireGarden } from "@/lib/garden-access";
import {
  findPhotoPlanCollisions,
  getPhotoPlanGridError,
  photoElementToLayout,
  photoPlanImportSchema,
  type PhotoPlan,
} from "@/lib/garden-photo";
import { errorResponse } from "@/lib/http";
import { suggestPlantEmoji } from "@/lib/plant-emoji";
import { findPlantLibraryEntry } from "@/lib/plant-library";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type GardenDb = Pick<ReturnType<typeof getDb>, "query" | "select" | "insert">;

class PhotoImportError extends Error {}

function normalizeName(value: string) {
  return value.trim().toLocaleLowerCase("de");
}

async function importSelectedPlan(
  db: GardenDb,
  gardenId: string,
  gridRows: number,
  gridColumns: number,
  plan: PhotoPlan,
  selected: Set<string>,
) {
  const bedRows = await db.query.beds.findMany({
    where: eq(beds.gardenId, gardenId),
    with: { plants: true },
  });
  const pathRows = await db.select().from(gardenPaths).where(eq(gardenPaths.gardenId, gardenId));
  const occupied = getLayoutEntries([
    ...bedRows.map((bed) => ({ ...bed, defaultLayoutWidth: 4, defaultLayoutHeight: 2 })),
    ...pathRows.map((path) => ({ ...path, defaultLayoutWidth: 2, defaultLayoutHeight: 1 })),
  ], gridRows, gridColumns).map((entry) => entry.layout);
  const bedIds = new Map<string, string>();
  const bedIdsByName = new Map(bedRows.map((bed) => [normalizeName(bed.name), bed.id]));
  const ambiguousBedNames = new Set(bedRows
    .map((bed) => normalizeName(bed.name))
    .filter((name, index, names) => names.indexOf(name) !== index));
  const pathNames = new Set(pathRows.map((path) => normalizeName(path.name)));
  const ambiguousPathNames = new Set(pathRows
    .map((path) => normalizeName(path.name))
    .filter((name, index, names) => names.indexOf(name) !== index));
  const plantNamesByBed = new Map(bedRows.map((bed) => [
    bed.id,
    new Set(bed.plants.map((plant) => normalizeName(plant.name))),
  ]));
  const counts = {
    beds: 0,
    paths: 0,
    plants: 0,
    reusedBeds: 0,
    reusedPaths: 0,
    skippedDuplicates: 0,
  };

  for (const element of plan.elements.filter((item) => selected.has(item.id))) {
    const candidate = photoElementToLayout(element);
    if (element.elementType === "bed") {
      const normalizedName = normalizeName(element.name);
      if (ambiguousBedNames.has(normalizedName)) {
        throw new PhotoImportError(`Der Beetname „${element.name}“ ist nicht eindeutig.`);
      }
      const existingId = bedIdsByName.get(normalizedName);
      if (existingId) {
        bedIds.set(element.id, existingId);
        counts.reusedBeds += 1;
        continue;
      }
      if (occupied.some((layout) => rectanglesOverlap(layout, candidate))) {
        throw new PhotoImportError(`Das Beet „${element.name}“ überlappt ein vorhandenes Element.`);
      }
      const [created] = await db.insert(beds).values({
        gardenId,
        name: element.name,
        color: element.color,
        ...candidate,
      }).returning({ id: beds.id });
      if (!created) {
        throw new Error("Beet konnte nicht angelegt werden.");
      }
      bedIds.set(element.id, created.id);
      bedIdsByName.set(normalizedName, created.id);
      occupied.push(candidate);
      counts.beds += 1;
      continue;
    }

    const normalizedName = normalizeName(element.name);
    if (ambiguousPathNames.has(normalizedName)) {
      throw new PhotoImportError(`Der Wegname „${element.name}“ ist nicht eindeutig.`);
    }
    if (pathNames.has(normalizedName)) {
      counts.reusedPaths += 1;
      continue;
    }
    if (occupied.some((layout) => rectanglesOverlap(layout, candidate))) {
      throw new PhotoImportError(`Der Weg „${element.name}“ überlappt ein vorhandenes Element.`);
    }
    await db.insert(gardenPaths).values({
      gardenId,
      name: element.name,
      surface: element.surface,
      ...candidate,
    });
    pathNames.add(normalizedName);
    occupied.push(candidate);
    counts.paths += 1;
  }

  for (const element of plan.elements.filter((item) => selected.has(item.id) && item.elementType === "bed")) {
    const bedId = bedIds.get(element.id);
    if (!bedId) {
      continue;
    }
    const existingNames = plantNamesByBed.get(bedId) ?? new Set<string>();
    plantNamesByBed.set(bedId, existingNames);
    for (const plant of element.plants) {
      const normalized = normalizeName(plant.name);
      if (existingNames.has(normalized)) {
        counts.skippedDuplicates += 1;
        continue;
      }
      const libraryPlant = findPlantLibraryEntry(plant.name);
      await db.insert(plants).values({
        gardenId,
        name: plant.name,
        emoji: plant.emoji === "🌱" ? libraryPlant?.emoji ?? suggestPlantEmoji(plant.name) : plant.emoji,
        bedId,
        planted: today(),
        waterNeeds: libraryPlant?.waterNeeds ?? "mittel",
        status: "gepflanzt",
        sunNeed: libraryPlant?.sunNeed ?? null,
        height: null,
        spacing: libraryPlant?.spacing ?? null,
        companion: libraryPlant?.companion ?? null,
      });
      existingNames.add(normalized);
      counts.plants += 1;
    }
  }

  return counts;
}

export async function POST(request: NextRequest) {
  try {
    const auth = await requireGarden(request);
    const parsed = photoPlanImportSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
      return NextResponse.json({ error: "Ungültige Foto-Plan-Auswahl." }, { status: 400 });
    }
    const selected = new Set(parsed.data.selected);
    const rowsError = getPhotoPlanGridError(parsed.data.plan, auth.garden.gridRows, auth.garden.gridColumns, selected);
    if (rowsError) {
      return NextResponse.json({ error: rowsError }, { status: 400 });
    }
    if (findPhotoPlanCollisions(parsed.data.plan, selected).length > 0) {
      return NextResponse.json({ error: "Die ausgewählten Elemente überlappen sich." }, { status: 409 });
    }

    const result = await getDb().transaction(async (tx) => {
      await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${auth.garden.id}))`);
      return importSelectedPlan(tx, auth.garden.id, auth.garden.gridRows, auth.garden.gridColumns, parsed.data.plan, selected);
    });
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    if (error instanceof PhotoImportError) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    return errorResponse(error);
  }
}
