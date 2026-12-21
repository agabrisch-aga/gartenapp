import { desc, eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { harvestEntries } from "@/db/schema";
import { getDb } from "@/lib/db";
import { errorResponse } from "@/lib/http";
import { harvestInputSchema, harvestUpdateSchema, idRequestSchema } from "@/lib/validations";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const result = await getDb().query.harvestEntries.findMany({
      with: { plant: true },
      orderBy: [desc(harvestEntries.date), desc(harvestEntries.createdAt)],
    });
    return NextResponse.json(result);
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const data = harvestInputSchema.parse(await request.json());
    const [entry] = await getDb().insert(harvestEntries).values(data).returning();
    return NextResponse.json(entry, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PUT(request: NextRequest) {
  try {
    const { id, ...data } = harvestUpdateSchema.parse(await request.json());
    const [entry] = await getDb()
      .update(harvestEntries)
      .set(data)
      .where(eq(harvestEntries.id, id))
      .returning();

    if (!entry) {
      return NextResponse.json({ error: "Ernte-Eintrag nicht gefunden." }, { status: 404 });
    }

    return NextResponse.json(entry);
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { id } = idRequestSchema.parse(await request.json());
    const [deleted] = await getDb()
      .delete(harvestEntries)
      .where(eq(harvestEntries.id, id))
      .returning({ id: harvestEntries.id });

    if (!deleted) {
      return NextResponse.json({ error: "Ernte-Eintrag nicht gefunden." }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    return errorResponse(error);
  }
}
