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

## Erweiterung Gartenkalender und Wetter

### Screenshots

| Ansicht | Mobil | Desktop |
| --- | --- | --- |
| Gartenkalender mit Filtern und Monatsraster | [390 px](calendar-390.png) | [1440 px](calendar-1440.png) |
| Begründete Gieß-Empfehlungen pro Beet | [390 px](weather-390.png) | [1440 px](weather-1440.png) |

- [Standort-Einwilligung und Ortsvorschau bei 1440 px](weather-standort-1440.png)

Die Bilder zeigen Viewport-Ausschnitte. Beim Scrollen können deshalb Karten an den Bildrändern angeschnitten sein; die automatische Prüfung hat keinen horizontalen Seitenüberlauf gefunden.

### Interaktionsprüfungen

- Kalender zwischen Aussaat, Pflanzung und Ernte gefiltert; Empfehlungen, eingetragene Pflanzdaten und tatsächliche Ernten wurden getrennt angezeigt.
- Eine bereits vorhandene Erinnerung war deaktiviert und als Duplikat markiert. Nur eine zusätzlich ausgewählte Erinnerung wurde in der POST-Anfrage übertragen und anschließend ebenfalls als vorhanden erkannt.
- Im Pflanzenformular wurde ein manuell geänderter Erntebeginn erst nach dem ausdrücklichen Klick auf „Erntezeitraum vorschlagen“ durch den bibliotheksbasierten Zeitraum ersetzt.
- Ohne Einwilligung war die Ortssuche deaktiviert. Vor dem Speichern erfolgten weder Geocoding- noch Wetteraufrufe; die Ortsvorschau löste ebenfalls noch keine Wetterabfrage aus.
- Nach dem ausdrücklichen Speichern wurden Standort und Wetter genau einmal geladen. Ein Reload übernahm den gemockten gespeicherten Standort.
- Frostwarnungen nannten die synthetischen frostempfindlichen Pflanzen. Gieß-Empfehlungen wurden pro Beet gebündelt und ihre Begründung einschließlich Bodenfeuchte aufgeklappt.
- Das Entfernen des Standorts löste keine weitere Wetterabfrage aus.
- Kein horizontaler Seitenüberlauf bei 320, 390, 768 und 1440 px, keine ungefangenen Browser-Seitenfehler und keine Nicht-Loopback Requests.

### Daten und Grenzen

- Alle Pflanzen, Beete, Erinnerungen, Wetterdaten und Standortantworten waren synthetisch und vollständig im Browser gemockt. Es gab keine produktive Datenbank, echten Benutzerkonten oder externen Wetter-/Geocoding-Aufrufe.
- `0008_garden_calendar_weather.sql` wurde für diese Prüfung nicht auf eine Datenbank angewendet. Vor einem Deployment muss die Migration auf der Zieldatenbank erfolgreich sein, weil die Authentifizierung die neuen Standortfelder mitliest.
- Echte Open-Meteo- und Nominatim-Antworten sowie ein produktives Speichern von Koordinaten waren nicht Teil des Tests.
- Kulturzeiten bleiben Richtwerte für Mitteleuropa. Die Anwendung überschreibt vorhandene Pflanzdaten nicht automatisch und berechnet keine exakte Bewässerungsmenge.

### Automatisierte Checks für diese Erweiterung

- `npm run test` — 26 Testdateien, 132 Tests
- `npm run typecheck`
- `npm run lint`
- `npm run build` — 21 Seiten
- Temporäre Playwright-Prüfung bei 320, 390, 768 und 1440 px: bestanden, 0 externe Requests, 0 Seitenfehler

## Freie Beetgrößen

### Screenshots

| Ansicht | Mobil | Desktop |
| --- | --- | --- |
| Beetformular mit frei gewählten 2×3 Feldern | [390 px](bed-size-form-390.png) | [1440 px](bed-size-form-1440.png) |
| Gartenplan mit 2×3-, 2×100-Beet und Weg | [390 px](flexible-beds-390.png) | [1440 px](flexible-beds-1440.png) |

- [Abgelehnte Drehung eines 2×100-Beets bei 1440 px](bed-rotation-limit-1440.png)

Die Bilder zeigen Viewport-Ausschnitte. Das mobile Formular und der sehr hohe Gartenplan sind vertikal scrollbar; die automatische Prüfung hat keinen horizontalen Überlauf gefunden.

### Interaktionsprüfungen

