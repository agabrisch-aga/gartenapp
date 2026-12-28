"use client";

import { useId } from "react";
import { useTheme } from "@/components/providers/theme-provider";
import { themes } from "@/lib/theme";
import { cn } from "@/lib/utils";

export function ThemeSwitcher({ className }: { className?: string }) {
  const name = useId();
  const { theme, setTheme } = useTheme();

  return (
    <fieldset className={cn("space-y-3", className)}>
      <legend className="text-base font-semibold text-forest">Design & Darstellung</legend>
      <p className="text-sm leading-relaxed text-muted">
        Wähle das Erscheinungsbild deiner Garten-App. Die Auswahl wird auf diesem Gerät gespeichert.
      </p>
      <div className="grid gap-2 sm:grid-cols-3">
        {themes.map((option) => {
          const selected = theme === option.id;
          return (
            <label
              key={option.id}
              data-theme-option={option.id}
              className={cn(
                "flex cursor-pointer flex-col gap-3 rounded-control border p-theme-app transition-colors",
                selected ? "border-forest bg-sage-light" : "border-line bg-white hover:bg-paper",
              )}
            >
              <span className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-2">
                  <input
                    type="radio"
                    name={name}
                    value={option.id}
                    checked={selected}
                    onChange={() => setTheme(option.id)}
                    className="h-4 w-4 shrink-0 accent-forest"
                  />
                  <span className="text-sm font-semibold text-forest">{option.label}</span>
                </span>
                <span
                  className="h-5 w-5 shrink-0 rounded-full border border-line"
                  style={{ backgroundColor: option.color }}
                  aria-hidden="true"
                />
              </span>
              <span className="text-xs leading-relaxed text-muted">{option.description}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
