"use client";

import Link from "next/link";
import { useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Field, Select } from "@/components/ui/form-controls";
import {
  plantHarvestTotals,
  totalHarvestQuantity,
  yearlyHarvestTotals,
} from "@/lib/harvest-stats";
import { useResource } from "@/lib/use-resource";
import type { HarvestEntryWithPlant } from "@/types";

const numberFormatter = new Intl.NumberFormat("de-DE", { maximumFractionDigits: 1 });

function formatKg(value: number) {
  return `${numberFormatter.format(value)} kg`;
}

export function HarvestStats() {
  const { data: entries, error, loading } = useResource<HarvestEntryWithPlant[]>("/api/harvest");
  const [selectedYear, setSelectedYear] = useState(() => new Date().getFullYear());

  if (loading) {
    return <p className="text-sm text-muted">Statistiken werden geladen …</p>;
  }

  if (error) {
    return <p className="text-sm text-terracotta">{error}</p>;
  }

  const harvestEntries = entries ?? [];
  const entryYears = harvestEntries.map((entry) => Number(entry.date.slice(0, 4))).filter(Number.isFinite);
  const years = [...new Set([new Date().getFullYear(), ...entryYears])].sort((a, b) => b - a);
  const latestHarvestYear = entryYears.length > 0 ? Math.max(...entryYears) : selectedYear;
  const filteredEntries = harvestEntries.filter((entry) => Number(entry.date.slice(0, 4)) === selectedYear);
  const previousEntries = harvestEntries.filter((entry) => Number(entry.date.slice(0, 4)) === selectedYear - 1);
  const total = totalHarvestQuantity(filteredEntries);
  const previousTotal = totalHarvestQuantity(previousEntries);
  const average = filteredEntries.length > 0 ? total / filteredEntries.length : 0;
  const monthly = yearlyHarvestTotals(harvestEntries, selectedYear);
  const byPlant = plantHarvestTotals(filteredEntries);
  const topPlant = byPlant[0];
  const maxPlantTotal = topPlant?.total ?? 1;
  const bestMonth = monthly.some((month) => month.total > 0)
    ? [...monthly].sort((a, b) => b.total - a.total)[0]
    : null;

  const stats = [
    { label: `Gesamt ${selectedYear}`, value: formatKg(total) },
    { label: `Gesamt ${selectedYear - 1}`, value: formatKg(previousTotal) },
    { label: "Ernte-Einträge", value: String(filteredEntries.length) },
    { label: "Ø pro Eintrag", value: formatKg(average) },
    { label: "Top-Pflanze", value: topPlant ? `${topPlant.emoji} ${topPlant.name}` : "–" },
    { label: "Bester Monat", value: bestMonth ? `${bestMonth.label}: ${formatKg(bestMonth.total)}` : "–" },
  ];

  return (
    <section className="space-y-6" aria-labelledby="ernte-statistik">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 id="ernte-statistik" className="font-serif text-2xl font-semibold text-forest">Ernte im Jahresvergleich</h2>
          <p className="mt-1 text-sm text-muted">Mengen, Pflanzenanteile und Monatswerte mit direktem Vorjahresvergleich.</p>
        </div>
        <Field label="Erntejahr" className="sm:w-40">
          <Select value={selectedYear} onChange={(event) => setSelectedYear(Number(event.target.value))}>
            {years.map((year) => <option key={year} value={year}>{year}</option>)}
          </Select>
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {stats.map((stat) => (
          <div key={stat.label} className="rounded-2xl border border-forest/10 bg-white p-5 shadow-sm">
            <p className="text-sm text-muted">{stat.label}</p>
            <p className="mt-2 break-words text-2xl font-semibold text-forest">{stat.value}</p>
          </div>
        ))}
      </div>

      {harvestEntries.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-sage bg-sage-light/60 p-6">
          <h3 className="font-semibold text-forest">Noch keine Ernte-Einträge</h3>
          <p className="mt-1 text-sm text-forest/70">Trage deine erste Ernte ein, um Statistiken zu sehen.</p>
          <Link href="/ernte" className="mt-4 inline-flex text-sm font-medium text-forest-soft hover:underline">Zur Ernte-Verwaltung</Link>
        </div>
      ) : filteredEntries.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-sage bg-sage-light/60 p-6">
          <h3 className="font-semibold text-forest">Keine Ernten in {selectedYear}</h3>
          <p className="mt-1 text-sm text-forest/70">Wähle ein anderes Jahr oder springe zum letzten Jahr mit Ernte-Einträgen.</p>
          <button type="button" className="mt-4 text-sm font-medium text-forest-soft hover:underline" onClick={() => setSelectedYear(latestHarvestYear)}>
            Zu {latestHarvestYear} wechseln
          </button>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          <section className="rounded-2xl border border-forest/10 bg-white p-5 shadow-sm lg:col-span-2">
            <h3 className="font-semibold text-forest">Ernte pro Monat</h3>
            <p className="mt-1 text-sm text-muted">{selectedYear} im Vergleich mit {selectedYear - 1}, in Kilogramm.</p>
            <div className="mt-4 h-80 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthly} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid stroke="#d8d2c4" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="label" tickLine={false} axisLine={false} />
                  <YAxis tickLine={false} axisLine={false} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="previousTotal" name={`${selectedYear - 1} (kg)`} fill="#a8b8a0" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="total" name={`${selectedYear} (kg)`} fill="#173f35" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          <section className="rounded-2xl border border-forest/10 bg-white p-5 shadow-sm lg:col-span-2">
            <h3 className="font-semibold text-forest">Ernte nach Pflanze</h3>
            <p className="mt-1 text-sm text-muted">Top 5 nach Gesamtmenge und Anteil an der Jahresernte.</p>
            <div className="mt-4 grid gap-x-8 gap-y-4 md:grid-cols-2">
              {byPlant.slice(0, 5).map((plant) => {
                const share = total > 0 ? (plant.total / total) * 100 : 0;
                return (
                  <div key={plant.plantId}>
                    <div className="flex items-center justify-between gap-3 text-sm">
                      <span className="min-w-0 break-words text-ink">{plant.emoji} {plant.name}</span>
                      <span className="shrink-0 font-medium text-forest">{formatKg(plant.total)} · {numberFormatter.format(share)} %</span>
                    </div>
                    <div className="mt-2 h-2 rounded-full bg-sage-light">
                      <div className="h-2 rounded-full bg-forest" style={{ width: `${(plant.total / maxPlantTotal) * 100}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}
    </section>
  );
}
