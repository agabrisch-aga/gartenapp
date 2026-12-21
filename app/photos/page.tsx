import { PhotoManager } from "@/components/garden/photo-manager";
import { PageHeader } from "@/components/ui/page-header";

export default function PhotosPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Erinnerungen & Dokumentation"
        title="Photo-Journal"
        description="Halte Pflanzenfotos, Daten und Notizen fest."
      />
      <PhotoManager />
    </div>
  );
}
