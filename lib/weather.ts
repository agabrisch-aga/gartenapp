import { findPlantLibraryEntry } from "./plant-library";
import { isPlantInBedOnDate } from "./garden-seasons";
import { getPlantLocationLabel } from "./plant-locations";

export type CurrentWeather = {
  temperature: number;
  humidity: number;
  precipitation: number;
  windSpeed: number;
  time: string;
};

export type DailyForecast = {
  date: string;
  tempMax: number;
  tempMin: number;
  precipitation: number;
  windMax: number;
};

export type WeatherData = {
  timezone: string;
  current: CurrentWeather;
  daily: DailyForecast[];
};

export type WateringRecommendation = {
  level: "hoch" | "normal" | "niedrig";
  text: string;
  reasons: string[];
};

export type WeatherWarning = {
  type: "frost" | "heat" | "storm";
  severity: "info" | "warning" | "error";
  title: string;
  message: string;
  date: string;
};

export type WateringPlant = {
  id: string;
  name: string;
  waterNeeds: string;
  bed: {
    id: string;
    name: string;
    soilMoisture: string | null;
  } | null;
  locationType?: string | null;
};

export type BedWateringRecommendation = WateringRecommendation & {
  bedId: string;
  bedName: string;
  plantNames: string[];
  soilMoisture: string | null;
};

export type WeatherPlant = {
  id: string;
  name: string;
  bed: { name: string } | null;
  locationType?: string | null;
  planted: string;
  bedUntil?: string | null;
};

const waterNeedRank: Record<string, number> = { niedrig: 0, mittel: 1, hoch: 2 };
const levelRank: Record<WateringRecommendation["level"], number> = { niedrig: 0, normal: 1, hoch: 2 };

export function getWateringRecommendation(
  waterNeeds: string,
  daily: DailyForecast[],
  soilMoisture?: string | null,
): WateringRecommendation {
  const nextTwoDays = daily.slice(0, 2);
  const rain = nextTwoDays.reduce((sum, day) => sum + day.precipitation, 0);
  const maxTemperature = Math.max(
    0,
    ...daily.slice(0, 3).map((day) => day.tempMax),
  );
  const reasons = [
    `Wasserbedarf: ${waterNeeds}`,
    `Regenprognose: ${rain.toFixed(1)} mm in den nächsten 2 Tagen`,
    `Höchsttemperatur: ${maxTemperature} °C in den nächsten 3 Tagen`,
  ];
  if (soilMoisture) {
    reasons.unshift(`Bodenfeuchte: ${soilMoisture}`);
  }

  if (soilMoisture === "nass") {
    return {
      level: "niedrig",
      text: "Die Erde ist als nass eingetragen. Vor jedem Gießen prüfen, ob sie noch feucht ist und ob Wasser ablaufen kann.",
      reasons,
    };
  }

  if (soilMoisture === "feucht" && (rain >= 2 || maxTemperature < 25)) {
    return {
      level: "niedrig",
      text: "Die Erde ist als feucht eingetragen. Erst bei spürbar trockener Oberfläche nachgießen.",
      reasons,
    };
  }

  if (soilMoisture === "trocken") {
    return {
      level: waterNeeds === "hoch" && maxTemperature >= 25 ? "hoch" : "normal",
      text: "Die Erde ist als trocken eingetragen. Jetzt prüfen und bei Bedarf gießen; die Regenprognose allein reicht nicht als Entscheidung.",
      reasons,
    };
  }

  if (rain >= 5) {
    return {
      level: "niedrig",
      text: "Regen kann einen Teil des Bedarfs decken. Die Erde trotzdem kontrollieren und nur bei Bedarf zusätzlich gießen.",
      reasons,
    };
  }

  if (waterNeeds === "hoch" && maxTemperature >= 25) {
    return {
      level: "hoch",
      text: "Hoher Wasserbedarf und warme Tage – täglich die Erde prüfen und bei Trockenheit gießen.",
      reasons,
    };
  }

  if (waterNeeds === "mittel" && maxTemperature >= 20) {
    return {
      level: "normal",
      text: "Mittlerer Wasserbedarf und warme Tage – regelmäßig die Erde prüfen und nach Bedarf gießen.",
      reasons,
    };
  }

  if (waterNeeds === "niedrig" && maxTemperature >= 20) {
    return {
      level: "niedrig",
      text: "Niedriger Wasserbedarf – nur bei trockener Erde gießen.",
      reasons,
    };
  }

  return {
    level: "normal",
    text: "Milde Wetterlage – Bewässerung nach Bodenfeuchte und Bedarf.",
    reasons,
  };
}

export function getBedWateringRecommendations(
  plants: WateringPlant[],
  daily: DailyForecast[],
): BedWateringRecommendation[] {
  const groups = new Map<string, { bed: NonNullable<WateringPlant["bed"]>; plants: WateringPlant[] }>();

  for (const plant of plants) {
    if (!plant.bed) {
      continue;
    }
    const group = groups.get(plant.bed.id) ?? { bed: plant.bed, plants: [] };
    group.plants.push(plant);
    groups.set(plant.bed.id, group);
  }

  return [...groups.values()].map((group) => {
    const highestNeed = group.plants.reduce(
      (current, plant) => (waterNeedRank[plant.waterNeeds] ?? 1) > (waterNeedRank[current] ?? 1) ? plant.waterNeeds : current,
      "niedrig",
    );
    const recommendation = getWateringRecommendation(highestNeed, daily, group.bed.soilMoisture);
    return {
      ...recommendation,
      bedId: group.bed.id,
      bedName: group.bed.name,
      plantNames: group.plants.map((plant) => plant.name),
      soilMoisture: group.bed.soilMoisture,
    };
  }).sort((a, b) =>
    levelRank[b.level] - levelRank[a.level] || a.bedName.localeCompare(b.bedName, "de"),
  );
}

export function getWeatherWarnings(daily: DailyForecast[]): WeatherWarning[] {
  const warnings: WeatherWarning[] = [];

  for (const day of daily) {
    if (day.tempMin <= 0) {
      warnings.push({
        type: "frost",
        severity: day.tempMin <= -5 ? "error" : "warning",
        title: "Frostgefahr",
        message: `Tiefsttemperatur ${day.tempMin} °C`,
        date: day.date,
      });
    }

    if (day.tempMax >= 30) {
      warnings.push({
        type: "heat",
        severity: day.tempMax >= 35 ? "error" : "warning",
        title: "Hitzewarnung",
        message: `Höchsttemperatur ${day.tempMax} °C`,
        date: day.date,
      });
    }

    if (day.windMax >= 60) {
      warnings.push({
        type: "storm",
        severity: day.windMax >= 80 ? "error" : "warning",
        title: "Sturmwarnung",
        message: `Maximale Windgeschwindigkeit ${day.windMax} km/h`,
        date: day.date,
      });
    }
  }

  return warnings;
}

export function getWarningPlantLabels(warning: WeatherWarning, plants: WeatherPlant[]) {
  const activePlants = plants.filter((plant) => isPlantInBedOnDate(plant, warning.date));
  const relevantPlants = warning.type === "frost"
    ? activePlants.filter((plant) => findPlantLibraryEntry(plant.name)?.frostSensitive)
    : activePlants;

  return [...new Set(relevantPlants.map((plant) => `${plant.name} (${getPlantLocationLabel(plant)})`))];
}
