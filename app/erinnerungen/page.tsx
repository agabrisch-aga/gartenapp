import { GoogleCalendarSettings } from "@/components/garden/google-calendar-settings";
import { RemindersManager } from "@/components/garden/reminders-manager";
import { WateringTasksPanel } from "@/components/garden/watering-tasks-panel";
import { PageHeader } from "@/components/ui/page-header";

export default function ErinnerungenPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Gießen & Pflege"
        title="Erinnerungen"
        description="Behalte Gießen, Düngen, Ernte und Pflege im Blick und synchronisiere sie mit Google Calendar."
      />
      <WateringTasksPanel />
      <GoogleCalendarSettings />
      <RemindersManager />
    </div>
  );
}
