import { describe, expect, it } from "vitest";
import type { Bed, PlantWithBed, Reminder } from "@/types";
import { compareBeds, filterPlants, getDueReminders } from "./garden-view";

function reminder(id: string, date: string, done = false): Reminder {
  return {
    id,
    gardenId: "garden",
    title: id,
    date,
    type: "pflege",
    done,
    priority: "normal",
    createdAt: "2026-01-01T00:00:00Z",
  };
}

describe("garden view helpers", () => {
  it("sortiert Beete stabil und zeigt nur offene fällige Aufgaben", () => {
    const beds = [
      { id: "2", name: "Zmorge", createdAt: "2026-01-02" },
      { id: "1", name: "Ähre", createdAt: "2026-01-01" },
    ] as Pick<Bed, "id" | "name" | "createdAt">[];
    expect(beds.sort(compareBeds).map((bed) => bed.id)).toEqual(["1", "2"]);

    const due = getDueReminders([
      reminder("später", "2026-06-03"),
      reminder("erledigt", "2026-06-01", true),
      reminder("heute", "2026-06-02"),
      reminder("überfällig", "2026-06-01"),
    ], "2026-06-02");
    expect(due.map((item) => item.id)).toEqual(["überfällig", "heute"]);
  });

  it("filtert Pflanzen nach vorhandenen Namen, Beeten und Pflegeangaben", () => {
    const plants = [
      {
        id: "1",
        name: "Tomate",
        bedId: "a",
        locationType: "beet",
        bed: { name: "Südbeet" },
        companion: "Basilikum",
        sunNeed: "sonnig",
        height: "80–120 cm",
        spacing: "40 cm",
      },
      {
        id: "2",
        name: "Salat",
        bedId: "b",
        locationType: "beet",
        bed: { name: "Nordbeet" },
        companion: null,
        sunNeed: "halbschatten",
        height: "20–30 cm",
        spacing: "20 cm",
      },
      {
        id: "3",
        name: "Minze",
        bedId: null,
        locationType: "topf",
        bed: null,
        companion: null,
        sunNeed: null,
        height: null,
        spacing: null,
      },
    ] as PlantWithBed[];
    expect(filterPlants(plants, "basilikum", "").map((plant) => plant.id)).toEqual(["1"]);
    expect(filterPlants(plants, "120", "").map((plant) => plant.id)).toEqual(["1"]);
    expect(filterPlants(plants, "", "b").map((plant) => plant.id)).toEqual(["2"]);
    expect(filterPlants(plants, "", "beet").map((plant) => plant.id)).toEqual(["1", "2"]);
    expect(filterPlants(plants, "tomate nordbeet", "").length).toBe(0);
    expect(filterPlants(plants, "", "topf").map((plant) => plant.id)).toEqual(["3"]);
    expect(filterPlants(plants, "topf", "").map((plant) => plant.id)).toEqual(["3"]);
  });
});
