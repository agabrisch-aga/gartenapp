import { RemindersManager } from "@/components/garden/reminders-manager";
import { PageHeader } from "@/components/ui/page-header";

export default function ErinnerungenPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Gießen & Pflege"
        title="Erinnerungen"
        description="Behalte Gießen, Düngen, Ernte und Pflege im Blick."
      />
      <RemindersManager />
    </div>
  );
}
