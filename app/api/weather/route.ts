import { NextResponse } from "next/server";
import { requireGarden } from "@/lib/garden-access";
import { errorResponse } from "@/lib/http";
import { getWeatherData } from "@/lib/weather-server";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const auth = await requireGarden();
    return NextResponse.json(await getWeatherData(auth.garden));
  } catch (error) {
    return errorResponse(error);
  }
}
