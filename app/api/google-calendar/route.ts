import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { requireGarden } from "@/lib/garden-access";
import { AuthError } from "@/lib/auth-error";
import { errorResponse } from "@/lib/http";
import {
  listGoogleCalendars,
  normalizeGoogleCalendarError,
} from "@/lib/google-calendar-api";
import { deleteGoogleSyncEntriesRemotely } from "@/lib/google-calendar-operations";
import {
  deleteGoogleCalendarConnection,
  getGoogleCalendarAccessToken,
  getGoogleCalendarStatus,
  listGoogleCalendarSyncEntries,
  updateGoogleCalendarSelection,
} from "@/lib/google-calendar-store";
import {
  googleCalendarDisconnectSchema,
  googleCalendarSelectionSchema,
} from "@/lib/validations";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const auth = await requireAuth();
    return NextResponse.json(await getGoogleCalendarStatus(auth.user.id));
  } catch (error) {
    return errorResponse(normalizeGoogleCalendarError(error));
  }
}

export async function PUT(request: NextRequest) {
  try {
    const auth = await requireGarden(request);
    const { calendarId } = googleCalendarSelectionSchema.parse(await request.json());
    const { accessToken, connection } = await getGoogleCalendarAccessToken(auth.user.id);
    const calendars = await listGoogleCalendars(accessToken);
    const selected = calendars.find((calendar) => calendar.id === calendarId);
    if (!selected) {
      throw new AuthError(400, "Der ausgewählte Google-Kalender wurde nicht gefunden.");
    }
    if (selected.accessRole !== "owner" && selected.accessRole !== "writer") {
      throw new AuthError(403, "Für diesen Kalender hast du keine Schreibrechte.");
    }

    const changed = connection.calendarId !== calendarId;
    if (changed) {
      const entries = await listGoogleCalendarSyncEntries(auth.user.id);
      const failed = await deleteGoogleSyncEntriesRemotely(accessToken, entries);
      if (failed > 0) {
        throw new AuthError(409, `${failed} alte Termine konnten nicht gelöscht werden. Der Kalender wurde nicht gewechselt.`);
      }
    }
    await updateGoogleCalendarSelection(auth.user.id, calendarId, selected.summary, changed);
    return NextResponse.json(await getGoogleCalendarStatus(auth.user.id));
  } catch (error) {
    return errorResponse(normalizeGoogleCalendarError(error));
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const auth = await requireGarden(request);
    const { deleteEvents } = googleCalendarDisconnectSchema.parse(
      await request.json().catch(() => ({})),
    );
    if (deleteEvents) {
      const { accessToken } = await getGoogleCalendarAccessToken(auth.user.id);
      const entries = await listGoogleCalendarSyncEntries(auth.user.id);
      const failed = await deleteGoogleSyncEntriesRemotely(accessToken, entries);
      if (failed > 0) {
        throw new AuthError(409, `${failed} Termine konnten nicht gelöscht werden. Die Verbindung bleibt bestehen.`);
      }
    }
    await deleteGoogleCalendarConnection(auth.user.id);
    return NextResponse.json({ connected: false });
  } catch (error) {
    return errorResponse(normalizeGoogleCalendarError(error));
  }
}
