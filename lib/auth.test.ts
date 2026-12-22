import { createHash } from "node:crypto";
import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { assertSameOrigin, hashSessionToken } from "./auth-utils";
import { AuthError } from "./auth-error";

describe("auth helpers", () => {
  it("hasht Session-Token mit SHA-256", () => {
    expect(hashSessionToken("test-token")).toBe(
      createHash("sha256").update("test-token").digest("hex"),
    );
  });

  it("akzeptiert gleiche oder fehlende Origins und blockiert fremde Origins", () => {
    const same = new NextRequest("https://garden.example/api/beds", {
      headers: { origin: "https://garden.example" },
    });
    expect(() => assertSameOrigin(same)).not.toThrow();
    expect(() => assertSameOrigin(new NextRequest("https://garden.example/api/beds"))).not.toThrow();

    const foreign = new NextRequest("https://garden.example/api/beds", {
      headers: { origin: "https://evil.example" },
    });
    expect(() => assertSameOrigin(foreign)).toThrow(AuthError);
  });
});
