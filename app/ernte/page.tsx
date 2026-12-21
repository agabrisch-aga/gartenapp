import { HarvestCalendar } from "@/components/garden/harvest-calendar";
import { HarvestManager } from "@/components/garden/harvest-manager";
import { PageHeader } from "@/components/ui/page-header";

export default function ErntePage() {
  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Ernten & Planen"
        title="Ernte"
        description="Verwalte Ernte-Einträge und sieh geplante Erntezeiträume im Kalender."
      />
      <HarvestManager />
      <HarvestCalendar />
    </div>
  );
}
