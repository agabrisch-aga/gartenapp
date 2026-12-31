import { describe, expect, it } from "vitest";
import {
  getBedWateringRecommendations,
  getWarningPlantLabels,
  getWateringRecommendation,
  getWeatherWarnings,
  type DailyForecast,
} from "./weather";

const warmDryDays: DailyForecast[] = [
  { date: "2026-05-21", tempMax: 28, tempMin: 16, precipitation: 0, windMax: 12 },
  { date: "2026-05-22", tempMax: 29, tempMin: 17, precipitation: 0, windMax: 14 },
  { date: "2026-05-23", tempMax: 27, tempMin: 15, precipitation: 0, windMax: 10 },
];

describe("getWateringRecommendation", () => {
  it("wertet Regen als Hinweis und nicht als Beweis gegen das Gießen", () => {
    const result = getWateringRecommendation("hoch", [
      { ...warmDryDays[0], precipitation: 6 },
      warmDryDays[1],
    ]);

    expect(result.level).toBe("niedrig");
    expect(result.text).toContain("trotzdem");
    expect(result.reasons.some((reason) => reason.includes("6.0 mm"))).toBe(true);
  });

  it("empfiehlt bei hohem Wasserbedarf und Wärme tägliches Prüfen", () => {
    expect(getWateringRecommendation("hoch", warmDryDays).level).toBe("hoch");
  });

  it("empfiehlt bei mittlerem Wasserbedarf regelmäßiges Prüfen", () => {
    const result = getWateringRecommendation("mittel", warmDryDays);
    expect(result.level).toBe("normal");
    expect(result.text).toContain("regelmäßig");
  });

  it("empfiehlt bei niedrigem Wasserbedarf nur bei Bedarf", () => {
    expect(getWateringRecommendation("niedrig", warmDryDays).level).toBe("niedrig");
  });

  it("berücksichtigt trockenes und nasses Bodengefühl getrennt", () => {
    const dry = getWateringRecommendation("hoch", warmDryDays, "trocken");
    const wet = getWateringRecommendation("hoch", warmDryDays, "nass");

    expect(dry.level).toBe("hoch");
    expect(dry.text).toContain("Jetzt prüfen");
    expect(dry.reasons).toContain("Bodenfeuchte: trocken");
    expect(wet.level).toBe("niedrig");
    expect(wet.text).toContain("Wasser ablaufen");
  });
});

describe("getBedWateringRecommendations", () => {
  it("bündelt Pflanzen pro Beet und verwendet den höchsten Wasserbedarf", () => {
    const result = getBedWateringRecommendations([
      {
        id: "1",
        name: "Salat",
        waterNeeds: "niedrig",
        bed: { id: "beet-1", name: "Beet A", soilMoisture: "normal" },
      },
      {
        id: "2",
        name: "Gurke",
        waterNeeds: "hoch",
        bed: { id: "beet-1", name: "Beet A", soilMoisture: "normal" },
      },
      {
        id: "3",
        name: "Lavendel",
        waterNeeds: "niedrig",
        bed: { id: "beet-2", name: "Beet B", soilMoisture: "trocken" },
      },
    ], warmDryDays);

    expect(result).toHaveLength(2);
    expect(result[0]).toMatchObject({ bedName: "Beet A", level: "hoch" });
    expect(result[0].plantNames).toEqual(["Salat", "Gurke"]);
    expect(result[1]).toMatchObject({ bedName: "Beet B", level: "normal" });
  });

  it("lässt Pflanzen ohne Beet bei Beet-Empfehlungen aus", () => {
    const result = getBedWateringRecommendations([
      { id: "1", name: "Minze", waterNeeds: "hoch", bed: null, locationType: "topf" },
    ], warmDryDays);
    expect(result).toEqual([]);
  });
});

describe("getWeatherWarnings", () => {
  it("erkennt Frost, Hitze und Sturm", () => {
    const warnings = getWeatherWarnings([
      { date: "2026-05-21", tempMax: 36, tempMin: -6, precipitation: 0, windMax: 85 },
    ]);

    expect(warnings.map((warning) => warning.type)).toEqual(["frost", "heat", "storm"]);
    expect(warnings.every((warning) => warning.severity === "error")).toBe(true);
  });

  it("liefert keine Warnungen bei milder Wetterlage", () => {
    expect(getWeatherWarnings(warmDryDays)).toEqual([]);
  });

  it("nennt nur bekannte frostempfindliche Pflanzen bei Frost", () => {
    const [frost, heat] = getWeatherWarnings([
      { date: "2026-05-21", tempMax: 36, tempMin: -2, precipitation: 0, windMax: 10 },
    ]);
    const plants = [
      { id: "1", name: "Tomate Primabella", bed: { name: "Beet A" }, planted: "2026-05-01" },
      { id: "2", name: "Salat", bed: { name: "Beet A" }, planted: "2026-05-01" },
      { id: "3", name: "Basilikum", bed: { name: "Beet B" }, planted: "2026-05-01" },
    ];

    expect(getWarningPlantLabels(frost, plants)).toEqual([
      "Tomate Primabella (Beet A)",
      "Basilikum (Beet B)",
    ]);
    expect(getWarningPlantLabels(heat, plants)).toEqual([
      "Tomate Primabella (Beet A)",
      "Salat (Beet A)",
      "Basilikum (Beet B)",
    ]);
  });

  it("nennt bei Frost auch den Standort ohne Beet", () => {
    const [frost] = getWeatherWarnings([
      { date: "2026-05-21", tempMax: 10, tempMin: -2, precipitation: 0, windMax: 10 },
    ]);
    expect(getWarningPlantLabels(frost, [
      { id: "1", name: "Tomate", bed: null, locationType: "fruehbeet", planted: "2026-05-01" },
    ])).toEqual(["Tomate (Frühbeet)"]);
  });

  it("berücksichtigt bei Frost nur am Warntag aktive Pflanzen", () => {
    const [frost] = getWeatherWarnings([
      { date: "2026-05-21", tempMax: 10, tempMin: -2, precipitation: 0, windMax: 10 },
    ]);
    const plants = [
      { id: "1", name: "Tomate", bed: { name: "Beet A" }, planted: "2026-06-01" },
      { id: "2", name: "Basilikum", bed: { name: "Beet B" }, planted: "2026-05-01", bedUntil: "2026-05-01" },
      { id: "3", name: "Tomate Primabella", bed: { name: "Beet C" }, planted: "2026-05-01" },
    ];

    expect(getWarningPlantLabels(frost, plants)).toEqual(["Tomate Primabella (Beet C)"]);
  });

  it("berücksichtigt bei Hitze und Sturm nur am Warntag aktive Pflanzen", () => {
    const [heat, storm] = getWeatherWarnings([
      { date: "2026-05-21", tempMax: 36, tempMin: 20, precipitation: 0, windMax: 85 },
    ]);
    const plants = [
      { id: "1", name: "Tomate", bed: { name: "Beet A" }, planted: "2026-06-01" },
      { id: "2", name: "Salat", bed: { name: "Beet B" }, planted: "2026-05-01", bedUntil: "2026-05-01" },
      { id: "3", name: "Basilikum", bed: { name: "Beet C" }, planted: "2026-05-01" },
    ];
    const expected = ["Basilikum (Beet C)"];

    expect(getWarningPlantLabels(heat, plants)).toEqual(expected);
    expect(getWarningPlantLabels(storm, plants)).toEqual(expected);
  });
});
