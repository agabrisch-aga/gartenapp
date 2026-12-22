import { and, eq, ilike } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { beds, harvestEntries, journalEntries, plants, reminders } from "@/db/schema";
import { today } from "@/lib/dates";
import { getDb } from "@/lib/db";
import { requireGarden } from "@/lib/garden-access";
import { errorResponse } from "@/lib/http";
import { dictationResultSchema, normalizeDate } from "@/lib/dictation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const auth = await requireGarden(request);
    const parsed = dictationResultSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
      return NextResponse.json({ error: "Ungültige Garten-Aktion." }, { status: 400 });
    }

    const db = getDb();
    const data = parsed.data;
    const gardenId = auth.garden.id;

    if (data.task === "plant") {
      const matchingBeds = await db
        .select()
        .from(beds)
        .where(and(eq(beds.gardenId, gardenId), ilike(beds.name, data.bedName)))
        .limit(2);
      if (matchingBeds.length !== 1) {
        return NextResponse.json(
          { error: "Das Beet wurde nicht eindeutig gefunden. Bitte zuerst ein Beet anlegen." },
          { status: 400 },
        );
      }

      const plantedDate = data.plantedDate ? normalizeDate(data.plantedDate) : today();
      if (!plantedDate) {
        return NextResponse.json({ error: "Datum konnte nicht gelesen werden." }, { status: 400 });
      }

      const [plant] = await db
        .insert(plants)
        .values({
          gardenId,
          name: data.name,
          bedId: matchingBeds[0].id,
          planted: plantedDate,
          emoji: data.emoji ?? "🌱",
        })
        .returning();
      return NextResponse.json({ entry: plant }, { status: 201 });
    }

    if (data.task === "harvest") {
      const matchingPlants = await db
        .select()
        .from(plants)
        .where(and(eq(plants.gardenId, gardenId), ilike(plants.name, data.plantName)))
        .limit(2);
      if (matchingPlants.length !== 1) {
        return NextResponse.json({ error: "Die Pflanze wurde nicht eindeutig gefunden." }, { status: 400 });
      }

      const date = data.date ? normalizeDate(data.date) : today();
      if (!date) {
        return NextResponse.json({ error: "Datum konnte nicht gelesen werden." }, { status: 400 });
      }

      const [entry] = await db
        .insert(harvestEntries)
        .values({
          gardenId,
          plantId: matchingPlants[0].id,
          date,
          quantity: data.quantity,
          notes: data.notes ?? null,
        })
        .returning();
      return NextResponse.json({ entry }, { status: 201 });
    }

    if (data.task === "journal") {
      let plantId: string | null = null;
      if (data.plantName) {
        const matchingPlants = await db
          .select()
          .from(plants)
          .where(and(eq(plants.gardenId, gardenId), ilike(plants.name, data.plantName)))
          .limit(2);
        if (matchingPlants.length !== 1) {
          return NextResponse.json({ error: "Die Pflanze wurde nicht eindeutig gefunden." }, { status: 400 });
        }
        plantId = matchingPlants[0].id;
      }

      const date = data.date ? normalizeDate(data.date) : today();
      if (!date) {
        return NextResponse.json({ error: "Datum konnte nicht gelesen werden." }, { status: 400 });
      }

      const [entry] = await db
        .insert(journalEntries)
        .values({
          gardenId,
          plantId,
          date,
          title: data.title,
          content: data.content ?? data.title,
          mood: data.mood ?? null,
        })
        .returning();
      return NextResponse.json({ entry }, { status: 201 });
    }

    const date = data.date ? normalizeDate(data.date) : today();
    if (!date) {
      return NextResponse.json({ error: "Datum konnte nicht gelesen werden." }, { status: 400 });
    }

    const [entry] = await db
      .insert(reminders)
      .values({
        gardenId,
        title: data.title,
        date,
        type: data.type ?? "pflege",
        priority: data.priority ?? "normal",
        done: false,
      })
      .returning();
    return NextResponse.json({ entry }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