- Ein Beet mit 2×3 Feldern wurde über das Formular angelegt; die POST-Anfrage enthielt genau diese Werte. Die Eingabefelder erlauben Breite ab 1 und Höhe bis 100.
- Ein Beet mit 2×100 Feldern wurde ebenfalls angelegt. Die Drehung auf 90° wurde im Formular und anschließend im Anordnen-Modus abgelehnt, weil die belegte Fläche dann breiter als zwölf Spalten wäre. Es erfolgte kein PUT-Request.
- Ein Weg mit Höhe 13 wurde durch die native Feldvalidierung blockiert; Höhe 12 wurde akzeptiert. Die bisherigen Weg-Grenzen bleiben damit erhalten.
- Der Plan mit sehr hohen Beeten wurde bei 320, 390, 768 und 1440 px ohne horizontalen Überlauf dargestellt. Extreme Seitenverhältnisse werden in der Dashboard-Vorschau begrenzt; die tatsächlichen Maße bleiben im Title-Text sichtbar.
- Keine Nicht-Loopback Requests und keine ungefangenen Browser-Seitenfehler.

### Daten und Migrationsstand

- Alle Beete, Wege und API-Antworten waren synthetisch und vollständig gemockt. Es wurde keine produktive Datenbank verwendet.
- `0009_flexible_bed_size.sql` wurde nicht auf eine Datenbank angewendet. Vor einem Deployment muss die Migration auf der Zieldatenbank erfolgreich sein, damit Formular und Datenbank dieselben Grenzen verwenden.
- Unit-Tests decken 1×1, 2×3, 12×100, Höhen über 100, gedrehte Flächen, Kollisionen und die unveränderten Weg-Grenzen ab.

### Automatisierte Checks für diese Erweiterung

- `npm run test` — 26 Testdateien, 140 Tests
- `npm run typecheck`
- `npm run lint`
- `npm run build` — 21 Seiten
- Temporäre Playwright-Prüfung bei 320, 390, 768 und 1440 px: bestanden, 0 externe Requests, 0 Seitenfehler

## Gartengrundfläche in Metern

### Screenshots

| Ansicht | Mobil | Desktop |
| --- | --- | --- |
| Garten-Einstellungen mit 5 × 7 m und Rundungsvorschau | [390 px](garden-meters-settings-390.png) | [1440 px](garden-meters-settings-1440.png) |
| Vollständiger Gartenplan mit 12 × 17 Feldern | [390 px](garden-meters-390.png) | [1440 px](garden-meters-1440.png) |

Die Plan-Screenshots sind Full-Page-Aufnahmen. Die automatische Prüfung hat bei 320, 390, 768 und 1440 px keinen horizontalen Überlauf gefunden.

### Umrechnung und Interaktionsprüfungen

- Die Feldgröße wird aus Gartenbreite ÷ 12 berechnet. Die Zeilenzahl wird aus der Gartenlänge gerundet; gewünschte und effektive Größe werden gemeinsam angezeigt.
- 6 × 12 m ergeben 50-cm-Felder und 12 × 24 Felder. Der Browser hat 288 Rasterzellen gezählt.
- 5 × 7 m ergeben rund 41,67-cm-Felder und 12 × 17 Felder mit effektiver Länge 7,08 m. Der Browser hat 204 Rasterzellen gezählt.
- Im 17-zeiligen Raster betrug das maximale Y im Beetformular 16 und die maximale Höhe 17. Y 16 mit Höhe 2 wurde ohne PUT abgelehnt; Y 15 mit Höhe 2 wurde akzeptiert.
- Eine Verkleinerung auf 6 × 2 m beziehungsweise 4 Zeilen wurde abgelehnt, weil das vorhandene Beet andernfalls außerhalb gelegen hätte. Die bisherigen Gartenmaße blieben erhalten.
- Das Leeren der Meterfelder stellte wieder den gespeicherten manuellen Maßstab von 25 cm und das Standardraster mit 100 Zeilen her.
- Die Prüfung deckte auch einen nativen HTML-Step-Fehler im Längenfeld auf; das Feld verwendet jetzt `step={0.01}` passend zu seinem Minimum.
- Alle Garten- und Beetdaten sowie sämtliche API-Antworten waren synthetisch und gemockt. Es gab 0 externe Requests und 0 ungefangene Browser-Seitenfehler.

### Daten und Migrationsstand

- `0010_garden_dimensions.sql` wurde nicht auf eine Datenbank angewendet. Vor einem Deployment muss die Migration erfolgreich sein, weil die Authentifizierung die neuen Dimensionsfelder mitliest.
- Unit-Tests decken manuellen Maßstab, 6 × 12 m, 5 × 7 m mit Rundung, ungültige Maße, variable Layout-Grenzen, Drehungen, automatische Platzierung und Foto-Import-Grenzen ab.

