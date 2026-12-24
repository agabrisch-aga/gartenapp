import { and, eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { gardens } from "@/db/schema";
import { getLayoutFootprint, getLayoutEntries, readBedLayout } from "@/lib/bed-layout";
import { requireGarden } from "@/lib/garden-access";
import { getGardenLayoutItems } from "@/lib/garden-layout-server";
import { getGardenGrid } from "@/lib/garden-grid";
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
    const nextGrid = getGardenGrid(data);
    if (nextGrid.isDerived) {
      const items = await getGardenLayoutItems(auth.garden.id);
      try {
        getLayoutEntries(items, nextGrid.gridRows);
      } catch {
        return NextResponse.json({
          error: "Für die vorhandenen nicht positionierten Elemente ist in der neuen Gartenlänge nicht genügend freier Platz.",
        }, { status: 409 });
      }
      const hasOutsideElement = items.some((item) => {
        const layout = readBedLayout(item);
        if (!layout) {
          return false;
        }
        const footprint = getLayoutFootprint(layout);
        return footprint.layoutY + footprint.layoutHeight > nextGrid.gridRows;
      });
      if (hasOutsideElement) {
        return NextResponse.json({
          error: `Die neue Gartenlänge mit ${nextGrid.gridRows} Zeilen passt nicht zu allen vorhandenen Beeten und Wegen. Bitte passe deren Position zuerst an.`,
        }, { status: 409 });
      }
    }
    const [garden] = await getDb()
      .update(gardens)
      .set({
        gridCellSizeCm: data.gridCellSizeCm,
        gardenWidthM: data.gardenWidthM ?? null,
        gardenLengthM: data.gardenLengthM ?? null,
        updatedAt: new Date().toISOString(),
      })
      .where(and(eq(gardens.id, auth.garden.id), eq(gardens.ownerId, auth.user.id)))
      .returning({
        id: gardens.id,
        name: gardens.name,
        gridCellSizeCm: gardens.gridCellSizeCm,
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
