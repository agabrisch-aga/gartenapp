"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import { ArrowRight, Check, CheckSquare2, Plus, Scale, Sprout } from "lucide-react";
import { useEffect, useState } from "react";
import { BedPlan } from "@/components/garden/bed-plan";
import { useAuth } from "@/components/providers/auth-provider";
import { SeasonIllustration } from "@/components/garden/illustrations";
import { PlantPhoto } from "@/components/garden/plant-photo";
import { SeasonCard } from "@/components/garden/season-card";
import { Panel } from "@/components/ui/panel";
import { apiRequest } from "@/lib/client-api";
import { formatDate } from "@/lib/dates";
import { getDueReminders, getLatestPhotoByPlant } from "@/lib/garden-view";
import { getJournalEntrySubjectName, getJournalEntryTitle, getJournalEntryTypeLabel } from "@/lib/journal-entries";
import { getPlantLocationLabel } from "@/lib/plant-locations";
import { totalHarvestQuantity } from "@/lib/harvest-stats";
import { getSeasonInfo, type SeasonKey } from "@/lib/season";
import { useResource } from "@/lib/use-resource";
import type {
  BedWithPlants,
  HarvestEntryWithPlant,
  JournalEntryWithPlant,
  PhotoWithPlant,
  PlantWithBed,
  Reminder,
} from "@/types";

const reminderTypes: Record<string, string> = {
  giessen: "Gießen",
  duengen: "Düngen",
  ernte: "Ernte",
  pflege: "Pflege",
  samen: "Saatgut",
};

const seasonHeadlines: Record<SeasonKey, string> = {
  spring: "Dein Garten erwacht.",
  summer: "Dein Garten wächst.",
  autumn: "Dein Garten trägt Frucht.",
  winter: "Dein Garten ruht.",
};

const harvestQuantityFormatter = new Intl.NumberFormat("de-DE", { maximumFractionDigits: 1 });

function getGreeting(date: Date) {
  const hour = date.getHours();
  if (hour < 11) {
    return "Guten Morgen.";
  }
  return hour < 18 ? "Guten Tag." : "Guten Abend.";
}

function getGardenSummary(bedCount: number, plantCount: number, openReminderCount: number) {
  const plantLabel = `${plantCount} ${plantCount === 1 ? "Pflanze" : "Pflanzen"}`;
  const taskLabel = `${openReminderCount} ${openReminderCount === 1 ? "offene Aufgabe" : "offene Aufgaben"}`;
  if (bedCount === 0 && plantCount === 0) {
    return "Lege dein erstes Beet an und starte mit deiner persönlichen Gartenübersicht.";
  }
  if (bedCount === 0) {
    return `${plantLabel} und ${taskLabel} – lege zusätzlich dein erstes Beet an.`;
  }
  const bedLabel = `${bedCount} ${bedCount === 1 ? "Beet" : "Beete"}`;
  return `${bedLabel}, ${plantLabel} und ${taskLabel} – alles an einem Ort.`;
}

