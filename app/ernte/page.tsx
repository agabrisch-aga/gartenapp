import { HarvestCalendar } from "@/components/garden/harvest-calendar";
import { HarvestManager } from "@/components/garden/harvest-manager";
import { PageHeader } from "@/components/ui/page-header";

export default function ErntePage() {
  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Aussaat, Pflanzung & Ernte"
        title="Gartenkalender"
        description="Plane Kulturzeiten, wähle Erinnerungen aus und erfasse deine tatsächlichen Ernten."
      />
      <HarvestCalendar />
      <HarvestManager />
    </div>
  );
}
