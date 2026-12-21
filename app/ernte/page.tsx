import { HarvestCalendar } from "@/components/garden/harvest-calendar";
import { HarvestManager } from "@/components/garden/harvest-manager";

export default function ErntePage() {
  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-semibold text-emerald-950">Ernte</h2>
        <p className="mt-1 text-sm text-slate-600">
          Verwalte Ernte-Einträge und sieh Erntezeiträume im Kalender.
        </p>
      </div>
      <HarvestManager />
      <HarvestCalendar />
    </div>
  );
}
