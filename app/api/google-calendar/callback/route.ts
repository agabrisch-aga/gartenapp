import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { AuthError } from "@/lib/auth-error";
import { errorResponse } from "@/lib/http";
import {
  GOOGLE_OAUTH_STATE_COOKIE,
  GOOGLE_OAUTH_VERIFIER_COOKIE,
  exchangeGoogleCode,
  getGoogleOAuthConfig,
} from "@/lib/google-calendar-api";
import { saveGoogleCalendarConnection } from "@/lib/google-calendar-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const cookieStore = await cookies();
  const state = cookieStore.get(GOOGLE_OAUTH_STATE_COOKIE)?.value;
  const verifier = cookieStore.get(GOOGLE_OAUTH_VERIFIER_COOKIE)?.value;
  const cookieOptions = {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/api/google-calendar",
    maxAge: 0,
  };
  cookieStore.set(GOOGLE_OAUTH_STATE_COOKIE, "", cookieOptions);
  cookieStore.set(GOOGLE_OAUTH_VERIFIER_COOKIE, "", cookieOptions);

  try {
    const auth = await requireAuth();
    if (request.nextUrl.searchParams.get("error")) {
      throw new AuthError(400, "Die Google-Anmeldung wurde abgebrochen.");
    }
    const returnedState = request.nextUrl.searchParams.get("state");
    const code = request.nextUrl.searchParams.get("code");
    if (!state || !verifier || !returnedState || state !== returnedState || !code) {
      throw new AuthError(400, "Die Google-Anmeldung ist ungültig oder abgelaufen.");
    }
    const tokens = await exchangeGoogleCode(getGoogleOAuthConfig(), code, verifier);
    if (!tokens.refresh_token) {
      throw new AuthError(400, "Google hat kein Refresh-Token übertragen. Bitte wiederhole die Verbindung.");
    }
    await saveGoogleCalendarConnection(auth.user.id, tokens.refresh_token, tokens.scope);
    return NextResponse.redirect(new URL("/erinnerungen?google=connected", request.url));
  } catch (error) {
    if (error instanceof AuthError && error.status === 401) {
      return errorResponse(error);
    }
    return NextResponse.redirect(new URL("/erinnerungen?google=error", request.url));
  }
}
