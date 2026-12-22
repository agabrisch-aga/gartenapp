import { differenceInCalendarDays, getISOWeek } from "date-fns";

export type SeasonKey = "spring" | "summer" | "autumn" | "winter";

export type SeasonInfo = {
  key: SeasonKey;
  label: string;
  week: number;
  progress: number;
  elapsedDays: number;
  daysInSeason: number;
  daysRemaining: number;
};

const labels: Record<SeasonKey, string> = {
  spring: "Frühjahr",
  summer: "Sommer",
  autumn: "Herbst",
  winter: "Winter",
};

function atNoon(year: number, month: number, day: number) {
  return new Date(year, month, day, 12);
}

export function getSeasonInfo(value: Date): SeasonInfo {
  if (Number.isNaN(value.getTime())) {
    throw new RangeError("Ungültiges Datum.");
  }

  const year = value.getFullYear();
  const month = value.getMonth();
  const current = atNoon(year, month, value.getDate());
  let key: SeasonKey;
  let start: Date;
  let end: Date;

  if (month >= 2 && month <= 4) {
    key = "spring";
    start = atNoon(year, 2, 1);
    end = atNoon(year, 4, 31);
  } else if (month >= 5 && month <= 7) {
    key = "summer";
    start = atNoon(year, 5, 1);
    end = atNoon(year, 7, 31);
  } else if (month >= 8 && month <= 10) {
    key = "autumn";
    start = atNoon(year, 8, 1);
    end = atNoon(year, 10, 30);
  } else {
    key = "winter";
    if (month === 11) {
      start = atNoon(year, 11, 1);
      end = atNoon(year + 1, 2, 0);
    } else {
      start = atNoon(year - 1, 11, 1);
      end = atNoon(year, 2, 0);
    }
  }

  const daysInSeason = differenceInCalendarDays(end, start) + 1;
  const elapsedDays = differenceInCalendarDays(current, start) + 1;
  const daysRemaining = differenceInCalendarDays(end, current);

  return {
    key,
    label: labels[key],
    week: getISOWeek(current),
    progress: Math.min(100, Math.max(0, Math.round((elapsedDays / daysInSeason) * 100))),
    elapsedDays,
    daysInSeason,
    daysRemaining,
  };
}
