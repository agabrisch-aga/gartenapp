import { describe, expect, it } from "vitest";
import {
  buildFahrplan,
  clampFahrplanInterval,
  getFahrplanBedGaps,
  getFahrplanFamily,
  getFahrplanHarvest,
  getFahrplanPosition,
  getFahrplanYear,
  mergeFahrplanIntervals,
  type FahrplanBed,
  type FahrplanPlant,
  type FahrplanReminder,
} from "./fahrplan";

function bed(id: string, name: string): FahrplanBed {
  return {
    id,
    name,
    layoutX: 0,
    layoutY: 0,
    layoutWidth: 4,
    layoutHeight: 4,
    sunExposure: "sonnig",
  };
}

function plant(id: string, values: Partial<FahrplanPlant> = {}): FahrplanPlant {
  return {
    id,
    name: id,
    bedId: "bed-1",
    planted: "2027-01-01",
    harvestStart: null,
    harvestEnd: null,
    bedUntil: null,
    status: "gepflanzt",
    category: "Gemüse",
    locationType: "beet",
    ...values,
  };
}

function reminder(id: string, title: string, date: string, values: Partial<FahrplanReminder> = {}): FahrplanReminder {
  return { id, title, date, priority: "normal", done: false, type: "pflege", ...values };
}

describe("Fahrplan-Datumslogik", () => {
  it("berechnet Schaltjahre, Positionen und Jahresbegrenzung", () => {
    const year = getFahrplanYear(2028);
    expect(year.days).toBe(366);
    expect(getFahrplanPosition("2028-01-01", year)).toBe(0);
    expect(getFahrplanPosition("2028-01-02", year)).toBeCloseTo((1 / 366) * 100);
    expect(clampFahrplanInterval({ start: "2027-12-01", end: "2028-01-10" }, year)).toEqual({ start: "2028-01-01", end: "2028-01-10" });
    expect(clampFahrplanInterval({ start: "2027-01-01", end: "2027-12-31" }, year)).toBeNull();
    expect(() => getFahrplanYear(1999)).toThrow(RangeError);
  });

  it("begrenzt Ernte auf den Belegungsrahmen", () => {
    const result = getFahrplanHarvest(plant("tomate", {
      planted: "2027-05-10",
      bedUntil: "2027-06-10",
      harvestStart: "2027-05-01",
      harvestEnd: "2027-07-01",
    }));
    expect(result).toEqual({ start: "2027-05-10", end: "2027-06-10" });
  });

  it("vereinigt Intervalle und filtert kurze Leerläufe", () => {
    expect(mergeFahrplanIntervals([
      { start: "2027-01-11", end: "2027-01-20" },
      { start: "2027-01-01", end: "2027-01-10" },
    ])).toEqual([{ start: "2027-01-01", end: "2027-01-20" }]);

    const gaps = getFahrplanBedGaps(
      { ...bed("bed-1", "B1 · Test"), code: "B1" },
      [
        plant("one", { planted: "2027-01-20", bedUntil: "2027-01-20" }),
        plant("two", { planted: "2027-01-25", bedUntil: "2027-01-25" }),
      ],
      getFahrplanYear(2027),
    );
    expect(gaps.find((gap) => gap.start === "2027-01-01")).toMatchObject({ end: "2027-01-19", days: 19 });
    expect(gaps.some((gap) => gap.start === "2027-01-21")).toBe(false);
  });
});

