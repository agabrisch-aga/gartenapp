import { HarvestStats } from "@/components/garden/harvest-stats";

export default function StatistikPage() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold text-emerald-950">Ernte-Statistiken</h2>
        <p className="mt-1 text-sm text-slate-600">
          Auswertungen deiner geernteten Mengen nach Monat und Pflanze.
        </p>
      </div>
      <HarvestStats />
    </div>
  );
}
