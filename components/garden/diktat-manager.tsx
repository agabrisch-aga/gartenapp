"use client";

import Link from "next/link";
import { Mic } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useAIKey } from "@/components/providers/ai-key-provider";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/form-controls";
import { Panel } from "@/components/ui/panel";
import { apiRequest } from "@/lib/client-api";
import { isValidApiKey } from "@/lib/analyse";
import type { DictationResult } from "@/lib/dictation";
import { getSpeechRecognition, type SpeechRecognitionLike } from "@/lib/speech";

const taskLabels: Record<string, string> = {
  plant: "Pflanze",
  harvest: "Ernte",
  journal: "Tagebuch",
  reminder: "Erinnerung",
};

const fieldLabels: Record<string, string> = {
  task: "Aufgabe",
  name: "Name",
  bedName: "Beet",
  plantedDate: "Pflanzdatum",
  plantName: "Pflanze",
  date: "Datum",
  quantity: "Menge",
  title: "Titel",
  content: "Inhalt",
  notes: "Notiz",
  type: "Typ",
  priority: "Priorität",
  emoji: "Emoji",
  mood: "Stimmung",
};

const taskLinks: Record<string, string> = {
  plant: "/beete",
  harvest: "/ernte",
  journal: "/tagebuch",
  reminder: "/erinnerungen",
};

export function DiktatManager() {
  const { apiKey, setApiKey, clearApiKey } = useAIKey();
  const [task, setTask] = useState("");
  const [transcript, setTranscript] = useState("");
  const [result, setResult] = useState<DictationResult | null>(null);
  const [listening, setListening] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [applying, setApplying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<{ message: string; task: string } | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  useEffect(() => {
    const recognition = recognitionRef;
    return () => {
      recognition.current?.stop();
    };
  }, []);

  function startListening() {
    const Recognition = getSpeechRecognition();
    if (!Recognition) {
      setError("Spracherkennung wird von diesem Browser nicht unterstützt. Du kannst den Text auch manuell eingeben.");
      return;
    }

    const recognition = new Recognition();
    recognition.lang = "de-DE";
    recognition.interimResults = false;
    recognition.continuous = false;
    recognition.onresult = (event) => {
      const lastResult = event.results[event.results.length - 1];
      const text = lastResult?.[0]?.transcript;
      if (text) {
        setTranscript((current) => (current ? `${current} ${text}` : text));
      }
    };
    recognition.onerror = (event) => {
      setError(event.error ? `Spracheingabe fehlgeschlagen: ${event.error}` : "Spracheingabe fehlgeschlagen.");
      setListening(false);
    };
    recognition.onend = () => {
      setListening(false);
      recognitionRef.current = null;
    };

    recognitionRef.current = recognition;
    recognition.start();
    setListening(true);
    setError(null);
  }

  function stopListening() {
    recognitionRef.current?.stop();
    setListening(false);
  }

  async function handleAnalyse(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!isValidApiKey(apiKey)) {
      setError("Bitte einen gültigen Mistral-API-Key eingeben.");
      return;
    }

    if (!transcript.trim()) {
      setError("Bitte einen Text diktieren oder eingeben.");
      return;
    }

    setAnalyzing(true);
    setError(null);
    setSuccess(null);

    try {
      const data = (await apiRequest("/api/dictate", "POST", {
        transcript,
        apiKey,
        task: task || undefined,
      })) as { result: DictationResult };
      setResult(data.result);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Die Diktat-Analyse ist fehlgeschlagen.");
    } finally {
      setAnalyzing(false);
    }
  }

  async function handleApply() {
    if (!result) {
      return;
    }

    setApplying(true);
    setError(null);
    setSuccess(null);

    try {
      await apiRequest("/api/dictate/apply", "POST", result);
      setSuccess({ message: `${taskLabels[result.task]} wurde gespeichert.`, task: result.task });
      setResult(null);
      setTranscript("");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Das Speichern ist fehlgeschlagen.");
    } finally {
      setApplying(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-line bg-sage-light/60 p-4 text-sm text-forest">
        <p className="font-semibold">Gemeinsamer KI-Key</p>
        <p className="mt-1">
          Der Key wird nur für diese Sitzung im Speicher gehalten, für Analyse und Diktat gemeinsam
          genutzt und nicht gespeichert.
        </p>
      </div>

      <form onSubmit={handleAnalyse} className="rounded-[18px] border border-line bg-white p-5 shadow-sm sm:p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Aufgabe">
            <Select value={task} onChange={(event) => setTask(event.target.value)}>
              <option value="">Automatisch erkennen</option>
              <option value="plant">Pflanze</option>
              <option value="harvest">Ernte</option>
              <option value="journal">Tagebuch</option>
              <option value="reminder">Erinnerung</option>
            </Select>
          </Field>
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
        </div>

        <div className="mt-4">
          <Field label="Sprachtext">
            <Textarea
              value={transcript}
              onChange={(event) => setTranscript(event.target.value)}
              rows={4}
              placeholder="z. B. Tomate Primabella am 21.5. in Beet 5 eingesetzt"
            />
          </Field>
        </div>

        <div className="mt-4 flex flex-wrap gap-2 max-sm:flex-col max-sm:[&>*]:w-full">
          <Button type="button" variant="secondary" onClick={listening ? stopListening : startListening}>
            <Mic className="h-4 w-4" />
            {listening ? "Aufnahme stoppen" : "Diktat starten"}
          </Button>
          <Button type="submit" disabled={analyzing || !transcript.trim() || !apiKey.trim()}>
            {analyzing ? "Analysiere …" : "Strukturieren"}
          </Button>
          {apiKey && (
            <Button type="button" variant="secondary" onClick={clearApiKey}>
              Key entfernen
            </Button>
          )}
        </div>
        {error && <p className="mt-3 text-sm text-terracotta">{error}</p>}
      </form>

      {result && (
        <Panel>
          <div className="mb-4 flex items-center justify-between gap-3">
            <h3 className="font-serif text-2xl font-semibold text-forest">Vorschau</h3>
            <span className="rounded-full bg-sage-light px-3 py-1 text-xs font-semibold text-forest-soft">
              {taskLabels[result.task]}
            </span>
          </div>
          <dl className="grid gap-3 sm:grid-cols-2">
            {Object.entries(result)
              .filter(([, value]) => value !== undefined)
              .map(([key, value]) => (
                <div key={key}>
                  <dt className="text-xs text-muted">{fieldLabels[key] ?? key}</dt>
                  <dd className="mt-1 text-sm font-medium text-ink">{String(value)}</dd>
                </div>
              ))}
          </dl>
          <div className="mt-5 flex flex-wrap gap-2 max-sm:flex-col max-sm:[&>*]:w-full">
            <Button type="button" onClick={handleApply} disabled={applying}>
              {applying ? "Speichere …" : "Übernehmen"}
            </Button>
            <Button type="button" variant="secondary" onClick={() => setResult(null)}>
              Verwerfen
            </Button>
          </div>
        </Panel>
      )}

      {success && (
        <section className="rounded-[18px] border border-sage bg-sage-light/60 p-5 shadow-sm sm:p-6">
          <p className="font-semibold text-forest">{success.message}</p>
          <Link
            href={taskLinks[success.task] ?? "/"}
            className="mt-2 inline-flex text-sm font-semibold text-forest hover:underline"
          >
            Zur Übersicht
          </Link>
        </section>
      )}
    </div>
  );
}
