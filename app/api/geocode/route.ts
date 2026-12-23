import { NextRequest, NextResponse } from "next/server";
import { extractPlaceName, isUrlInput, parseCoordinates } from "@/lib/geocode";
import { requireGarden } from "@/lib/garden-access";
import { errorResponse } from "@/lib/http";

export const dynamic = "force-dynamic";

type GeocodeResult = {
  latitude: number;
  longitude: number;
  label: string;
};

type OpenMeteoResponse = {
  results?: Array<{
    name?: string;
    latitude?: number;
    longitude?: number;
    admin1?: string;
    country?: string;
    country_code?: string;
  }>;
};

type NominatimResponse = Array<{
  lat?: string;
  lon?: string;
  display_name?: string;
}>;

async function geocodeWithNominatim(name: string): Promise<GeocodeResult | null> {
  const params = new URLSearchParams({
    format: "jsonv2",
    limit: "1",
    q: name,
  });

  try {
    const response = await fetch(`https://nominatim.openstreetmap.org/search?${params.toString()}`, {
      headers: {
        "User-Agent": "gartenapp/0.1.0",
        "Accept-Language": "de",
      },
      cache: "no-store",
    });

    if (!response.ok) {
      return null;
    }

    const data = (await response.json().catch(() => null)) as NominatimResponse | null;
    const result = data?.[0];
    const latitude = Number(result?.lat);
    const longitude = Number(result?.lon);

    if (
      !result ||
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude) ||
      Math.abs(latitude) > 90 ||
      Math.abs(longitude) > 180
    ) {
      return null;
    }

    return {
      latitude,
      longitude,
      label: result.display_name ?? "Standort",
    };
  } catch {
    return null;
  }
}

async function geocodeWithOpenMeteo(name: string): Promise<GeocodeResult | null> {
  const params = new URLSearchParams({
    name,
    count: "1",
    language: "de",
    format: "json",
  });

  try {
    const response = await fetch(`https://geocoding-api.open-meteo.com/v1/search?${params.toString()}`, {
      cache: "no-store",
    });

    if (!response.ok) {
      return null;
    }

    const data = (await response.json().catch(() => null)) as OpenMeteoResponse | null;
    const result = data?.results?.[0];

    if (
      !result ||
      typeof result.latitude !== "number" ||
      typeof result.longitude !== "number"
    ) {
      return null;
    }

    const label = [result.name, result.admin1, result.country_code ?? result.country]
      .filter(Boolean)
      .join(", ");

    return {
      latitude: result.latitude,
      longitude: result.longitude,
      label: label || result.name || "Standort",
    };
  } catch {
    return null;
  }
}

async function handlePost(request: NextRequest) {
  await requireGarden(request);
  const body = (await request.json().catch(() => null)) as { query?: unknown; consent?: unknown } | null;
  const query = typeof body?.query === "string" ? body.query.trim() : "";

  if (body?.consent !== true) {
    return NextResponse.json({ error: "Bitte bestätige die Übertragung des Ortes an die externen Dienste." }, { status: 400 });
  }
  if (!query) {
    return NextResponse.json({ error: "Bitte Stadt, Ort oder Maps-Link eingeben." }, { status: 400 });
  }

  const coordinates = parseCoordinates(query);
  if (coordinates) {
    return NextResponse.json({
      latitude: coordinates.lat,
      longitude: coordinates.lon,
      label: "Koordinaten aus Eingabe",
    });
  }

  const placeName = extractPlaceName(query);
  if (isUrlInput(query) && !placeName) {
    return NextResponse.json(
      { error: "Maps-Link ohne erkennbaren Ort. Bitte Koordinaten im Link oder Stadt/Ort eingeben." },
      { status: 400 },
    );
  }

  const searchName = placeName ?? query;
  const result = (await geocodeWithNominatim(searchName)) ?? (await geocodeWithOpenMeteo(searchName));

  if (!result) {
    return NextResponse.json(
      { error: "Ort nicht gefunden. Bitte Stadt, Ort oder Maps-Link mit Koordinaten verwenden." },
      { status: 404 },
    );
  }

  return NextResponse.json({ ...result, label: result.label.slice(0, 120) });
}

export async function POST(request: NextRequest) {
  try {
    return await handlePost(request);
  } catch (error) {
    return errorResponse(error);
  }
}