### Automatisierte Checks für diese Erweiterung

- `npm run test` — 27 Testdateien, 148 Tests
- `npm run typecheck`
- `npm run lint`
- `npm run build` — 21 Seiten
- Temporäre Playwright-Prüfung bei 320, 390, 768 und 1440 px: bestanden, 0 externe Requests, 0 Seitenfehler

## Garten-Backup und Restore

### Screenshots

| Ansicht | Mobil | Desktop |
| --- | --- | --- |
| Restore-Vorschau mit Neu-/Duplikat-Zählern | [390 px](backup-preview-390.png) | [1440 px](backup-preview-1440.png) |
| Kollisionswarnung | [390 px](backup-collision-390.png) | – |
| Erfolgreicher Restore | – | [1440 px](backup-result-1440.png) |

### Export- und Restore-Prüfungen

- Der Download heißt `garten-backup-2026-12-24.json` und enthält das Format `gartenapp-backup` in Version 1.
- Die heruntergeladene Datei enthält keine Base64-Bilddaten, Foto-URLs oder API-Keys. Foto-Metadaten bleiben erhalten.
- Die Vorschau zeigt neue und vorhandene Einträge getrennt, Foto-Hinweise und die standardmäßig deaktivierte Einstellungen-Übernahme.
- Ohne Bestätigung ist der Restore deaktiviert. Mit Bestätigung und ausdrücklich aktivierter Einstellungen-Übernahme werden beide Flags an die API übertragen.
- Eine Layout-Kollision wird sichtbar gemeldet und blockiert die Restore-Aktion.
- Responsive Prüfung bei 320, 390, 768 und 1440 px ohne horizontalen Überlauf; 0 externe Requests und 0 ungefangene Browser-Seitenfehler.
- Direkte Restore-Tests mit einer isolierten In-Memory-Datenbank bestätigen den ersten Import, einen identischen zweiten Import ohne Duplikate, optionale Einstellungen-Übernahme und einen Kollisionsabbruch vor allen Schreibzugriffen.
- Tagebucheinträge mit gleichem Datum/Titel, aber unterschiedlichem Inhalt werden nicht fälschlich als Duplikat behandelt. Mehrdeutige Pflanzenidentitäten werden blockiert.
- Alle Browser-Daten und API-Antworten waren synthetisch und gemockt. Es wurde keine produktive Datenbank verwendet.

### Migrationsstand

- Für Backup und Restore ist keine zusätzliche Datenbankmigration erforderlich.

### Automatisierte Checks für diese Erweiterung

- `npm run test` — 30 Testdateien, 159 Tests
- `npm run typecheck`
- `npm run lint`
- `npm run build` — 22 Seiten
- Temporäre Playwright-Prüfung bei 320, 390, 768 und 1440 px: bestanden, 0 externe Requests, 0 Seitenfehler

## Direkte Gartenplan-Bearbeitung

Stand: 24. Dezember 2026

### Screenshots

| Ansicht | Mobil | Desktop |
| --- | --- | --- |
| Direkte Bearbeitung mit Aktionsleiste und Aufzieh-Modus | [390 px](direct-plan-390.png) | [1440 px](direct-plan-1440.png) |

Beide Bilder zeigen einen synthetischen Garten nach den Interaktionsprüfungen. Der mobile Ausschnitt ist so positioniert, dass die feste Bottom-Navigation den Aufzieh-Button nicht überdeckt.

### Interaktionsprüfungen

- Direktes Verschieben, Resize, Drehen per Klick und Dreh-Ziehen, Pfeiltasten, Kollisions-Rollback und der Klick direkt nach einem Resize wurden geprüft.
- Undo/Redo für Layouts sowie für angelegte und duplizierte Beete und Wege wurde einschließlich Restore-Snapshots geprüft. Auch nach dem Entfernen des letzten Elements bleibt Redo im leeren Garten verfügbar. Eine neue Aktion nach Undo verwirft den Redo-Zweig; der Verlauf ist auf 50 Schritte der aktuellen Sitzung begrenzt.
- Schnellanlage durch Aufziehen einer freien Fläche, erste Anlage in einem leeren Garten, Weg-Anlage und Weg-Duplikat wurden geprüft. Die gemessene Schnellanlage umfasste genau die gezogenen 3×2 Felder; ein vorheriger abweichender Testwert war durch Smooth-Scrolling während der Pointer-Geste verursacht.
- Magnetische Ausrichtung, Live-Größenanzeige, automatische Anordnung mit Verwerfen und ausdrücklicher Übernahme wurden geprüft.
- Die DOM-Reihenfolge bleibt während eines Drafts stabil, während Nummern und kompakte Liste weiterhin visuell sortiert werden. Dadurch bleibt der Pointer-Capture auch beim Drehen erhalten.
- Ein separater Chromium-Touch-Lauf mit echten Touch-Events bestätigte vertikales Scrollen, Erst-Tap zur Auswahl, direktes Verschieben und vertikales Aufziehen im aktivierten Modus inklusive automatischer Modus-Rücksetzung.
- Responsive Prüfung bei 320, 390, 768 und 1440 px ohne horizontalen Überlauf; keine ungefangenen Browser-Seitenfehler und keine Nicht-Loopback Requests.

