import { describe, expect, it } from "vitest";
import { getSeedStatus } from "./seeds";
import { seedInputSchema, seedUpdateSchema } from "./validations";

const currentDate = "2026-05-21";

describe("getSeedStatus", () => {
  it("erkennt abgelaufenes Saatgut", () => {
    expect(getSeedStatus("2026-05-20", currentDate)).toBe("expired");
  });

  it("erkennt bald ablaufendes Saatgut", () => {
    expect(getSeedStatus("2026-05-25", currentDate)).toBe("soon");
  });

  it("erkennt gutes Saatgut", () => {
    expect(getSeedStatus("2026-07-01", currentDate)).toBe("ok");
  });

  it("behandelt fehlende Verfallsdaten", () => {
    expect(getSeedStatus(null, currentDate)).toBe("unknown");
  });
});

describe("seedInputSchema", () => {
  it("setzt die Standardmenge", () => {
    const result = seedInputSchema.parse({ name: "Tomate Primabella" });

    expect(result.quantity).toBe(1);
    expect(result.expiry).toBeUndefined();
  });

  it("lehnt negative Mengen ab", () => {
    expect(seedInputSchema.safeParse({ name: "Tomate", quantity: -1 }).success).toBe(false);
  });
});

describe("seedUpdateSchema", () => {
  it("akzeptiert partielle Updates", () => {
    expect(seedUpdateSchema.parse({ id: "123e4567-e89b-42d3-a456-426614174000", quantity: 3 })).toEqual({
      id: "123e4567-e89b-42d3-a456-426614174000",
      quantity: 3,
    });
  });
});
