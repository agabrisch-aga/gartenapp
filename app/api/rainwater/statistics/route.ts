import { NextRequest, NextResponse } from "next/server";
import { requireGarden } from "@/lib/garden-access";
import { errorResponse } from "@/lib/http";
import {
  calculateRainwaterStatistics,
  getRainwaterMonthRange,
  RAINWATER_MODEL,
  type RainwaterReport,
  type RainwaterSettings,
} from "@/lib/rainwater";

export const dynamic = "force-dynamic";

type OpenMeteoArchiveResponse = {
  daily?: {
    time?: string[];
    precipitation_sum?: Array<number | null>;
  };
};

function incompleteDataResponse(month: string) {
  return NextResponse.json({
    error: `Für ${month} sind noch nicht alle täglichen Niederschlagsdaten verfügbar. Bitte wähle einen früheren Monat.`,
  }, { status: 422 });
}

export async function GET(request: NextRequest) {
  try {
    const auth = await requireGarden(request);
    const month = request.nextUrl.searchParams.get("month") ?? "";
    let range: ReturnType<typeof getRainwaterMonthRange>;
    try {
      range = getRainwaterMonthRange(month);
    } catch {
      return NextResponse.json({ error: "Bitte wähle einen gültigen Monat." }, { status: 400 });
    }
    if (month > new Date().toISOString().slice(0, 7)) {
      return NextResponse.json({ error: "Zukünftige Monate können nicht ausgewertet werden." }, { status: 400 });
    }

    const settings: RainwaterSettings = {
      roofAreaM2: auth.garden.rainwaterRoofAreaM2 ?? Number.NaN,
      tankCapacityLiters: auth.garden.rainwaterTankCapacityLiters ?? Number.NaN,
      runoffCoefficient: auth.garden.rainwaterRunoffCoefficient ?? Number.NaN,
    };
    if (Object.values(settings).some((value) => !Number.isFinite(value))) {
      return NextResponse.json({ error: "Bitte speichere zuerst Dachfläche, Tankkapazität und Abflussbeiwert." }, { status: 400 });
    }

    const lat = auth.garden.locationLat;
    const lon = auth.garden.locationLon;
    if (
      typeof lat !== "number" || typeof lon !== "number"
      || !Number.isFinite(lat) || !Number.isFinite(lon)
      || Math.abs(lat) > 90 || Math.abs(lon) > 180
    ) {
      return NextResponse.json({ error: "Bitte speichere zuerst einen gültigen Standort für deinen Garten." }, { status: 400 });
    }

    const params = new URLSearchParams({
      latitude: String(lat),
      longitude: String(lon),
      start_date: range.start,
      end_date: range.end,
      daily: "precipitation_sum",
      timezone: "auto",
    });
    let response: Response;
    try {
      response = await fetch(`https://archive-api.open-meteo.com/v1/archive?${params.toString()}`, {
        cache: "no-store",
      });
    } catch {
      return NextResponse.json({ error: "Der Wetterdienst konnte nicht erreicht werden." }, { status: 502 });
    }
    if (!response.ok) {
      return NextResponse.json({ error: "Historische Niederschlagsdaten konnten nicht geladen werden." }, { status: 502 });
    }

    const data = await response.json().catch(() => null) as OpenMeteoArchiveResponse | null;
    const times = data?.daily?.time ?? [];
    const precipitation = data?.daily?.precipitation_sum ?? [];
    if (times.length !== range.days || precipitation.length !== range.days) {
      return incompleteDataResponse(month);
    }
    if (times[0] !== range.start || times[times.length - 1] !== range.end) {
      return incompleteDataResponse(month);
    }
    if (precipitation.some((value) => typeof value !== "number" || !Number.isFinite(value) || value < 0)) {
      return incompleteDataResponse(month);
    }

    const statistics = calculateRainwaterStatistics(times.map((date, index) => ({
      date,
      precipitationMm: precipitation[index] as number,
    })), settings);
    const report: RainwaterReport = {
      month,
      settings,
      model: RAINWATER_MODEL,
      ...statistics,
    };
    return NextResponse.json(report);
  } catch (error) {
    return errorResponse(error);
  }
}
