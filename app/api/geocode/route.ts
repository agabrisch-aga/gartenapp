import { NextRequest, NextResponse } from "next/server";
import { extractPlaceName, isUrlInput, parseCoordinates } from "@/lib/geocode";

export const dynamic = "force-dynamic";

type GeocodeResponse = {
  results?: Array<{
    name?: string;
    latitude?: number;
    longitude?: number;
    admin1?: string;
    country?: string;
    country_code?: string;
  }>;
};

export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => null)) as { query?: unknown } | null;
  const query = typeof body?.query === "string" ? body.query.trim() : "";

  if (!query) {
    return NextResponse.json({ error: "Bitte Adresse oder Maps-Link eingeben." }, { status: 400 });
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
      { error: "Maps-Link ohne erkennbare Adresse. Bitte Koordinaten im Link oder eine Adresse eingeben." },
      { status: 400 },
    );
  }

  const params = new URLSearchParams({
    name: placeName ?? query,
    count: "1",
    language: "de",
    format: "json",
  });

  let response: Response;
  try {
    response = await fetch(`https://geocoding-api.open-meteo.com/v1/search?${params.toString()}`, {
      cache: "no-store",
    });
  } catch {
    return NextResponse.json({ error: "Geocoding-Dienst konnte nicht erreicht werden." }, { status: 502 });
  }

  if (!response.ok) {
    return NextResponse.json({ error: "Standort konnte nicht aufgelöst werden." }, { status: 502 });
  }

  const data = (await response.json().catch(() => null)) as GeocodeResponse | null;
  const result = data?.results?.[0];

  if (
    !result ||
    typeof result.latitude !== "number" ||
    typeof result.longitude !== "number"
  ) {
    return NextResponse.json(
      { error: "Ort nicht gefunden. Bitte Adresse oder Maps-Link mit Koordinaten verwenden." },
      { status: 404 },
    );
  }

  const label = [result.name, result.admin1, result.country_code ?? result.country]
    .filter(Boolean)
    .join(", ");

  return NextResponse.json({
    latitude: result.latitude,
    longitude: result.longitude,
    label: label || result.name || "Standort",
  });
}
