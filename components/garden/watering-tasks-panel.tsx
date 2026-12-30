"use client";

import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { apiRequest } from "@/lib/client-api";
import { formatDate } from "@/lib/dates";
import { useResource } from "@/lib/use-resource";
import type { DailyWateringTask, WateringTaskStatus } from "@/lib/watering-tasks";

const litersFormatter = new Intl.NumberFormat("de-DE", { maximumFractionDigits: 1 });
const areaFormatter = new Intl.NumberFormat("de-DE", { maximumFractionDigits: 2 });

export function WateringTasksPanel({ embedded = false }: { embedded?: boolean }) {
  const titleId = useId();
  const { data: tasks, error, loading, reload } = useResource<DailyWateringTask[]>("/api/watering-tasks");
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  async function updateStatus(task: DailyWateringTask, status: WateringTaskStatus) {
    setPendingId(task.bedId);
    setActionError(null);
    try {
      await apiRequest("/api/watering-tasks", "PUT", {
        bedId: task.bedId,
        date: task.date,
        status,
      });
      await reload();
    } catch (caught) {
      setActionError(caught instanceof Error ? caught.message : "Die Aufgabe konnte nicht aktualisiert werden.");
    } finally {
      setPendingId(null);
    }
  }

  async function updateEnabled(task: DailyWateringTask, enabled: boolean) {
    setPendingId(task.bedId);
    setActionError(null);
    try {
      await apiRequest("/api/beds", "PUT", { id: task.bedId, wateringEnabled: enabled });
      await reload();
    } catch (caught) {
      setActionError(caught instanceof Error ? caught.message : "Die Aufgabe konnte nicht aktualisiert werden.");
    } finally {
      setPendingId(null);
    }
  }

  return (
    <section className="space-y-4" aria-labelledby={titleId}>
      <div>
        <h3 id={titleId} className={embedded ? "text-[17px] font-semibold tracking-[-0.025em] text-forest" : "text-lg font-semibold text-forest"}>
          Tägliche Gieß-Aufgaben
        </h3>
        <p className="text-sm text-muted">
          Schätzwerte pro Beet und Tag aus Beetfläche, aktiven Pflanzen, Wetter und Bodenfeuchte.
        </p>
      </div>

      {actionError && <p role="alert" className="text-sm text-terracotta">{actionError}</p>}
      {loading && <p className="text-sm text-muted">Gieß-Aufgaben werden geladen …</p>}
      {error && <p role="alert" className="text-sm text-terracotta">{error}</p>}
      {!loading && !error && tasks?.length === 0 && (
        <p className="text-sm text-muted">Keine Beete mit Pflanzen für Gieß-Aufgaben.</p>
      )}

      <ul className="space-y-3">
        {tasks?.map((task) => {
          const pending = pendingId === task.bedId;
          return (
            <li key={task.bedId} className="rounded-2xl border border-forest/10 bg-white p-4 shadow-sm">
              <div className="flex items-start gap-3">
                <input
                  type="checkbox"
                  checked={task.status === "done"}
                  disabled={!task.enabled || pending}
                  onChange={() => void updateStatus(task, task.status === "done" ? "open" : "done")}
                  className="mt-1 h-6 w-6 rounded border-line accent-forest disabled:opacity-50 lg:h-4 lg:w-4"
                  aria-label={`${task.bedName} als gegossen markieren`}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className={`font-semibold ${task.status === "done" ? "text-muted line-through" : "text-forest"}`}>
                      {task.bedName}
                    </h4>
                    <span className="rounded-full bg-sage-light px-2 py-0.5 text-xs font-semibold text-forest">
                      ca. {litersFormatter.format(task.liters)} l
                    </span>
                    <span className="rounded-full bg-paper-deep px-2 py-0.5 text-xs text-muted">
                      {task.level}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-muted">
                    {formatDate(task.date)} · {areaFormatter.format(task.areaM2)} m² · {task.plantNames.join(", ")}
                  </p>
                  <p className="mt-2 text-sm text-muted">{task.text}</p>
                  {task.status === "skipped" && (
                    <p className="mt-2 text-xs font-semibold text-terracotta">Für heute übersprungen.</p>
                  )}
                  {!task.enabled && (
                    <p className="mt-2 text-xs font-semibold text-muted">Aufgabe deaktiviert.</p>
                  )}
                  <details className="mt-3 text-xs text-muted">
                    <summary className="min-h-11 font-semibold text-forest">Begründung anzeigen</summary>
                    <ul className="mt-2 list-disc space-y-1 pl-5">
                      {task.reasons.map((reason) => <li key={reason}>{reason}</li>)}
                    </ul>
                  </details>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {task.enabled ? (
                  <>
                    {task.status === "skipped" ? (
                      <Button variant="secondary" onClick={() => void updateStatus(task, "open")} disabled={pending}>
                        Rückgängig
                      </Button>
                    ) : (
                      <Button variant="secondary" onClick={() => void updateStatus(task, "skipped")} disabled={pending}>
                        Für heute überspringen
                      </Button>
                    )}
                    <Button variant="secondary" onClick={() => void updateEnabled(task, false)} disabled={pending}>
                      Deaktivieren
                    </Button>
                  </>
                ) : (
                  <Button variant="secondary" onClick={() => void updateEnabled(task, true)} disabled={pending}>
                    Aktivieren
                  </Button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
