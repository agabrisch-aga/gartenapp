import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { errorResponse } from "@/lib/http";
import {
  GOOGLE_OAUTH_STATE_COOKIE,
  GOOGLE_OAUTH_VERIFIER_COOKIE,
  createGoogleAuthorizationUrl,
  createGooglePkcePair,
  getGoogleOAuthConfig,
  normalizeGoogleCalendarError,
} from "@/lib/google-calendar-api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await requireAuth();
    const config = getGoogleOAuthConfig();
    const state = randomBytes(32).toString("base64url");
    const { verifier, challenge } = createGooglePkcePair();
    const cookieStore = await cookies();
    const options = {
      httpOnly: true,
      sameSite: "lax" as const,
      secure: process.env.NODE_ENV === "production",
      path: "/api/google-calendar",
      maxAge: 10 * 60,
    };
    cookieStore.set(GOOGLE_OAUTH_STATE_COOKIE, state, options);
    cookieStore.set(GOOGLE_OAUTH_VERIFIER_COOKIE, verifier, options);
    return NextResponse.redirect(createGoogleAuthorizationUrl(config, state, challenge));
  } catch (error) {
    return errorResponse(normalizeGoogleCalendarError(error));
  }
}
