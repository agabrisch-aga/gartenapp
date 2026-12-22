# Design-Verifikation

Stand: 22. Dezember 2026

## Umfang

Die Screenshots wurden mit Chromium/Playwright gegen den Produktions-Build auf `127.0.0.1` erstellt. Sämtliche API-Antworten wurden im Browser durch isolierte synthetische Testdaten ersetzt. Es wurden keine produktive Datenbank, echte Benutzerkonten oder echte API-Keys verwendet. Die App-Abhängigkeiten wurden nicht verändert.

Erfasst sind Dashboard, Beetplan und Pflanzenansicht bei:

- 390 × 844 px (Mobil)
- 768 × 1024 px (Tablet)
- 1440 × 900 px (Desktop)

Zusätzlich wurde bei 320 px geprüft, dass Dashboard und Pflanzenansicht keinen horizontalen Überlauf erzeugen. Die Bilder zeigen den jeweils sichtbaren Viewport statt eines Full-Page-Screenshots, damit feste mobile Navigation und Sidebar nicht mitten im Bild erscheinen.

## Screenshots

| Ansicht | Mobil | Tablet | Desktop |
| --- | --- | --- | --- |
| Dashboard | [390 px](dashboard-390.png) | [768 px](dashboard-768.png) | [1440 px](dashboard-1440.png) |
| Beetplan | [390 px](beetplan-390.png) | [768 px](beetplan-768.png) | [1440 px](beetplan-1440.png) |
| Pflanzen | [390 px](pflanzen-390.png) | [768 px](pflanzen-768.png) | [1440 px](pflanzen-1440.png) |

[Leerzustand „Dein erstes Beet“ bei 390 px](leerzustand-390.png)

Der Datensatz enthielt zwölf Beete, darunter einen sehr langen Namen, acht Pflanzen und überfällige sowie aktuelle Aufgaben.

## Interaktionsprüfungen

- Eine überfällige Aufgabe über die vorhandene PUT-Route als erledigt markiert; sie verschwindet aus der Heute-Liste.
- Eine Pflanze über den Dialog angelegt und anschließend in der Galerie und im gewählten Beet gefunden.
- Dialog mit Escape geschlossen.
- Ungültige Beet-ID mit verständlichem Hinweis und erhaltener Übersicht angezeigt.
- Leerer Garten mit „Dein erstes Beet“, „Beet anlegen“ und „Plan importieren“ dargestellt.
- Pflanzen-Text und Kennzahlen auf Überschneidungen sowie der Tagebuch-Panel auf seinen dunkelgrünen Hintergrund automatisiert geprüft.
- Keine ungefangenen Browser-Seitenfehler während der Prüfung.

## Bewusste Rückfalllösungen und offene Assets

- **Beet-Koordinaten:** Nicht im Datenmodell vorhanden. Daher wird übereinstimmend in Dashboard und Vollansicht dasselbe sortierte, schematische Raster verwendet.
- **Sorten:** Kein eigenes Sortenfeld vorhanden. Die Suche verwendet Pflanzenname, Beet, Begleitpflanze und vorhandene Pflegeangaben; es werden keine Sorten erfunden.
- **Aufgaben-Beet:** Erinnerungen haben keine Beet-Verknüpfung. Die Heute-Liste zeigt deshalb Datum und Aufgabentyp statt einer erfundenen Beet-Zuordnung.
- **Artenbilder:** Kein lizenziertes Artenbild-Set vorhanden. Vorhandene eigene Fotos haben Vorrang, andernfalls erscheint eine botanische SVG-Illustration.
- **Aquarell-Assets:** Die Jahreszeiten und Beete nutzen vorerst eigenständige, textfreie SVG-Illustrationen. Finale Aquarell-Panoramen und transparente Beetmotive sind weiterhin als Asset-Arbeit offen.
- **Bildreferenz:** Die gelieferte Markdown-Datei enthielt kein separates Referenzbild. Die Sichtprüfung erfolgte daher gegen die schriftlichen CSS-, Layout- und Interaktionsvorgaben.

## Automatisierte Checks

- `npm run test` — 20 Testdateien, 83 Tests
- `npm run typecheck`
- `npm run lint`
- `npm run build`
- Temporäre Playwright-Prüfung bei 390, 768, 1440 und 320 px einschließlich der oben genannten Interaktionen
