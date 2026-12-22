# Garten-App

Eine Garten-Verwaltungs-App mit Next.js, Tailwind CSS und PostgreSQL.

## MVP

- Dashboard mit Kennzahlen und offenen Erinnerungen
- Beete und Pflanzen verwalten
- Pflanz-Tagebuch
- Erinnerungen für Gießen, Düngen, Ernte und Pflege
- Ernte-Einträge und Ernte-Kalender
- Ernte-Statistiken nach Monat und Pflanze
- KI-Pflanzenanalyse mit BYOK über Mistral
- Diktierfunktion mit strukturierter Übernahme über Mistral
- Wetterprognose, Gieß-Empfehlungen und Warnungen über Open-Meteo
- Standortsuche per Stadt, Ort oder Maps-Link über Open-Meteo und OpenStreetMap/Nominatim
- Saatgut-Verwaltung mit Mengen, Lagerort und Verfallsdatum
- Photo-Journal mit In-App-Kamera und Bild-Uploads (Data-URLs in Neon, max. 2 MB)
- Pflanzen-Bibliothek mit Suche nach Sonne, Wasser, Abstand und Begleitpflanzen
- Installierbare PWA mit Offline-Cache für bereits geladene Seiten und API-Daten
- Mobile Bottom-Navigation mit Mehr-Bereich, Touch-optimierten Bedienelementen und kompaktem Ernte-Kalender
- Reduzierte Desktop-Navigation mit fünf Haupteinträgen und Mehr-Bereich
- Datumsbasierter Saisonverlauf mit monatlichen Gartentipps für Mitteleuropa
- Gartenplan-Import aus KI-erstellten JSON-Dateien mit Interview-Prompt, Vorschau und Duplikatprüfung

## Tech-Stack

- Next.js (App Router) und TypeScript
- Tailwind CSS
- PostgreSQL mit Drizzle ORM
- Neon-kompatible Connection-String-Konfiguration
- Zod für Validierung

## Lokal starten

```bash
npm install
cp .env.example .env.local
```

Setze in `.env.local` deinen PostgreSQL-/Neon-Connection-String in `DATABASE_URL` und führe dann die Migrationen aus:

```bash
npm run db:migrate
npm run dev
```

Öffne [http://localhost:3000](http://localhost:3000).

## Datenbank

Die SQL-Migrationen liegen in `db/migrations/`. Bereits angewendete Migrationen werden in der Tabelle `schema_migrations` tracked:

```bash
npm run db:migrate
```

## PWA und Offline

Die App kann über das Web-App-Manifest auf dem Startbildschirm installiert werden. Der Service Worker legt die App-Oberfläche sowie erfolgreich geladene Seiten und lesende API-Antworten im Cache ab. Offline sind bereits gespeicherte Daten lesbar; neue Änderungen und nicht gespeicherte Seiten benötigen eine Internetverbindung.

## Saison und Gartentipps

Die kompakte Saisonkarte in der Desktop-Sidebar und die ausführliche Karte auf dem Dashboard für alle Bildschirmgrößen berechnen Jahreszeit, ISO-Kalenderwoche und Fortschritt aus dem aktuellen Datum. Grundlage sind die meteorologischen Jahreszeiten; der Winter wird über den Jahreswechsel hinweg berechnet. Die Sidebar zeigt einen monatlichen Tipp und verlinkt zur vollständigen Karte mit drei Tipps zu Aussaat, Pflanzung, Pflege und Gartenarbeit. Die Empfehlungen gelten allgemein für Mitteleuropa und ersetzen keine Prüfung der regionalen Witterung. Eine Personalisierung über Standort, Wetter und vorhandene Pflanzen ist als nächste Erweiterung vorgesehen.

## Gartenplan-Import

Unter **Mehr → Plan-Import** kannst du einen Gartenplan aus einer externen KI übernehmen:

1. Den [Interview-Prompt](public/gartenplan-ki-prompt.md) herunterladen und bei deiner KI einfügen.
2. Das Interview führen und die erzeugte `gartenplan.json` herunterladen. Falls deine KI keine Datei anhängt, kannst du die JSON-Antwort auch selbst als `gartenplan.json` speichern.
3. Die Datei unter **Gartenplan importieren** hochladen und die Vorschau prüfen.
4. Nur die gewünschten neuen Einträge importieren. Vorhandene Beete können wiederverwendet werden; Duplikate werden standardmäßig übersprungen.

Die [Beispiel-JSON](public/gartenplan-beispiel.json) zeigt das Format und kann direkt zum Testen hochgeladen werden. Importdateien dürfen höchstens 1 MB groß sein. Die Vorschau speichert noch nichts; der ausgewählte Import läuft anschließend transaktional.

## KI-Analyse (BYOK)

Die Pflanzenanalyse und die Diktierfunktion verwenden deinen eigenen Mistral-API-Key für beide KI-Funktionen gemeinsam. Standardmäßig bleibt der Key nur im Arbeitsspeicher der aktuellen Sitzung. Du kannst stattdessen ausdrücklich **„Auf diesem Gerät speichern“** aktivieren; dann wird er unverschlüsselt im `localStorage` dieses Browsers abgelegt und nach einem Neustart wieder geladen. Diese Übergangslösung ist nur für private Geräte gedacht, weil andere Skripte mit Zugriff auf die Website den Key lesen könnten. Deaktivieren oder **„Key löschen“** entfernt die lokale Kopie. Eine dauerhafte serverseitige Speicherung findet nicht statt; für das spätere User-Management ist eine verschlüsselte, nutzerbezogene Ablage vorgesehen.

## Checks

```bash
npm run typecheck
npm run lint
npm run test
npm run build
```