### Daten, APIs und Grenzen

- Alle Garten-, Pflanzen- und API-Daten waren synthetisch und im Browser gemockt. Es wurden keine produktive Datenbank, echten Benutzerkonten, privaten Fotos oder externen KI-Aufrufe verwendet.
- Die neuen Layout-, Duplikat- und Restore-Routen verwenden Authentifizierung, Own-Garden-Bedingungen, Transaktionen und einen gartenbezogenen Advisory-Lock. Restore verlangt vollständige Layouts, eindeutige Pflanzen-IDs und gültige Pflanzen-Beet-Referenzen.
- Beim Undo eines Elements werden zusätzliche Pflanzen sowie verknüpfte Tagebuch-, Ernte- oder Fotodaten serverseitig geprüft. Der Schritt wird eher abgelehnt, als verknüpfte Daten durch ein Cascade-Delete zu verlieren.
- Die neue Logik wurde durch Unit-Tests geprüft; die Routen zusätzlich durch Typecheck, Build und gemockte Browser-Aufrufe. Ein produktiver PostgreSQL-/Neon-Integrationstest war nicht Teil dieser Prüfung.
- Für diese Erweiterung ist keine zusätzliche Datenbankmigration erforderlich. Pflanzen werden nicht per Drag-and-drop in Beete gezogen.

### Automatisierte Checks für diese Erweiterung

- `npm run test` — 32 Testdateien, 170 Tests
- `npm run typecheck`
- `npm run lint`
- `npm run build` — 22 Seiten
- Desktop-Playwright: bestanden, 0 externe Requests, 0 Seitenfehler
- Touch-Playwright: bestanden, 0 externe Requests, 0 Seitenfehler; die Touch-Geste veränderte die Scrollposition deutlich

## Festes 25-cm-Raster mit variablen Dimensionen

Stand: 24. Dezember 2026

### Screenshots

| Ansicht | Mobil | Desktop |
| --- | --- | --- |
| Planeinstellungen mit 25 cm und 50 × 40 Feldern | [390 px](fixed-grid-settings-390.png) | – |
| Gartenplan mit variablem Raster | [390 px](fixed-grid-plan-390.png) | [1440 px](fixed-grid-plan-1440.png) |

Alle Datensätze und API-Antworten waren synthetisch und vollständig gemockt. Die Screenshots wurden visuell geprüft; Einstellungen, Beete und der Hauptweg sind vollständig lesbar.

### Interaktionsprüfungen

- Die Gartenmaße wurden in der Oberfläche von 6 × 5 m auf 12,5 × 10 m geändert. Die PUT-Anfrage enthielt weiterhin fest 25 cm; nach dem Speichern hatte der Plan 50 Spalten, 40 Zeilen und genau 2.000 Rasterzellen.
- Der breite Plan ließ sich horizontal scrollen. Bei 320, 390, 768 und 1440 px bestand kein horizontaler Überlauf des Dokuments. Der erste Testlauf hatte bei 320 px noch einen Überlauf gefunden; nach der Korrektur der CSS-Containment-Kette wurde der vollständige Test wiederholt und bestanden.
- Direktes Ziehen mit der Maus, die Schnellanlage eines Beets ab Spalte 14 und die anschließenden API-Aufrufe wurden nachgewiesen.
- Ein separater Chromium-Touch-Lauf mit echten Touch-Events bestätigte `pan-x pan-y`, horizontales Scrollen, Erst-Tap zur Auswahl, direktes Verschieben und das Aufziehen eines neuen Beets im aktivierten Modus.
- Der Foto-Assistent zeigte mit gemockten Daten dieselben 50 Spalten und 40 Zeilen sowie die feste Feldgröße von 25 cm. Es gab keinen echten Mistral-Aufruf und keinen produktiven Foto-Import.
- Desktop und Touch zusammen erzeugten 31 gemockte API-Aufrufe, 0 externe Requests und 0 ungefangene Browser-Seitenfehler.

### Umrechnung, Backup und Migrationsstand

