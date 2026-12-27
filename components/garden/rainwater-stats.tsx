"use client";

import { format, parseISO, subMonths } from "date-fns";
import { de } from "date-fns/locale";
import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form-controls";
import { Panel } from "@/components/ui/panel";
import { apiRequest } from "@/lib/client-api";
import type { RainwaterReport, RainwaterSettingsState } from "@/lib/rainwater";
import { useResource } from "@/lib/use-resource";
import { rainwaterSettingsSchema } from "@/lib/validations";

const numberFormatter = new Intl.NumberFormat("de-DE", { maximumFractionDigits: 1 });

function formatNumber(value: number) {
  return numberFormatter.format(value);
}

function formatLiters(value: number) {
  return `${formatNumber(value)} l`;
}

function formatReportMonth(month: string) {
  return format(parseISO(`${month}-01`), "MMMM yyyy", { locale: de });
}

function RainwaterSettingsForm({
  settings,
  onSaved,
}: {
  settings: RainwaterSettingsState;
  onSaved: () => Promise<void>;
}) {
  const [form, setForm] = useState({
    roofAreaM2: settings.roofAreaM2?.toString() ?? "",
    tankCapacityLiters: settings.tankCapacityLiters?.toString() ?? "",
    runoffCoefficient: settings.runoffCoefficient.toString(),
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = rainwaterSettingsSchema.safeParse({
      roofAreaM2: Number(form.roofAreaM2),
      tankCapacityLiters: Number(form.tankCapacityLiters),
      runoffCoefficient: Number(form.runoffCoefficient),
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Bitte überprüfe deine Eingaben.");
      setMessage(null);
      return;
    }

    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      await apiRequest("/api/rainwater", "PUT", parsed.data);
      await onSaved();
      setMessage("Regenwasser-Einstellungen gespeichert.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Einstellungen konnten nicht gespeichert werden.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Panel>
      <h3 className="font-serif text-xl font-semibold text-forest">Dach und Tank</h3>
      <p className="mt-1 text-sm text-muted">Diese Angaben gelten für alle Regenwasser-Schätzungen deines Gartens.</p>
      <form onSubmit={handleSubmit} className="mt-4 space-y-4">
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Dachfläche in m²">
            <Input type="number" min="0.01" max="100000" step="0.01" value={form.roofAreaM2} onChange={(event) => setForm((current) => ({ ...current, roofAreaM2: event.target.value }))} placeholder="z. B. 120" required />
          </Field>
          <Field label="Tankkapazität in Litern">
            <Input type="number" min="1" max="10000000" step="1" value={form.tankCapacityLiters} onChange={(event) => setForm((current) => ({ ...current, tankCapacityLiters: event.target.value }))} placeholder="z. B. 5000" required />
          </Field>
          <Field label="Abflussbeiwert">
            <Input type="number" min="0.1" max="1" step="0.05" value={form.runoffCoefficient} onChange={(event) => setForm((current) => ({ ...current, runoffCoefficient: event.target.value }))} required />
          </Field>
        </div>
        <p className="text-xs leading-5 text-muted">Der Beiwert zwischen 0,1 und 1 berücksichtigt pauschal Verluste durch Dach, Rinnen und Filter. 0,85 ist ein neutraler Startwert, keine Messung deines Dachs.</p>
        {!settings.locationConfigured && (
          <p className="rounded-[10px] bg-paper p-3 text-sm text-muted">
            Für Niederschlagsdaten wird ein Gartenstandort benötigt. <Link href="/wetter" className="font-semibold text-forest hover:underline">Standort auf der Wetterseite festlegen</Link>.
          </p>
        )}
        {error && <p role="alert" className="text-sm text-terracotta">{error}</p>}
        {message && <p role="status" className="text-sm text-forest">{message}</p>}
        <Button type="submit" disabled={saving}>{saving ? "Speichere …" : "Einstellungen speichern"}</Button>
      </form>
    </Panel>
  );
}

function RainwaterReportView({ month }: { month: string }) {
  const [report, setReport] = useState<RainwaterReport | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    const timeout = window.setTimeout(() => {
      void (async () => {
        setLoading(true);
        setError(null);
        try {
          const response = await fetch(`/api/rainwater/statistics?month=${encodeURIComponent(month)}`, { cache: "no-store" });
          const data = await response.json().catch(() => null) as RainwaterReport | { error?: string } | null;
          if (!response.ok) {
            throw new Error(data && "error" in data ? data.error ?? "Bericht konnte nicht geladen werden." : "Bericht konnte nicht geladen werden.");
          }
          if (!data || !("summary" in data) || !("days" in data)) {
            throw new Error("Der Wetterdienst hat ungültige Berichtsdaten geliefert.");
          }
          if (active) {
            setReport(data as RainwaterReport);
          }
        } catch (caught) {
          if (active) {
            setError(caught instanceof Error ? caught.message : "Bericht konnte nicht geladen werden.");
          }
        } finally {
          if (active) {
            setLoading(false);
          }
        }
      })();
    }, 0);
    return () => {
      active = false;
      window.clearTimeout(timeout);
    };
  }, [month, reloadKey]);

  if (loading) {
    return <Panel><p className="text-sm text-muted">Historische Niederschlagsdaten werden geladen …</p></Panel>;
  }
  if (error) {
    return (
      <Panel>
        <p role="alert" className="text-sm text-terracotta">{error}</p>
        <Button variant="secondary" className="mt-4" onClick={() => setReloadKey((current) => current + 1)}>Erneut versuchen</Button>
      </Panel>
    );
  }
  if (!report) {
    return null;
  }

  const { summary } = report;
  const chartDays = report.days.map((day) => ({
    ...day,
    label: format(parseISO(day.date), "dd.MM."),
  }));
  const stats = [
    { label: "Niederschlag", value: `${formatNumber(summary.precipitationMm)} mm`, detail: `${summary.rainyDays} Tage mit Regen` },
    { label: "Sammelbarer Ertrag", value: formatLiters(summary.collectableLiters), detail: "nach pauschalen Verlusten" },
    { label: "Tankfüllung am Monatsende", value: formatLiters(summary.tankFillLiters), detail: `${formatNumber(summary.tankUtilizationPercent)} % der Kapazität` },
    { label: "Überlauf im Modell", value: formatLiters(summary.overflowLiters), detail: "bei voller Tankkapazität" },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-serif text-xl font-semibold text-forest">{formatReportMonth(month)}</h3>
          <p className="mt-1 text-sm text-muted">Tägliche Niederschlagsdaten von Open-Meteo, berechnet mit deinen Anlagenwerten.</p>
        </div>
        <Button variant="secondary" onClick={() => setReloadKey((current) => current + 1)}>Bericht aktualisieren</Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.label} className="rounded-2xl border border-forest/10 bg-white p-5 shadow-sm">
            <p className="text-sm text-muted">{stat.label}</p>
            <p className="mt-2 break-words text-2xl font-semibold text-forest">{stat.value}</p>
            <p className="mt-1 text-xs text-muted">{stat.detail}</p>
          </div>
        ))}
      </div>

      <Panel>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h3 className="font-semibold text-forest">Tagesertrag und modellierte Tankfüllung</h3>
            <p className="mt-1 text-sm text-muted">Höchster Tagesertrag: {formatLiters(summary.maxDailyCollectableLiters)}</p>
          </div>
          <p className="text-xs text-muted">{formatNumber(report.settings.roofAreaM2)} m² · {formatLiters(report.settings.tankCapacityLiters)} · Beiwert {formatNumber(report.settings.runoffCoefficient)}</p>
        </div>
        <div className="mt-4 h-80 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={chartDays} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid stroke="#d8d2c4" strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="label" tickLine={false} axisLine={false} minTickGap={24} />
              <YAxis tickLine={false} axisLine={false} width={70} />
              <Tooltip />
              <Legend />
              <Bar dataKey="collectableLiters" name="Sammelbar (l)" fill="#7fb3b0" radius={[4, 4, 0, 0]} />
              <Line type="monotone" dataKey="tankFillLiters" name="Tankfüllung (l)" stroke="#173f35" strokeWidth={2} dot={false} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
        <div className="mt-4">
          <div className="flex justify-between gap-3 text-xs text-muted"><span>Tankfüllung am Monatsende</span><span>{formatNumber(summary.tankUtilizationPercent)} %</span></div>
          <div className="mt-2 h-3 overflow-hidden rounded-full bg-sage-light">
            <div className="h-full rounded-full bg-forest" style={{ width: `${Math.min(100, Math.max(0, summary.tankUtilizationPercent))}%` }} />
          </div>
        </div>
      </Panel>

      <div className="rounded-[10px] border border-gold/40 bg-gold/10 p-4 text-xs leading-5 text-ink">
        <p className="font-semibold text-forest">Modellrechnung, keine Messung</p>
        <p className="mt-1">Start am Monatsanfang mit {formatLiters(report.model.initialFillLiters)}, täglich {formatLiters(report.model.dailyWithdrawalLiters)} Entnahme. Tatsächliche Füllstände hängen von deinen Entnahmen, weiteren Zuläufen und der tatsächlichen Dachentwässerung ab. Der Überlauf ist daher ein Modellwert.</p>
      </div>

      <details className="rounded-[10px] border border-line bg-white p-4">
        <summary className="min-h-11 cursor-pointer font-semibold text-forest">Tagesewerte anzeigen</summary>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <caption className="sr-only">Tägliche Regenwasser-Schätzung für {formatReportMonth(month)}</caption>
            <thead className="border-b border-line text-xs text-muted">
              <tr><th className="py-2 pr-4 font-medium">Datum</th><th className="py-2 pr-4 font-medium">Regen</th><th className="py-2 pr-4 font-medium">Sammelbar</th><th className="py-2 pr-4 font-medium">Tankfüllung</th><th className="py-2 font-medium">Überlauf</th></tr>
            </thead>
            <tbody className="divide-y divide-line/60">
              {report.days.map((day) => (
                <tr key={day.date}>
                  <td className="py-2 pr-4">{format(parseISO(day.date), "dd.MM.yyyy")}</td>
                  <td className="py-2 pr-4">{formatNumber(day.precipitationMm)} mm</td>
                  <td className="py-2 pr-4">{formatLiters(day.collectableLiters)}</td>
                  <td className="py-2 pr-4">{formatLiters(day.tankFillLiters)}</td>
                  <td className="py-2">{formatLiters(day.overflowLiters)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}

export function RainwaterStats() {
  const { data: settings, error, loading, reload } = useResource<RainwaterSettingsState>("/api/rainwater");
  const [month, setMonth] = useState(() => format(subMonths(new Date(), 1), "yyyy-MM"));
  const currentMonth = format(new Date(), "yyyy-MM");

  return (
    <section className="space-y-5" aria-labelledby="regenwasser-statistik">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 id="regenwasser-statistik" className="font-serif text-2xl font-semibold text-forest">Regenwasser-Schätzung</h2>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-muted">Dachertrag und Tankmodell auf Basis historischer Tagesniederschläge – transparent getrennt von Messwerten.</p>
        </div>
        <Field label="Auswertungsmonat" className="sm:w-52">
          <Input type="month" value={month} max={currentMonth} onChange={(event) => setMonth(event.target.value)} required />
        </Field>
      </div>

      {loading && !settings && <Panel><p className="text-sm text-muted">Regenwasser-Einstellungen werden geladen …</p></Panel>}
      {error && <Panel><p role="alert" className="text-sm text-terracotta">{error}</p></Panel>}
      {settings && (
        <>
          <RainwaterSettingsForm
            settings={settings}
            onSaved={reload}
          />
          {settings.configured ? (
            <RainwaterReportView key={`${month}-${settings.roofAreaM2}-${settings.tankCapacityLiters}-${settings.runoffCoefficient}`} month={month} />
          ) : (
            <Panel>
              <h3 className="font-semibold text-forest">Noch keine Anlagenwerte gespeichert</h3>
              <p className="mt-1 text-sm text-muted">Trage oben Dachfläche und Tankkapazität ein. Danach erscheint hier der Monatsbericht.</p>
            </Panel>
          )}
        </>
      )}
    </section>
  );
}
