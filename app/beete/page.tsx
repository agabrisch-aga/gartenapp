import { BedsManager } from "@/components/garden/beds-manager";
import { PlantsManager } from "@/components/garden/plants-manager";

export default function BeetePage() {
  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-semibold text-emerald-950">Beete & Pflanzen</h2>
        <p className="mt-1 text-sm text-slate-600">
          Verwalte deine Beete und ordne ihnen Pflanzen zu.
        </p>
      </div>
      <BedsManager />
      <PlantsManager />
    </div>
  );
}
