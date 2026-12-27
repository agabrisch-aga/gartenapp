import { asc, eq } from "drizzle-orm";
import type { Metadata } from "next";
import { FahrplanPoster } from "@/components/garden/fahrplan-poster";
import { beds, plants, reminders } from "@/db/schema";
import { requireGarden } from "@/lib/garden-access";
import { getDb } from "@/lib/db";
import { buildFahrplan } from "@/lib/fahrplan";
import "./fahrplan.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Beet-Fahrplan",
  description: "Saisonverlauf als vier druckbare A4-Seiten",
};

export default async function FahrplanPage({
  searchParams,
}: {
  searchParams: Promise<{ jahr?: string | string[] }>;
}) {
  const params = await searchParams;
  const requestedYear = Number(Array.isArray(params.jahr) ? params.jahr[0] : params.jahr);
  const selectedYear = Number.isInteger(requestedYear) && requestedYear >= 2000 && requestedYear <= 2100 ? requestedYear : 2027;
  const referenceDate = new Date().toISOString().slice(0, 10);
  const auth = await requireGarden();
  const db = getDb();
  const [bedRows, plantRows, reminderRows] = await Promise.all([
    db
      .select({
        id: beds.id,
        name: beds.name,
        layoutX: beds.layoutX,
        layoutY: beds.layoutY,
        layoutWidth: beds.layoutWidth,
        layoutHeight: beds.layoutHeight,
        sunExposure: beds.sunExposure,
      })
      .from(beds)
      .where(eq(beds.gardenId, auth.garden.id))
      .orderBy(asc(beds.layoutY), asc(beds.layoutX), asc(beds.name)),
    db
      .select({
        id: plants.id,
        name: plants.name,
        bedId: plants.bedId,
        planted: plants.planted,
        harvestStart: plants.harvestStart,
        harvestEnd: plants.harvestEnd,
        bedUntil: plants.bedUntil,
        status: plants.status,
        category: plants.category,
        locationType: plants.locationType,
      })
      .from(plants)
      .where(eq(plants.gardenId, auth.garden.id))
      .orderBy(asc(plants.planted), asc(plants.name)),
    db
      .select({
        id: reminders.id,
        title: reminders.title,
        date: reminders.date,
        priority: reminders.priority,
        done: reminders.done,
        type: reminders.type,
      })
      .from(reminders)
      .where(eq(reminders.gardenId, auth.garden.id))
      .orderBy(asc(reminders.date), asc(reminders.title)),
  ]);
  const report = buildFahrplan({
    year: selectedYear,
    beds: bedRows,
    plants: plantRows,
    reminders: reminderRows,
    referenceDate,
  });

  return (
    <FahrplanPoster
      report={report}
      garden={{
        name: auth.garden.name,
        locationLabel: auth.garden.locationLabel,
        locationLat: auth.garden.locationLat,
        locationLon: auth.garden.locationLon,
      }}
      referenceDate={referenceDate}
    />
  );
}
