import { and, asc, eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { beds, wateringTasks } from "@/db/schema";
import { getDb } from "@/lib/db";
import { today } from "@/lib/dates";
import { requireGarden } from "@/lib/garden-access";
import { errorResponse } from "@/lib/http";
import { getDailyWateringTasks } from "@/lib/watering-tasks";
import { getWeatherData } from "@/lib/weather-server";
import { wateringTaskUpdateSchema } from "@/lib/validations";

export const dynamic = "force-dynamic";

async function getGardenBeds(gardenId: string) {
  return getDb().query.beds.findMany({
    where: eq(beds.gardenId, gardenId),
    with: { plants: true },
    orderBy: [asc(beds.name)],
  });
}

export async function GET() {
  try {
    const auth = await requireGarden();
    const date = today();
    const [bedRows, storedTasks, weather] = await Promise.all([
      getGardenBeds(auth.garden.id),
      getDb()
        .select()
        .from(wateringTasks)
        .where(and(eq(wateringTasks.gardenId, auth.garden.id), eq(wateringTasks.date, date))),
      getWeatherData(auth.garden),
    ]);

    const tasks = getDailyWateringTasks({
      beds: bedRows,
      plants: bedRows.flatMap((bed) => bed.plants),
      weather,
      storedTasks,
      date,
      gridCellSizeCm: auth.garden.gridCellSizeCm,
    });

    return NextResponse.json(tasks);
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PUT(request: NextRequest) {
  try {
    const auth = await requireGarden(request);
    const data = wateringTaskUpdateSchema.parse(await request.json());
    const bedRows = await getGardenBeds(auth.garden.id);
    const bed = bedRows.find((row) => row.id === data.bedId);

    if (!bed) {
      return NextResponse.json({ error: "Beet nicht gefunden." }, { status: 404 });
    }

    const weather = await getWeatherData(auth.garden);
    const [task] = getDailyWateringTasks({
      beds: [bed],
      plants: bed.plants,
      weather,
      date: data.date,
      gridCellSizeCm: auth.garden.gridCellSizeCm,
    });

    if (!task) {
      return NextResponse.json({ error: "Für dieses Beet ist keine Gieß-Aufgabe verfügbar." }, { status: 404 });
    }

    const [saved] = await getDb()
      .insert(wateringTasks)
      .values({
        gardenId: auth.garden.id,
        bedId: data.bedId,
        date: data.date,
        liters: task.liters,
        status: data.status,
      })
      .onConflictDoUpdate({
        target: [wateringTasks.gardenId, wateringTasks.bedId, wateringTasks.date],
        set: {
          liters: task.liters,
          status: data.status,
          updatedAt: new Date().toISOString(),
        },
      })
      .returning();

    return NextResponse.json(saved);
  } catch (error) {
    return errorResponse(error);
  }
}
