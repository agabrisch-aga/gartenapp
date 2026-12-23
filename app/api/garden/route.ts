import { and, eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { gardens } from "@/db/schema";
import { requireGarden } from "@/lib/garden-access";
import { getDb } from "@/lib/db";
import { errorResponse } from "@/lib/http";
import { gardenSettingsSchema } from "@/lib/validations";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const auth = await requireGarden();
    return NextResponse.json(auth.garden);
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PUT(request: NextRequest) {
  try {
    const auth = await requireGarden(request);
    const data = gardenSettingsSchema.parse(await request.json());
    const [garden] = await getDb()
      .update(gardens)
      .set({ gridCellSizeCm: data.gridCellSizeCm, updatedAt: new Date().toISOString() })
      .where(and(eq(gardens.id, auth.garden.id), eq(gardens.ownerId, auth.user.id)))
      .returning({
        id: gardens.id,
        name: gardens.name,
        gridCellSizeCm: gardens.gridCellSizeCm,
        locationLabel: gardens.locationLabel,
        locationLat: gardens.locationLat,
        locationLon: gardens.locationLon,
      });
    if (!garden) {
      return NextResponse.json({ error: "Garten nicht gefunden." }, { status: 404 });
    }
    return NextResponse.json(garden);
  } catch (error) {
    return errorResponse(error);
  }
}
