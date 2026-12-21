import { DiktatManager } from "@/components/garden/diktat-manager";
import { PageHeader } from "@/components/ui/page-header";

export default function DiktatPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Spracheingabe"
        title="Diktat"
        description="Sprich eine Garten-Aktion ein und lass sie von Mistral strukturiert übernehmen."
      />
      <DiktatManager />
    </div>
  );
}
