import { describe, expect, it } from "vitest";
import {
  calculateRainwaterStatistics,
  getRainwaterMonthRange,
} from "./rainwater";

describe("getRainwaterMonthRange", () => {
  it("berechnet Monatsgrenzen einschließlich Schaltjahr", () => {
    expect(getRainwaterMonthRange("2028-02")).toEqual({
      start: "2028-02-01",
      end: "2028-02-29",
      days: 29,
    });
    expect(getRainwaterMonthRange("2026-04")).toEqual({
      start: "2026-04-01",
      end: "2026-04-30",
      days: 30,
    });
  });

  it("lehnt ungültige Monate ab", () => {
    expect(() => getRainwaterMonthRange("2026-13")).toThrow(RangeError);
    expect(() => getRainwaterMonthRange("02/2026")).toThrow(RangeError);
    expect(() => getRainwaterMonthRange("1999-01")).toThrow(RangeError);
  });
});

describe("calculateRainwaterStatistics", () => {
  it("berechnet Dachertrag, Tankfüllung und Überlauf aus täglichen Niederschlagsdaten", () => {
    const result = calculateRainwaterStatistics([
      { date: "2026-04-01", precipitationMm: 10 },
      { date: "2026-04-02", precipitationMm: 5 },
      { date: "2026-04-03", precipitationMm: 0 },
    ], {
      roofAreaM2: 100,
      tankCapacityLiters: 1000,
      runoffCoefficient: 0.8,
    });

    expect(result.days[0]).toMatchObject({
      precipitationLiters: 1000,
      collectableLiters: 800,
      tankFillLiters: 800,
      overflowLiters: 0,
    });
    expect(result.days[1]).toMatchObject({
      precipitationLiters: 500,
      collectableLiters: 400,
      tankFillLiters: 1000,
      overflowLiters: 200,
    });
    expect(result.summary).toEqual({
      precipitationMm: 15,
      precipitationLiters: 1500,
      collectableLiters: 1200,
      tankFillLiters: 1000,
      overflowLiters: 200,
      tankUtilizationPercent: 100,
      rainyDays: 2,
      maxDailyCollectableLiters: 800,
    });
    expect(result.summary.collectableLiters).toBe(
      result.summary.tankFillLiters + result.summary.overflowLiters,
    );
  });

  it("berücksichtigt den Abflussbeiwert und leere Monate", () => {
    const result = calculateRainwaterStatistics([], {
      roofAreaM2: 50,
      tankCapacityLiters: 500,
      runoffCoefficient: 0.85,
    });

    expect(result.days).toEqual([]);
    expect(result.summary).toMatchObject({
      precipitationMm: 0,
      collectableLiters: 0,
      tankFillLiters: 0,
      tankUtilizationPercent: 0,
      rainyDays: 0,
    });
  });

  it("lehnt negative Niederschlagswerte und ungültige Einstellungen ab", () => {
    const settings = { roofAreaM2: 100, tankCapacityLiters: 1000, runoffCoefficient: 0.85 };
    expect(() => calculateRainwaterStatistics([
      { date: "2026-04-01", precipitationMm: -1 },
    ], settings)).toThrow(RangeError);
    expect(() => calculateRainwaterStatistics([], {
      ...settings,
      runoffCoefficient: 1.1,
    })).toThrow(RangeError);
  });
});
