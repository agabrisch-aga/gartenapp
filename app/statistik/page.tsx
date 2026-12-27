import { HarvestStats } from "@/components/garden/harvest-stats";
import { RainwaterStats } from "@/components/garden/rainwater-stats";
import { PageHeader } from "@/components/ui/page-header";

export default function StatistikPage() {
  return (
    <div className="space-y-10">
      <PageHeader
        eyebrow="Auswertungen"
        title="Garten-Statistiken"
        description="Ernte im Jahresvergleich und Regenwasser als nachvollziehbare Schätzung – mit klaren Annahmen statt Scheinpräzision."
      />
      <HarvestStats />
      <div className="border-t border-line pt-8">
        <RainwaterStats />
      </div>
    </div>
  );
}