describe("buildFahrplan", () => {
  it("berechnet Kennzahlen, Familien, Vorlauf und offene Punkte", () => {
    const beds = [bed("bed-1", "B1 · Test"), bed("bed-2", "B2 · Leer")];
    const plants = [
      plant("tomate", {
        name: "Tomate Roma",
        planted: "2026-12-01",
        bedUntil: "2027-01-31",
        harvestStart: "2027-01-01",
        harvestEnd: "2027-01-15",
        category: "Tomaten",
      }),
      plant("moehre", {
        name: "Möhren",
        planted: "2027-03-01",
        bedUntil: "2027-03-31",
        status: "geplant",
      }),
      plant("ohne-platz", {
        name: "Testpflanze",
        bedId: null,
        locationType: null,
        planted: "2026-01-01",
        status: "geplant",
      }),
    ];
    const reminders = [
      reminder("chili-vor", "Chilis Welle 1 vorziehen", "2027-01-02", { priority: "hoch", type: "samen" }),
      reminder("chili-aus", "Chilis auspflanzen", "2027-05-15"),
      reminder("direkt", "Möhren säen (B1)", "2027-04-01", { type: "samen" }),
    ];
    const report = buildFahrplan({ year: 2027, beds, plants, reminders, referenceDate: "2026-12-27" });

    expect(report.summary).toMatchObject({
      bedCount: 2,
      totalArea: 2,
      plantCount: 3,
      inBeds: 2,
      outside: 1,
      reminderCount: 3,
      plannedCount: 2,
    });
    expect(report.preSowing[0]).toMatchObject({ weeks: 19, note: "braucht Pflanzenlicht" });
    expect(report.directSowing.map((item) => item.id)).toEqual(["direkt"]);
    expect(report.highPriorityReminders.map((item) => item.id)).toEqual(["chili-vor"]);
    expect(report.openPoints.overdue.map((item) => item.id)).toEqual(["ohne-platz"]);
    expect(report.openPoints.unassigned.map((item) => item.id)).toEqual(["ohne-platz"]);
    expect(report.openPoints.missingHarvest.length).toBeGreaterThan(0);
    expect(report.beds[0].plants.map((item) => item.family)).toEqual(["Tomaten", "Wurzeln"]);
    expect(report.beds[0].harvestWindow).toEqual({ start: "2027-01-01", end: "2027-01-15" });
    expect(report.alreadyInSoil.map((item) => item.id)).toEqual(["tomate", "ohne-platz"]);
    expect(report.categoryLegend.map((item) => item.family)).toEqual(["Tomaten", "Wurzeln"]);
    expect(getFahrplanFamily("Tomate")).toBe("Tomaten");
    expect(getFahrplanFamily("Tomaten")).toBe("Tomaten");
    expect(getFahrplanFamily("Gemüse", "Buschbohnen")).toBe("Hülsenfrüchte");
    expect(getFahrplanFamily("Gemüse", "Winterspinat")).toBe("Salat");
  });

  it("berechnet Wachstums-, Ernte- und Restabschnitte", () => {
    const report = buildFahrplan({
      year: 2027,
      beds: [bed("bed-1", "B1 · Test")],
      plants: [
        plant("komplett", {
          planted: "2027-03-01",
          harvestStart: "2027-05-01",
          harvestEnd: "2027-08-01",
          bedUntil: "2027-10-01",
          category: "Tomate",
        }),
        plant("ohne-start", {
          planted: "2027-03-01",
          harvestStart: null,
          harvestEnd: "2027-08-01",
          bedUntil: "2027-10-01",
        }),
      ],
      reminders: [],
      referenceDate: "2026-12-27",
    });
    const complete = report.beds[0].plants.find((item) => item.id === "komplett");
    const missingStart = report.beds[0].plants.find((item) => item.id === "ohne-start");

    expect(complete?.clippedGrowth).toEqual({ start: "2027-03-01", end: "2027-05-01" });
    expect(complete?.clippedHarvest).toEqual({ start: "2027-05-01", end: "2027-08-01" });
    expect(complete?.clippedRest).toEqual({ start: "2027-08-01", end: "2027-10-01" });
    expect(complete?.growthPosition).not.toBeNull();
    expect(complete?.harvestPosition).not.toBeNull();
    expect(complete?.restPosition).not.toBeNull();
    expect(missingStart?.clippedGrowth).toBeNull();
    expect(missingStart?.growthPosition).toBeNull();
    expect(missingStart?.clippedRest).toEqual({ start: "2027-08-01", end: "2027-10-01" });
  });

  it("fasst aufeinanderfolgende Wintermonate mit gleicher Belegung zusammen", () => {
    const beds = Array.from({ length: 16 }, (_, index) => bed(`bed-${index + 1}`, `B${index + 1} · Test`));
    const plants = [
      ...Array.from({ length: 5 }, (_, index) => plant(`ganzjahr-${index}`, {
        bedId: `bed-${index + 1}`,
        planted: "2027-01-01",
        bedUntil: "2027-12-31",
      })),
      ...Array.from({ length: 3 }, (_, index) => plant(`ab-maerz-${index}`, {
        bedId: `bed-${index + 6}`,
        planted: "2027-03-01",
        bedUntil: "2027-12-31",
      })),
      ...Array.from({ length: 8 }, (_, index) => plant(`sommer-${index}`, {
        bedId: `bed-${index + 9}`,
        planted: "2027-05-01",
        bedUntil: "2027-09-30",
      })),
    ];
    const report = buildFahrplan({ year: 2027, beds, plants, reminders: [], referenceDate: "2026-12-27" });

    expect(report.occupiedMonthly.slice(0, 3).map((month) => month.count)).toEqual([5, 5, 8]);
    expect(report.occupiedMonthly[4].count).toBe(16);
    expect(report.occupiedMonthly[9].count).toBe(8);
    expect(report.hints).toContain("Januar und Februar: nur 5 von 16 Beeten belegt.");
    expect(report.hints.some((hint) => hint.includes("Wintereinbruch: Im Jan."))).toBe(false);
    expect(report.hints.some((hint) => hint.includes("Wintereinbruch: Im Feb."))).toBe(false);
  });
});
