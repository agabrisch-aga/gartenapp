import { asc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { plants, seeds } from "@/db/schema";
import { getDailyTip } from "@/lib/daily-tips";
import { getDb } from "@/lib/db";
import { requireGarden } from "@/lib/garden-access";
import { errorResponse } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const auth = await requireGarden();
    const db = getDb();
    const [plantList, seedList] = await Promise.all([
      db.select({ name: plants.name, status: plants.status })
        .from(plants)
        .where(eq(plants.gardenId, auth.garden.id))
        .orderBy(asc(plants.name)),
      db.select({ name: seeds.name, category: seeds.category, variety: seeds.variety })
        .from(seeds)
        .where(eq(seeds.gardenId, auth.garden.id))
        .orderBy(asc(seeds.name)),
    ]);

    return NextResponse.json(getDailyTip({ date: new Date(), plants: plantList, seeds: seedList }));
  } catch (error) {
    return errorResponse(error);
  }
}
