import { SeedsManager } from "@/components/garden/seeds-manager";
import { PageHeader } from "@/components/ui/page-header";

export default function SamenPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Vorrat & Planung"
        title="Saatgut-Verwaltung"
        description="Verwalte Saatgut mit Kategorie, Sorte, Mengen, Lagerort und Verfallsdaten."
      />
      <SeedsManager />
    </div>
  );
}
