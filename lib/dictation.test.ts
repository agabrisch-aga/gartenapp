import { describe, expect, it } from "vitest";
import { dictationResultSchema, normalizeDate } from "./dictation";

describe("normalizeDate", () => {
  it("akzeptiert ISO- und deutsche Datumsangaben", () => {
    expect(normalizeDate("2026-05-21")).toBe("2026-05-21");
    expect(normalizeDate("21.05.2025")).toBe("2025-05-21");
    expect(normalizeDate("21.5.")).toBe(`${new Date().getFullYear()}-05-21`);
  });

  it("lehnt ungültige Datumsangaben ab", () => {
    expect(normalizeDate("32.13.2025")).toBeNull();
    expect(normalizeDate("kein datum")).toBeNull();
    expect(normalizeDate(null)).toBeNull();
  });
});

describe("dictationResultSchema", () => {
  it("liest eine Pflanzen-Aktion", () => {
    const result = dictationResultSchema.parse({
      task: "plant",
      name: "Tomate Primabella",
      bedName: "Beet 5",
      plantedDate: "2026-05-21",
    });

    expect(result).toMatchObject({ task: "plant", name: "Tomate Primabella" });
  });

  it("wandelt Mengen als Zahl um", () => {
    const result = dictationResultSchema.parse({
      task: "harvest",
      plantName: "Tomate",
      date: "2026-05-21",
      quantity: "1.5",
    });

    expect(result).toMatchObject({ task: "harvest", quantity: 1.5 });
  });

  it("lehnt unbekannte Aufgaben ab", () => {
    expect(dictationResultSchema.safeParse({ task: "unknown" }).success).toBe(false);
  });
});
