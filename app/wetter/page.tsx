import { WeatherManager } from "@/components/garden/weather-manager";
import { PageHeader } from "@/components/ui/page-header";

export default function WetterPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Wetter & Pflege"
        title="Wetter & Gießen"
        description="Prognose, Warnungen und Gieß-Empfehlungen für deinen Garten."
      />
      <WeatherManager />
    </div>
  );
}
