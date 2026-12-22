# Design-Verifikation

Stand: 22. Dezember 2026

## Umfang

Die Screenshots wurden mit Chromium/Playwright gegen den Produktions-Build auf `127.0.0.1` erstellt. Sämtliche API-Antworten einschließlich der Mistral-Fotoanalyse wurden im Browser durch isolierte synthetische Testdaten ersetzt. Es wurden keine produktive Datenbank, echte Benutzerkonten, echte API-Keys oder echten Bildanalyse-Aufrufe verwendet. Die App-Abhängigkeiten wurden nicht verändert.

Geprüft wurden der Gartenplan mit Beeten, Wegen und Empfehlungen sowie der Foto-Assistent bei:

- 390 × 844 px (Mobil)
- 768 × 1024 px (Tablet)
- 1440 × 1000 px (Desktop)
- zusätzlich 320 × 780 px für den Gartenplan

Die Bilder zeigen den jeweils sichtbaren Viewport statt eines Full-Page-Screenshots, damit feste mobile Navigation und Sidebar nicht mitten im Bild erscheinen.

## Screenshots

| Ansicht | Mobil | Tablet | Desktop |
| --- | --- | --- | --- |
| Gartenplan mit Weg und Empfehlungen | [390 px](assistant-plan-390.png) | [768 px](assistant-plan-768.png) | [1440 px](assistant-plan-1440.png) |
| Gemeinsamer Anordnen-Modus | [390 px](assistant-anordnen-390.png) | [768 px](assistant-anordnen-768.png) | [1440 px](assistant-anordnen-1440.png) |

- [Gartenplan bei 320 px](assistant-plan-320.png)
- [Foto-Vorschau bei 1440 px](assistant-foto-vorschau-1440.png)
- [Plan nach dem Foto-Import bei 1440 px](assistant-foto-import-1440.png)

Der Datensatz enthielt zwei explizit positionierte Beete, einen Kiesweg, drei Pflanzen und einen bestätigten Maßstab von 25 cm pro Rasterfeld. Der Foto-Vorschlag enthielt ein neues Beet, einen neuen Weg und ein Duplikat eines vorhandenen Beetnamens. Das Originalbild in der Vorschau ist ein synthetisches 1×1-PNG und absichtlich kein echtes Gartenfoto.

## Interaktionsprüfungen

- Maßstab von 25 auf 30 cm geändert, PUT-Anfrage und sichtbare Speicherbestätigung geprüft.
- Neuen Weg mit Pflasterbelag angelegt und anschließend per Pointer verschoben und verbreitert; die gespeicherten Layout-Werte wurden kontrolliert.
- Eine überschneidende Wegbewegung nicht gespeichert.
- Sonnenangabe eines Beetes geändert und im Update nachgewiesen.
- Eine Standortempfehlung im Pflanzenformular übernommen; Name und Emoji wurden übernommen.
- Foto mit synthetischer Datei und ausdrücklicher Einwilligung „analysiert“; die Mistral-Route wurde dabei gemockt.
- Foto-Vorschlag im vorhandenen Raster dargestellt, ein Duplikat abgewählt und Name sowie Layout korrigiert.
- Eine künstlich erzeugte Überschneidung sichtbar gemacht und den Import gesperrt; nach der Korrektur ließ er sich wieder ausführen.
- Import nur mit den ausgewählten Elementen aufgerufen und die korrigierten Werte in der Anfrage nachgewiesen.
- Kein horizontaler Seitenüberlauf bei 320, 390, 768 und 1440 px und keine ungefangenen Browser-Seitenfehler.

## Daten, Bewertung und Datenschutz

- **Gemeinsames Layout:** Beete und Wege verwenden dasselbe 12-Spalten-Raster und dieselbe Kollisionsprüfung. Nicht positionierte Elemente werden automatisch ohne Überschneidungen eingeordnet.
- **Maßstab:** Zentimeter erscheinen nur nach einer vom Nutzer bestätigten Angabe. Die Anwendung schätzt keine fehlenden Maße.
- **Empfehlungen:** Der numerische Score verwendet Sonne und Bodenfeuchte. Bodenart, Frost, Staunässe, Begleitpflanzen und Pflanzabstand erzeugen separate Hinweise. Bei fehlenden Pflichtangaben wird kein Score vergeben.
- **Foto-Verarbeitung:** Die produktive Route verlangt Dateityp, Größenlimit und Einwilligung, validiert das KI-JSON und verwirft Überlappungen. Bilder werden nicht dauerhaft gespeichert. Der Import ist transaktional, verwendet vorhandene Namen wieder und löscht oder überschreibt keine Bestandsdaten.
- **Migration:** `0006_garden_assistant.sql` wurde für diese isolierte Prüfung nicht auf eine produktive Datenbank angewendet. Ein echter Mistral-Aufruf und ein produktiver Import waren ebenfalls nicht Teil des Tests.
- **Sorten:** Es gibt weiterhin kein eigenes Sortenfeld. Die Suche verwendet vorhandene Pflanzen- und Pflegeangaben; es werden keine Sorten erfunden.
- **Artenbilder:** Eigene Fotos haben Vorrang; ansonsten erscheinen vorhandene oder namensabhängig ergänzte Emojis und botanische SVG-Illustrationen. Ein lizenziertes Artenbild-Set ist weiterhin offen.

## Automatisierte Checks

- `npm run test` — 25 Testdateien, 111 Tests
- `npm run typecheck`
- `npm run lint`
- `npm run build`
- Temporäre Playwright-Prüfung bei 320, 390, 768 und 1440 px einschließlich der oben genannten Interaktionen
