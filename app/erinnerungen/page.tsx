import { RemindersManager } from "@/components/garden/reminders-manager";

export default function ErinnerungenPage() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold text-emerald-950">Erinnerungen</h2>
        <p className="mt-1 text-sm text-slate-600">
          Behalte Gießen, Düngen, Ernte und Pflege im Blick.
        </p>
      </div>
      <RemindersManager />
    </div>
  );
}
