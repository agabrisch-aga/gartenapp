"use client";

import Link from "next/link";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  monthlyHarvestTotals,
  plantHarvestTotals,
  totalHarvestQuantity,
} from "@/lib/harvest-stats";
import { useResource } from "@/lib/use-resource";
import type { HarvestEntryWithPlant } from "@/types";

const numberFormatter = new Intl.NumberFormat("de-DE", { maximumFractionDigits: 1 });

function formatKg(value: number) {
  return `${numberFormatter.format(value)} kg`;
}

export function HarvestStats() {
  const { data: entries, error, loading } = useResource<HarvestEntryWithPlant[]>("/api/harvest");

  if (loading) {
    return <p className="text-sm text-muted">Statistiken werden geladen …</p>;
  }

  if (error) {
    return <p className="text-sm text-terracotta">{error}</p>;
  }

  const harvestEntries = entries ?? [];
  const total = totalHarvestQuantity(harvestEntries);
  const average = harvestEntries.length > 0 ? total / harvestEntries.length : 0;
  const monthly = monthlyHarvestTotals(harvestEntries);
  const byPlant = plantHarvestTotals(harvestEntries);
  const topPlant = byPlant[0];
  const maxPlantTotal = topPlant?.total ?? 1;

  const stats = [
    { label: "Gesamt geerntet", value: formatKg(total) },
    { label: "Ernte-Einträge", value: String(harvestEntries.length) },
    { label: "Ø pro Eintrag", value: formatKg(average) },
    {
      label: "Top-Pflanze",
      value: topPlant ? `${topPlant.emoji} ${topPlant.name}` : "–",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="rounded-2xl border border-forest/10 bg-white p-5 shadow-sm"
          >
            <p className="text-sm text-muted">{stat.label}</p>
            <p className="mt-2 text-2xl font-semibold text-forest">{stat.value}</p>
          </div>
        ))}
      </div>

      {harvestEntries.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-sage bg-sage-light/60 p-6">
          <h3 className="font-semibold text-forest">Noch keine Ernte-Einträge</h3>
          <p className="mt-1 text-sm text-forest/70">
            Trage deine erste Ernte ein, um Statistiken zu sehen.
          </p>
          <Link
            href="/ernte"
            className="mt-4 inline-flex text-sm font-medium text-forest-soft hover:underline"
          >
            Zur Ernte-Verwaltung
          </Link>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          <section className="rounded-2xl border border-forest/10 bg-white p-5 shadow-sm">
            <h3 className="font-semibold text-forest">Ernte pro Monat</h3>
            <p className="mt-1 text-sm text-muted">Letzte 6 Monate in Kilogramm.</p>
            <div className="mt-4 h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthly} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid stroke="#d8d2c4" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="label" tickLine={false} axisLine={false} />
                  <YAxis tickLine={false} axisLine={false} />
                  <Tooltip />
                  <Bar dataKey="total" name="Ernte (kg)" fill="#173f35" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          <section className="rounded-2xl border border-forest/10 bg-white p-5 shadow-sm">
            <h3 className="font-semibold text-forest">Ernte nach Pflanze</h3>
            <p className="mt-1 text-sm text-muted">Top 5 nach Gesamtmenge.</p>
            <div className="mt-4 space-y-4">
              {byPlant.slice(0, 5).map((plant) => (
                <div key={plant.plantId}>
                  <div className="flex items-center justify-between gap-3 text-sm">
                    <span className="text-ink">
                      {plant.emoji} {plant.name}
                    </span>
                    <span className="shrink-0 font-medium text-forest">
                      {formatKg(plant.total)}
                    </span>
                  </div>
                  <div className="mt-2 h-2 rounded-full bg-sage-light">
                    <div
                      className="h-2 rounded-full bg-forest"
                      style={{ width: `${(plant.total / maxPlantTotal) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
