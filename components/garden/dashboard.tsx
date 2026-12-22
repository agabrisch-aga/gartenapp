"use client";

import Link from "next/link";
import { formatDate } from "@/lib/dates";
import { totalHarvestQuantity } from "@/lib/harvest-stats";
import { useResource } from "@/lib/use-resource";
import { SeasonCard } from "@/components/garden/season-card";
import { Panel } from "@/components/ui/panel";
import { StatusBadge } from "@/components/ui/status-badge";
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
    return (
      <div className="space-y-6">
        <SeasonCard className="lg:hidden" />
        <p className="text-sm text-muted">Dashboard wird geladen …</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6">
        <SeasonCard className="lg:hidden" />
        <p className="text-sm text-terracotta">{error}</p>
      </div>
    );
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
  const latestJournalEntry = journalList[0];

  const stats = [
    { value: plantList.length, label: `Pflanzen in ${bedList.length} Beeten` },
    { value: openReminders.length, label: "Offene Aufgaben" },
    { value: `${harvestTotal.toFixed(1)} kg`, label: "Insgesamt geerntet" },
  ];

  return (
    <div className="space-y-6">
      <section className="flex flex-col items-stretch gap-4 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between sm:gap-6">
        <div className="min-w-0">
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-terracotta">
            Dein Garten im Blick
          </p>
          <h1 className="font-serif text-3xl font-semibold tracking-tight text-forest sm:text-5xl">
            Guten Morgen.<br />Was wächst heute?
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted sm:text-base">
            Ein ruhiger Überblick über deine Beete, Aufgaben und Ernten.
          </p>
        </div>
        <Link
          href="/beete"
          className="inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-forest px-5 text-sm font-semibold text-paper transition-colors hover:bg-forest-soft sm:w-auto"
        >
          + Pflanze hinzufügen
        </Link>
      </section>

      <SeasonCard className="lg:hidden" />

      <section className="grid overflow-hidden rounded-[22px] border border-line bg-sage-light lg:grid-cols-[minmax(0,1.35fr)_minmax(260px,0.65fr)]">
        <div className="p-4 sm:p-8">
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-terracotta">
            Heute im Garten
          </p>
          <h2 className="max-w-md font-serif text-2xl font-semibold tracking-tight text-forest sm:text-3xl">
            Kleine Aufgaben für einen gesunden Garten.
          </h2>
          <p className="mt-3 max-w-md text-sm text-forest-soft">
            Du hast alles im Griff. Diese Erinnerungen stehen für dich an.
          </p>
          <ul className="mt-6 grid gap-3">
            {reminderList.slice(0, 3).map((reminder) => (
              <li key={reminder.id} className="flex items-center gap-3 text-sm">
                <span
                  className={`flex h-5 w-5 items-center justify-center rounded-md border text-xs ${
                    reminder.done
                      ? "border-forest bg-forest text-paper"
                      : "border-sage text-forest"
                  }`}
                  aria-hidden="true"
                >
                  {reminder.done ? "✓" : ""}
                </span>
                <span className={reminder.done ? "text-muted line-through" : "text-ink"}>
                  {reminder.title}
                </span>
              </li>
            ))}
            {reminderList.length === 0 && (
              <li className="text-sm text-forest-soft">
                Keine offenen Erinnerungen. Zeit für einen Spaziergang durchs Beet.
              </li>
            )}
          </ul>
        </div>
        <div className="relative hidden min-h-72 place-items-center overflow-hidden border-l border-forest/10 bg-gradient-to-br from-sage-light to-sage/60 lg:grid" aria-hidden="true">
          <svg viewBox="0 0 320 280" fill="none" className="w-[82%] max-w-80">
            <path d="M160 244V132" stroke="#173f35" strokeWidth="5" strokeLinecap="round" />
            <path d="M160 154c0-42 32-74 74-74 0 42-32 74-74 74Z" fill="#285548" />
            <path d="M160 184c0-34-26-60-60-60 0 34 26 60 60 60Z" fill="#6f8f72" />
            <path d="M160 124c0-28 22-50 50-50 0 28-22 50-50 50Z" fill="#a8b5a2" />
            <path d="M104 244h112l-14-70h-84l-14 70Z" fill="#c96f4a" />
            <path d="M96 174h128v18H96z" fill="#a55335" />
            <path d="M54 244h212" stroke="#173f35" strokeWidth="5" strokeLinecap="round" />
            <circle cx="252" cy="58" r="24" fill="#d9a441" />
          </svg>
          <div className="absolute inset-x-5 bottom-4 flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.08em] text-forest">
            <span>Wachstum beobachten</span>
            <span>{plantList.length} Pflanzen</span>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-3 border-y border-line" aria-label="Gartenkennzahlen">
        {stats.map((stat, index) => (
          <div
            key={stat.label}
            className={`min-w-0 px-2 py-4 text-center sm:px-6 sm:text-left ${index > 0 ? "border-l border-line" : ""}`}
          >
            <p className="break-words font-serif text-2xl font-semibold tracking-tight text-forest sm:text-3xl">{stat.value}</p>
            <p className="mt-1 text-[10px] leading-snug text-muted sm:text-xs">{stat.label}</p>
          </div>
        ))}
      </section>

      <div className="grid gap-5 lg:grid-cols-2">
        <Panel>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-serif text-xl font-semibold text-forest sm:text-2xl">Pflanzen im Beet</h3>
            <Link href="/beete" className="text-xs font-semibold text-forest hover:underline">
              Alle ansehen
            </Link>
          </div>
          {plantList.length === 0 ? (
            <p className="text-sm text-muted">Noch keine Pflanzen angelegt.</p>
          ) : (
            <ul className="divide-y divide-line/60">
              {plantList.slice(0, 5).map((plant) => (
                <li key={plant.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sage-light text-lg" aria-hidden="true">
                    {plant.emoji}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-ink">{plant.name}</p>
                    <p className="text-xs text-muted">{plant.bed.name}</p>
                  </div>
                  <StatusBadge tone={plant.status === "erntereif" ? "ripe" : plant.status === "wachsend" ? "growing" : "neutral"}>
                    {plant.status}
                  </StatusBadge>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-serif text-xl font-semibold text-forest sm:text-2xl">Offene Erinnerungen</h3>
            <Link href="/erinnerungen" className="text-xs font-semibold text-forest hover:underline">
              Verwalten
            </Link>
          </div>
          {openReminders.length === 0 ? (
            <p className="text-sm text-muted">Keine offenen Erinnerungen.</p>
          ) : (
            <ul className="divide-y divide-line/60">
              {openReminders.slice(0, 5).map((reminder) => (
                <li key={reminder.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                  <span className="min-w-0 break-words text-sm text-ink">{reminder.title}</span>
                  <span className="shrink-0 text-xs text-muted">{formatDate(reminder.date)}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <section className="rounded-[18px] border border-forest bg-forest p-4 text-paper shadow-sm sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-serif text-xl font-semibold text-paper sm:text-2xl">Aus dem Tagebuch</h3>
          <Link href="/tagebuch" className="text-xs font-semibold text-gold hover:underline">
            Alle Einträge
          </Link>
        </div>
        {latestJournalEntry ? (
          <>
            <blockquote className="break-words font-serif text-xl leading-snug tracking-tight sm:text-2xl">
              „{latestJournalEntry.title}: {latestJournalEntry.content}“
            </blockquote>
            <p className="mt-4 text-xs text-sage">
              {formatDate(latestJournalEntry.date)}
              {latestJournalEntry.plant ? ` · ${latestJournalEntry.plant.name}` : ""}
            </p>
          </>
        ) : (
          <p className="text-sm text-sage">Noch keine Tagebucheinträge.</p>
        )}
      </section>
    </div>
  );
}
