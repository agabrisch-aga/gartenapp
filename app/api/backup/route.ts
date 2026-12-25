import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import {
  beds,
  gardenPaths,
  harvestEntries,
  journalEntries,
  photos,
  plants,
  reminders,
  seeds,
} from "@/db/schema";
import { requireGarden } from "@/lib/garden-access";
import { buildGardenBackup } from "@/lib/garden-backup-server";
import { getDb } from "@/lib/db";
import { errorResponse } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const auth = await requireGarden();
    const db = getDb();
    const gardenId = auth.garden.id;
    const [bedRows, plantRows, pathRows, reminderRows, journalRows, harvestRows, seedRows, photoRows] = await Promise.all([
      db.query.beds.findMany({ where: eq(beds.gardenId, gardenId), with: { plants: true } }),
      db.select().from(plants).where(eq(plants.gardenId, gardenId)),
      db.select().from(gardenPaths).where(eq(gardenPaths.gardenId, gardenId)),
      db.select().from(reminders).where(eq(reminders.gardenId, gardenId)),
      db.select().from(journalEntries).where(eq(journalEntries.gardenId, gardenId)),
      db.select().from(harvestEntries).where(eq(harvestEntries.gardenId, gardenId)),
      db.select().from(seeds).where(eq(seeds.gardenId, gardenId)),
      db.select().from(photos).where(eq(photos.gardenId, gardenId)),
    ]);
    const exportedAt = new Date().toISOString();
    const backup = buildGardenBackup({
      garden: auth.garden,
      beds: bedRows,
      plants: plantRows,
      paths: pathRows,
      reminders: reminderRows,
      journalEntries: journalRows,
      harvestEntries: harvestRows,
      seeds: seedRows,
      photos: photoRows,
      exportedAt,
    });
    return new NextResponse(JSON.stringify(backup, null, 2), {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="garten-backup-${exportedAt.slice(0, 10)}.json"`,
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    return errorResponse(error);
  }
}
