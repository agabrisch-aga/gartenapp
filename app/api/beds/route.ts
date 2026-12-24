import { and, asc, eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { beds } from "@/db/schema";
import { isBedLayout } from "@/lib/bed-layout";
import { requireGarden } from "@/lib/garden-access";
import { hasGardenLayoutConflict } from "@/lib/garden-layout-server";
import { getDb } from "@/lib/db";
import { errorResponse } from "@/lib/http";
import { bedInputSchema, bedUpdateSchema, getGardenLayoutRowsError, idRequestSchema } from "@/lib/validations";

export const dynamic = "force-dynamic";

function layoutConflictResponse() {
  return NextResponse.json({ error: "Beete und Wege dürfen sich nicht überlappen." }, { status: 409 });
}

export async function GET() {
  try {
    const auth = await requireGarden();
    const result = await getDb().query.beds.findMany({
      where: eq(beds.gardenId, auth.garden.id),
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
    const auth = await requireGarden(request);
    const data = bedInputSchema.parse(await request.json());
    const rowsError = getGardenLayoutRowsError(data, auth.garden.gridRows, auth.garden.gridColumns);
    if (rowsError) {
      return NextResponse.json({ error: rowsError }, { status: 400 });
    }
    if (isBedLayout(data) && await hasGardenLayoutConflict(auth.garden.id, data, undefined, auth.garden.gridRows, auth.garden.gridColumns)) {
      return layoutConflictResponse();
    }
    const [bed] = await getDb().insert(beds).values({ ...data, gardenId: auth.garden.id }).returning();
    return NextResponse.json(bed, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PUT(request: NextRequest) {
  try {
    const auth = await requireGarden(request);
    const { id, ...data } = bedUpdateSchema.parse(await request.json());
    const rowsError = getGardenLayoutRowsError(data, auth.garden.gridRows, auth.garden.gridColumns);
    if (rowsError) {
      return NextResponse.json({ error: rowsError }, { status: 400 });
    }
    if (isBedLayout(data) && await hasGardenLayoutConflict(auth.garden.id, data, { elementType: "bed", id }, auth.garden.gridRows, auth.garden.gridColumns)) {
      return layoutConflictResponse();
    }
    const [bed] = await getDb()
      .update(beds)
      .set({ ...data, updatedAt: new Date().toISOString() })
      .where(and(eq(beds.id, id), eq(beds.gardenId, auth.garden.id)))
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
    const auth = await requireGarden(request);
    const { id } = idRequestSchema.parse(await request.json());
    const [deleted] = await getDb()
      .delete(beds)
      .where(and(eq(beds.id, id), eq(beds.gardenId, auth.garden.id)))
      .returning({ id: beds.id });

    if (!deleted) {
      return NextResponse.json({ error: "Beet nicht gefunden." }, { status: 404 });
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    return errorResponse(error);
  }
}
