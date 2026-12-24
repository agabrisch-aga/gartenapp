"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/form-controls";

const addCategoryValue = "__gartenapp_add_category__";

function normalizeCategory(value: string) {
  return value.trim().normalize("NFKC").toLocaleLowerCase("de-DE");
}

export function CategorySelect({
  label = "Kategorie (optional)",
  value,
  categories,
  onChange,
  disabled = false,
}: {
  label?: string;
  value: string;
  categories: readonly string[];
  onChange: (value: string) => void;
  disabled?: boolean;
}) {
  const [adding, setAdding] = useState(false);
  const [newCategory, setNewCategory] = useState("");
  const [addedCategories, setAddedCategories] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const options = [...new Map(
    [...categories, ...addedCategories, value]
      .map((category) => category.trim())
      .filter(Boolean)
      .map((category) => [normalizeCategory(category), category] as const),
  ).values()].sort((a, b) => a.localeCompare(b, "de"));

  function addCategory() {
    const category = newCategory.trim();
    if (!category) {
      setError("Bitte gib einen Kategorienamen ein.");
      return;
    }
    const existing = options.find((option) => normalizeCategory(option) === normalizeCategory(category));
    const selected = existing ?? category;
    if (!existing) {
      setAddedCategories((current) => [...current, selected]);
    }
    onChange(selected);
    setNewCategory("");
    setAdding(false);
    setError(null);
  }

  return (
    <div className="space-y-2">
      <Field label={label}>
        <Select
          aria-label={label}
          value={value}
          disabled={disabled}
          onChange={(event) => {
            if (event.target.value === addCategoryValue) {
              setAdding(true);
              setError(null);
              return;
            }
            onChange(event.target.value);
          }}
        >
          <option value="">Kategorie auswählen</option>
          {options.map((category) => <option key={category} value={category}>{category}</option>)}
          <option value={addCategoryValue}>＋ Kategorie hinzufügen</option>
        </Select>
      </Field>
      {adding && (
        <div className="rounded-[10px] border border-line bg-paper p-3">
          <Field label="Neue Kategorie">
            <Input
              autoFocus
              value={newCategory}
              maxLength={100}
              disabled={disabled}
              placeholder="z. B. Tomate"
              onChange={(event) => setNewCategory(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  addCategory();
                }
              }}
            />
          </Field>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button type="button" variant="secondary" disabled={disabled} onClick={addCategory}>Kategorie übernehmen</Button>
            <Button type="button" variant="secondary" disabled={disabled} onClick={() => { setAdding(false); setError(null); }}>Abbrechen</Button>
          </div>
          {error && <p role="alert" className="mt-2 text-sm text-terracotta">{error}</p>}
        </div>
      )}
    </div>
  );
}
