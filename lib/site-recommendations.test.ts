import { describe, expect, it } from "vitest";
import { plantLibrary } from "./plant-library";
import { getSiteRecommendations, recommendPlantForSite } from "./site-recommendations";

function libraryPlant(id: string) {
  const plant = plantLibrary.find((item) => item.id === id);
  if (!plant) throw new Error(`Pflanze fehlt: ${id}`);
  return plant;
}

describe("site recommendations", () => {
  it("zeigt bei fehlenden Pflichtangaben keine Scheinbewertung", () => {
    const result = recommendPlantForSite(libraryPlant("tomate"), {});
    expect(result.score).toBeNull();
    expect(result.rating).toBe("unbekannt");
    expect(result.missing).toEqual(expect.arrayContaining(["Sonne", "Bodenfeuchte"]));
  });

  it("bewertet einen sonnigen, normal feuchten Standort für Tomaten als sehr gut", () => {
    const result = recommendPlantForSite(libraryPlant("tomate"), {
      sunExposure: "sonnig",
      soilMoisture: "normal",
      soilType: "lehmig",
      plants: [{ name: "Basilikum" }],
    });
    expect(result.score).toBe(100);
    expect(result.rating).toBe("sehr-gut");
    expect(result.warnings.join(" ")).toContain("Frostempfindlich");
    expect(result.reasons.join(" ")).toContain("Begleitpflanze");
  });

  it("warnt bei ungeeignetem Licht und Staunässe", () => {
    const tomato = recommendPlantForSite(libraryPlant("tomate"), {
      sunExposure: "schattig",
      soilMoisture: "nass",
    });
    expect(tomato.rating).toBe("ungeeignet");
    expect(tomato.warnings.join(" ")).toContain("Lichtanteil");
    expect(tomato.warnings.join(" ")).toContain("Staunässe");

    const lavender = recommendPlantForSite(libraryPlant("lavendel"), {
      sunExposure: "sonnig",
      soilMoisture: "nass",
    });
    expect(lavender.warnings.join(" ")).toContain("Staunässe");
  });

  it("berücksichtigt optionale Bodenart und Pflanzabstand", () => {
    const result = recommendPlantForSite(
      libraryPlant("tomate"),
      { sunExposure: "sonnig", soilMoisture: "normal", soilType: "sandig" },
      25,
      { layoutX: 0, layoutY: 0, layoutWidth: 1, layoutHeight: 2 },
    );
    expect(result.warnings.join(" ")).toContain("Bodenart prüfen");
    expect(result.warnings.join(" ")).toContain("Pflanzabstand");
  });

  it("sortiert passende Pflanzen vor weniger passenden", () => {
    const recommendations = getSiteRecommendations({ sunExposure: "halbschattig", soilMoisture: "normal" });
    const salat = recommendations.find((item) => item.plant.id === "salat");
    const tomate = recommendations.find((item) => item.plant.id === "tomate");
    expect(recommendations[0].score).toBe(100);
    expect(salat?.score).toBeGreaterThan(tomate?.score ?? 0);
    expect(recommendations[0].score).toBeGreaterThanOrEqual(recommendations.at(-1)?.score ?? 0);
  });
});
