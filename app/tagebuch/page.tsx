import { JournalManager } from "@/components/garden/journal-manager";
import { PageHeader } from "@/components/ui/page-header";

export default function TagebuchPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Notizen & Beobachtungen"
        title="Tagebuch & Erfahrungen"
        description="Dokumentiere Gartenmomente oder sammle zeitloses Wissen zu deinen Pflanzen – mit oder ohne Datum."
      />
      <JournalManager />
    </div>
  );
}
