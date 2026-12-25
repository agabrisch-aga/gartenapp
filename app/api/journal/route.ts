import { and, desc, eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { journalEntries } from "@/db/schema";
import { getDb } from "@/lib/db";
import { assertGardenPlant, assertGardenSeed, requireGarden } from "@/lib/garden-access";
import { errorResponse } from "@/lib/http";
import { idRequestSchema, journalInputSchema, journalUpdateSchema } from "@/lib/validations";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const auth = await requireGarden();
    const result = await getDb().query.journalEntries.findMany({
      where: eq(journalEntries.gardenId, auth.garden.id),
      with: { plant: true, seed: true },
      orderBy: [desc(journalEntries.date), desc(journalEntries.createdAt)],
    });
    return NextResponse.json(result);
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await requireGarden(request);
    const data = journalInputSchema.parse(await request.json());
    await assertGardenPlant(auth.garden.id, data.plantId ?? null);
    await assertGardenSeed(auth.garden.id, data.seedId ?? null);
    const [entry] = await getDb().insert(journalEntries).values({ ...data, gardenId: auth.garden.id }).returning();
    return NextResponse.json(entry, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PUT(request: NextRequest) {
  try {
    const auth = await requireGarden(request);
    const { id, ...data } = journalUpdateSchema.parse(await request.json());
    if (data.plantId !== undefined) {
      await assertGardenPlant(auth.garden.id, data.plantId);
    }
    if (data.seedId !== undefined) {
      await assertGardenSeed(auth.garden.id, data.seedId);
    }
    const [entry] = await getDb()
      .update(journalEntries)
      .set(data)
      .where(and(eq(journalEntries.id, id), eq(journalEntries.gardenId, auth.garden.id)))
      .returning();

    if (!entry) {
      return NextResponse.json({ error: "Tagebucheintrag nicht gefunden." }, { status: 404 });
    }
    return NextResponse.json(entry);
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const auth = await requireGarden(request);
    const { id } = idRequestSchema.parse(await request.json());
    const [deleted] = await getDb()
      .delete(journalEntries)
      .where(and(eq(journalEntries.id, id), eq(journalEntries.gardenId, auth.garden.id)))
      .returning({ id: journalEntries.id });

    if (!deleted) {
      return NextResponse.json({ error: "Tagebucheintrag nicht gefunden." }, { status: 404 });
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    return errorResponse(error);
  }
}
