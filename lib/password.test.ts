import { describe, expect, it } from "vitest";
import { DUMMY_PASSWORD_HASH, hashPassword, verifyPassword } from "./password";

describe("password", () => {
  it("hasht Passwörter mit individuellem Salt und prüft sie", async () => {
    const first = await hashPassword("garten-test-passwort");
    const second = await hashPassword("garten-test-passwort");

    expect(first).not.toBe(second);
    expect(first).not.toContain("garten-test-passwort");
    await expect(verifyPassword("garten-test-passwort", first)).resolves.toBe(true);
    await expect(verifyPassword("falsches-passwort", first)).resolves.toBe(false);
  });

  it("weist ungültige Hashes und zu kurze Passwörter zurück", async () => {
    await expect(verifyPassword("garten-test-passwort", DUMMY_PASSWORD_HASH)).resolves.toBe(false);
    await expect(verifyPassword("garten-test-passwort", "ungueltig")).resolves.toBe(false);
    await expect(hashPassword("kurz")).rejects.toThrow("12 und 128");
  });
});
