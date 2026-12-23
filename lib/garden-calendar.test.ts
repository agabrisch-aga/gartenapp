import { describe, expect, it } from "vitest";
import {
  formatMonthRange,
  getCalendarEventsForDate,
  getCalendarReminderCandidates,
  getCalendarReminderKey,
  getMonthRangeDates,
  selectNewCalendarReminders,
  type CalendarPlant,
} from "./garden-calendar";

const tomato: CalendarPlant = {
  id: "tomate-1",
  name: "Tomate Primabella",
  planted: "2026-05-10",
  harvestStart: "2026-07-01",
  harvestEnd: "2026-09-30",
};

describe("Kulturzeiträume", () => {
  it("berechnet Monatsgrenzen einschließlich Schaltjahr", () => {
    expect(getMonthRangeDates(2028, { start: 2, end: 2 })).toEqual({
      start: "2028-02-01",
      end: "2028-02-29",
    });
    expect(formatMonthRange({ start: 2, end: 4 })).toBe("Feb.–Apr.");
    expect(formatMonthRange({ start: 5, end: 5 })).toBe("Mai");
  });

  it("lehnt ungültige Jahre ab", () => {
    expect(() => getMonthRangeDates(99, { start: 1, end: 2 })).toThrow(RangeError);
  });
});

describe("getCalendarEventsForDate", () => {
  it("unterscheidet Aussaat-Empfehlungen von eingetragenen Daten", () => {
    const sowing = getCalendarEventsForDate("2026-03-15", [tomato], []);
    expect(sowing).toHaveLength(1);
    expect(sowing[0]).toMatchObject({ category: "aussaat", source: "empfehlung" });

    const planting = getCalendarEventsForDate("2026-05-10", [tomato], []);
    expect(planting).toHaveLength(2);
    expect(planting.map((event) => event.source).sort()).toEqual(["eingetragen", "empfehlung"]);
  });

  it("zeigt empfohlene und eingetragene Erntezeiträume getrennt", () => {
    const events = getCalendarEventsForDate("2026-07-15", [tomato], []);

    expect(events).toHaveLength(2);
    expect(events.every((event) => event.category === "ernte")).toBe(true);
    expect(events.map((event) => event.source).sort()).toEqual(["eingetragen", "empfehlung"]);
  });

  it("behält eigene Daten unbekannter Pflanzen und tatsächliche Ernten bei", () => {
    const ownPlant: CalendarPlant = {
      id: "eigen-1",
      name: "Eigene Sorte",
      planted: "2026-05-10",
      harvestStart: null,
      harvestEnd: null,
    };
    const events = getCalendarEventsForDate("2026-05-10", [ownPlant], [{
      id: "ernte-1",
      date: "2026-05-10",
      quantity: 1.25,
      plant: { name: "Eigene Sorte" },
    }]);

    expect(events.map((event) => event.source).sort()).toEqual(["eingetragen", "geerntet"]);
    expect(events.some((event) => event.title.includes("1,3") || event.title.includes("1.3"))).toBe(true);
  });
});

describe("getCalendarReminderCandidates", () => {
  it("liefert nur Vorschläge des ausgewählten Monats", () => {
    const candidates = getCalendarReminderCandidates("2026-05", [tomato]);

    expect(candidates).toHaveLength(2);
    expect(candidates.map((candidate) => candidate.date)).toEqual(["2026-05-01", "2026-05-10"]);
    expect(candidates.map((candidate) => candidate.source).sort()).toEqual(["eingetragen", "empfehlung"]);
    expect(getCalendarReminderCandidates("2026-01", [tomato])).toEqual([]);
  });

  it("begrenzt Erinnerungen auf 100 Zeichen", () => {
    const candidates = getCalendarReminderCandidates("2026-05", [{
      ...tomato,
      name: "T".repeat(100),
    }]);

    expect(candidates.length).toBeGreaterThan(0);
    expect(candidates.every((candidate) => candidate.title.length <= 100)).toBe(true);
  });

  it("erkennt Duplikate unabhängig von Großschreibung und Leerzeichen", () => {
    expect(getCalendarReminderKey("  Tomate säen ", "2026-05-01", "samen"))
      .toBe(getCalendarReminderKey("tomate säen", "2026-05-01", "samen"));
  });

  it("filtert vorhandene und mehrfach ausgewählte Erinnerungen", () => {
    const items = [
      { title: "Tomate säen", date: "2026-05-01", type: "samen" },
      { title: "tomate säen", date: "2026-05-01", type: "samen" },
      { title: "Tomate pflanzen", date: "2026-05-15", type: "pflege" },
    ];
    const result = selectNewCalendarReminders(items, [items[0]]);

    expect(result.skipped).toBe(2);
    expect(result.items).toEqual([items[2]]);
  });
});
