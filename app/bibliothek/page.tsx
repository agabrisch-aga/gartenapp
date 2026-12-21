import { PlantLibraryManager } from "@/components/garden/plant-library-manager";
import { PageHeader } from "@/components/ui/page-header";

export default function BibliothekPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Wissen & Übersicht"
        title="Pflanzen-Bibliothek"
        description="Pflanzeninfos zu Sonne, Wasser, Abstand und Begleitpflanzen."
      />
      <PlantLibraryManager />
    </div>
  );
}
