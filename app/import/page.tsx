import { GardenPlanImport } from "@/components/garden/garden-plan-import";
import { PageHeader } from "@/components/ui/page-header";

export default function ImportPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="KI & Planung"
        title="Gartenplan importieren"
        description="Übernimm einen Plan aus deiner KI nach einer kontrollierten Vorschau in deine Garten-App."
      />
      <GardenPlanImport />
    </div>
  );
}
