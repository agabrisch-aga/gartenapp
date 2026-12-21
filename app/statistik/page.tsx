import { HarvestStats } from "@/components/garden/harvest-stats";
import { PageHeader } from "@/components/ui/page-header";

export default function StatistikPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Auswertungen"
        title="Ernte-Statistiken"
        description="Entdecke, welche Pflanzen besonders ergiebig sind – nach Monat und Sorte."
      />
      <HarvestStats />
    </div>
  );
}
