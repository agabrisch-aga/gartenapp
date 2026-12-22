import { afterEach, describe, expect, it } from "vitest";
import { checkRateLimit, clearRateLimits } from "./rate-limit";

afterEach(() => clearRateLimits());

describe("checkRateLimit", () => {
  it("begrenzt Versuche und lässt das Fenster später ablaufen", () => {
    const now = 1_000_000;
    expect(checkRateLimit("test", 2, 1000, now).success).toBe(true);
    expect(checkRateLimit("test", 2, 1000, now).success).toBe(true);
    const blocked = checkRateLimit("test", 2, 1000, now);
    expect(blocked.success).toBe(false);
    expect(blocked.retryAfter).toBe(1);
    expect(checkRateLimit("test", 2, 1000, now + 1001).success).toBe(true);
  });

  it("verwendet getrennte Schlüssel", () => {
    expect(checkRateLimit("a", 1, 1000, 1000).success).toBe(true);
    expect(checkRateLimit("a", 1, 1000, 1000).success).toBe(false);
    expect(checkRateLimit("b", 1, 1000, 1000).success).toBe(true);
  });
});
