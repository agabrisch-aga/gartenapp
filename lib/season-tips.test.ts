import { describe, expect, it } from "vitest";
import { getSeasonTips, seasonTips } from "./season-tips";

describe("seasonTips", () => {
  it("bietet für jeden Monat drei unterschiedliche und verlinkte Tipps", () => {
    for (let month = 1; month <= 12; month += 1) {
      const tips = getSeasonTips(new Date(2027, month - 1, 15, 12));
      expect(tips, `Monat ${month}`).toHaveLength(3);
      expect(new Set(tips.map((tip) => tip.id)).size).toBe(3);
      for (const tip of tips) {
        expect(tip.months).toContain(month);
        expect(tip.href.startsWith("/")).toBe(true);
        expect(tip.description.length).toBeGreaterThan(30);
      }
    }
  });

  it("hat global eindeutige IDs und gültige Monatsangaben", () => {
    expect(new Set(seasonTips.map((tip) => tip.id)).size).toBe(seasonTips.length);
    for (const tip of seasonTips) {
      expect(tip.months.length).toBeGreaterThan(0);
      for (const month of tip.months) {
        expect(month).toBeGreaterThanOrEqual(1);
        expect(month).toBeLessThanOrEqual(12);
      }
    }
  });

  it("berücksichtigt das Limit und liefert passende saisonale Inhalte", () => {
    expect(getSeasonTips(new Date(2027, 4, 15, 12), 2)).toHaveLength(2);
    expect(getSeasonTips(new Date(2027, 4, 15, 12), 0)).toEqual([]);
    expect(getSeasonTips(new Date(2027, 4, 15, 12)).some((tip) => tip.id === "may-plant")).toBe(true);
    expect(getSeasonTips(new Date(2027, 11, 15, 12)).some((tip) => tip.href === "/import")).toBe(true);
  });
});
