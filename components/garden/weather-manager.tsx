"use client";

import { useState, type FormEvent } from "react";
import { useAuth } from "@/components/providers/auth-provider";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form-controls";
import { Panel } from "@/components/ui/panel";
import { apiRequest } from "@/lib/client-api";
import { formatDate } from "@/lib/dates";
import { useResource } from "@/lib/use-resource";
import { cn } from "@/lib/utils";
import {
  getBedWateringRecommendations,
  getWarningPlantLabels,
  getWeatherWarnings,
  type WeatherData,
} from "@/lib/weather";
import type { PlantWithBed } from "@/types";

type Location = {
  lat: number;
  lon: number;
  label: string;
};

function WeatherDashboard({ location }: { location: Location }) {
  const {
    data: weather,
    error: weatherError,
    loading: weatherLoading,
    reload: reloadWeather,
  } = useResource<WeatherData>("/api/weather");
  const {
    data: plants,
    error: plantsError,
    loading: plantsLoading,
  } = useResource<PlantWithBed[]>("/api/plants");

  const warnings = weather ? getWeatherWarnings(weather.daily) : [];
  const recommendations = weather ? getBedWateringRecommendations(plants ?? [], weather.daily) : [];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">Wetter für <span className="font-medium text-ink">{location.label}</span></p>
        <Button variant="secondary" onClick={() => void reloadWeather()} disabled={weatherLoading}>
          Prognose aktualisieren
        </Button>
      </div>

      {weatherLoading && <p className="text-sm text-muted">Wetterdaten werden geladen …</p>}
      {weatherError && <p role="alert" className="text-sm text-terracotta">{weatherError}</p>}

      {weather && !weatherLoading && !weatherError && (
        <>
          <div className="grid gap-5 lg:grid-cols-2">
            <Panel>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-terracotta">Aktuell</p>
              <p className="mt-2 font-sans text-5xl font-semibold tracking-tight text-forest">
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
              <h2 className="font-sans text-2xl font-semibold text-forest">Wetterwarnungen</h2>
              <div className="mt-4">
                {warnings.length === 0 ? (
                  <p className="text-sm text-muted">Keine Warnungen in den nächsten 7 Tagen.</p>
                ) : (
                  <ul className="space-y-3">
                    {warnings.slice(0, 5).map((warning, index) => {
                      const affectedPlants = getWarningPlantLabels(warning, plants ?? []);
                      return (
                        <li key={`${warning.type}-${warning.date}-${index}`} className="rounded-xl border border-line p-3">
                          <div className="flex items-center justify-between gap-3">
                            <p className="font-semibold text-ink">{warning.title}</p>
                            <span
                              className={cn(
                                "rounded-full px-2 py-0.5 text-[11px] font-semibold",
                                warning.severity === "error"
                                  ? "bg-terracotta-light text-terracotta"
                                  : warning.severity === "warning"
                                    ? "bg-paper-deep text-muted"
                                    : "bg-sage-light text-forest-soft",
                              )}
                            >
                              {warning.severity}
                            </span>
                          </div>
                          <p className="mt-1 text-sm text-muted">
                            {formatDate(warning.date)} · {warning.message}
                          </p>
                          {affectedPlants.length > 0 && (
                            <div className="mt-3 rounded-lg bg-terracotta-light p-3 text-sm text-terracotta-dark">
                              <p className="font-semibold">
                                {warning.type === "frost"
                                  ? "Frostempfindliche Pflanzen schützen"
                                  : warning.type === "heat"
                                    ? "Pflanzen bei Hitze schützen"
                                    : "Pflanzen vor Sturm schützen"}
                              </p>
                              <p className="mt-1 break-words">{affectedPlants.join(", ")}</p>
                            </div>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </Panel>
          </div>

          <Panel>
            <h2 className="font-sans text-2xl font-semibold text-forest">7-Tage-Prognose</h2>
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
            <h2 className="font-sans text-2xl font-semibold text-forest">Gieß-Empfehlungen pro Beet</h2>
            <p className="mt-1 text-sm text-muted">
              Wasserbedarf, Bodenfeuchte und Prognose als Prüfhilfe – geschätzte Liter findest du unter „Erinnerungen“.
            </p>
            <div className="mt-4">
              {plantsLoading ? (
                <p className="text-sm text-muted">Pflanzen werden geladen …</p>
              ) : plantsError ? (
                <p className="text-sm text-terracotta">
                  {plantsError} Gieß-Empfehlungen sind vorübergehend nicht verfügbar.
                </p>
              ) : recommendations.length === 0 ? (
                <p className="text-sm text-muted">Noch keine Pflanzen in Beeten für Gieß-Empfehlungen.</p>
              ) : (
                <ul className="space-y-3">
                  {recommendations.map((recommendation) => (
                    <li key={recommendation.bedId} className="rounded-xl border border-line p-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <p className="font-semibold text-ink">{recommendation.bedName}</p>
                          <p className="mt-1 break-words text-xs text-muted">{recommendation.plantNames.join(", ")}</p>
                        </div>
                        <span
                          className={cn(
                            "rounded-full px-2 py-0.5 text-[11px] font-semibold",
                            recommendation.level === "hoch"
                              ? "bg-terracotta-light text-terracotta"
                              : recommendation.level === "normal"
                                ? "bg-paper-deep text-muted"
                                : "bg-sage-light text-forest-soft",
                          )}
                        >
                          Prüfbedarf: {recommendation.level}
                        </span>
                      </div>
                      <p className="mt-2 text-sm text-muted">{recommendation.text}</p>
                      <p className="mt-2 text-xs text-muted">
                        Bodenfeuchte: {recommendation.soilMoisture ?? "nicht hinterlegt"}
                      </p>
                      <details className="mt-3 text-xs text-muted">
                        <summary className="min-h-11 cursor-pointer font-semibold text-forest">Begründung anzeigen</summary>
                        <ul className="mt-2 list-disc space-y-1 pl-5">
                          {recommendation.reasons.map((reason) => <li key={reason}>{reason}</li>)}
                        </ul>
                      </details>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </Panel>
        </>
      )}
    </div>
  );
}

export function WeatherManager() {
  const { garden, refresh } = useAuth();
  const [location, setLocation] = useState<Location | null>(() => {
    if (typeof garden?.locationLat !== "number" || typeof garden.locationLon !== "number") {
      return null;
    }
    return {
      lat: garden.locationLat,
      lon: garden.locationLon,
      label: garden.locationLabel ?? "Gespeicherter Standort",
    };
  });
  const [query, setQuery] = useState(garden?.locationLabel ?? "");
  const [candidate, setCandidate] = useState<Location | null>(null);
  const [consent, setConsent] = useState(false);
  const [searching, setSearching] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!query.trim()) {
      setError("Bitte Stadt, Ort oder Maps-Link eingeben.");
      return;
    }
    if (!consent) {
      setError("Bitte bestätige zuerst die Übertragung an die externen Dienste.");
      return;
    }

    setSearching(true);
    setError(null);
    setMessage(null);
    try {
      const data = await apiRequest("/api/geocode", "POST", { query, consent: true }) as {
        latitude: number;
        longitude: number;
        label?: string;
      };
      const lat = Number(data.latitude);
      const lon = Number(data.longitude);
      if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) {
        throw new Error("Ungültige Koordinaten erhalten.");
      }
      setCandidate({ lat, lon, label: data.label?.slice(0, 120) || "Standort" });
    } catch (caught) {
      setCandidate(null);
      setError(caught instanceof Error ? caught.message : "Standort konnte nicht gefunden werden.");
    } finally {
      setSearching(false);
    }
  }

  async function saveLocation() {
    if (!candidate || !consent) {
      return;
    }
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      await apiRequest("/api/garden/location", "PUT", {
        locationLabel: candidate.label,
        locationLat: candidate.lat,
        locationLon: candidate.lon,
      });
      await refresh();
      setLocation(candidate);
      setCandidate(null);
      setConsent(false);
      setMessage("Standort gespeichert. Die Wetterprognose wird jetzt geladen.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Standort konnte nicht gespeichert werden.");
    } finally {
      setSaving(false);
    }
  }

  async function clearLocation() {
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      await apiRequest("/api/garden/location", "PUT", {
        locationLabel: null,
        locationLat: null,
        locationLon: null,
      });
      await refresh();
      setLocation(null);
      setCandidate(null);
      setQuery("");
      setConsent(false);
      setMessage("Standort entfernt. Es werden keine Wetterdaten mehr abgefragt.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Standort konnte nicht entfernt werden.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      <Panel>
        <h2 className="font-sans text-2xl font-semibold text-forest">Standort für diesen Garten</h2>
        <p className="mt-1 text-sm leading-6 text-muted">
          Die Ortssuche verwendet OpenStreetMap/Nominatim und Open-Meteo. Gespeicherte Koordinaten werden für Wetterprognosen und Regenwasser-Statistiken an Open-Meteo übertragen.
        </p>
        <form onSubmit={handleSearch} className="mt-4 space-y-4">
          <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
            <Field label="Stadt, Ort oder Maps-Link">
              <Input
                type="text"
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setCandidate(null);
                  setMessage(null);
                }}
                placeholder="z. B. Karlsruhe oder Google Maps-Link"
                disabled={searching || saving}
              />
            </Field>
            <Button type="submit" disabled={searching || saving || !consent} className="w-full sm:w-auto">
              {searching ? "Suche …" : "Ort suchen"}
            </Button>
          </div>
          <label className="flex min-h-11 cursor-pointer items-start gap-3 text-sm text-ink">
            <input
              type="checkbox"
              className="mt-1 h-5 w-5 shrink-0 accent-forest"
              checked={consent}
              onChange={(event) => {
                setConsent(event.target.checked);
                setError(null);
              }}
              disabled={searching || saving}
            />
            <span>Ich bin einverstanden, dass meine Ortseingabe und der ausgewählte Standort an diese externen Dienste übertragen werden.</span>
          </label>
        </form>

        {location && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-sage-light p-3">
            <p className="min-w-0 break-words text-sm text-forest">Aktuell gespeichert: <span className="font-semibold">{location.label}</span></p>
            <Button variant="secondary" onClick={() => void clearLocation()} disabled={saving}>Standort entfernen</Button>
          </div>
        )}

        {candidate && (
          <div className="mt-4 rounded-xl border border-forest/20 bg-paper p-4">
            <p className="text-sm font-semibold text-forest">Gefundener Ort</p>
            <p className="mt-1 break-words text-sm text-ink">{candidate.label}</p>
            <Button className="mt-3" onClick={() => void saveLocation()} disabled={saving || !consent}>
              {saving ? "Speichere …" : "Standort speichern und Wetter laden"}
            </Button>
          </div>
        )}
        {error && <p role="alert" className="mt-3 text-sm text-terracotta">{error}</p>}
        {message && <p role="status" className="mt-3 text-sm text-forest">{message}</p>}
      </Panel>

      {location ? (
        <WeatherDashboard key={`${location.lat},${location.lon}`} location={location} />
      ) : (
        <Panel>
          <h2 className="font-sans text-2xl font-semibold text-forest">Noch kein Standort gespeichert</h2>
          <p className="mt-2 text-sm leading-6 text-muted">
            Ohne deine Auswahl wird keine Standardstadt angenommen und keine Wetteranfrage gesendet. Suche oben einen Ort und speichere ihn ausdrücklich.
          </p>
        </Panel>
      )}
    </div>
  );
}
