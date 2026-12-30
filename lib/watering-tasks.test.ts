import { describe, expect, it } from "vitest";
import {
  calculateWateringLiters,
  getBedAreaM2,
  getDailyWateringTasks,
} from "./watering-tasks";
import type { WeatherData } from "./weather";

const weather: WeatherData = {
  timezone: "UTC",
  current: {
    temperature: 24,
    humidity: 50,
    precipitation: 0,
    windSpeed: 10,
    time: "2026-05-21T12:00",
  },
  daily: [
    { date: "2026-05-21", tempMax: 28, tempMin: 16, precipitation: 0, windMax: 12 },
    { date: "2026-05-22", tempMax: 29, tempMin: 17, precipitation: 0, windMax: 14 },
    { date: "2026-05-23", tempMax: 27, tempMin: 15, precipitation: 0, windMax: 10 },
  ],
};

describe("watering tasks", () => {
  it("berechnet die Beetfläche aus dem Raster", () => {
    expect(getBedAreaM2({ id: "bed-a", name: "Beet A", layoutWidth: 4, layoutHeight: 2 }, 25)).toBe(0.5);
  });

  it("berechnet Liter aus Fläche, Wasserbedarf, Temperatur und Regen", () => {
    expect(calculateWateringLiters({
      areaM2: 2,
      waterNeeds: "mittel",
      soilMoisture: "normal",
      day: { date: "2026-05-21", tempMax: 19, tempMin: 10, precipitation: 0, windMax: 10 },
    })).toBe(8);

    expect(calculateWateringLiters({
      areaM2: 2,
      waterNeeds: "mittel",
      soilMoisture: "normal",
      day: { date: "2026-05-21", tempMax: 30, tempMin: 18, precipitation: 1, windMax: 10 },
    })).toBe(10);
  });

  it("berücksichtigt Bodenfeuchte und rundet auf halbe Liter", () => {
    expect(calculateWateringLiters({
      areaM2: 2,
      waterNeeds: "mittel",
      soilMoisture: "feucht",
      day: { date: "2026-05-21", tempMax: 19, tempMin: 10, precipitation: 0, windMax: 10 },
    })).toBe(4);

    expect(calculateWateringLiters({
      areaM2: 2,
      waterNeeds: "hoch",
      soilMoisture: "nass",
      day: { date: "2026-05-21", tempMax: 30, tempMin: 18, precipitation: 0, windMax: 10 },
    })).toBe(0);
  });

  it("bündelt aktive Pflanzen pro Beet und übernimmt den Tagesstatus", () => {
    const result = getDailyWateringTasks({
      beds: [
        { id: "bed-a", name: "Beet A", layoutWidth: 4, layoutHeight: 2, soilMoisture: "normal", wateringEnabled: true },
        { id: "bed-b", name: "Beet B", layoutWidth: 2, layoutHeight: 2, soilMoisture: "nass", wateringEnabled: false },
      ],
      plants: [
        { id: "plant-1", name: "Salat", bedId: "bed-a", waterNeeds: "niedrig", planted: "2026-05-01" },
        { id: "plant-2", name: "Gurke", bedId: "bed-a", waterNeeds: "hoch", planted: "2026-05-01" },
        { id: "plant-3", name: "Tomate", bedId: "bed-b", waterNeeds: "hoch", planted: "2026-05-01" },
      ],
      weather,
      storedTasks: [{ bedId: "bed-a", date: "2026-05-21", status: "skipped", liters: 4 }],
      date: "2026-05-21",
      gridCellSizeCm: 25,
    });

    expect(result).toHaveLength(2);
    expect(result[0]).toMatchObject({
      bedId: "bed-a",
      status: "skipped",
      level: "hoch",
      liters: 2.5,
      plantNames: ["Salat", "Gurke"],
    });
    expect(result[1]).toMatchObject({ bedId: "bed-b", enabled: false, liters: 0 });
  });

  it("berücksichtigt nur Pflanzen, die am Aufgabendatum wirklich im Beet sind", () => {
    const result = getDailyWateringTasks({
      beds: [{ id: "bed-a", name: "Beet A", layoutWidth: 4, layoutHeight: 2, soilMoisture: "normal" }],
      plants: [
        { id: "old", name: "Alter Salat", bedId: "bed-a", waterNeeds: "hoch", planted: "2026-01-01", bedUntil: "2026-05-01" },
        { id: "active", name: "Knoblauch", bedId: "bed-a", waterNeeds: "niedrig", planted: "2026-05-10", variety: "Weißknoblauch" },
        { id: "future", name: "Tomate", bedId: "bed-a", waterNeeds: "hoch", planted: "2026-06-01" },
      ],
      weather,
      date: "2026-05-21",
    });

    expect(result).toHaveLength(1);
    expect(result[0].plantNames).toEqual(["Knoblauch (Weißknoblauch)"]);
    expect(result[0].liters).toBe(1.5);
  });

  it("berechnet Mischbeete aus den einzelnen Pflanzen statt pauschal mit dem höchsten Bedarf", () => {
    const result = getDailyWateringTasks({
      beds: [{ id: "bed-a", name: "Beet A", layoutWidth: 4, layoutHeight: 2, soilMoisture: "normal" }],
      plants: [
        { id: "garlic", name: "Knoblauch", bedId: "bed-a", waterNeeds: "niedrig", planted: "2026-05-01" },
        { id: "potato", name: "Kartoffel", bedId: "bed-a", waterNeeds: "hoch", planted: "2026-05-01" },
        { id: "onion", name: "Zwiebel", bedId: "bed-a", waterNeeds: "mittel", planted: "2026-05-01" },
      ],
      weather,
      date: "2026-05-21",
    });

    expect(result).toHaveLength(1);
    expect(result[0].liters).toBe(2.5);
    expect(result[0].plantNames).toEqual(["Knoblauch", "Kartoffel", "Zwiebel"]);
  });

  it("lässt Beete ohne aktive Pflanzen aus", () => {
    expect(getDailyWateringTasks({
      beds: [{ id: "bed-a", name: "Beet A" }],
      plants: [],
      weather,
      date: "2026-05-21",
    })).toEqual([]);
  });
});
