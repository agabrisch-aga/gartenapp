import { AnalyseManager } from "@/components/garden/analyse-manager";

export default function AnalysePage() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold text-emerald-950">KI-Pflanzenanalyse</h2>
        <p className="mt-1 text-sm text-slate-600">
          Lade ein Pflanzenbild hoch und analysiere es mit deinem eigenen Mistral-API-Key.
        </p>
      </div>
      <AnalyseManager />
    </div>
  );
}
