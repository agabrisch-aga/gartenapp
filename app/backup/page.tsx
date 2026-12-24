import { BackupManager } from "@/components/garden/backup-manager";
import { PageHeader } from "@/components/ui/page-header";

export default function BackupPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Sichern & übertragen"
        title="Backup & Export"
        description="Sichere deine strukturierten Gartendaten als JSON und stelle sie nach einer kontrollierten Vorschau wieder her."
      />
      <BackupManager />
    </div>
  );
}
