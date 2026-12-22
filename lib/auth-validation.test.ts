import { describe, expect, it } from "vitest";
import { apiKeyUpdateSchema, loginSchema, registerSchema } from "./auth-validation";

describe("auth-validation", () => {
  it("normalisiert E-Mail-Adressen und validiert die Registrierung", () => {
    const result = registerSchema.parse({
      email: "  GARTEN@Example.COM ",
      password: "sicheres-passwort",
      displayName: "Gärtnerin",
      gardenName: "Hausgarten",
    });
    expect(result.email).toBe("garten@example.com");
    expect(result.gardenName).toBe("Hausgarten");
    expect(registerSchema.safeParse({ ...result, password: "kurz" }).success).toBe(false);
  });

  it("validiert Login und API-Key-Längen", () => {
    expect(loginSchema.safeParse({ email: "ungueltig", password: "x" }).success).toBe(false);
    expect(apiKeyUpdateSchema.safeParse({ apiKey: "kurz" }).success).toBe(false);
    expect(apiKeyUpdateSchema.parse({ apiKey: "  mistral-test-key  " }).apiKey).toBe("mistral-test-key");
  });
});
