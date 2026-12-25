import { describe, expect, it } from "vitest";
import {
  DEFAULT_SEASON_FILTER,
  clampDateToRange,
  filterPlantsForDate,
  getDateFromDayOfYear,
  getDayOfYear,
  getDaysInYear,
  getSeasonRange,
  isPlantInBedOnDate,
  shiftDateToYear,
} from "./garden-seasons";

describe("garden seasons", () => {
  it("verwendet standardmäßig alle Saisons und definierte Jahresgrenzen", () => {
    expect(DEFAULT_SEASON_FILTER).toBe("alle");
    expect(getSeasonRange(2026, "alle")).toEqual({ start: "2026-01-01", end: "2026-12-31" });
    expect(getSeasonRange(2026, "vorsaison")).toEqual({ start: "2026-01-01", end: "2026-04-30" });
    expect(getSeasonRange(2026, "hauptsaison")).toEqual({ start: "2026-05-01", end: "2026-07-31" });
    expect(getSeasonRange(2026, "nachsaison")).toEqual({ start: "2026-08-01", end: "2026-11-30" });
  });

  it("rechnet Datumsregler auch in Schaltjahren korrekt um", () => {
    expect(getDaysInYear(2024)).toBe(366);
    expect(getDaysInYear(2023)).toBe(365);
    expect(getDayOfYear("2024-02-29")).toBe(60);
    expect(getDateFromDayOfYear(2024, 60)).toBe("2024-02-29");
    expect(getDateFromDayOfYear(2023, 60)).toBe("2023-03-01");
    expect(getDateFromDayOfYear(2024, 366)).toBe("2024-12-31");
  });

  it("berücksichtigt Start und Ende der Beetbelegung einschließlich und offene Enden", () => {
    const plant = { planted: "2026-05-01", bedUntil: "2026-09-30" };
    expect(isPlantInBedOnDate(plant, "2026-04-30")).toBe(false);
    expect(isPlantInBedOnDate(plant, "2026-05-01")).toBe(true);
    expect(isPlantInBedOnDate(plant, "2026-09-30")).toBe(true);
    expect(isPlantInBedOnDate(plant, "2026-10-01")).toBe(false);
    expect(isPlantInBedOnDate({ planted: "2026-05-01", bedUntil: null }, "2027-01-01")).toBe(true);
  });

  it("filtert Folgekulturen im selben Beet nach dem gewählten Datum", () => {
    const plants = [
      { name: "Spinat", planted: "2026-03-01", bedUntil: "2026-04-30" },
      { name: "Tomate", planted: "2026-05-01", bedUntil: "2026-09-30" },
      { name: "Feldsalat", planted: "2026-10-01", bedUntil: "2026-11-30" },
    ];
    expect(filterPlantsForDate(plants, "2026-04-30").map((plant) => plant.name)).toEqual(["Spinat"]);
    expect(filterPlantsForDate(plants, "2026-05-01").map((plant) => plant.name)).toEqual(["Tomate"]);
    expect(filterPlantsForDate(plants, "2026-11-30").map((plant) => plant.name)).toEqual(["Feldsalat"]);
    expect(filterPlantsForDate(plants, "2026-12-01")).toEqual([]);
  });

  it("begrenzt Datumswechsel auf den aktiven Saisonbereich und behandelt den 29. Februar", () => {
    expect(clampDateToRange("2026-12-25", getSeasonRange(2026, "hauptsaison"))).toBe("2026-07-31");
    expect(clampDateToRange("2026-01-01", getSeasonRange(2026, "nachsaison"))).toBe("2026-08-01");
    expect(shiftDateToYear("2024-02-29", 2023)).toBe("2023-02-28");
    expect(shiftDateToYear("2024-02-29", 2028)).toBe("2028-02-29");
  });
});
