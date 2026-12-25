import { and, desc, eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { plants } from "@/db/schema";
import { getDb } from "@/lib/db";
import { assertGardenBed, assertGardenSeed, requireGarden } from "@/lib/garden-access";
import { errorResponse } from "@/lib/http";
import {
  idRequestSchema,
  plantDateSchema,
  plantInputSchema,
  plantLocationSchema,
  plantUpdateSchema,
} from "@/lib/validations";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const auth = await requireGarden();
    const result = await getDb().query.plants.findMany({
      where: eq(plants.gardenId, auth.garden.id),
      with: { bed: true },
      orderBy: [desc(plants.createdAt)],
    });
    return NextResponse.json(result);
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await requireGarden(request);
    const data = plantInputSchema.parse(await request.json());
    if (data.locationType === "beet" && data.bedId) {
      await assertGardenBed(auth.garden.id, data.bedId);
    }
    await assertGardenSeed(auth.garden.id, data.seedId ?? null);
    const [plant] = await getDb().insert(plants).values({ ...data, gardenId: auth.garden.id }).returning();
    return NextResponse.json(plant, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PUT(request: NextRequest) {
  try {
    const auth = await requireGarden(request);
    const { id, ...data } = plantUpdateSchema.parse(await request.json());
    const db = getDb();
    const [existing] = await db
      .select()
      .from(plants)
      .where(and(eq(plants.id, id), eq(plants.gardenId, auth.garden.id)))
      .limit(1);
    if (!existing) {
      return NextResponse.json({ error: "Pflanze nicht gefunden." }, { status: 404 });
    }

    const merged = { ...existing, ...data };
    plantLocationSchema.parse(merged);
    plantDateSchema.parse(merged);
    if (merged.locationType === "beet" && merged.bedId) {
      await assertGardenBed(auth.garden.id, merged.bedId);
    }
    if (data.seedId !== undefined) {
      await assertGardenSeed(auth.garden.id, data.seedId);
    }
    const [plant] = await db
      .update(plants)
      .set({ ...data, updatedAt: new Date().toISOString() })
      .where(and(eq(plants.id, id), eq(plants.gardenId, auth.garden.id)))
      .returning();

    return NextResponse.json(plant);
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const auth = await requireGarden(request);
    const { id } = idRequestSchema.parse(await request.json());
    const [deleted] = await getDb()
      .delete(plants)
      .where(and(eq(plants.id, id), eq(plants.gardenId, auth.garden.id)))
      .returning({ id: plants.id });

    if (!deleted) {
      return NextResponse.json({ error: "Pflanze nicht gefunden." }, { status: 404 });
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    return errorResponse(error);
  }
}
