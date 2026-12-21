"use client";

import Link from "next/link";
import { Bell, BookOpen, Carrot, Flower2, Sprout } from "lucide-react";
import { formatDate } from "@/lib/dates";
import { totalHarvestQuantity } from "@/lib/harvest-stats";
import { useResource } from "@/lib/use-resource";
import type {
  BedWithPlants,
  HarvestEntryWithPlant,
  JournalEntryWithPlant,
  PlantWithBed,
  Reminder,
} from "@/types";

export function Dashboard() {
  const beds = useResource<BedWithPlants[]>("/api/beds");
  const plants = useResource<PlantWithBed[]>("/api/plants");
  const reminders = useResource<Reminder[]>("/api/reminders");
  const journal = useResource<JournalEntryWithPlant[]>("/api/journal");
  const harvest = useResource<HarvestEntryWithPlant[]>("/api/harvest");

  const loading = beds.loading || plants.loading || reminders.loading || journal.loading || harvest.loading;
  const error = beds.error ?? plants.error ?? reminders.error ?? journal.error ?? harvest.error;

  if (loading) {
    return <p className="text-sm text-slate-600">Dashboard wird geladen …</p>;
  }

  if (error) {
    return <p className="text-sm text-red-600">{error}</p>;
  }

  const bedList = beds.data ?? [];
  const plantList = plants.data ?? [];
  const reminderList = reminders.data ?? [];
  const journalList = journal.data ?? [];
  const harvestList = harvest.data ?? [];
  const harvestTotal = totalHarvestQuantity(harvestList);
  const openReminders = reminderList
    .filter((reminder) => !reminder.done)
    .sort((a, b) => a.date.localeCompare(b.date));

  const stats = [
    { label: "Beete", value: bedList.length, href: "/beete", icon: Sprout },
    { label: "Pflanzen", value: plantList.length, href: "/beete", icon: Flower2 },
    { label: "Offene Erinnerungen", value: openReminders.length, href: "/erinnerungen", icon: Bell },
    { label: "Tagebucheinträge", value: journalList.length, href: "/tagebuch", icon: BookOpen },
    {
      label: "Geerntet",
      value: `${harvestTotal.toFixed(1)} kg`,
      href: "/statistik",
      icon: Carrot,
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold text-emerald-950">Dashboard</h2>
        <p className="mt-1 text-sm text-slate-600">
          Der aktuelle Überblick über deinen Garten.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Link
              key={stat.label}
              href={stat.href}
              className="rounded-2xl border border-emerald-900/10 bg-white p-5 shadow-sm transition hover:border-emerald-600/40 hover:shadow"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                <Icon className="h-5 w-5" />
              </span>
              <p className="mt-4 text-2xl font-semibold text-emerald-950">{stat.value}</p>
              <p className="text-sm text-slate-600">{stat.label}</p>
            </Link>
          );
        })}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-2xl border border-emerald-900/10 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-semibold text-emerald-950">Offene Erinnerungen</h3>
            <Link href="/erinnerungen" className="text-sm font-medium text-emerald-700 hover:underline">
              Verwalten
            </Link>
          </div>
          {openReminders.length === 0 ? (
            <p className="mt-4 text-sm text-slate-600">Keine offenen Erinnerungen.</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {openReminders.slice(0, 5).map((reminder) => (
                <li key={reminder.id} className="flex items-center justify-between gap-3 text-sm">
                  <span className="text-slate-700">{reminder.title}</span>
                  <span className="shrink-0 text-xs text-slate-500">
                    {formatDate(reminder.date)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-2xl border border-emerald-900/10 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-semibold text-emerald-950">Pflanzen</h3>
            <Link href="/beete" className="text-sm font-medium text-emerald-700 hover:underline">
              Verwalten
            </Link>
          </div>
          {plantList.length === 0 ? (
            <p className="mt-4 text-sm text-slate-600">Noch keine Pflanzen angelegt.</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {plantList.slice(0, 5).map((plant) => (
                <li key={plant.id} className="flex items-center justify-between gap-3 text-sm">
                  <span className="text-slate-700">
                    {plant.emoji} {plant.name}
                    <span className="text-slate-500"> · {plant.bed.name}</span>
                  </span>
                  <span className="shrink-0 rounded-full bg-emerald-100 px-2 py-0.5 text-xs text-emerald-800">
                    {plant.status}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
