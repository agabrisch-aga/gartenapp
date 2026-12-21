"use client";

import { useState } from "react";
import { Field, Input } from "@/components/ui/form-controls";
import { Panel } from "@/components/ui/panel";
import { filterPlantLibrary } from "@/lib/plant-library";

export function PlantLibraryManager() {
  const [query, setQuery] = useState("");
  const filteredPlants = filterPlantLibrary(query);

  return (
    <div className="space-y-5">
      <Panel>
        <Field label="Suche">
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Name, Beschreibung oder Begleitpflanze"
          />
        </Field>
        <p className="mt-3 text-xs text-muted">{filteredPlants.length} Pflanzen im Katalog</p>
      </Panel>

      {filteredPlants.length === 0 ? (
        <p className="text-sm text-muted">Keine Pflanzen gefunden.</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filteredPlants.map((plant) => (
            <Panel key={plant.id}>
              <div className="flex items-start gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-sage-light text-2xl" aria-hidden="true">
                  {plant.emoji}
                </span>
                <div>
                  <h3 className="font-serif text-xl font-semibold text-forest">{plant.name}</h3>
                  <p className="mt-1 text-sm text-muted">{plant.description}</p>
                </div>
              </div>
              <div className="mt-4 flex flex-wrap gap-2 text-xs">
                <span className="rounded-full bg-paper-deep px-2.5 py-1 font-medium text-muted">
                  Sonne: {plant.sunNeed}
                </span>
                <span className="rounded-full bg-sage-light px-2.5 py-1 font-medium text-forest-soft">
                  Wasser: {plant.waterNeeds}
                </span>
              </div>
              <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
                <div>
                  <dt className="text-xs text-muted">Pflanzabstand</dt>
                  <dd className="mt-1 font-medium text-ink">{plant.spacing}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted">Begleitpflanze</dt>
                  <dd className="mt-1 font-medium text-ink">{plant.companion}</dd>
                </div>
              </dl>
            </Panel>
          ))}
        </div>
      )}
    </div>
  );
}
