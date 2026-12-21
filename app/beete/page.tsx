import { BedsManager } from "@/components/garden/beds-manager";
import { PlantsManager } from "@/components/garden/plants-manager";
import { PageHeader } from "@/components/ui/page-header";

export default function BeetePage() {
  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Anbauen & Pflegen"
        title="Beete & Pflanzen"
        description="Verwalte deine Beete und ordne ihnen Pflanzen mit Ernte- und Pflegeangaben zu."
      />
      <BedsManager />
      <PlantsManager />
    </div>
  );
}
