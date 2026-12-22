"use client";

import Image from "next/image";
import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { useAIKey } from "@/components/providers/ai-key-provider";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form-controls";
import {
  isValidApiKey,
  isValidImageSize,
  isSupportedImageType,
} from "@/lib/analyse";

export function AnalyseManager() {
  const { apiKey, setApiKey, clearApiKey } = useAIKey();
  const [image, setImage] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  function handleImageChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;
    setAnalysis(null);
    setError(null);

    if (file && !isSupportedImageType(file.type)) {
      setImage(null);
      setPreviewUrl(null);
      setError("Nur JPEG-, PNG- und WebP-Bilder werden unterstützt.");
      event.target.value = "";
      return;
    }

    if (file && !isValidImageSize(file.size)) {
      setImage(null);
      setPreviewUrl(null);
      setError("Das Bild ist größer als 5 MB.");
      event.target.value = "";
      return;
    }

    setImage(file);
    setPreviewUrl(file ? URL.createObjectURL(file) : null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!isValidApiKey(apiKey)) {
      setError("Bitte einen gültigen Mistral-API-Key eingeben.");
      return;
    }

    if (!image) {
      setError("Bitte ein Pflanzenbild auswählen.");
      return;
    }

    setLoading(true);
    setError(null);
    setAnalysis(null);

    const formData = new FormData();
    formData.append("apiKey", apiKey.trim());
    formData.append("image", image);

    try {
      const response = await fetch("/api/analyse", { method: "POST", body: formData });
      const data = (await response.json().catch(() => null)) as {
        error?: string;
        analysis?: string;
      } | null;

      if (!response.ok) {
        throw new Error(data?.error ?? "Die Analyse ist fehlgeschlagen.");
      }

      setAnalysis(data?.analysis ?? null);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Die Analyse ist fehlgeschlagen.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="space-y-4">
      <div className="rounded-2xl border border-forest/10 bg-sage-light/60 p-4 text-sm text-forest">
        <p className="font-medium">BYOK mit Mistral</p>
        <p className="mt-1">
          Dein API-Key wird nur für diese Sitzung im Speicher gehalten, für KI-Funktionen
          gemeinsam genutzt und nicht gespeichert. Er wird an die jeweilige Route gesendet
          und von dort an Mistral weitergeleitet.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-forest/10 bg-white p-4 shadow-sm"
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Mistral-API-Key">
            <Input
              type="password"
              value={apiKey}
              onChange={(event) => setApiKey(event.target.value)}
              placeholder="Dein Mistral-API-Key"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
            />
          </Field>
          <Field label="Pflanzenbild">
            <Input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleImageChange}
            />
          </Field>
        </div>

        {previewUrl && (
          <Image
            src={previewUrl}
            alt="Vorschau des Pflanzenbilds"
            width={512}
            height={512}
            unoptimized
            className="mt-4 h-auto max-h-64 w-auto max-w-full rounded-xl object-cover"
          />
        )}

        <div className="mt-4 flex flex-wrap gap-2 max-sm:flex-col max-sm:[&>*]:w-full">
          <Button type="submit" disabled={loading || !image || !apiKey.trim()}>
            {loading ? "Analysiere …" : "Pflanze analysieren"}
          </Button>
          {apiKey && (
            <Button variant="secondary" onClick={clearApiKey}>
              Key entfernen
            </Button>
          )}
        </div>
        {error && <p className="mt-3 text-sm text-terracotta">{error}</p>}
      </form>

      {analysis && (
        <section className="rounded-2xl border border-forest/10 bg-white p-5 shadow-sm">
          <h3 className="font-semibold text-forest">Analyse</h3>
          <p className="mt-3 whitespace-pre-wrap text-sm text-ink">{analysis}</p>
          <p className="mt-4 text-xs text-muted">
            Die KI-Analyse ersetzt keine fachliche Beurteilung durch eine Fachperson.
          </p>
        </section>
      )}
    </section>
  );
}
