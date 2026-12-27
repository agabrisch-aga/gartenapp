import { and, eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { gardens } from "@/db/schema";
import type { AuthContext } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { requireGarden } from "@/lib/garden-access";
import { errorResponse } from "@/lib/http";
import type { RainwaterSettingsState } from "@/lib/rainwater";
import { rainwaterSettingsSchema } from "@/lib/validations";

export const dynamic = "force-dynamic";

type RainwaterGarden = Pick<AuthContext["garden"],
  | "locationLat"
  | "locationLon"
  | "rainwaterRoofAreaM2"
  | "rainwaterTankCapacityLiters"
  | "rainwaterRunoffCoefficient"
>;

function settingsState(garden: RainwaterGarden): RainwaterSettingsState {
  const configured = typeof garden.rainwaterRoofAreaM2 === "number"
    && typeof garden.rainwaterTankCapacityLiters === "number"
    && typeof garden.rainwaterRunoffCoefficient === "number";
  return {
    roofAreaM2: garden.rainwaterRoofAreaM2,
    tankCapacityLiters: garden.rainwaterTankCapacityLiters,
    runoffCoefficient: garden.rainwaterRunoffCoefficient ?? 0.85,
    configured,
    locationConfigured: typeof garden.locationLat === "number" && typeof garden.locationLon === "number",
  };
}

export async function GET() {
  try {
    const auth = await requireGarden();
    return NextResponse.json(settingsState(auth.garden));
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PUT(request: NextRequest) {
  try {
    const auth = await requireGarden(request);
    const data = rainwaterSettingsSchema.parse(await request.json());
    const [garden] = await getDb()
      .update(gardens)
      .set({
        rainwaterRoofAreaM2: data.roofAreaM2,
        rainwaterTankCapacityLiters: data.tankCapacityLiters,
        rainwaterRunoffCoefficient: data.runoffCoefficient,
        updatedAt: new Date().toISOString(),
      })
      .where(and(eq(gardens.id, auth.garden.id), eq(gardens.ownerId, auth.user.id)))
      .returning();

    if (!garden) {
      return NextResponse.json({ error: "Garten nicht gefunden." }, { status: 404 });
    }
    return NextResponse.json(settingsState(garden));
  } catch (error) {
    return errorResponse(error);
  }
}
