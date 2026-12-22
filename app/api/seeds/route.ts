import { and, asc, eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { seeds } from "@/db/schema";
import { getDb } from "@/lib/db";
import { requireGarden } from "@/lib/garden-access";
import { errorResponse } from "@/lib/http";
import { idRequestSchema, seedInputSchema, seedUpdateSchema } from "@/lib/validations";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const auth = await requireGarden();
    const result = await getDb()
      .select()
      .from(seeds)
      .where(eq(seeds.gardenId, auth.garden.id))
      .orderBy(asc(seeds.name));
    return NextResponse.json(result);
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await requireGarden(request);
    const data = seedInputSchema.parse(await request.json());
    const [seed] = await getDb().insert(seeds).values({ ...data, gardenId: auth.garden.id }).returning();
    return NextResponse.json(seed, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PUT(request: NextRequest) {
  try {
    const auth = await requireGarden(request);
    const { id, ...data } = seedUpdateSchema.parse(await request.json());
    const [seed] = await getDb()
      .update(seeds)
      .set(data)
      .where(and(eq(seeds.id, id), eq(seeds.gardenId, auth.garden.id)))
      .returning();

    if (!seed) {
      return NextResponse.json({ error: "Saatgut nicht gefunden." }, { status: 404 });
    }
    return NextResponse.json(seed);
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const auth = await requireGarden(request);
    const { id } = idRequestSchema.parse(await request.json());
    const [deleted] = await getDb()
      .delete(seeds)
      .where(and(eq(seeds.id, id), eq(seeds.gardenId, auth.garden.id)))
      .returning({ id: seeds.id });

    if (!deleted) {
      return NextResponse.json({ error: "Saatgut nicht gefunden." }, { status: 404 });
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    return errorResponse(error);
  }
}
