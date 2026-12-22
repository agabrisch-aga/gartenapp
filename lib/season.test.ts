import { describe, expect, it } from "vitest";
import { getSeasonInfo } from "./season";

function date(year: number, month: number, day: number) {
  return new Date(year, month - 1, day, 12);
}

describe("getSeasonInfo", () => {
  it("berechnet den Fortschritt innerhalb der meteorologischen Saison", () => {
    expect(getSeasonInfo(date(2027, 4, 15))).toMatchObject({
      key: "spring",
      label: "Frühjahr",
      elapsedDays: 46,
      daysInSeason: 92,
      progress: 50,
    });
  });

  it("wechselt die Jahreszeiten an den Monatsgrenzen", () => {
    expect(getSeasonInfo(date(2027, 2, 28)).key).toBe("winter");
    expect(getSeasonInfo(date(2027, 3, 1)).key).toBe("spring");
    expect(getSeasonInfo(date(2027, 5, 31)).key).toBe("spring");
    expect(getSeasonInfo(date(2027, 6, 1)).key).toBe("summer");
    expect(getSeasonInfo(date(2027, 8, 31)).key).toBe("summer");
    expect(getSeasonInfo(date(2027, 9, 1)).key).toBe("autumn");
    expect(getSeasonInfo(date(2027, 11, 30)).key).toBe("autumn");
    expect(getSeasonInfo(date(2027, 12, 1)).key).toBe("winter");
  });

  it("berücksichtigt den Winter über den Jahreswechsel und Schaltjahre", () => {
    expect(getSeasonInfo(date(2026, 12, 1))).toMatchObject({
      key: "winter",
      elapsedDays: 1,
      daysInSeason: 90,
    });
    expect(getSeasonInfo(date(2027, 12, 1))).toMatchObject({
      key: "winter",
      elapsedDays: 1,
      daysInSeason: 91,
    });
    expect(getSeasonInfo(date(2028, 2, 29))).toMatchObject({
      key: "winter",
      elapsedDays: 91,
      daysInSeason: 91,
      progress: 100,
      daysRemaining: 0,
    });
  });

  it("verwendet ISO-Kalenderwochen auch am Jahreswechsel", () => {
    expect(getSeasonInfo(date(2026, 1, 1)).week).toBe(1);
    expect(getSeasonInfo(date(2024, 12, 30)).week).toBe(1);
  });

  it("weist ungültige Datumswerte zurück", () => {
    expect(() => getSeasonInfo(new Date("invalid"))).toThrow("Ungültiges Datum.");
  });
});
