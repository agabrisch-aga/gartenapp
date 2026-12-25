export const SEASON_FILTERS = ["alle", "vorsaison", "hauptsaison", "nachsaison"] as const;
export const DEFAULT_SEASON_FILTER = "alle" as const;

export type SeasonFilter = typeof SEASON_FILTERS[number];
export type SeasonRange = { start: string; end: string };
export type SeasonPlant = { planted: string; bedUntil?: string | null };

export const SEASON_LABELS: Record<SeasonFilter, string> = {
  alle: "Alle",
  vorsaison: "Vorsaison",
  hauptsaison: "Hauptsaison",
  nachsaison: "Nachsaison",
};

const dayMilliseconds = 24 * 60 * 60 * 1000;

function utcDay(value: string) {
  const timestamp = Date.parse(`${value}T00:00:00.000Z`);
  if (!Number.isFinite(timestamp) || new Date(timestamp).toISOString().slice(0, 10) !== value) {
    throw new RangeError("Ungültiges Kalenderdatum.");
  }
  return timestamp;
}

function assertYear(year: number) {
  if (!Number.isInteger(year) || year < 1000 || year > 9999) {
    throw new RangeError("Ungültiges Kalenderjahr.");
  }
}

export function getSeasonRange(year: number, filter: SeasonFilter): SeasonRange {
  assertYear(year);
  if (filter === "vorsaison") {
    return { start: `${year}-01-01`, end: `${year}-04-30` };
  }
  if (filter === "hauptsaison") {
    return { start: `${year}-05-01`, end: `${year}-07-31` };
  }
  if (filter === "nachsaison") {
    return { start: `${year}-08-01`, end: `${year}-11-30` };
  }
  return { start: `${year}-01-01`, end: `${year}-12-31` };
}

export function getDayOfYear(value: string) {
  const year = Number(value.slice(0, 4));
  assertYear(year);
  return Math.floor((utcDay(value) - Date.UTC(year, 0, 1)) / dayMilliseconds) + 1;
}

export function getDaysInYear(year: number) {
  return getDayOfYear(`${year}-12-31`);
}

export function getDateFromDayOfYear(year: number, day: number) {
  assertYear(year);
  if (!Number.isInteger(day) || day < 1 || day > getDaysInYear(year)) {
    throw new RangeError("Ungültiger Tag im Kalenderjahr.");
  }
  return new Date(Date.UTC(year, 0, day)).toISOString().slice(0, 10);
}

export function clampDateToRange(value: string, range: SeasonRange) {
  utcDay(value);
  if (value < range.start) {
    return range.start;
  }
  if (value > range.end) {
    return range.end;
  }
  return value;
}

export function shiftDateToYear(value: string, year: number) {
  utcDay(value);
  assertYear(year);
  const monthDay = value.slice(5);
  const candidate = `${year}-${monthDay}`;
  try {
    utcDay(candidate);
    return candidate;
  } catch (error) {
    if (monthDay !== "02-29") {
      throw error;
    }
    const fallback = `${year}-02-28`;
    utcDay(fallback);
    return fallback;
  }
}

function occupiesBedOnDate(plant: SeasonPlant, date: string) {
  return plant.planted <= date && (!plant.bedUntil || plant.bedUntil >= date);
}

export function isPlantInBedOnDate(plant: SeasonPlant, date: string) {
  utcDay(date);
  return occupiesBedOnDate(plant, date);
}

export function filterPlantsForDate<T extends SeasonPlant>(plants: readonly T[], date: string) {
  utcDay(date);
  return plants.filter((plant) => occupiesBedOnDate(plant, date));
}
