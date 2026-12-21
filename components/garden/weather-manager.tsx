"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form-controls";
import { Panel } from "@/components/ui/panel";
import { formatDate } from "@/lib/dates";
import { useResource } from "@/lib/use-resource";
import { getWateringRecommendation, getWeatherWarnings } from "@/lib/weather";
import type { WeatherData } from "@/lib/weather";
import type { PlantWithBed } from "@/types";

export function WeatherManager() {
  const [form, setForm] = useState({ lat: "49.0069", lon: "8.4037" });
  const [location, setLocation] = useState({ lat: 49.0069, lon: 8.4037 });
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

  const loading = weatherLoading || plantsLoading;
  const error = weatherError ?? plantsError;
  const warnings = weather ? getWeatherWarnings(weather.daily) : [];

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const lat = Number(form.lat);
    const lon = Number(form.lon);

    if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) {
      setFormError("Bitte gültige Koordinaten eingeben.");
      return;
    }

    setFormError(null);

    if (lat === location.lat && lon === location.lon) {
      await reloadWeather();
      return;
    }

    setLocation({ lat, lon });
  }

  return (
    <div className="space-y-5">
      <Panel>
        <form onSubmit={handleSubmit} className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <Field label="Breitengrad">
            <Input
              type="number"
              step="any"
              value={form.lat}
              onChange={(event) => setForm({ ...form, lat: event.target.value })}
            />
          </Field>
          <Field label="Längengrad">
            <Input
              type="number"
              step="any"
              value={form.lon}
              onChange={(event) => setForm({ ...form, lon: event.target.value })}
            />
          </Field>
          <Button type="submit">Wetter aktualisieren</Button>
        </form>
        {formError && <p className="mt-3 text-sm text-terracotta">{formError}</p>}
        <p className="mt-3 text-xs text-muted">Standardstandort: Karlsruhe. Koordinaten kannst du für deinen Garten anpassen.</p>
      </Panel>

      {loading && <p className="text-sm text-muted">Wetterdaten werden geladen …</p>}
      {error && <p className="text-sm text-terracotta">{error}</p>}

      {weather && !loading && !error && (
        <>
          <div className="grid gap-5 lg:grid-cols-2">
            <Panel>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-terracotta">Aktuell</p>
              <p className="mt-2 font-serif text-5xl font-semibold tracking-tight text-forest">
                {weather.current.temperature} °C
              </p>
              <p className="mt-1 text-sm text-muted">{formatDate(weather.current.time)}</p>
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
              {!plants || plants.length === 0 ? (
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
