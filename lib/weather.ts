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
};

export type WeatherWarning = {
  type: "frost" | "heat" | "storm";
  severity: "info" | "warning" | "error";
  title: string;
  message: string;
  date: string;
};

export function getWateringRecommendation(
  waterNeeds: string,
  daily: DailyForecast[],
): WateringRecommendation {
  const nextTwoDays = daily.slice(0, 2);
  const rain = nextTwoDays.reduce((sum, day) => sum + day.precipitation, 0);
  const maxTemperature = Math.max(
    0,
    ...daily.slice(0, 3).map((day) => day.tempMax),
  );

  if (rain >= 5) {
    return {
      level: "niedrig",
      text: "In den nächsten Tagen wird es regnen – keine zusätzliche Bewässerung nötig.",
    };
  }

  if (waterNeeds === "hoch" && maxTemperature >= 25) {
    return {
      level: "hoch",
      text: "Hoher Wasserbedarf und warme Tage – täglich prüfen und bei Bedarf gießen.",
    };
  }

  if (waterNeeds === "mittel" && maxTemperature >= 20) {
    return {
      level: "normal",
      text: "Mittlerer Wasserbedarf – etwa alle zwei Tage gießen.",
    };
  }

  if (waterNeeds === "niedrig" && maxTemperature >= 20) {
    return {
      level: "niedrig",
      text: "Niedriger Wasserbedarf – nur bei trockener Erde gießen.",
    };
  }

  return {
    level: "normal",
    text: "Milde Wetterlage – Bewässerung nach Bedarf.",
  };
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
