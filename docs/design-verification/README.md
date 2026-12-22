# Design-Verifikation

Stand: 22. Dezember 2026

## Umfang

Die Screenshots wurden mit Chromium/Playwright gegen den Produktions-Build auf `127.0.0.1` erstellt. Sämtliche API-Antworten wurden im Browser durch isolierte synthetische Testdaten ersetzt. Es wurden keine produktive Datenbank, echte Benutzerkonten oder echte API-Keys verwendet. Die App-Abhängigkeiten wurden nicht verändert.

Erfasst sind Dashboard, Beetplan, Anordnen-Modus und Pflanzenansicht bei:

- 390 × 844 px (Mobil)
- 768 × 1024 px (Tablet)
- 1440 × 900 px (Desktop)

Zusätzlich wurde der Anordnen-Modus bei 320 px geprüft. Die Bilder zeigen den jeweils sichtbaren Viewport statt eines Full-Page-Screenshots, damit feste mobile Navigation und Sidebar nicht mitten im Bild erscheinen.

## Screenshots

| Ansicht | Mobil | Tablet | Desktop |
| --- | --- | --- | --- |
| Dashboard | [390 px](dashboard-390.png) | [768 px](dashboard-768.png) | [1440 px](dashboard-1440.png) |
| Beetplan | [390 px](beetplan-390.png) | [768 px](beetplan-768.png) | [1440 px](beetplan-1440.png) |
| Beete anordnen | [390 px](beet-anordnen-390.png) | [768 px](beet-anordnen-768.png) | [1440 px](beet-anordnen-1440.png) |
| Pflanzen | [390 px](pflanzen-390.png) | [768 px](pflanzen-768.png) | [1440 px](pflanzen-1440.png) |

[Anordnen-Modus bei 320 px](beet-anordnen-320.png)

Der Datensatz enthielt zwei explizit positionierte Beete sowie Tomate, Erdbeere und Karotte. Tomate und Erdbeere verwendeten bewusst das Standardsymbol, um die automatische Zuordnung anhand des Namens zu prüfen.

## Interaktionsprüfungen

- Tomate und Erdbeere automatisch als 🍅 und 🍓 im Beet dargestellt.
- Eine manuelle Emoji-Auswahl beim anschließenden Ändern des Namens nicht überschrieben.
- Ein Beet per Pointer-Griff von vier auf sechs Rasterfelder verbreitert und anschließend verschoben; beide PUT-Anfragen und ihre Layout-Werte geprüft.
- Eine überschneidende Bewegung nicht gespeichert und auf die letzte gültige Position zurückgesetzt.
- Position und Größe über die numerischen Felder im Beetformular geändert und die gespeicherten Werte geprüft.
- Eine neue Pflanze weiterhin über den Dialog angelegt und in der Galerie gefunden.
- Verschiebe- und Größengriff bei 320 px mit mindestens 44 × 44 px gemessen.
- Kein horizontaler Seitenüberlauf bei 320, 390, 768 und 1440 px und keine ungefangenen Browser-Seitenfehler.

## Daten und Assets

- **Beet-Layout:** Position X/Y sowie Breite und Höhe werden in vier optionalen Datenbankfeldern gespeichert. Beete ohne gespeichertes Layout werden automatisch ohne Überschneidungen in dasselbe 12-Spalten-Raster eingeordnet. Die Migration `0005_bed_layout.sql` wurde für diese isolierte Browserprüfung nicht auf eine produktive Datenbank angewendet.
- **Sorten:** Kein eigenes Sortenfeld vorhanden. Die Suche verwendet Pflanzenname, Beet, Begleitpflanze und vorhandene Pflegeangaben; es werden keine Sorten erfunden.
- **Aufgaben-Beet:** Erinnerungen haben keine Beet-Verknüpfung. Die Heute-Liste zeigt deshalb Datum und Aufgabentyp statt einer erfundenen Beet-Zuordnung.
- **Artenbilder:** Kein lizenziertes Artenbild-Set vorhanden. Eigene Fotos haben Vorrang; ansonsten erscheinen das vorhandene oder namensabhängig ergänzte Emoji und die botanische SVG-Illustration.
- **Aquarell-Assets:** Die Jahreszeiten nutzen eigenständige SVG-Illustrationen, die Beete CSS-Rasterflächen. Finale Aquarell-Panoramen und transparente Beetmotive sind weiterhin als Asset-Arbeit offen.

## Automatisierte Checks

- `npm run test` — 22 Testdateien, 96 Tests
- `npm run typecheck`
- `npm run lint`
- `npm run build`
- Temporäre Playwright-Prüfung bei 320, 390, 768 und 1440 px einschließlich der oben genannten Interaktionen
