import { NextRequest, NextResponse } from "next/server";
import { assertAuthRateLimit } from "@/lib/auth-route";
import { requireGarden } from "@/lib/garden-access";
import { errorResponse } from "@/lib/http";
import { normalizeGoogleCalendarError } from "@/lib/google-calendar-api";
import { syncGoogleCalendarForGarden } from "@/lib/google-calendar-operations";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const auth = await requireGarden(request);
    assertAuthRateLimit(request, `google-calendar-sync:${auth.user.id}`, 10);
    const result = await syncGoogleCalendarForGarden(auth.user.id, auth.garden.id);
    return NextResponse.json(result);
  } catch (error) {
    return errorResponse(normalizeGoogleCalendarError(error));
  }
}
