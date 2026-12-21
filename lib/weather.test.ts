import { describe, expect, it } from "vitest";
import { getWateringRecommendation, getWeatherWarnings, type DailyForecast } from "./weather";

const warmDryDays: DailyForecast[] = [
  { date: "2026-05-21", tempMax: 28, tempMin: 16, precipitation: 0, windMax: 12 },
  { date: "2026-05-22", tempMax: 29, tempMin: 17, precipitation: 0, windMax: 14 },
  { date: "2026-05-23", tempMax: 27, tempMin: 15, precipitation: 0, windMax: 10 },
];

describe("getWateringRecommendation", () => {
  it("empfiehlt bei Regen keine zusätzliche Bewässerung", () => {
    const result = getWateringRecommendation("hoch", [
      { ...warmDryDays[0], precipitation: 6 },
      warmDryDays[1],
    ]);

    expect(result.level).toBe("niedrig");
    expect(result.text).toContain("regnen");
  });

  it("empfiehlt bei hohem Wasserbedarf und Wärme tägliches Prüfen", () => {
    expect(getWateringRecommendation("hoch", warmDryDays).level).toBe("hoch");
  });

  it("empfiehlt bei mittlerem Wasserbedarf alle zwei Tage", () => {
    expect(getWateringRecommendation("mittel", warmDryDays).level).toBe("normal");
  });

  it("empfiehlt bei niedrigem Wasserbedarf nur bei Bedarf", () => {
    expect(getWateringRecommendation("niedrig", warmDryDays).level).toBe("niedrig");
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
});
