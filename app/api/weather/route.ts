import { NextResponse } from "next/server";
import type { WeatherData } from "@/lib/weather";
import { requireGarden } from "@/lib/garden-access";
import { errorResponse } from "@/lib/http";

export const dynamic = "force-dynamic";

type OpenMeteoResponse = {
  timezone?: string;
  current?: {
    temperature_2m?: number;
    relative_humidity_2m?: number;
    precipitation?: number;
    wind_speed_10m?: number;
    time?: string;
  };
  daily?: {
    time?: string[];
    temperature_2m_max?: number[];
    temperature_2m_min?: number[];
    precipitation_sum?: number[];
    wind_speed_10m_max?: number[];
  };
};

async function handleGet() {
  const auth = await requireGarden();
  const lat = auth.garden.locationLat;
  const lon = auth.garden.locationLon;

  if (typeof lat !== "number" || typeof lon !== "number") {
    return NextResponse.json({ error: "Bitte speichere zuerst einen Standort für deinen Garten." }, { status: 400 });
  }
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) {
    return NextResponse.json({ error: "Ungültige Koordinaten." }, { status: 400 });
  }

  const params = new URLSearchParams({
    latitude: String(lat),
    longitude: String(lon),
    current: "temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m",
    daily: "temperature_2m_max,temperature_2m_min,precipitation_sum,wind_speed_10m_max",
    timezone: "auto",
    forecast_days: "7",
  });

  let response: Response;
  try {
    response = await fetch(`https://api.open-meteo.com/v1/forecast?${params.toString()}`, {
      cache: "no-store",
    });
  } catch {
    return NextResponse.json({ error: "Wetterdienst konnte nicht erreicht werden." }, { status: 502 });
  }

  if (!response.ok) {
    return NextResponse.json({ error: "Wetterdaten konnten nicht geladen werden." }, { status: 502 });
  }

  const data = (await response.json().catch(() => null)) as OpenMeteoResponse | null;
  const current = data?.current;
  const times = data?.daily?.time ?? [];
  const maxTemps = data?.daily?.temperature_2m_max ?? [];
  const minTemps = data?.daily?.temperature_2m_min ?? [];
  const rain = data?.daily?.precipitation_sum ?? [];
  const wind = data?.daily?.wind_speed_10m_max ?? [];

  if (
    !current ||
    typeof current.temperature_2m !== "number" ||
    typeof current.relative_humidity_2m !== "number" ||
    typeof current.precipitation !== "number" ||
    typeof current.wind_speed_10m !== "number" ||
    typeof current.time !== "string"
  ) {
    return NextResponse.json({ error: "Ungültige Wetterdaten." }, { status: 502 });
  }

  const daily = times.flatMap((date, index) => {
    const tempMax = maxTemps[index];
    const tempMin = minTemps[index];
    const precipitation = rain[index];
    const windMax = wind[index];

    if (
      typeof tempMax !== "number" ||
      typeof tempMin !== "number" ||
      typeof precipitation !== "number" ||
      typeof windMax !== "number"
    ) {
      return [];
    }

    return [{ date, tempMax, tempMin, precipitation, windMax }];
  });

  if (daily.length === 0) {
    return NextResponse.json({ error: "Ungültige Wetterdaten." }, { status: 502 });
  }

  const weather: WeatherData = {
    timezone: data?.timezone ?? "UTC",
    current: {
      temperature: current.temperature_2m,
      humidity: current.relative_humidity_2m,
      precipitation: current.precipitation,
      windSpeed: current.wind_speed_10m,
      time: current.time,
    },
    daily,
  };

  return NextResponse.json(weather);
}

export async function GET() {
  try {
    return await handleGet();
  } catch (error) {
    return errorResponse(error);
  }
}
