import Image from "next/image";
import { BotanicalIllustration } from "@/components/garden/illustrations";
import { getPlantEmoji } from "@/lib/plant-emoji";
import { cn } from "@/lib/utils";
import type { PhotoWithPlant, PlantWithBed } from "@/types";

export function PlantPhoto({
  plant,
  photo,
  className,
  imageClassName,
}: {
  plant: PlantWithBed;
  photo?: PhotoWithPlant;
  className?: string;
  imageClassName?: string;
}) {
  return (
    <div className={cn("relative overflow-hidden bg-sage-light", className, imageClassName)}>
      {photo ? (
        <Image
          src={photo.url}
          alt={photo.note || `Foto von ${plant.name}`}
          fill
          sizes="(max-width: 768px) 100vw, 33vw"
          unoptimized
          loading="lazy"
          className="object-cover"
        />
      ) : (
        <div className="absolute inset-0">
          <BotanicalIllustration emoji={getPlantEmoji(plant)} plantName={plant.name} variety={plant.variety} className="h-full w-full" />
        </div>
      )}
    </div>
  );
}
