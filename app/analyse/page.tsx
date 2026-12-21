import { AnalyseManager } from "@/components/garden/analyse-manager";
import { PageHeader } from "@/components/ui/page-header";

export default function AnalysePage() {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="KI & Bildanalyse"
        title="KI-Pflanzenanalyse"
        description="Lade ein Pflanzenbild hoch und analysiere es mit deinem eigenen Mistral-API-Key."
      />
      <AnalyseManager />
    </div>
  );
}