- Unit-Tests decken 12,5 m → 50 Spalten, dynamische Zeilen, Rundung und effektive Maße, Faktor-2-Umrechnung, angrenzende und gedrehte Elemente, nicht positionierte Elemente, Dimensionsgrenzen sowie die rechte und untere Rasterkante ab.
- Aktuelle Backups bleiben bei der Normalisierung unverändert. Legacy-Backups werden proportional umgerechnet; positionierte Alt-Layouts ohne bekannte bisherige Zellengröße werden abgelehnt, statt eine Größe zu schätzen.
- `0011_fixed_grid_cell.sql` und der transaktionale Migrationsrunner wurden statisch gegen die vorhandenen Migrationen und den installierten PostgreSQL-Treiber geprüft. Ein echter PostgreSQL-Lauf war in der Sandbox nicht verfügbar.
- Die Migration wurde auf keiner produktiven oder isolierten Datenbank ausgeführt. Produktions-Backup, Migration und Merge sind nicht Bestandteil dieser Prüfung und erfordern eine separate ausdrückliche Freigabe.

### Automatisierte Checks für diese Erweiterung

- `npm run test` — 33 Testdateien, 180 Tests
- `npm run typecheck`
- `npm run lint`
- `npm run build` — 22 Seiten
- Desktop-Playwright: bestanden, 18 gemockte API-Aufrufe, 0 externe Requests, 0 Seitenfehler
- Touch-Playwright: bestanden, 13 gemockte API-Aufrufe, 0 externe Requests, 0 Seitenfehler

## Saatgut mit Kategorie, Sorte und Pflanzenverknüpfung

Stand: 24. Dezember 2026

### Screenshots

| Ansicht | Mobil | Desktop |
| --- | --- | --- |
| Saatgut mit Kategorie und Sorte | [390 px](seed-category-390.png) | [1440 px](seed-category-1440.png) |
| Pflanzenformular mit übernommener Saatgut-Verknüpfung | [390 px](plant-seed-category-390.png) | [1440 px](plant-seed-category-1440.png) |

Alle Datensätze und API-Antworten waren synthetisch und vollständig gemockt. Die Screenshots wurden visuell geprüft; Felder, Karten und Dialoge sind ohne Überlappung oder horizontalen Seitenüberlauf lesbar.

### Interaktionsprüfungen

- Über den untersten Dropdown-Eintrag **„＋ Kategorie hinzufügen“** wurde `Tomate` per Enter-Taste angelegt. Anschließend wurden Saatgut `Tomate` mit Sorte `Primabella` gespeichert und die POST-Daten geprüft.
- Eine erneute Kategorieeingabe `tomATE` wurde auf den vorhandenen Wert `Tomate` vereinheitlicht, ohne eine zweite Option zu erzeugen.
- Im Pflanzenformular übernahm die Saatgut-Auswahl Name, Kategorie, Sorte und Emoji. Das Löschen der Auswahl ließ die bereits übernommenen Werte erhalten; ein erneutes Auswählen stellte die Verknüpfung wieder her. Der Pflanzen-POST enthielt die erwartete Saatgut-ID, Kategorie und Sorte.
- Eine synthetische Bestandspflanze ohne Kategorie, Sorte und Saatgut ließ sich unverändert im Bearbeitungsdialog öffnen. Nach dem gemockten Löschen des Saatguts blieb die Pflanze mit Kategorie und Sorte erhalten und zeigte keine Saatgut-Verknüpfung mehr.
- Bei 320, 390, 768 und 1440 px bestand kein horizontaler Dokumentüberlauf. Der Lauf erzeugte 26 gemockte API-Aufrufe, 0 externe Requests und 0 Seitenfehler.
- Das Löschen und `ON DELETE SET NULL` wurde nur im Browser-Mock nachgestellt. Es gab keinen echten PostgreSQL-/Neon-Lauf und keine produktive Migration.

### Datenmodell, Backup und Import

- Unit-Tests decken optionale Kategorie-/Sortenwerte, leere Kategorien, ungültige Saatgut-IDs, unterschiedliche Sorten bei sonst gleichen Duplikaten sowie ungültige Backup-Referenzen ab.
- Der Backup-Export enthält Kategorie, Sorte und einen Saatgut-Index je Pflanze. Fehlt das referenzierte Saatgut, bricht der Export ab. Der Restore fügt oder verwendet Saatgut vor den Pflanzen, löst die Datenbank-IDs auf und bleibt bei wiederholter Ausführung idempotent.
- Der allgemeine Gartenplan-Import erhält Kategorie und Sorte, erzeugt aber keine Saatgut-Verknüpfungen. Diese bleiben dem backup-spezifischen Format vorbehalten.
- `0012_seed_variety_category.sql` wurde statisch geprüft, aber auf keiner produktiven oder isolierten Datenbank ausgeführt. Produktions-Backup, Migration und Merge erfordern eine separate ausdrückliche Freigabe.

