import type { Metadata } from "next";
import { PhotoPlanAssistant } from "@/components/garden/photo-plan-assistant";

export const metadata: Metadata = { title: "Plan aus Foto · Garten-App" };

export default function GardenPhotoPage() {
  return <PhotoPlanAssistant />;
}
