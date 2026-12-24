import { getLayoutSize, type BedLayout } from "./bed-layout";
import { formatCentimeters } from "./garden-grid";
import { plantLibrary, type LibraryPlant } from "./plant-library";

export type RecommendationRating = "sehr-gut" | "gut" | "eingeschraenkt" | "ungeeignet" | "unbekannt";

export type SiteRecommendation = {
  plant: LibraryPlant;
  score: number | null;
  rating: RecommendationRating;
  reasons: string[];
  warnings: string[];
  missing: string[];
};

export type RecommendationBed = {
  sunExposure?: string | null;
  soilMoisture?: string | null;
  soilType?: string | null;
  plants?: Array<{ name: string }>;
};

const sunScores: Record<string, Record<string, number>> = {
  sonnig: { sonnig: 30, halbschattig: 12, schattig: 0 },
  halbschattig: { sonnig: 24, halbschattig: 30, schattig: 18 },
  schattig: { sonnig: 12, halbschattig: 24, schattig: 30 },
};

const waterScores: Record<string, Record<string, number>> = {
  niedrig: { trocken: 25, normal: 20, feucht: 8, nass: 0 },
  mittel: { trocken: 12, normal: 25, feucht: 20, nass: 5 },
  hoch: { trocken: 5, normal: 18, feucht: 25, nass: 15 },
};

export const recommendationRatingLabels: Record<RecommendationRating, string> = {
  "sehr-gut": "Sehr gut geeignet",
  gut: "Gut geeignet",
  eingeschraenkt: "Eingeschränkt geeignet",
  ungeeignet: "Eher ungeeignet",
  unbekannt: "Angaben fehlen",
};

function normalize(value: string | null | undefined) {
  return (value ?? "").trim().toLocaleLowerCase("de");
}

function ratingForScore(score: number): RecommendationRating {
  if (score >= 80) return "sehr-gut";
  if (score >= 60) return "gut";
  if (score >= 40) return "eingeschraenkt";
  return "ungeeignet";
}

export function recommendPlantForSite(
  plant: LibraryPlant,
  bed: RecommendationBed,
  gridCellSizeCm?: number | null,
  layout?: BedLayout,
): SiteRecommendation {
  const reasons: string[] = [];
  const warnings: string[] = [];
  const missing: string[] = [];
  const sunExposure = normalize(bed.sunExposure);
  const soilMoisture = normalize(bed.soilMoisture);

  if (!sunExposure) missing.push("Sonne");
  if (!soilMoisture) missing.push("Bodenfeuchte");
  if (!normalize(bed.soilType)) missing.push("Bodenart (optional)");

  if (!sunExposure || !soilMoisture) {
    return { plant, score: null, rating: "unbekannt", reasons, warnings, missing };
  }

  const sunScore = sunScores[plant.sunNeed]?.[sunExposure] ?? 0;
  const waterScore = waterScores[plant.waterNeeds]?.[soilMoisture] ?? 0;
  const score = Math.round(((sunScore + waterScore) / 55) * 100);
  reasons.push(`Sonne: ${bed.sunExposure} bei Bedarf „${plant.sunNeed}“.`);
  reasons.push(`Boden: ${bed.soilMoisture} bei Wasserbedarf „${plant.waterNeeds}“.`);

  if (sunScore === 0) {
    warnings.push("Der Lichtanteil passt nicht zum Sonnenbedarf dieser Pflanze.");
  } else if (sunScore < 20) {
    warnings.push("Die Lichtverhältnisse sind nur bedingt passend.");
  }
  if (soilMoisture === "nass" && plant.waterNeeds !== "hoch") {
    warnings.push("Staunässe kann bei dieser Pflanze Wurzelschäden begünstigen.");
  }
  if (plant.frostSensitive) {
    warnings.push("Frostempfindlich: erst nach den letzten Frösten ins Beet setzen.");
  }

  const soilType = normalize(bed.soilType);
  if (soilType && plant.soilTypes?.length) {
    const matches = plant.soilTypes.some((candidate) => soilType.includes(normalize(candidate)));
    if (matches) {
      reasons.push(`Die Bodenart passt zu den bekannten Anforderungen (${plant.soilTypes.join(", ")}).`);
    } else {
      warnings.push(`Bodenart prüfen: bekannt sind vor allem ${plant.soilTypes.join(", ")}.`);
    }
  }

  const spacingCm = Number.parseFloat(plant.spacing);
  if (gridCellSizeCm && layout && Number.isFinite(spacingCm)) {
    const size = getLayoutSize(layout);
    const widthCm = size.width * gridCellSizeCm;
    const heightCm = size.height * gridCellSizeCm;
    if (widthCm < spacingCm || heightCm < spacingCm) {
      warnings.push(`Das Beet ist mit ${formatCentimeters(widthCm)} × ${formatCentimeters(heightCm)} kleiner als der empfohlene Pflanzabstand von ${spacingCm} cm.`);
    }
  }

  const existingNames = (bed.plants ?? []).map((item) => normalize(item.name));
  const companion = normalize(plant.companion);
  if (companion && existingNames.some((name) => name.includes(companion) || companion.includes(name))) {
    reasons.push(`Die vorhandene Begleitpflanze ${plant.companion} passt dazu.`);
  }

  return { plant, score, rating: ratingForScore(score), reasons, warnings, missing };
}

export function getSiteRecommendations(
  bed: RecommendationBed,
  gridCellSizeCm?: number | null,
  layout?: BedLayout,
) {
  return plantLibrary
    .map((plant) => recommendPlantForSite(plant, bed, gridCellSizeCm, layout))
    .sort((a, b) => (b.score ?? -1) - (a.score ?? -1) || a.plant.name.localeCompare(b.plant.name, "de"));
}