### Automatisierte Checks für diese Erweiterung

- `npm run test` — 33 Testdateien, 184 Tests
- `npm run typecheck`
- `npm run lint`
- `npm run build` — 22 Seiten
- `git diff --check`
- Desktop-/Responsive-Playwright: bestanden, 26 gemockte API-Aufrufe, 0 externe Requests, 0 Seitenfehler

## Quadratischer Beetplan mit Zoom

Stand: 24. Dezember 2026

### Screenshots

| Ansicht | Mobil | Desktop |
| --- | --- | --- |
| Quadratisches Raster bei 100 % | [390 px](zoom-square-plan-390.png) | [1440 px](zoom-square-plan-1440.png) |
| Quadratisches Raster bei 125 % | [390 px](zoom-square-125-390.png) | [1440 px](zoom-square-125-1440.png) |

Alle Datensätze und API-Antworten waren synthetisch und vollständig gemockt. Die Screenshots wurden visuell geprüft. Die gemessenen Zellmaße sind maßgeblich; abgerundete Ecken können in der Screenshot-Ansicht einen anderen visuellen Eindruck erzeugen.

### Fehlerbild und Korrektur

- Vor der Korrektur maß ein Desktop-Rasterfeld nachweislich **32 × 96 px**; mobil waren 24 px Breite und 72 px Höhe fest verdrahtet. Beet- und Wegflächen erzwangen zusätzlich 64 px Mindesthöhe.
- Spalten und Zeilen verwenden jetzt dieselbe variable `--bed-plan-cell-size`. Die Interaktionsmetriken setzen `rowHeight = cellWidth`, damit Ziehen, Skalieren und Aufziehen ebenfalls im quadratischen Raster einrasten.
- Die festen Mindesthöhen wurden entfernt. Kurze Beet- und Wegflächen blenden ihre sekundären Beschriftungen über Container-Queries aus, statt über das Raster hinauszuragen.

### Zoom- und Interaktionsprüfungen

- Acht Zoom-Stufen von **50 %, 75 %, 100 %, 125 %, 150 %, 200 %, 250 % und 300 %** wurden per Unit-Test und im Browser geprüft. Die Endpunkte deaktivieren den jeweiligen Button.
- Auf dem Desktop maßen die Zellen bei 100 % **32 × 32 px**, bei 125 % **40 × 40 px**, bei 50 % **16 × 16 px** und bei 300 % **96 × 96 px**. Mobil waren es bei 100 % **24 × 24 px** und bei 125 % **30 × 30 px**.
- Das Zoomen erzeugte keine Garten-API-Aufrufe und veränderte weder die gespeicherten 25 cm noch Gartenmaße oder Layoutdaten.
- Die Prüfung mit 12,5 × 10 m ergab weiterhin 50 Spalten, 40 Zeilen und 2.000 Zellen. Direktziehen, Größenänderung, 90°-Drehung, Schnellanlage und horizontales Scrollen bestanden mit dem neuen Raster.
- Ein separater Chromium-Touch-Lauf bestätigte Zoom per Tap, `pan-x pan-y`, horizontales Scrollen, Auswahl, direktes Verschieben und das Aufziehen eines Beets.
- Bei 320, 390, 768 und 1440 px bestand kein horizontaler Dokumentüberlauf. Desktop und Touch zusammen erzeugten 37 gemockte API-Aufrufe, 0 externe Requests und 0 Seitenfehler.
- Für diese reine Darstellungskorrektur ist keine Datenbankmigration erforderlich.

### Automatisierte Checks für diese Erweiterung

- `npm run test` — 34 Testdateien, 187 Tests
- `npm run typecheck`
- `npm run lint`
- `npm run build` — 22 Seiten
- `git diff --check`
- Desktop-Playwright: bestanden, 24 gemockte API-Aufrufe, 0 externe Requests, 0 Seitenfehler
- Touch-Playwright: bestanden, 13 gemockte API-Aufrufe, 0 externe Requests, 0 Seitenfehler

## Sichtbare und passende Pflanzen-Emojis

Stand: 24. Dezember 2026

### Screenshots

| Ansicht | Mobil | Desktop |
| --- | --- | --- |
| Ausgewähltes Mini-Beet mit sichtbarem 💜 | [390 px](plant-emoji-bed-selected-390.png) | [1440 px](plant-emoji-bed-selected-1440.png) |
| Pflanzenkarten mit 💜 und 🍅 | [390 px](plant-emoji-list-390.png) | [1440 px](plant-emoji-list-1440.png) |

