import { describe, expect, it } from "vitest";
import { harvestInputSchema, harvestUpdateSchema } from "./validations";

const plantId = "123e4567-e89b-42d3-a456-426614174000";
const id = "123e4567-e89b-42d3-a456-426614174001";

describe("harvestInputSchema", () => {
  it("akzeptiert einen gültigen Ernte-Eintrag", () => {
    const result = harvestInputSchema.parse({
      plantId,
      date: "2026-04-10",
      quantity: 1.5,
      notes: "Vom Beet geerntet",
    });

    expect(result.quantity).toBe(1.5);
    expect(result.plantId).toBe(plantId);
  });

  it("lehnt Mengen kleiner oder gleich 0 ab", () => {
    expect(
      harvestInputSchema.safeParse({ plantId, date: "2026-04-10", quantity: 0 }).success,
    ).toBe(false);
    expect(
      harvestInputSchema.safeParse({ plantId, date: "2026-04-10", quantity: -1 }).success,
    ).toBe(false);
  });

  it("lehnt ungültige Pflanzen-IDs ab", () => {
    expect(
      harvestInputSchema.safeParse({ plantId: "nicht-ausgefüllt", date: "2026-04-10", quantity: 1 })
        .success,
    ).toBe(false);
  });
});

describe("harvestUpdateSchema", () => {
  it("akzeptiert partielle Updates", () => {
    expect(harvestUpdateSchema.parse({ id, quantity: 2 })).toEqual({ id, quantity: 2 });
  });
});
