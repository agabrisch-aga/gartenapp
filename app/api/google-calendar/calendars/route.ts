import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { errorResponse } from "@/lib/http";
import {
  listGoogleCalendars,
  normalizeGoogleCalendarError,
} from "@/lib/google-calendar-api";
import { getGoogleCalendarAccessToken } from "@/lib/google-calendar-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const auth = await requireAuth();
    const { accessToken } = await getGoogleCalendarAccessToken(auth.user.id);
    const calendars = await listGoogleCalendars(accessToken);
    return NextResponse.json({ calendars });
  } catch (error) {
    return errorResponse(normalizeGoogleCalendarError(error));
  }
}
