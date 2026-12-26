"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import { ArrowRight, ArrowUpRight, Check, Plus } from "lucide-react";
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
import { getSeasonInfo } from "@/lib/season";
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
      <div className="border-y border-line py-6">
        <p className="flex items-center gap-2 font-medium text-forest"><Check className="h-5 w-5" aria-hidden="true" /> Heute ist alles erledigt.</p>
        <Link href="/erinnerungen" className="mt-2 inline-flex min-h-11 items-center text-sm text-muted hover:text-forest hover:underline">Aufgaben ansehen</Link>
      </div>
    );
  }

  return (
    <ul className="divide-y divide-line border-y border-line">
      {reminders.map((reminder) => {
        const overdue = reminder.date < today;
        return (
          <li key={reminder.id} className="flex items-start gap-3 py-4">
            <input
              type="checkbox"
              checked={reminder.done}
              disabled={pendingId === reminder.id}
              onChange={() => onToggle(reminder)}
              className="mt-1 h-5 w-5 shrink-0 accent-forest"
              aria-label={`${reminder.title} als erledigt markieren`}
            />
            <div className="min-w-0 flex-1">
              <p className="break-words text-[18px] leading-[26px] text-ink">{reminder.title}</p>
              <p className={`mt-1 text-sm ${overdue ? "font-medium text-terracotta" : "text-muted"}`}>
                {overdue ? `Überfällig · ${formatDate(reminder.date)}` : "Heute"} · {reminderTypes[reminder.type] ?? reminder.type}
              </p>
            </div>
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
        <div className="h-52 animate-pulse rounded-[10px] border border-line bg-white" />
        <p className="text-sm text-muted">Dein Garten wird geladen …</p>
      </div>
    );
  }

  if (error) {
    return <p role="alert" className="rounded-[10px] border border-terracotta/30 bg-terracotta-light p-4 text-sm text-terracotta-dark">{error}</p>;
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

  const stats = [
    { value: plantList.length, label: `Pflanzen in ${bedList.length} ${bedList.length === 1 ? "Beet" : "Beeten"}`, href: "/beete?ansicht=pflanzen" },
    { value: openReminderCount, label: "Offene Aufgaben", href: "/erinnerungen" },
    { value: `${harvestTotal.toFixed(1)} kg`, label: "Insgesamt geerntet", href: "/statistik" },
  ];

  return (
    <div className="space-y-8">
      <section className="relative grid min-h-52 grid-cols-[minmax(0,1fr)_72px] overflow-hidden rounded-[10px] border border-line bg-white min-[480px]:grid-cols-[minmax(0,1fr)_180px] sm:min-h-56 sm:grid-cols-[minmax(0,1fr)_42%]">
        <div className="relative z-10 flex flex-col items-start justify-center p-5 sm:p-8">
          <Link href="#saison" className="inline-flex min-h-11 items-center text-[11px] font-semibold uppercase tracking-[0.16em] text-terracotta hover:underline">
            {season.label} · KW {season.week}
          </Link>
          <h1 className="mt-2 font-serif text-4xl font-semibold leading-10 tracking-tight text-forest sm:text-[56px] sm:leading-[60px]">
            {hasGarden ? "Heute im Garten" : "Dein erstes Beet"}
          </h1>
          <div className="mt-5 flex flex-wrap gap-3">
            {hasGarden ? (
              <Link href="/beete?ansicht=pflanzen&neu=pflanze" className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-[10px] bg-terracotta px-[18px] text-sm font-semibold text-white hover:bg-terracotta-dark">
                <Plus className="h-4 w-4" aria-hidden="true" />
                {plantList.length === 0 ? "Erste Pflanze anlegen" : "Pflanze hinzufügen"}
              </Link>
            ) : (
              <>
                <Link href="/beete?ansicht=plan&neu=beet" className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-[10px] bg-terracotta px-[18px] text-sm font-semibold text-white hover:bg-terracotta-dark">
                  <Plus className="h-4 w-4" aria-hidden="true" /> Beet anlegen
                </Link>
                <Link href="/import" className="inline-flex min-h-11 items-center gap-2 px-2 text-sm font-semibold text-forest hover:underline">
                  Plan importieren <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </>
            )}
          </div>
        </div>
        <div className="pointer-events-none relative min-h-40" aria-hidden="true">
          <SeasonIllustration season={season.key} className="absolute inset-0" />
        </div>
      </section>

      {hasGarden ? (
        <div className="grid gap-8 min-[960px]:grid-cols-[minmax(0,58fr)_minmax(0,42fr)] min-[960px]:gap-0">
          <section className="order-2 min-w-0 min-[960px]:order-1 min-[960px]:pr-8" aria-labelledby="mein-garten">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2 id="mein-garten" className="font-serif text-[26px] font-semibold leading-8 text-forest sm:text-[32px] sm:leading-[38px]">Mein Garten</h2>
              <Link href="/beete?ansicht=plan" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-forest hover:underline">
                Plan öffnen <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </Link>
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
              <Link href="/beete?ansicht=plan" className="mt-4 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-forest hover:underline">
                Alle {bedList.length} Beete <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            )}
            {plantList.length === 0 && (
              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-4 text-sm text-muted">
                <span>Dein Beet ist bereit.</span><Link href="/beete?ansicht=pflanzen&neu=pflanze" className="inline-flex min-h-11 items-center font-semibold text-forest underline underline-offset-4">Pflanze die erste Pflanze.</Link>
              </div>
            )}
          </section>

          <section className="order-1 min-w-0 min-[960px]:order-2 min-[960px]:border-l min-[960px]:border-line min-[960px]:pl-8" aria-labelledby="heute-zu-tun">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2 id="heute-zu-tun" className="font-serif text-[26px] font-semibold leading-8 text-forest sm:text-[32px] sm:leading-[38px]">Heute zu tun</h2>
              <Link href="/erinnerungen" className="inline-flex min-h-11 items-center text-sm font-semibold text-forest hover:underline">Alle Erinnerungen</Link>
            </div>
            {actionError && <p role="alert" className="mb-3 text-sm text-terracotta">{actionError}</p>}
            <DueReminderList reminders={dueReminders} today={today} pendingId={pendingReminder} onToggle={(reminder) => void toggleReminder(reminder)} />
          </section>
        </div>
      ) : (
        <section aria-labelledby="heute-zu-tun">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 id="heute-zu-tun" className="font-serif text-[26px] font-semibold leading-8 text-forest">Heute zu tun</h2>
            <Link href="/erinnerungen" className="inline-flex min-h-11 items-center text-sm font-semibold text-forest hover:underline">Alle Erinnerungen</Link>
          </div>
          {actionError && <p role="alert" className="mb-3 text-sm text-terracotta">{actionError}</p>}
          <DueReminderList reminders={dueReminders} today={today} pendingId={pendingReminder} onToggle={(reminder) => void toggleReminder(reminder)} />
        </section>
      )}

      {plantList.length > 0 && (
        <section aria-labelledby="meine-pflanzen">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-6">
            <h2 id="meine-pflanzen" className="font-serif text-[26px] font-semibold leading-8 text-forest sm:text-[32px] sm:leading-[38px]">Meine Pflanzen</h2>
            <Link href="/beete?ansicht=pflanzen" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-forest hover:underline">
              Alle ansehen <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {plantList.slice(0, 3).map((plant) => (
              <Link key={plant.id} href={`/beete?ansicht=pflanzen&pflanze=${encodeURIComponent(plant.id)}`} className="group min-w-0 border-b border-line pb-4">
                <PlantPhoto plant={plant} photo={latestPhotos.get(plant.id)} className="aspect-[16/9] rounded-[10px]" imageClassName="transition-transform group-hover:scale-[1.02]" />
                <h3 className="mt-3 break-words font-serif text-[22px] font-semibold leading-7 text-forest">{plant.name}</h3>
                <p className="mt-1 text-sm text-muted">{getPlantLocationLabel(plant)}</p>
                <p className="mt-1 text-sm text-muted">{plant.sunNeed ? `Sonne: ${plant.sunNeed}` : `Wasser: ${plant.waterNeeds}`}</p>
                {plant.height && <p className="mt-1 text-sm text-muted">Höhe: {plant.height}</p>}
              </Link>
            ))}
          </div>
        </section>
      )}

      {hasGarden && (
        <>
          <section className="grid grid-cols-3 border-y border-line" aria-label="Gartenkennzahlen">
            {stats.map((stat, index) => (
              <Link key={stat.label} href={stat.href} className={`min-w-0 px-2 py-5 text-center sm:px-6 sm:text-left ${index > 0 ? "border-l border-line" : ""}`}>
                <p className="break-words font-serif text-2xl font-semibold text-forest sm:text-3xl">{stat.value}</p>
                <p className="mt-1 text-[11px] leading-snug text-muted sm:text-xs">{stat.label}</p>
              </Link>
            ))}
          </section>

          <Panel tone="forest">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-serif text-2xl font-semibold">Aus dem Tagebuch</h2>
              <Link href="/tagebuch" className="inline-flex min-h-11 items-center text-sm font-semibold text-gold hover:underline">Alle Einträge</Link>
            </div>
            {latestJournalEntry ? (
              <>
                <blockquote className="mt-4 break-words font-serif text-xl leading-snug">„{latestJournalTitle}: {latestJournalEntry.content}“</blockquote>
                <p className="mt-3 text-xs text-sage">
                  {latestJournalEntry.date ? formatDate(latestJournalEntry.date) : getJournalEntryTypeLabel(latestJournalEntry.entryType)}
                  {latestJournalSubject ? ` · ${latestJournalSubject}${latestJournalEntry.seed ? " (Saatgut)" : ""}` : ""}
                </p>
              </>
            ) : (
              <p className="mt-3 text-sm text-sage">Noch keine Tagebucheinträge.</p>
            )}
          </Panel>
        </>
      )}

      <SeasonCard />
    </div>
  );
}
