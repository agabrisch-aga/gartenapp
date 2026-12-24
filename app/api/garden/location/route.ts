import { and, eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { gardens } from "@/db/schema";
import { getDb } from "@/lib/db";
import { requireGarden } from "@/lib/garden-access";
import { errorResponse } from "@/lib/http";
import { getGardenGrid } from "@/lib/garden-grid";
import { gardenLocationSchema } from "@/lib/validations";

export const dynamic = "force-dynamic";

export async function PUT(request: NextRequest) {
  try {
    const auth = await requireGarden(request);
    const data = gardenLocationSchema.parse(await request.json());
    const [garden] = await getDb()
      .update(gardens)
      .set({
        locationLabel: data.locationLabel,
        locationLat: data.locationLat,
        locationLon: data.locationLon,
        updatedAt: new Date().toISOString(),
      })
      .where(and(eq(gardens.id, auth.garden.id), eq(gardens.ownerId, auth.user.id)))
      .returning({
        id: gardens.id,
        name: gardens.name,
        gridCellSizeCm: gardens.gridCellSizeCm,
        gridColumns: gardens.gridColumns,
        gridRows: gardens.gridRows,
        gardenWidthM: gardens.gardenWidthM,
        gardenLengthM: gardens.gardenLengthM,
        locationLabel: gardens.locationLabel,
        locationLat: gardens.locationLat,
        locationLon: gardens.locationLon,
      });

    if (!garden) {
      return NextResponse.json({ error: "Garten nicht gefunden." }, { status: 404 });
    }
    return NextResponse.json({ ...garden, ...getGardenGrid(garden) });
  } catch (error) {
    return errorResponse(error);
  }
}
