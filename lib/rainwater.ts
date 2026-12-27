export type RainwaterSettings = {
  roofAreaM2: number;
  tankCapacityLiters: number;
  runoffCoefficient: number;
};

export type RainwaterSettingsState = {
  roofAreaM2: number | null;
  tankCapacityLiters: number | null;
  runoffCoefficient: number;
  configured: boolean;
  locationConfigured: boolean;
};

export type RainwaterDayInput = {
  date: string;
  precipitationMm: number;
};

export type RainwaterDay = RainwaterDayInput & {
  precipitationLiters: number;
  collectableLiters: number;
  tankFillLiters: number;
  overflowLiters: number;
};

export type RainwaterSummary = {
  precipitationMm: number;
  precipitationLiters: number;
  collectableLiters: number;
  tankFillLiters: number;
  overflowLiters: number;
  tankUtilizationPercent: number;
  rainyDays: number;
  maxDailyCollectableLiters: number;
};

export type RainwaterStatistics = {
  days: RainwaterDay[];
  summary: RainwaterSummary;
};

export type RainwaterReport = RainwaterStatistics & {
  month: string;
  settings: RainwaterSettings;
  model: typeof RAINWATER_MODEL;
};

export const RAINWATER_MODEL = {
  initialFillLiters: 0,
  dailyWithdrawalLiters: 0,
} as const;

export function getRainwaterMonthRange(month: string) {
  const match = /^(\d{4})-(\d{2})$/.exec(month);
  if (!match) {
    throw new RangeError("Ungültiger Monat.");
  }
  const year = Number(match[1]);
  const monthNumber = Number(match[2]);
  if (year < 2000 || year > 2100 || monthNumber < 1 || monthNumber > 12) {
    throw new RangeError("Ungültiger Monat.");
  }
  const start = `${month}-01`;
  const end = new Date(Date.UTC(year, monthNumber, 0)).toISOString().slice(0, 10);
  const days = new Date(`${end}T00:00:00.000Z`).getUTCDate();
  return { start, end, days };
}

export function calculateRainwaterStatistics(
  input: RainwaterDayInput[],
  settings: RainwaterSettings,
): RainwaterStatistics {
  if (
    !Number.isFinite(settings.roofAreaM2) || settings.roofAreaM2 <= 0
    || !Number.isFinite(settings.tankCapacityLiters) || settings.tankCapacityLiters <= 0
    || !Number.isFinite(settings.runoffCoefficient) || settings.runoffCoefficient <= 0 || settings.runoffCoefficient > 1
  ) {
    throw new RangeError("Ungültige Regenwasser-Einstellungen.");
  }
  if (input.some((day) => !Number.isFinite(day.precipitationMm) || day.precipitationMm < 0)) {
    throw new RangeError("Ungültige Niederschlagsdaten.");
  }

  let tankFillLiters: number = RAINWATER_MODEL.initialFillLiters;
  const days = input.map((day) => {
    const precipitationLiters = day.precipitationMm * settings.roofAreaM2;
    const collectableLiters = precipitationLiters * settings.runoffCoefficient;
    const availableLiters = tankFillLiters + collectableLiters - RAINWATER_MODEL.dailyWithdrawalLiters;
    const nextFill = Math.max(0, Math.min(settings.tankCapacityLiters, availableLiters));
    const overflowLiters = Math.max(0, availableLiters - settings.tankCapacityLiters);
    tankFillLiters = nextFill;
    return {
      ...day,
      precipitationLiters,
      collectableLiters,
      tankFillLiters,
      overflowLiters,
    };
  });

  const summary = days.reduce((total, day) => ({
    precipitationMm: total.precipitationMm + day.precipitationMm,
    precipitationLiters: total.precipitationLiters + day.precipitationLiters,
    collectableLiters: total.collectableLiters + day.collectableLiters,
    tankFillLiters: day.tankFillLiters,
    overflowLiters: total.overflowLiters + day.overflowLiters,
    tankUtilizationPercent: 0,
    rainyDays: total.rainyDays + (day.precipitationMm > 0 ? 1 : 0),
    maxDailyCollectableLiters: Math.max(total.maxDailyCollectableLiters, day.collectableLiters),
  }), {
    precipitationMm: 0,
    precipitationLiters: 0,
    collectableLiters: 0,
    tankFillLiters: 0,
    overflowLiters: 0,
    tankUtilizationPercent: 0,
    rainyDays: 0,
    maxDailyCollectableLiters: 0,
  });

  return {
    days,
    summary: {
      ...summary,
      tankUtilizationPercent: settings.tankCapacityLiters > 0
        ? (summary.tankFillLiters / settings.tankCapacityLiters) * 100
        : 0,
    },
  };
}