function DueReminderList({
  reminders,
  today,
  pendingId,
  onToggle,
}: {
  reminders: Reminder[];
  today: string;
  pendingId: string | null;
  onToggle: (reminder: Reminder) => void;
}) {
  if (reminders.length === 0) {
    return (
      <div className="rounded-2xl bg-sage-light p-4">
        <p className="flex items-center gap-2 text-sm font-semibold text-forest"><Check className="h-5 w-5" aria-hidden="true" /> Heute ist alles erledigt.</p>
        <Link href="/erinnerungen" className="mt-1 inline-flex min-h-11 items-center text-xs font-semibold text-forest-soft hover:underline">Aufgaben ansehen</Link>
      </div>
    );
  }

  return (
    <ul className="divide-y divide-line/80">
      {reminders.map((reminder) => {
        const overdue = reminder.date < today;
        return (
          <li key={reminder.id} className="flex items-start gap-3 py-4 first:pt-0 last:pb-0">
            <input
              type="checkbox"
              checked={reminder.done}
              disabled={pendingId === reminder.id}
              onChange={() => onToggle(reminder)}
              className="mt-0.5 h-5 w-5 shrink-0 rounded-md accent-forest disabled:opacity-50"
              aria-label={`${reminder.title} als erledigt markieren`}
            />
            <div className="min-w-0 flex-1">
              <p className="break-words text-sm font-semibold leading-5 text-ink">{reminder.title}</p>
              <p className={`mt-1 text-[11px] ${overdue ? "font-semibold text-terracotta" : "text-muted"}`}>
                {overdue ? `Überfällig · ${formatDate(reminder.date)}` : "Heute"}
              </p>
            </div>
            <span className="hidden rounded-full bg-paper px-2.5 py-1 text-[10px] font-semibold text-muted min-[420px]:inline-flex">
              {reminderTypes[reminder.type] ?? reminder.type}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

export function Dashboard() {
  const router = useRouter();
  const { garden } = useAuth();
  const beds = useResource<BedWithPlants[]>("/api/beds");
  const plants = useResource<PlantWithBed[]>("/api/plants");
  const reminders = useResource<Reminder[]>("/api/reminders");
  const journal = useResource<JournalEntryWithPlant[]>("/api/journal");
  const harvest = useResource<HarvestEntryWithPlant[]>("/api/harvest");
  const photos = useResource<PhotoWithPlant[]>("/api/photos");
  const [date, setDate] = useState<Date | null>(null);
  const [pendingReminder, setPendingReminder] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    const update = () => setDate(new Date());
    update();
    window.addEventListener("focus", update);
    return () => window.removeEventListener("focus", update);
  }, []);

  const loading = (beds.loading && beds.data === null) || (plants.loading && plants.data === null) || (reminders.loading && reminders.data === null) || (journal.loading && journal.data === null) || (harvest.loading && harvest.data === null) || (photos.loading && photos.data === null) || !date;
  const error = beds.error ?? plants.error ?? reminders.error ?? journal.error ?? harvest.error ?? photos.error;

  async function toggleReminder(reminder: Reminder) {
    setPendingReminder(reminder.id);
    setActionError(null);
    try {
      await apiRequest("/api/reminders", "PUT", { id: reminder.id, done: !reminder.done });
      await reminders.reload();
    } catch (caught) {
      setActionError(caught instanceof Error ? caught.message : "Die Aufgabe konnte nicht aktualisiert werden.");
    } finally {
      setPendingReminder(null);
    }
  }

  if (loading || !date) {
    return (
      <div className="space-y-6" role="status">
        <div className="space-y-3">
          <div className="h-3 w-28 animate-pulse rounded-full bg-sage" />
          <div className="h-10 w-64 max-w-full animate-pulse rounded-xl bg-sage" />
        </div>
        <div className="h-64 animate-pulse rounded-[24px] border border-line bg-white" />
        <p className="text-sm text-muted">Dein Garten wird geladen …</p>
      </div>
    );
  }

  if (error) {
    return <p role="alert" className="rounded-[20px] border border-terracotta/30 bg-terracotta-light p-5 text-sm text-terracotta-dark">{error}</p>;
  }

  const bedList = beds.data ?? [];
  const plantList = plants.data ?? [];
  const reminderList = reminders.data ?? [];
  const journalList = journal.data ?? [];
  const harvestList = harvest.data ?? [];
  const photoList = photos.data ?? [];
  const today = format(date, "yyyy-MM-dd");
  const season = getSeasonInfo(date);
  const dueReminders = getDueReminders(reminderList, today);
  const latestPhotos = getLatestPhotoByPlant(photoList);
  const latestJournalEntry = journalList[0];
  const latestJournalSubject = latestJournalEntry ? getJournalEntrySubjectName(latestJournalEntry) : null;
  const latestJournalTitle = latestJournalEntry
    ? getJournalEntryTitle(latestJournalEntry, latestJournalSubject)
    : "";
  const harvestTotal = totalHarvestQuantity(harvestList);
  const openReminderCount = reminderList.filter((reminder) => !reminder.done).length;
  const hasGarden = bedList.length > 0;
  const actionLabel = hasGarden
    ? plantList.length === 0 ? "Erste Pflanze anlegen" : "Pflanze hinzufügen"
    : "Beet anlegen";
  const actionHref = hasGarden ? "/beete?ansicht=pflanzen&neu=pflanze" : "/beete?ansicht=plan&neu=beet";

  const stats = [
    { value: plantList.length, label: `Pflanzen in ${bedList.length} ${bedList.length === 1 ? "Beet" : "Beeten"}`, href: "/beete?ansicht=pflanzen", icon: Sprout },
    { value: openReminderCount, label: "Offene Aufgaben", href: "/erinnerungen", icon: CheckSquare2 },
    { value: `${harvestQuantityFormatter.format(harvestTotal)} kg`, label: "Insgesamt geerntet", href: "/statistik", icon: Scale },
  ];

  const tasksPanel = (
    <Panel className="min-w-0" aria-labelledby="heute-zu-tun">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 id="heute-zu-tun" className="text-[17px] font-semibold tracking-[-0.025em] text-forest">Heute zu tun</h2>
        <Link href="/erinnerungen" className="inline-flex min-h-11 items-center gap-1 text-[11px] font-semibold text-forest-soft hover:underline">Alle ansehen <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" /></Link>
      </div>
      {actionError && <p role="alert" className="mb-3 rounded-xl bg-terracotta-light p-3 text-sm text-terracotta-dark">{actionError}</p>}
      <DueReminderList reminders={dueReminders} today={today} pendingId={pendingReminder} onToggle={(reminder) => void toggleReminder(reminder)} />
    </Panel>
  );

  return (
    <div className="space-y-5 sm:space-y-6">
      <section className="flex items-end justify-between gap-4" aria-labelledby="welcome">
        <div className="min-w-0">
          <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.15em] text-forest-soft">Deine Übersicht</p>
          <h1 id="welcome" className="text-[30px] font-semibold leading-[1.1] tracking-[-0.045em] text-forest sm:text-[42px]">{getGreeting(date)}</h1>
          <p className="mt-2 text-sm text-muted">Dein Garten auf einen Blick.</p>
        </div>
        <Link href={actionHref} aria-label={actionLabel} className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-terracotta px-3.5 text-[13px] font-bold text-white shadow-[0_5px_14px_rgba(184,92,62,0.18)] transition-colors hover:bg-terracotta-dark sm:px-4">
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span className="hidden min-[480px]:inline">{actionLabel}</span>
        </Link>
      </section>

      <section className="relative grid min-h-[250px] grid-cols-1 overflow-hidden rounded-[24px] border border-[#d4e0ce] bg-[linear-gradient(125deg,#f7faf4_0%,#e4edde_100%)] shadow-[0_14px_35px_rgba(23,63,53,0.05)] min-[431px]:grid-cols-[minmax(0,1fr)_110px] sm:grid-cols-[minmax(0,1.25fr)_minmax(260px,0.75fr)]" aria-labelledby="hero-title">
        <div className="relative z-10 flex flex-col items-start justify-center p-5 pr-20 min-[431px]:pr-5 sm:p-8">
          <Link href="#saison" className="inline-flex min-h-8 items-center gap-2 rounded-full border border-forest/10 bg-white/60 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.1em] text-forest-soft hover:bg-white">
            <span className="h-1.5 w-1.5 rounded-full bg-[#6d8b57]" aria-hidden="true" />
            {season.label} · KW {season.week}
          </Link>
          <h2 id="hero-title" className="mt-4 max-w-xl text-[27px] font-semibold leading-[1.12] tracking-[-0.045em] text-forest sm:text-[40px]">
            <span className="block">{hasGarden ? seasonHeadlines[season.key] : "Dein Garten beginnt hier."}</span>
            <span className="block">Schön, dass du da bist.</span>
          </h2>
          <p className="mt-3 max-w-lg text-[13px] leading-relaxed text-muted">{getGardenSummary(bedList.length, plantList.length, openReminderCount)}</p>
          <Link href={hasGarden ? "/beete?ansicht=plan" : "/import"} className="mt-2 inline-flex min-h-11 items-center gap-2 text-xs font-bold text-forest hover:underline">
            {hasGarden ? "Gartenplan entdecken" : "Plan importieren"} <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
        <div className="pointer-events-none absolute -bottom-5 -right-5 w-[150px] opacity-40 min-[431px]:relative min-[431px]:bottom-auto min-[431px]:right-auto min-[431px]:min-h-[230px] min-[431px]:w-auto min-[431px]:opacity-100" aria-hidden="true">
          <SeasonIllustration season={season.key} className="absolute inset-0" />
        </div>
      </section>

      <section className="grid grid-cols-1 gap-2 min-[431px]:grid-cols-3 min-[431px]:gap-3" aria-label="Gartenkennzahlen">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Link key={stat.label} href={stat.href} className="flex items-center gap-3 rounded-2xl border border-line bg-white p-4 transition-colors hover:border-forest/20 hover:bg-sage-light/40 min-[431px]:flex-col min-[431px]:items-start min-[761px]:flex-row min-[761px]:items-center">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sage-light text-forest-soft">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <strong className="block text-xl font-semibold leading-none tracking-[-0.03em] text-forest">{stat.value}</strong>
                <span className="mt-1.5 block text-[11px] leading-snug text-muted">{stat.label}</span>
              </span>
            </Link>
          );
        })}
      </section>

      {hasGarden ? (
        <div className="grid items-start gap-5 min-[960px]:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
          {tasksPanel}
          <Panel className="min-w-0" aria-labelledby="mein-garten">
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 id="mein-garten" className="text-[17px] font-semibold tracking-[-0.025em] text-forest">Mein Garten</h2>
              <Link href="/beete?ansicht=plan" className="inline-flex min-h-11 items-center gap-1 text-[11px] font-semibold text-forest-soft hover:underline">Plan öffnen <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" /></Link>
            </div>
            <BedPlan
              beds={bedList}
              preview
              gridCellSizeCm={garden?.gridCellSizeCm}
              gridRows={garden?.gridRows}
              gridColumns={garden?.gridColumns}
              onSelect={(bedId) => {
                router.push(`/beete?ansicht=plan&beet=${encodeURIComponent(bedId)}`);
              }}
            />
            {bedList.length > 3 && (
              <Link href="/beete?ansicht=plan" className="mt-2 inline-flex min-h-11 items-center gap-2 text-xs font-bold text-forest hover:underline">
                Alle {bedList.length} Beete <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            )}
            {plantList.length === 0 && (
              <div className="mt-3 rounded-xl bg-sage-light p-3 text-xs leading-relaxed text-forest-soft">
                Dein Beet ist bereit. <Link href="/beete?ansicht=pflanzen&neu=pflanze" className="inline-flex min-h-11 items-center font-semibold text-forest underline underline-offset-4">Pflanze die erste Pflanze.</Link>
              </div>
            )}
          </Panel>
        </div>
      ) : tasksPanel}

      <div className="grid items-start gap-5 min-[960px]:grid-cols-[minmax(0,1.4fr)_minmax(260px,0.6fr)]">
        <Panel className="min-w-0" aria-labelledby="meine-pflanzen">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 id="meine-pflanzen" className="text-[17px] font-semibold tracking-[-0.025em] text-forest">Meine Pflanzen</h2>
            <Link href="/beete?ansicht=pflanzen" className="inline-flex min-h-11 items-center gap-1 text-[11px] font-semibold text-forest-soft hover:underline">Alle Pflanzen <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" /></Link>
          </div>
          {plantList.length > 0 ? (
            <div className="grid gap-3 min-[761px]:grid-cols-3">
              {plantList.slice(0, 3).map((plant) => {
                const careLabel = [
                  plant.sunNeed ?? (plant.waterNeeds ? `Wasser: ${plant.waterNeeds}` : null),
                  plant.height,
                ].filter(Boolean).join(" · ");
                return (
                  <Link key={plant.id} href={`/beete?ansicht=pflanzen&pflanze=${encodeURIComponent(plant.id)}`} className="group flex min-w-0 items-center gap-3 rounded-2xl border border-line bg-[#fbfcfa] p-3 transition-colors hover:border-forest/20 hover:bg-sage-light/40">
                    <PlantPhoto plant={plant} photo={latestPhotos.get(plant.id)} className="h-12 w-12 shrink-0 rounded-xl" />
                    <span className="min-w-0 flex-1">
                      <strong className="block break-words text-xs font-semibold leading-5 text-forest" title={plant.name}>{plant.name}</strong>
                      <span className="mt-1 block truncate text-[11px] text-muted">{getPlantLocationLabel(plant)}</span>
                      {careLabel && <span className="mt-0.5 block break-words text-[10px] leading-4 text-muted" title={careLabel}>{careLabel}</span>}
                    </span>
                  </Link>
                );
              })}
            </div>
          ) : (
            <div className="rounded-2xl bg-sage-light p-4 text-sm leading-relaxed text-forest-soft">
              Noch keine Pflanzen erfasst. <Link href="/beete?ansicht=pflanzen&neu=pflanze" className="inline-flex min-h-11 items-center font-semibold text-forest underline underline-offset-4">Erste Pflanze anlegen</Link>
            </div>
          )}
        </Panel>

        <Panel tone="forest" className="min-w-0" aria-labelledby="journal-title">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="journal-title" className="text-[17px] font-semibold tracking-[-0.025em] text-white">Aus dem Tagebuch</h2>
            <Link href="/tagebuch" className="inline-flex min-h-11 items-center text-[11px] font-semibold text-gold hover:underline">Alle Einträge</Link>
          </div>
          {latestJournalEntry ? (
            <>
              <blockquote className="mt-4 break-words font-serif text-xl leading-relaxed text-[#eef4e9]">„{latestJournalTitle}: {latestJournalEntry.content}“</blockquote>
              <p className="mt-3 text-[10px] uppercase tracking-[0.08em] text-sage">
                {latestJournalEntry.date ? formatDate(latestJournalEntry.date) : getJournalEntryTypeLabel(latestJournalEntry.entryType)}
                {latestJournalSubject ? ` · ${latestJournalSubject}${latestJournalEntry.seed ? " (Saatgut)" : ""}` : ""}
              </p>
            </>
          ) : (
            <p className="mt-4 rounded-2xl bg-white/5 p-4 text-sm leading-relaxed text-sage">Noch keine Tagebucheinträge. Halte deine erste Beobachtung fest.</p>
          )}
        </Panel>
      </div>

      <SeasonCard />
    </div>
  );
}