Alle Datensätze und API-Antworten waren synthetisch und vollständig gemockt. Die finalen Screenshots wurden visuell geprüft: Die Emojis sind auch im ausgewählten Mini-Beet sichtbar und werden nicht von Griffen oder Auswahl-Häkchen verdeckt.

### Reproduktion und Korrektur

- Der Ausgangslauf **Bohne anlegen → Beet zuweisen** ergab in Formular, Pflanzenkarte, Beet und gespeicherten Daten durchgehend 🌱 statt 🫛.
- Die automatische Zuordnung nutzt jetzt zuerst `plantLibrary` und danach die zusätzlichen Keywords. Unit-Tests prüfen jede Bibliothekspflanze gegen ihr hinterlegtes Emoji; Bohne 🫛, Lavendel 💜 und Kohlrabi 🥬 sind zusätzlich explizit abgedeckt.
- Beim Umbenennen wird ein automatisches Emoji aktualisiert, solange es nicht manuell verändert wurde. Manuell gewählte Symbole bleiben weiterhin erhalten.
- Zuletzt zugewiesene oder bearbeitete Pflanzen werden im Beet zuerst angezeigt und stehen an erster Position in der Mitte. Bei Kapazität 1 bleibt die neue Zuweisung sichtbar; die ältere Pflanze wird durch `+1` ausgewiesen.

### Interaktionsprüfungen

- Der Browser-Lauf legte **Bohne** mit 🫛 an, verschob sie in ein belegtes Mini-Beet und benannte sie zu **Lavendel** um. Formular, POST-/PUT-Daten, Beet und Pflanzenkarten zeigten danach durchgehend 💜.
- Beide Tomaten-Karten sowie die Tomate im Beet zeigten 🍅. Die Quick-Auswahl enthält Bohne und Lavendel.
- Die Screenshot-Prüfung deckte auf, dass Griffe und Auswahl-Häkchen einfeldrige Beete vollständig verdecken konnten. Bei einfeldrigen Beeten sind diese Overlays jetzt ausgeblendet; Rahmen, Detailbereich, Verschieben und Bearbeiten-Dialog bleiben erhalten. Größere Beete behalten die direkte Dreh-/Skalierbedienung.
- Bei 320, 390, 768 und 1440 px bestanden keine horizontalen Dokumentüberläufe; die Rasterfelder blieben quadratisch. Der Emoji-Lauf erzeugte 53 gemockte API-Aufrufe, 0 externe Requests und 0 Seitenfehler.
- Die anschließende Zoom-Regression mit Verschieben, Skalieren, Drehen, Schnellanlage und Touch bestand ebenfalls: 37 gemockte API-Aufrufe, 0 externe Requests und 0 Seitenfehler.
- Für diese Änderung ist keine Datenbankmigration erforderlich.

### Automatisierte Checks für diese Erweiterung

- `npm run test` — 35 Testdateien, 191 Tests
- `npm run typecheck`
- `npm run lint`
- `npm run build` — 22 Seiten
- `git diff --check`
- Emoji-Playwright: bestanden, 53 gemockte API-Aufrufe, 0 externe Requests, 0 Seitenfehler
- Zoom-/Touch-Regression: bestanden, 37 gemockte API-Aufrufe, 0 externe Requests, 0 Seitenfehler

## Klar & modern: Dashboard und Navigation

Stand: 27. Dezember 2026

### Screenshots

| Desktop | Tablet | Mobil |
| --- | --- | --- |
| [1440 px](klar-modern-dashboard-1440.png) | [768 px](klar-modern-dashboard-768.png) | [390 px](klar-modern-dashboard-390.png) |

- [Zusätzliche mobile Prüfung bei 320 px](klar-modern-dashboard-320.png)
- Desktop- und Tablet-Bilder zeigen die ganze Seite; die mobilen Bilder zeigen den Viewport einschließlich der fixen Navigation.

### Umsetzung

- Die globale Palette verwendet helle Grün-/Grautöne, weiße Karten, dunkelgrüne Flächen und terrakottafarbene Aktionen. Überschriften und Bedienelemente verwenden Sans-Serif; die Serifenschrift bleibt als Akzent für Tagebuchzitate erhalten.
- Sidebar, Kopfzeile, gemeinsame Panels, Buttons, Formulare und die mobile Navigation verwenden denselben Designstatus. Die einklappbare Sidebar enthält die kompakte Saisonkarte.
- Das Dashboard kombiniert Begrüßung, saisonalen Hero, drei reale Gartenkennzahlen, Aufgaben, Beetvorschau, Pflanzen und Tagebuch. Vorhandene Daten, Links und die direkte Erledigen-Funktion bleiben erhalten.

