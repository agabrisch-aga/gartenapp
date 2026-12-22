"use client";

import { Trash2 } from "lucide-react";
import { useAIKey } from "@/components/providers/ai-key-provider";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/form-controls";

export function ApiKeySettings() {
  const {
    apiKey,
    storageMode,
    hydrated,
    storageError,
    setApiKey,
    setStorageMode,
    clearApiKey,
  } = useAIKey();
  const deviceStorage = storageMode === "device";
  const status = !hydrated
    ? "Key-Einstellungen werden geladen …"
    : apiKey
      ? deviceStorage
        ? "Auf diesem Gerät gespeichert."
        : "Nur im Arbeitsspeicher dieser Sitzung."
      : deviceStorage
        ? "Neue Keys werden auf diesem Gerät gespeichert."
        : "Kein API-Key hinterlegt.";

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-forest/10 bg-sage-light/60 p-4 text-sm text-forest">
        <p className="font-medium">BYOK mit Mistral</p>
        <p className="mt-1 leading-relaxed">
          {deviceStorage
            ? "Dein Key wird auf diesem Gerät gespeichert und für Analyse und Diktat gemeinsam genutzt."
            : "Dein Key wird nur im Arbeitsspeicher dieser Sitzung gehalten und für Analyse und Diktat gemeinsam genutzt."}
        </p>
        <p className="mt-2 text-xs leading-relaxed text-muted">
          Er wird bei jeder Anfrage an die jeweilige App-Route gesendet und von dort an Mistral weitergeleitet. Eine dauerhafte serverseitige Speicherung findet nicht statt.
        </p>
        {deviceStorage && (
          <p className="mt-2 text-xs font-medium leading-relaxed text-terracotta-dark">
            Wichtiger Hinweis: Die Geräte-Speicherung erfolgt unverschlüsselt im localStorage dieses Browsers. Aktiviere sie nur auf einem privaten Gerät; andere Skripte mit Zugriff auf diese Website könnten den Key lesen.
          </p>
        )}
      </div>

      <Field label="Mistral-API-Key">
        <Input
          type="password"
          value={apiKey}
          onChange={(event) => setApiKey(event.target.value)}
          placeholder="Dein Mistral-API-Key"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={200}
          disabled={!hydrated}
        />
      </Field>

      <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-xl border border-line p-3 text-sm">
        <input
          type="checkbox"
          className="mt-0.5 h-5 w-5 shrink-0 accent-forest"
          checked={deviceStorage}
          disabled={!hydrated}
          onChange={(event) => setStorageMode(event.target.checked ? "device" : "session")}
        />
        <span>
          <span className="block font-medium text-ink">Auf diesem Gerät speichern</span>
          <span className="mt-1 block text-xs leading-relaxed text-muted">
            Der Key bleibt nach dem Schließen des Browsers erhalten und liegt unverschlüsselt im localStorage. Nur auf privaten Geräten aktivieren; Deaktivieren oder „Key löschen“ entfernt die lokale Kopie.
          </span>
        </span>
      </label>

      <p role="status" className="text-xs text-muted">{status}</p>
      {storageError && <p role="alert" className="text-sm text-terracotta">{storageError}</p>}

      {(apiKey || deviceStorage) && (
        <Button type="button" variant="secondary" onClick={clearApiKey} disabled={!hydrated}>
          <Trash2 className="h-4 w-4" aria-hidden="true" />
          Key löschen
        </Button>
      )}
    </div>
  );
}
