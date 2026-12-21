import { desc, eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { plants } from "@/db/schema";
import { getDb } from "@/lib/db";
import { errorResponse } from "@/lib/http";
import { idRequestSchema, plantInputSchema, plantUpdateSchema } from "@/lib/validations";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const result = await getDb().query.plants.findMany({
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
    const data = plantInputSchema.parse(await request.json());
    const [plant] = await getDb().insert(plants).values(data).returning();
    return NextResponse.json(plant, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PUT(request: NextRequest) {
  try {
    const { id, ...data } = plantUpdateSchema.parse(await request.json());
    const [plant] = await getDb()
      .update(plants)
      .set({ ...data, updatedAt: new Date().toISOString() })
      .where(eq(plants.id, id))
      .returning();

    if (!plant) {
      return NextResponse.json({ error: "Pflanze nicht gefunden." }, { status: 404 });
    }

    return NextResponse.json(plant);
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { id } = idRequestSchema.parse(await request.json());
    const [deleted] = await getDb()
      .delete(plants)
      .where(eq(plants.id, id))
      .returning({ id: plants.id });

    if (!deleted) {
      return NextResponse.json({ error: "Pflanze nicht gefunden." }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    return errorResponse(error);
  }
}