### Interaktions- und Responsive-Prüfung

- Geprüft bei 1440 × 1000, 768 × 1024, 390 × 844 und 320 × 780 px: kein horizontaler Dokumentüberlauf, keine abgeschnittenen mobilen Navigationslabels und keine Browser- oder Konsolenfehler.
- Die mobile Navigation sitzt bei 390 und 320 px nachweislich 12 px über dem Viewport-Ende.
- Eine von vier Aufgaben wurde über die vorhandene PUT-Route erledigt; nach dem Reload blieben drei offene Aufgaben sichtbar.
- Der Lauf erzeugte 37 gemockte API-Aufrufe, 0 externe Requests und 0 Seitenfehler. Die finalen Screenshots wurden zusätzlich visuell auf Abstände, Umbrüche, Kontraste und abgeschnittene Inhalte geprüft.

### Daten und Grenzen

- Alle Garten-, Pflanzen-, Aufgaben-, Ernte- und Tagebuchdaten waren synthetisch und im Browser gemockt. Die Prüfung lief gegen den Produktions-Build ausschließlich auf `127.0.0.1`.
- Es wurden keine produktive Datenbank, echten Benutzerkonten, API-Keys oder externen Dienste verwendet. Für diese Designänderung ist keine Datenbankmigration erforderlich.

### Automatisierte Checks für diese Erweiterung

- `npm run test` — 45 Testdateien, 263 Tests
- `npm run typecheck`
- `npm run lint`
- `npm run build` — 21 Seiten
- `git diff --check`
- Playwright: responsive Prüfung und Aufgaben-Interaktion bestanden, 37 gemockte API-Aufrufe, 0 externe Requests, 0 Seiten- und Konsolenfehler

## Theme-Switcher

### Umfang

Unter **Mehr** und **Konto → Design & Darstellung** können **Klar & modern**, **Warm & editorial** und **Fokussiert & kompakt** ausgewählt werden. Die Auswahl wird als `garten-theme` in `localStorage` gespeichert und über das `storage`-Event zwischen Tabs synchronisiert. Die Themes verändern Farben, Typografie, Abstände, Radien, Karten, Formulare, Hero und Navigation über zentrale CSS-Tokens und semantische Tailwind-Klassen. „Editorial“ verwendet Serifenschrift auch für Fließtext; „Fokus“ verkleinert die Sidebar und blendet deren Dekoration aus. Gartendaten und APIs bleiben unverändert. Eine Datenbankmigration ist nicht erforderlich.

### Automatisierte Checks

- `npm run test` — 50 Testdateien, 297 Tests
- `npm run typecheck`
- `npm run lint`
- `npm run build` — 21 Seiten
- `git diff --check`
- Generiertes CSS auf semantische Theme-Klassen, RGB-Variablen und Opazitätsklassen geprüft

Eine browserbasierte visuelle oder interaktive Prüfung war in der Sandbox nicht möglich, weil weder Chromium noch Playwright verfügbar waren. Es wurden deshalb keine Screenshots oder Browser-Interaktionen als geprüft ausgewiesen.

## Illustrative Pflanzenbilder ohne Foto

### Umfang

`PlantPhoto` zeigt eigene Fotos weiterhin unverändert zuerst. Ohne Foto verwendet der Fallback nun `PlantIllustration`: flache SVG-Motive mit pflanzenspezifischen Formen für 17 Varianten, darunter Tomate, Basilikum, Salat, Wurzelgemüse, Beeren, Lavendel, Blumen und ein dezentster Spross für unbekannte Pflanzen. Die Motivation wird aus Pflanzenbibliothek, Namen oder vorhandenem Emoji bestimmt. Es werden keine externen Bilder, Netzwerkaufrufe oder Datenbankänderungen benötigt.

### Automatisierte und visuelle Checks

- `npm run test` — 48 Testdateien, 287 Tests
- `npm run typecheck`
- `npm run lint`
- `npm run build` — 21 Seiten
- `git diff --check`
- Alle 17 Motivvarianten wurden per React-Rendering auf Fehler geprüft.
- Repräsentative SVGs wurden mit `sharp` als PNG gerendert und visuell auf Stil, Proportionen und abgeschnittene Elemente kontrolliert.

Eine browserbasierte Interaktionsprüfung war nicht Teil dieser Änderung, da in der Sandbox kein Chromium/Playwright verfügbar war.
