import { JournalManager } from "@/components/garden/journal-manager";

export default function TagebuchPage() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold text-emerald-950">Pflanz-Tagebuch</h2>
        <p className="mt-1 text-sm text-slate-600">
          Dokumentiere Pflanzaktionen und Beobachtungen.
        </p>
      </div>
      <JournalManager />
    </div>
  );
}
