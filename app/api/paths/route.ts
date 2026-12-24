import { and, asc, eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { gardenPaths } from "@/db/schema";
import { isBedLayout } from "@/lib/bed-layout";
import { getDb } from "@/lib/db";
import { requireGarden } from "@/lib/garden-access";
import { hasGardenLayoutConflict } from "@/lib/garden-layout-server";
import { errorResponse } from "@/lib/http";
import { getGardenLayoutRowsError, idRequestSchema, pathInputSchema, pathUpdateSchema } from "@/lib/validations";

export const dynamic = "force-dynamic";

function layoutConflictResponse() {
  return NextResponse.json({ error: "Beete und Wege dürfen sich nicht überlappen." }, { status: 409 });
}

export async function GET() {
  try {
    const auth = await requireGarden();
    const result = await getDb().query.gardenPaths.findMany({
      where: eq(gardenPaths.gardenId, auth.garden.id),
      orderBy: [asc(gardenPaths.name)],
    });
    return NextResponse.json(result);
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await requireGarden(request);
    const data = pathInputSchema.parse(await request.json());
    const rowsError = getGardenLayoutRowsError(data, auth.garden.gridRows, auth.garden.gridColumns);
    if (rowsError) {
      return NextResponse.json({ error: rowsError }, { status: 400 });
    }
    if (isBedLayout(data) && await hasGardenLayoutConflict(auth.garden.id, data, undefined, auth.garden.gridRows, auth.garden.gridColumns)) {
      return layoutConflictResponse();
    }
    const [path] = await getDb().insert(gardenPaths).values({ ...data, gardenId: auth.garden.id }).returning();
    return NextResponse.json(path, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PUT(request: NextRequest) {
  try {
    const auth = await requireGarden(request);
    const { id, ...data } = pathUpdateSchema.parse(await request.json());
    const rowsError = getGardenLayoutRowsError(data, auth.garden.gridRows, auth.garden.gridColumns);
    if (rowsError) {
      return NextResponse.json({ error: rowsError }, { status: 400 });
    }
    if (isBedLayout(data) && await hasGardenLayoutConflict(auth.garden.id, data, { elementType: "path", id }, auth.garden.gridRows, auth.garden.gridColumns)) {
      return layoutConflictResponse();
    }
    const [path] = await getDb()
      .update(gardenPaths)
      .set({ ...data, updatedAt: new Date().toISOString() })
      .where(and(eq(gardenPaths.id, id), eq(gardenPaths.gardenId, auth.garden.id)))
      .returning();
    if (!path) {
      return NextResponse.json({ error: "Weg nicht gefunden." }, { status: 404 });
    }
    return NextResponse.json(path);
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const auth = await requireGarden(request);
    const { id } = idRequestSchema.parse(await request.json());
    const [deleted] = await getDb()
      .delete(gardenPaths)
      .where(and(eq(gardenPaths.id, id), eq(gardenPaths.gardenId, auth.garden.id)))
      .returning({ id: gardenPaths.id });
    if (!deleted) {
      return NextResponse.json({ error: "Weg nicht gefunden." }, { status: 404 });
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    return errorResponse(error);
  }
}
