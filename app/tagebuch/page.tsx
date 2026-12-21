import { JournalManager } from "@/components/garden/journal-manager";
import { PageHeader } from "@/components/ui/page-header";

export default function TagebuchPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Notizen & Beobachtungen"
        title="Pflanz-Tagebuch"
        description="Dokumentiere Pflanzaktionen, Beobachtungen und kleine Gartenmomente."
      />
      <JournalManager />
    </div>
  );
}
