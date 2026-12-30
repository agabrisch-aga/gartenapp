import { BED_DEFAULT_HEIGHT, BED_DEFAULT_WIDTH } from "./bed-layout";
import { filterPlantsForDate } from "./garden-seasons";
import {
  getWateringRecommendation,
  type DailyForecast,
  type WateringRecommendation,
  type WeatherData,
} from "./weather";

export type WateringTaskStatus = "open" | "done" | "skipped";

export type WateringTaskBed = {
  id: string;
  name: string;
  layoutWidth?: number | null;
  layoutHeight?: number | null;
  soilMoisture?: string | null;
  wateringEnabled?: boolean | null;
};

export type WateringTaskPlant = {
  id: string;
  name: string;
  bedId?: string | null;
  waterNeeds: string;
  planted: string;
  bedUntil?: string | null;
  variety?: string | null;
};

export type StoredWateringTask = {
  bedId: string;
  date: string;
  status: string;
  liters?: number | null;
};

export type DailyWateringTask = {
  bedId: string;
  bedName: string;
  date: string;
  liters: number;
  status: WateringTaskStatus;
  enabled: boolean;
  level: WateringRecommendation["level"];
  text: string;
  reasons: string[];
  plantNames: string[];
  areaM2: number;
  waterNeeds: string;
};

const waterNeedRank: Record<string, number> = { niedrig: 0, mittel: 1, hoch: 2 };
const statusRank: Record<WateringTaskStatus, number> = { open: 0, done: 1, skipped: 2 };
const baseLitersPerSquareMeter: Record<string, number> = { niedrig: 2, mittel: 4, hoch: 6 };

function getHighestWaterNeed(plants: WateringTaskPlant[]) {
  return plants.reduce(
    (current, plant) => (waterNeedRank[plant.waterNeeds] ?? 1) > (waterNeedRank[current] ?? 1) ? plant.waterNeeds : current,
    "niedrig",
  );
}

export function getBedAreaM2(bed: WateringTaskBed, gridCellSizeCm = 25) {
  const cellSizeCm = Number.isFinite(gridCellSizeCm) && gridCellSizeCm > 0 ? gridCellSizeCm : 25;
  const width = bed.layoutWidth ?? BED_DEFAULT_WIDTH;
  const height = bed.layoutHeight ?? BED_DEFAULT_HEIGHT;
  const cellSizeM = cellSizeCm / 100;
  return width * height * cellSizeM * cellSizeM;
}

function calculateRawWateringLiters({
  areaM2,
  waterNeeds,
  soilMoisture,
  day,
}: {
  areaM2: number;
  waterNeeds: string;
  soilMoisture?: string | null;
  day?: DailyForecast;
}) {
  const base = baseLitersPerSquareMeter[waterNeeds] ?? baseLitersPerSquareMeter.mittel;
  const tempMax = day?.tempMax ?? 20;
  const temperatureFactor = tempMax >= 30 ? 1.5 : tempMax >= 25 ? 1.25 : tempMax >= 20 ? 1.1 : 1;
  const soilFactor = soilMoisture === "nass" ? 0 : soilMoisture === "feucht" ? 0.5 : soilMoisture === "trocken" ? 1.2 : 1;
  const rainLiters = Math.max(0, day?.precipitation ?? 0) * areaM2;
  return Math.max(0, areaM2 * base * temperatureFactor * soilFactor - rainLiters);
}

export function calculateWateringLiters({
  areaM2,
  waterNeeds,
  soilMoisture,
  day,
}: {
  areaM2: number;
  waterNeeds: string;
  soilMoisture?: string | null;
  day?: DailyForecast;
}) {
  return Math.round(calculateRawWateringLiters({ areaM2, waterNeeds, soilMoisture, day }) * 2) / 2;
}

function calculateBedWateringLiters({
  areaM2,
  plants,
  soilMoisture,
  day,
}: {
  areaM2: number;
  plants: WateringTaskPlant[];
  soilMoisture?: string | null;
  day?: DailyForecast;
}) {
  const areaShare = areaM2 / plants.length;
  const rawLiters = plants.reduce(
    (sum, plant) => sum + calculateRawWateringLiters({
      areaM2: areaShare,
      waterNeeds: plant.waterNeeds,
      soilMoisture,
      day,
    }),
    0,
  );
  return Math.round(rawLiters * 2) / 2;
}

export function getDailyWateringTasks({
  beds,
  plants,
  weather,
  storedTasks = [],
  date,
  gridCellSizeCm = 25,
}: {
  beds: WateringTaskBed[];
  plants: WateringTaskPlant[];
  weather: WeatherData;
  storedTasks?: StoredWateringTask[];
  date: string;
  gridCellSizeCm?: number;
}): DailyWateringTask[] {
  const day = weather.daily.find((forecast) => forecast.date === date) ?? weather.daily[0];
  if (!day) {
    return [];
  }

  const activePlants = filterPlantsForDate(plants, date);
  const plantsByBed = new Map<string, WateringTaskPlant[]>();
  for (const plant of activePlants) {
    if (!plant.bedId) {
      continue;
    }
    const group = plantsByBed.get(plant.bedId) ?? [];
    group.push(plant);
    plantsByBed.set(plant.bedId, group);
  }

  return beds.flatMap((bed) => {
    const bedPlants = plantsByBed.get(bed.id) ?? [];
    if (bedPlants.length === 0) {
      return [];
    }

    const waterNeeds = getHighestWaterNeed(bedPlants);
    const recommendation = getWateringRecommendation(waterNeeds, weather.daily, bed.soilMoisture);
    const areaM2 = getBedAreaM2(bed, gridCellSizeCm);
    const stored = storedTasks.find((task) => task.bedId === bed.id && task.date === date);
    const status: WateringTaskStatus = stored?.status === "done" || stored?.status === "skipped" ? stored.status : "open";

    return [{
      bedId: bed.id,
      bedName: bed.name,
      date,
      liters: calculateBedWateringLiters({ areaM2, plants: bedPlants, soilMoisture: bed.soilMoisture, day }),
      status,
      enabled: bed.wateringEnabled !== false,
      level: recommendation.level,
      text: recommendation.text,
      reasons: recommendation.reasons,
      plantNames: bedPlants.map((plant) => plant.variety ? `${plant.name} (${plant.variety})` : plant.name),
      areaM2,
      waterNeeds,
    }];
  }).sort((a, b) =>
    Number(b.enabled) - Number(a.enabled)
    || statusRank[a.status] - statusRank[b.status]
    || a.bedName.localeCompare(b.bedName, "de"),
  );
}
