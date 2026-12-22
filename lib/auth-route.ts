import type { NextRequest } from "next/server";
import { AuthError } from "@/lib/auth-error";
import { checkRateLimit } from "@/lib/rate-limit";

export function assertAuthRateLimit(request: NextRequest, scope: string, limit = 5) {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const ip = forwarded || request.headers.get("x-real-ip") || "local";
  const result = checkRateLimit(`${scope}:${ip}`, limit);
  if (!result.success) {
    throw new AuthError(429, "Zu viele Versuche. Bitte warte einige Minuten und versuche es erneut.");
  }
}

export function isUniqueViolation(error: unknown) {
  return typeof error === "object" && error !== null && "code" in error && error.code === "23505";
}
