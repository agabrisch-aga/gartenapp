"use client";

import { Trash2 } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { useAIKey } from "@/components/providers/ai-key-provider";
import { useAuth } from "@/components/providers/auth-provider";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form-controls";
import { isValidApiKey } from "@/lib/analyse";
import { clearStoredApiKey, readStoredApiKey } from "@/lib/api-key-storage";

export function ApiKeySettings() {
  const { hasApiKey, hydrated, saving, storageError, saveApiKey, clearApiKey } = useAIKey();
  const { apiKey } = useAuth();
  const [newKey, setNewKey] = useState("");
  const [storedKeyAvailable, setStoredKeyAvailable] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      try {
        setStoredKeyAvailable(Boolean(readStoredApiKey(window.localStorage)));
      } catch {
        setError("Der lokale Key-Status konnte nicht gelesen werden.");
      }
    }, 0);
    return () => window.clearTimeout(timeout);
  }, []);

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setMessage(null);
    try {
      await saveApiKey(newKey);
      setNewKey("");
      setMessage("Der API-Key wurde verschlüsselt in deinem Konto gespeichert.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Der API-Key konnte nicht gespeichert werden.");
    }
  }

  async function handleDelete() {
    if (!window.confirm("Möchtest du den gespeicherten Mistral-API-Key wirklich löschen?")) {
      return;
    }
    setError(null);
    setMessage(null);
    try {
      await clearApiKey();
      setMessage("Der API-Key wurde aus deinem Konto gelöscht.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Der API-Key konnte nicht gelöscht werden.");
    }
  }

  async function migrateStoredKey() {
    if (!window.confirm("Den lokal gespeicherten Key in dein Konto übernehmen? Nach erfolgreicher Speicherung wird die lokale Kopie gelöscht.")) {
      return;
    }
    setError(null);
    setMessage(null);
    try {
      const storedKey = readStoredApiKey(window.localStorage);
      if (!isValidApiKey(storedKey)) {
        throw new Error("Der lokal gespeicherte Key ist ungültig. Du kannst ihn hier verwerfen und einen neuen Key eingeben.");
      }
      await saveApiKey(storedKey);
      try {
        clearStoredApiKey(window.localStorage);
      } catch {
        throw new Error("Der Key ist im Konto gespeichert, aber die lokale Kopie konnte nicht gelöscht werden. Bitte lösche die Website-Daten in deinem Browser.");
      }
      setStoredKeyAvailable(false);
      setMessage("Der lokale Key wurde ins Konto übernommen und auf diesem Gerät gelöscht.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Der lokale Key konnte nicht migriert werden.");
    }
  }

  function discardStoredKey() {
    if (!window.confirm("Den alten lokal gespeicherten Key wirklich löschen, ohne ihn ins Konto zu übernehmen?")) {
      return;
    }
    try {
      clearStoredApiKey(window.localStorage);
      setStoredKeyAvailable(false);
      setError(null);
      setMessage("Die lokale Key-Kopie wurde gelöscht.");
    } catch {
      setError("Die lokale Key-Kopie konnte nicht gelöscht werden.");
    }
  }

  const status = !hydrated
    ? "Key-Status wird geladen …"
    : hasApiKey
      ? `Verschlüsselt im Konto gespeichert${apiKey.updatedAt ? ` · aktualisiert am ${new Intl.DateTimeFormat("de-DE").format(new Date(apiKey.updatedAt))}` : ""}.`
      : "Kein API-Key im Konto hinterlegt.";

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-forest/10 bg-sage-light/60 p-4 text-sm text-forest">
        <p className="font-medium">BYOK mit Mistral</p>
        <p className="mt-1 leading-relaxed">
          Dein Key wird verschlüsselt auf dem Server gespeichert und nur dort für Analyse und Diktat entschlüsselt.
        </p>
        <p className="mt-2 text-xs leading-relaxed text-muted">
          Der gespeicherte Key wird niemals an den Browser zurückgegeben. Zum Ändern gibst du einen neuen Key ein.
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-3">
        <Field label={hasApiKey ? "Neuen Mistral-API-Key speichern" : "Mistral-API-Key"}>
          <Input
            type="password"
            value={newKey}
            onChange={(event) => setNewKey(event.target.value)}
            placeholder="Neuen Key eingeben"
            autoComplete="new-password"
            autoCapitalize="none"
            spellCheck={false}
            minLength={10}
            maxLength={200}
            required
            disabled={!hydrated || saving}
          />
        </Field>
        <Button type="submit" disabled={!hydrated || saving || !newKey.trim()}>
          {saving ? "Speichere …" : "Key verschlüsselt speichern"}
        </Button>
      </form>

      {storedKeyAvailable && (
        <div className="rounded-2xl border border-terracotta/30 bg-terracotta/5 p-4">
          <p className="text-sm font-semibold text-terracotta-dark">Alter lokaler Key gefunden</p>
          <p className="mt-1 text-xs leading-5 text-muted">
            Die frühere localStorage-Kopie wird nicht automatisch verwendet. Übernimm sie ausdrücklich ins Konto oder verwerfe sie.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button onClick={() => void migrateStoredKey()} disabled={saving}>Ins Konto übernehmen</Button>
            <Button variant="secondary" onClick={discardStoredKey} disabled={saving}>Lokal verwerfen</Button>
          </div>
        </div>
      )}

      <p role="status" className="text-xs text-muted">{status}</p>
      {message && <p role="status" className="text-sm text-forest">{message}</p>}
      {(error || storageError) && <p role="alert" className="text-sm text-terracotta">{error ?? storageError}</p>}

      {hasApiKey && (
        <Button type="button" variant="secondary" onClick={() => void handleDelete()} disabled={!hydrated || saving}>
          <Trash2 className="h-4 w-4" aria-hidden="true" />
          Gespeicherten Key löschen
        </Button>
      )}
    </div>
  );
}
