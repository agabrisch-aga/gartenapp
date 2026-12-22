import { Suspense } from "react";
import { GardenWorkspace } from "@/components/garden/garden-workspace";

export default function BeetePage() {
  return (
    <Suspense fallback={<p role="status" className="text-sm text-muted">Gartenplan wird geladen …</p>}>
      <GardenWorkspace />
    </Suspense>
  );
}
