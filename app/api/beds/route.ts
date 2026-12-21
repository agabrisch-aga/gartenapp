import { asc, eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { beds } from "@/db/schema";
import { getDb } from "@/lib/db";
import { errorResponse } from "@/lib/http";
import { bedInputSchema, bedUpdateSchema, idRequestSchema } from "@/lib/validations";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const result = await getDb().query.beds.findMany({
      with: { plants: true },
      orderBy: [asc(beds.name)],
    });
    return NextResponse.json(result);
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const data = bedInputSchema.parse(await request.json());
    const [bed] = await getDb().insert(beds).values(data).returning();
    return NextResponse.json(bed, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PUT(request: NextRequest) {
  try {
    const { id, ...data } = bedUpdateSchema.parse(await request.json());
    const [bed] = await getDb()
      .update(beds)
      .set({ ...data, updatedAt: new Date().toISOString() })
      .where(eq(beds.id, id))
      .returning();

    if (!bed) {
      return NextResponse.json({ error: "Beet nicht gefunden." }, { status: 404 });
    }

    return NextResponse.json(bed);
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { id } = idRequestSchema.parse(await request.json());
    const [deleted] = await getDb()
      .delete(beds)
      .where(eq(beds.id, id))
      .returning({ id: beds.id });

    if (!deleted) {
      return NextResponse.json({ error: "Beet nicht gefunden." }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    return errorResponse(error);
  }
}
