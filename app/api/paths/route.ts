import { and, asc, eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { gardenPaths } from "@/db/schema";
import { isBedLayout } from "@/lib/bed-layout";
import { getDb } from "@/lib/db";
import { requireGarden } from "@/lib/garden-access";
import { isGardenObjectType } from "@/lib/garden-objects";
import { assertGardenObjectContainer, hasGardenLayoutConflict, updateGardenElementLayout } from "@/lib/garden-layout-server";
import { errorResponse } from "@/lib/http";
import { gardenElementInputSchema, gardenElementUpdateSchema, getGardenLayoutRowsError, idRequestSchema } from "@/lib/validations";

export const dynamic = "force-dynamic";

function layoutConflictResponse() {
  return NextResponse.json({ error: "Gartenelemente dürfen sich nicht überlappen." }, { status: 409 });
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
    const data = gardenElementInputSchema.parse(await request.json());
    const { elementType, ...values } = data;
    const rowsError = getGardenLayoutRowsError(values, auth.garden.gridRows, auth.garden.gridColumns);
    if (rowsError) {
      return NextResponse.json({ error: rowsError }, { status: 400 });
    }
    const candidateElement = {
      elementType,
      id: "new",
      objectType: elementType === "object" ? data.objectType : "path",
      containerBedId: elementType === "object" ? data.containerBedId : null,
      containerObjectId: elementType === "object" ? data.containerObjectId : null,
    };
    if (elementType === "object") {
      await assertGardenObjectContainer(auth.garden.id, { ...candidateElement, ...values });
    }
    if (isBedLayout(values) && await hasGardenLayoutConflict(auth.garden.id, values, undefined, auth.garden.gridRows, auth.garden.gridColumns, candidateElement)) {
      return layoutConflictResponse();
    }
    const [element] = await getDb().insert(gardenPaths).values(elementType === "object" ? {
      ...values,
      surface: "erde",
      gardenId: auth.garden.id,
    } : {
      ...values,
      objectType: "path",
      volumeLiters: null,
      color: "#D7CDBB",
      rotation: 0,
      gardenId: auth.garden.id,
    }).returning();
    return NextResponse.json(element, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PUT(request: NextRequest) {
  try {
    const auth = await requireGarden(request);
    const data = gardenElementUpdateSchema.parse(await request.json());
    const { id, elementType, ...values } = data;
    const db = getDb();
    const [existing] = await db.select().from(gardenPaths).where(and(eq(gardenPaths.id, id), eq(gardenPaths.gardenId, auth.garden.id))).limit(1);
    if (!existing || (isGardenObjectType(existing.objectType) ? "object" : "path") !== elementType) {
      return NextResponse.json({ error: "Element nicht gefunden." }, { status: 404 });
    }
    const rowsError = getGardenLayoutRowsError(values, auth.garden.gridRows, auth.garden.gridColumns);
    if (rowsError) {
      return NextResponse.json({ error: rowsError }, { status: 400 });
    }
    const candidateElement = {
      elementType,
      id,
      objectType: elementType === "object" ? data.objectType : "path",
      containerBedId: elementType === "object" ? data.containerBedId : null,
      containerObjectId: elementType === "object" ? data.containerObjectId : null,
    };
    if (elementType === "object") {
      await assertGardenObjectContainer(auth.garden.id, { ...candidateElement, ...values }, id);
    }
    if (isBedLayout(values)) {
      const element = await updateGardenElementLayout(auth.garden.id, elementType, id, values, values, auth.garden.gridRows, auth.garden.gridColumns, db);
      return NextResponse.json(element);
    }
    const [element] = await db.update(gardenPaths).set(elementType === "object" ? {
      ...values,
      surface: "erde",
      updatedAt: new Date().toISOString(),
    } : {
      ...values,
      objectType: "path",
      updatedAt: new Date().toISOString(),
    }).where(and(eq(gardenPaths.id, id), eq(gardenPaths.gardenId, auth.garden.id))).returning();
    return NextResponse.json(element);
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const auth = await requireGarden(request);
    const { id } = idRequestSchema.parse(await request.json());
    const [containerChild] = await getDb().select({ id: gardenPaths.id }).from(gardenPaths).where(and(eq(gardenPaths.gardenId, auth.garden.id), eq(gardenPaths.containerObjectId, id))).limit(1);
    if (containerChild) {
      return NextResponse.json({ error: "Zuerst die zugeordneten Pflanzsäcke entfernen." }, { status: 409 });
    }
    const [deleted] = await getDb()
      .delete(gardenPaths)
      .where(and(eq(gardenPaths.id, id), eq(gardenPaths.gardenId, auth.garden.id)))
      .returning({ id: gardenPaths.id });
    if (!deleted) {
      return NextResponse.json({ error: "Element nicht gefunden." }, { status: 404 });
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    return errorResponse(error);
  }
}
