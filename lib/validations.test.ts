import { describe, expect, it } from "vitest";
import {
  bedInputSchema,
  journalInputSchema,
  plantInputSchema,
  reminderInputSchema,
  reminderUpdateSchema,
} from "./validations";

const bedId = "123e4567-e89b-42d3-a456-426614174000";
const id = "123e4567-e89b-42d3-a456-426614174001";

describe("bedInputSchema", () => {
  it("entfernt Leerzeichen und setzt die Standardfarbe", () => {
    expect(bedInputSchema.parse({ name: "  Tomatenbeet  " })).toEqual({
      name: "Tomatenbeet",
      color: "#059669",
    });
  });

  it("lehnt ungültige Farben ab", () => {
    expect(bedInputSchema.safeParse({ name: "Beet", color: "green" }).success).toBe(false);
  });
});

describe("plantInputSchema", () => {
  it("setzt Standardwerte für eine neue Pflanze", () => {
    const result = plantInputSchema.parse({ name: "Tomate", bedId, planted: "2026-04-01" });

    expect(result.emoji).toBe("🌱");
    expect(result.waterNeeds).toBe("mittel");
    expect(result.status).toBe("gepflanzt");
  });

  it("lehnt Datumsangaben im falschen Format ab", () => {
    expect(
      plantInputSchema.safeParse({ name: "Tomate", bedId, planted: "01.04.2026" }).success,
    ).toBe(false);
  });
});

describe("reminderInputSchema", () => {
  it("setzt Standardwerte für neue Erinnerungen", () => {
    const result = reminderInputSchema.parse({
      title: "Tomaten gießen",
      date: "2026-04-02",
      type: "giessen",
    });

    expect(result.done).toBe(false);
    expect(result.priority).toBe("normal");
  });

  it("akzeptiert partielle Updates", () => {
    expect(reminderUpdateSchema.parse({ id, done: true })).toEqual({ id, done: true });
  });
});

describe("journalInputSchema", () => {
  it("akzeptiert Einträge ohne verknüpfte Pflanze", () => {
    const result = journalInputSchema.parse({
      plantId: null,
      date: "2026-04-03",
      title: "Aussaat",
      content: "Tomaten gesät",
      mood: null,
    });

    expect(result.plantId).toBeNull();
  });
});
