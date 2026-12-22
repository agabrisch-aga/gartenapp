"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form-controls";
import { Panel } from "@/components/ui/panel";
import { apiRequest } from "@/lib/client-api";
import { formatDate } from "@/lib/dates";
import { useResource } from "@/lib/use-resource";
import { getWateringRecommendation, getWeatherWarnings } from "@/lib/weather";
import type { WeatherData } from "@/lib/weather";
import type { PlantWithBed } from "@/types";

type Location = {
  lat: number;
  lon: number;
  label: string;
};

export function WeatherManager() {
  const [query, setQuery] = useState("Karlsruhe");
  const [location, setLocation] = useState<Location>({
    lat: 49.0069,
    lon: 8.4037,
    label: "Karlsruhe (Standard)",
  });
  const [searching, setSearching] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const weatherUrl = `/api/weather?lat=${location.lat}&lon=${location.lon}`;
  const {
    data: weather,
    error: weatherError,
    loading: weatherLoading,
    reload: reloadWeather,
  } = useResource<WeatherData>(weatherUrl);
  const {
    data: plants,
    error: plantsError,
    loading: plantsLoading,
  } = useResource<PlantWithBed[]>("/api/plants");

  const warnings = weather ? getWeatherWarnings(weather.daily) : [];

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!query.trim()) {
      setFormError("Bitte Stadt, Ort oder Maps-Link eingeben.");
      return;
    }

    setSearching(true);
    setFormError(null);

    try {
      const data = (await apiRequest("/api/geocode", "POST", { query })) as {
        latitude: number;
        longitude: number;
        label?: string;
      };
      const lat = Number(data.latitude);
      const lon = Number(data.longitude);

      if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) {
        throw new Error("Ungültige Koordinaten erhalten.");
      }

      const unchanged = lat === location.lat && lon === location.lon;
      setLocation({ lat, lon, label: data.label ?? "Standort" });

      if (unchanged) {
        await reloadWeather();
      }
    } catch (caught) {
      setFormError(caught instanceof Error ? caught.message : "Standort konnte nicht gefunden werden.");
    } finally {
      setSearching(false);
    }
  }

  return (
    <div className="space-y-5">
      <Panel>
        <form onSubmit={handleSubmit} className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
          <Field label="Stadt, Ort oder Maps-Link">
            <Input
              type="text"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="z. B. Karlsruhe oder Google Maps-Link"
            />
          </Field>
          <Button type="submit" disabled={searching} className="w-full sm:w-auto">
            {searching ? "Suche …" : "Standort suchen"}
          </Button>
        </form>
        {formError && <p className="mt-3 text-sm text-terracotta">{formError}</p>}
        <p className="mt-3 text-xs text-muted">Aktueller Standort: {location.label}</p>
      </Panel>

      {weatherLoading && <p className="text-sm text-muted">Wetterdaten werden geladen …</p>}
      {weatherError && <p className="text-sm text-terracotta">{weatherError}</p>}

      {weather && !weatherLoading && !weatherError && (
        <>
          <div className="grid gap-5 lg:grid-cols-2">
            <Panel>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-terracotta">Aktuell</p>
              <p className="mt-2 font-serif text-5xl font-semibold tracking-tight text-forest">
                {weather.current.temperature} °C
              </p>
              <p className="mt-1 text-sm text-muted">
                {location.label} · {formatDate(weather.current.time)}
              </p>
              <dl className="mt-5 grid grid-cols-3 gap-3 text-sm">
                <div>
                  <dt className="text-xs text-muted">Luftfeuchte</dt>
                  <dd className="mt-1 font-semibold text-ink">{weather.current.humidity} %</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted">Wind</dt>
                  <dd className="mt-1 font-semibold text-ink">{weather.current.windSpeed} km/h</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted">Niederschlag</dt>
                  <dd className="mt-1 font-semibold text-ink">{weather.current.precipitation} mm</dd>
                </div>
              </dl>
            </Panel>

            <Panel>
              <h3 className="font-serif text-2xl font-semibold text-forest">Wetterwarnungen</h3>
              <div className="mt-4">
                {warnings.length === 0 ? (
                  <p className="text-sm text-muted">Keine Warnungen in den nächsten 7 Tagen.</p>
                ) : (
                  <ul className="space-y-3">
                    {warnings.slice(0, 5).map((warning, index) => (
                      <li key={`${warning.type}-${warning.date}-${index}`} className="rounded-xl border border-line p-3">
                        <div className="flex items-center justify-between gap-3">
                          <p className="font-semibold text-ink">{warning.title}</p>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                              warning.severity === "error"
                                ? "bg-terracotta-light text-terracotta"
                                : warning.severity === "warning"
                                  ? "bg-paper-deep text-muted"
                                  : "bg-sage-light text-forest-soft"
                            }`}
                          >
                            {warning.severity}
                          </span>
                        </div>
                        <p className="mt-1 text-sm text-muted">
                          {formatDate(warning.date)} · {warning.message}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </Panel>
          </div>

          <Panel>
            <h3 className="font-serif text-2xl font-semibold text-forest">7-Tage-Prognose</h3>
            <ul className="mt-4 divide-y divide-line/60">
              {weather.daily.map((day) => (
                <li key={day.date} className="grid grid-cols-2 gap-3 py-3 text-sm first:pt-0 last:pb-0 sm:grid-cols-4">
                  <span className="font-medium text-ink">{formatDate(day.date)}</span>
                  <span className="text-muted">{day.tempMin}° / {day.tempMax}°C</span>
                  <span className="text-muted">Regen: {day.precipitation} mm</span>
                  <span className="text-muted">Wind: {day.windMax} km/h</span>
                </li>
              ))}
            </ul>
          </Panel>

          <Panel>
            <h3 className="font-serif text-2xl font-semibold text-forest">Gieß-Empfehlungen</h3>
            <p className="mt-1 text-sm text-muted">Basierend auf Wasserbedarf und Wetterprognose.</p>
            <div className="mt-4">
              {plantsLoading ? (
                <p className="text-sm text-muted">Pflanzen werden geladen …</p>
              ) : plantsError ? (
                <p className="text-sm text-terracotta">
                  {plantsError} Gieß-Empfehlungen sind vorübergehend nicht verfügbar.
                </p>
              ) : !plants || plants.length === 0 ? (
                <p className="text-sm text-muted">Noch keine Pflanzen angelegt.</p>
              ) : (
                <ul className="space-y-3">
                  {plants.map((plant) => {
                    const recommendation = getWateringRecommendation(plant.waterNeeds, weather.daily);
                    return (
                      <li key={plant.id} className="rounded-xl border border-line p-4">
                        <div className="flex items-center justify-between gap-3">
                          <p className="font-semibold text-ink">
                            {plant.emoji} {plant.name}
                            <span className="ml-2 text-xs font-normal text-muted">{plant.bed.name}</span>
                          </p>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                              recommendation.level === "hoch"
                                ? "bg-terracotta-light text-terracotta"
                                : recommendation.level === "normal"
                                  ? "bg-paper-deep text-muted"
                                  : "bg-sage-light text-forest-soft"
                            }`}
                          >
                            {recommendation.level}
                          </span>
                        </div>
                        <p className="mt-2 text-sm text-muted">{recommendation.text}</p>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </Panel>
        </>
      )}
    </div>
  );
}
