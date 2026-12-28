import { describe, expect, it } from "vitest";
import { dailyTipCatalog, getDailyTip } from "./daily-tips";

describe("dailyTips", () => {
  it("hält eindeutige IDs und öffentliche Quellen für alle Tipps bereit", () => {
    expect(new Set(dailyTipCatalog.map((tip) => tip.id)).size).toBe(dailyTipCatalog.length);
    for (const tip of dailyTipCatalog) {
      expect(tip.sourceUrl.startsWith("https://")).toBe(true);
      expect(tip.description.length).toBeGreaterThan(30);
      expect(tip.href.startsWith("/")).toBe(true);
    }
  });

  it("ordnet einen geplanten Pflanzennamen dem passenden Internet-Tipp zu", () => {
    const tip = getDailyTip({
      date: new Date("2027-04-15T12:00:00.000Z"),
      plants: [{ name: "Gurke ‘Marketmore’", status: "geplant" }],
    });

    expect(tip.id).toBe("cucumber-water");
    expect(tip.matchedName).toBe("Gurke ‘Marketmore’");
    expect(tip.isFallback).toBe(false);
    expect(tip.sourceUrl).toBe("https://www.mein-schoener-garten.de/gartenpraxis/nutzgaerten/gurken-waessern-35726");
  });

  it("berücksichtigt Saatgut und rotiert zwischen passenden Tipps", () => {
    const tips = Array.from({ length: 4 }, (_, index) => getDailyTip({
      date: new Date(Date.UTC(2027, 3, 15 + index)),
      seeds: [{ name: "Gemüse", category: "Tomate", variety: "Primabella" }],
    }));

    expect(tips.some((tip) => tip.id === "tomato-water")).toBe(true);
    expect(tips.some((tip) => tip.id === "seed-germination")).toBe(true);
    expect(tips.every((tip) => tip.matchedName !== null && !tip.isFallback)).toBe(true);
  });

  it("liefert bei unbekannten Pflanzen einen benannten öffentlichen Fallback", () => {
    const tips = Array.from({ length: 2 }, (_, index) => getDailyTip({
      date: new Date(Date.UTC(2027, 0, 10 + index)),
      plants: [{ name: "Unbekannte Zierpflanze", status: "geplant" }],
    }));

    expect(tips.every((tip) => tip.isFallback && tip.matchedName === "Unbekannte Zierpflanze")).toBe(true);
    expect(tips.every((tip) => tip.sourceUrl.startsWith("https://"))).toBe(true);
    expect(new Set(tips.map((tip) => tip.id)).size).toBe(2);
  });

  it("bleibt ohne Gartendaten allgemein", () => {
    const tip = getDailyTip({ date: new Date("2027-01-10T12:00:00.000Z") });

    expect(tip.isFallback).toBe(true);
    expect(tip.matchedName).toBeNull();
  });

  it("wählt für dasselbe Datum und dieselben Daten immer denselben Tipp", () => {
    const input = {
      date: new Date("2027-06-01T23:30:00.000Z"),
      plants: [{ name: "Basilikum", status: "wachsend" }],
      seeds: [{ name: "Bohne", category: "Gemüse", variety: null }],
    };

    expect(getDailyTip(input)).toEqual(getDailyTip(input));
    expect(getDailyTip(input).date).toBe("2027-06-01");
  });
});
