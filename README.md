# Garten-App

Eine Garten-Verwaltungs-App mit Next.js, Tailwind CSS und PostgreSQL.

## MVP

- E-Mail/Passwort-Login mit privatem Garten pro Benutzer und verschlüsselter serverseitiger API-Key-Ablage
- Dashboard mit Kennzahlen und offenen Erinnerungen
- Beete und Pflanzen verwalten
- Gartenobjekte: Gewächshaus, Pflanzsack, Topf, Komposthaufen und Tonne mit Maß- oder Literangaben
- Pflanzenstandorte Beet, Frühbeet, Topf und Anzucht, optional ohne Beetzuordnung
- Erkennbare Pflanzensymbole im Beet sowie direkt verschiebbare, größenveränderbare und drehbare Beete mit Schnellanlage, Duplikaten, Undo/Redo und Anordnungsvorschau
- Wege im gemeinsamen Raster mit festen 25-cm-Feldern, variabler Spalten- und Zeilenzahl sowie gemeinsamer Kollisionsprüfung
- Regelbasierte Pflanzenempfehlungen für Sonne, Bodenfeuchte, Bodenart und Pflanzabstand
- Foto-Planassistent mit Mistral, ausdrücklicher Einwilligung, korrigierbarer Vorschau und kontrolliertem Import
- Pflanz-Tagebuch mit Chronik, zeitlosen Erfahrungen, Eintragstypen, Tags sowie Suche und Filtern
- Erinnerungen für Gießen, Düngen, Ernte und Pflege
- Ein-Wege-Synchronisation der Erinnerungen zu Google Calendar mit OAuth, Kalender auswahl und manuellem Sync
- Gartenkalender mit Aussaat-, Pflanz- und Ernte-Empfehlungen sowie separaten eigenen Pflanzdaten
- Druckbarer Beet-Fahrplan mit vier A4-Seiten und berechneten Saisonkennzahlen
- Ausgewählte Kalender-Erinnerungen mit transaktionaler Duplikatprüfung
- Ernte-Einträge sowie Ernte- und Regenwasser-Statistiken mit Jahres- und Monatsvergleichen
- KI-Pflanzenanalyse mit BYOK über Mistral
- Diktierfunktion mit strukturierter Übernahme über Mistral
- Wetterprognose und Warnungen über Open-Meteo mit Hinweisen auf bekannte frostempfindliche Pflanzen
- Begründete Gieß-Empfehlungen pro Beet unter Berücksichtigung von Wasserbedarf, Bodenfeuchte und Regenprognose
- Freiwillig gespeicherter Gartenstandort mit ausdrücklicher Einwilligung vor Ortssuche und Wetterabfrage
- Standortsuche per Stadt, Ort oder Maps-Link über Open-Meteo und OpenStreetMap/Nominatim
- Saatgut-Verwaltung mit Kategorie, Sorte, Mengen, Lagerort und Verfallsdatum
- Optionale Saatgut-Verknüpfung bei Pflanzen mit direkter Übernahme von Name, Kategorie und Sorte
- Photo-Journal mit In-App-Kamera und Bild-Uploads (Data-URLs in Neon, max. 2 MB)
- Pflanzen-Bibliothek mit Suche nach Sonne, Wasser, Abstand und Begleitpflanzen
- Installierbare PWA mit Offline-Hinweis; persönliche Daten werden nicht offline gecacht
- Mobile Bottom-Navigation mit Mehr-Bereich, Touch-optimierten Bedienelementen und kompaktem Gartenkalender
- Reduzierte Desktop-Navigation mit fünf Haupteinträgen und Mehr-Bereich
- Datumsbasierter Saisonverlauf mit monatlichen Gartentipps für Mitteleuropa
- Gartenplan-Import aus KI-erstellten JSON-Dateien mit Interview-Prompt, Vorschau und Duplikatprüfung

## Tech-Stack

- Next.js (App Router) und TypeScript
- Tailwind CSS
- PostgreSQL mit Drizzle ORM
- Neon-kompatible Connection-String-Konfiguration
- Zod für Validierung

## Design und Gartenplan

Das Dashboard folgt einem klaren, modernen Design mit hellen Karten, sans-serifer Typografie, frischen Grüntönen und terrakottafarbenen Aktionen. Es verbindet ein dynamisches Saisonmotiv, drei Gartenkennzahlen, höchstens vier überfällige oder heutige Aufgaben mit direkter Erledigen-Funktion, eine Beetvorschau, Pflanzen und das Tagebuch. Unter 960 px stehen die Aufgaben vor dem Plan. Die helle Sidebar erscheint ab 1200 px und enthält eine kompakte Saisonkarte; dazwischen gibt es eine kompakte Kopfzeile und unter 768 px eine schwebende mobile Navigation.

### Theme-Switcher

Unter **Mehr** und **Konto → Design & Darstellung** lassen sich drei Erscheinungsbilder auswählen: **Klar & modern** (Standard), **Warm & editorial** und **Fokussiert & kompakt**. Die Themes ändern Farben, durchgehende Typografie, Abstände, Radien sowie Karten, Formulare, Hero und Desktop-Navigation. „Warm & editorial“ verwendet auch für Fließtext Serifenschrift; „Fokussiert & kompakt“ verkleinert Abstände und Sidebar und blendet die saisonale Sidebar-Dekoration aus. Zentrale Tokens liegen in `app/globals.css`, die gemeinsamen UI-Komponenten verwenden sie über semantische Tailwind-Klassen. Die Auswahl wird als `garten-theme` lokal im Browser gespeichert und synchronisiert sich zwischen geöffneten Tabs. Gartendaten, Kontodaten und Funktionen bleiben unverändert; eine Datenbankmigration ist nicht erforderlich.

`/beete` bündelt Gartenplan und Pflanzen über URL-Parameter. Beete und Wege verwenden eine gemeinsame stabile Nummerierung und eine kompakte Alternativliste. Jedes Rasterfeld ist fachlich fest 25 × 25 cm groß und wird auf dem Bildschirm immer quadratisch dargestellt; ohne Gartenmaße gilt das gespeicherte Raster, standardmäßig 12 × 100 Felder. Über **Beetplan-Zoom** lässt sich die reine Bildschirmdarstellung in acht Stufen von 50 % bis 300 % vergrößern oder verkleinern, ohne Gartenmaße, Rasterpositionen oder die 25-cm-Einheit zu verändern. In den **Plan-Einstellungen** lassen sich Breite und Länge optional in Metern angeben: Die Spaltenzahl ergibt sich aus der gerundeten Gartenbreite ÷ 0,25 m, die Zeilenzahl aus der gerundeten Gartenlänge ÷ 0,25 m. So erzeugen 12,5 m Breite 50 Spalten. Möglich sind höchstens 100 Spalten und 800 Zeilen; die Vorschau zeigt gewünschte und effektiv gerundete Maße. Ohne Gartenmaße bleibt das gespeicherte Raster erhalten. Eine Verkleinerung wird nur gespeichert, wenn alle vorhandenen Beete und Wege weiterhin hineinpassen. Beete und Wege sind bis zur jeweiligen Rasterbreite und -höhe frei dimensionierbar. Breite Pläne scrollen innerhalb des Plans horizontal, ohne die ganze Seite zu verbreitern. Ein Klick öffnet die Details; die Elementfläche verschiebt sich direkt per Maus, Touch oder Pfeiltasten. Die Ecke skaliert, der Drehgriff dreht Beete per Klick oder Zug in 90°-Schritten. Eine Drehung wird abgelehnt, wenn die gedrehte Fläche nicht vollständig in das Raster passt. Auf freier Fläche aufgezogene Rechtecke öffnen einen Dialog für ein neues Beet oder einen neuen Weg; auf Touch-Geräten bleiben horizontales und vertikales Scrollen aktiv, bis **Fläche aufziehen** ausdrücklich aktiviert wird. Ausgewählte Elemente lassen sich mit eindeutigem Namen und nächstem freien Platz duplizieren, Beete einschließlich ihrer Pflanzen. Magnetische Hilfslinien und eine Live-Größenanzeige unterstützen das Ausrichten. **Rückgängig/Wiederholen** umfasst die letzten 50 direkten Planaktionen der aktuellen Sitzung; Formular- und Pflanzenänderungen setzen diesen Sitzungsverlauf zurück. Eine automatische Anordnung wird erst als Vorschau gezeigt und nur nach ausdrücklicher Übernahme gespeichert. Die Formulare bieten Position, Grundmaße und Drehung zusätzlich numerisch an; Kollisionen verwenden stets die tatsächlich belegte Rasterfläche und lassen bei direkten Gesten die Ausgangsposition unverändert. Pflanzen ohne eigenes Emoji erhalten anhand ihres Namens ein passendes Symbol, das direkt im Beet erscheint. Pflanzen lassen sich suchen und nach Standort filtern; eigene Fotos werden bevorzugt, andernfalls erscheint eine botanische Illustration. Beet-, Weg- und Pflanzenformulare öffnen als fokussierte Dialoge mit Escape, Fokusbegrenzung und Schutz ungespeicherter Eingaben.

### Tages-Tipp auf dem Dashboard

Die Startseite zeigt statt des allgemeinen Begrüßungstextes einen **Tipp des Tages** mit öffentlicher Quellenangabe und Quellenlink. Die serverseitige API `/api/daily-tip` wählt den Tipp anhand des UTC-Datums sowie der Namen von Pflanzen – einschließlich geplanter Pflanzen – und Saatgut (Name, Kategorie und Sorte) aus. Der Katalog mit kuratierten Internet-Tipps liegt in `lib/daily-tips.ts`; Garten- und Saatgutdaten werden dabei nicht an externe Dienste übertragen. Die Quellen werden erst beim Öffnen des Links aufgerufen. Ohne passenden Pflanzen- oder Saatgut-Treffer rotieren zwei allgemeine Internet-Tipps; bei einem API-Fehler verweist die Karte auf die bestehenden saisonalen Tipps. Pflanzen können mit den Status **geplant**, **gepflanzt**, **wachsend** oder **erntereif** erfasst werden.

### Pflanzen-Emojis in Beet und Liste

Die automatische Emoji-Zuordnung verwendet zuerst das Symbol aus der zentralen Pflanzenbibliothek und danach die zusätzlichen Stichwörter. Dadurch erscheinen beispielsweise Bohne als 🫛, Lavendel als 💜 und Kohlrabi als 🥬 statt des allgemeinen 🌱. Manuell gewählte Symbole bleiben erhalten; automatisch vergebene Symbole werden beim Umbenennen aktualisiert, solange das Emoji im Formular nicht manuell verändert wurde.

Im Beet erscheinen zuletzt zugewiesene oder bearbeitete Pflanzen zuerst, die erste Pflanze steht in der Mitte. Bei begrenzter Fläche bleiben maximal acht Symbole sichtbar; weitere Pflanzen werden als `+N` ausgewiesen. Bei Beeten mit einer Feldbreite oder -höhe von einem Feld werden Nummern, Auswahl-Häkchen und große Dreh-/Skaliergriffe ausgeblendet, damit sie das Emoji nicht verdecken. Verschieben, Detailansicht und der Bearbeiten-Dialog bleiben verfügbar. Die Pflanzenkarten unter **Beete & Pflanzen → Pflanzen** verwenden dieselbe Emoji-Zuordnung wie das Beet.

### Illustrative Pflanzenbilder ohne Foto

Wenn kein eigenes Foto vorhanden ist, zeigt `PlantPhoto` nun eine flache, handgezeichnete SVG-Illustration statt eines großen Emojis. Der Stil ist bewusst nicht photorealistisch: weiche Farben, organische Formen und pflanzenspezifische Motive für unter anderem Tomate, Kräuter, Salat, Wurzelgemüse, Beeren, Lavendel und Blumen. Der Name oder das vorhandene Emoji wählt das Motiv; unbekannte Pflanzen erhalten eine dezente Spross-Illustration. Eigene Fotos haben weiterhin Vorrang. Die Illustrationen benötigt keine externen Bilddateien oder Netzwerkaufrufe und verändern keine Gartendaten.

Die Migration `0011_fixed_grid_cell.sql` ergänzt die gespeicherten Spalten- und Zeilenzahlen, setzt die Feldgröße verbindlich auf 25 cm und rechnet vorhandene Beete und Wege anhand ihrer bisherigen physischen Feldgröße proportional um. Positionierte Alt-Layouts ohne Gartenmaße und ohne bekannte bisherige Zellengröße brechen die Migration bewusst mit einer verständlichen Fehlermeldung ab, statt Maße zu schätzen. Vor dem Deployment muss ein Backup erstellt und die Migration auf der Zieldatenbank erfolgreich angewendet worden sein, weil die Authentifizierung die neuen Felder mitliest. Der Migrationsrunner führt jede Migrationsdatei und ihren Migrationsnachweis in derselben Transaktion aus.

### Pflanzenstandorte

Pflanzen können neben einem Gartenbeet auch im **Frühbeet**, im **Topf** oder in **Anzucht** angelegt werden. Nur der Standort **Beet** erfordert eine Beet-ID; die anderen Standorte speichern bewusst keine Beetzuordnung und erscheinen nicht im Gartenraster. Ohne vorhandene Beete ist **Topf** beim Anlegen vorausgewählt. Pflanzenlisten, Details, Suche und Standortfilter zeigen die jeweilige Herkunft an. Beet-basierte Gieß-Empfehlungen berücksichtigen weiterhin nur Pflanzen mit tatsächlichem Beet, während Frostwarnungen auch Pflanzen ohne Beet mit ihrem Standort nennen.

Die Migration `0015_plant_locations.sql` ergänzt `location_type`, lockert `bed_id` zu einem nullable Feld und sichert die Kombination aus Standort und Beet-ID mit einer Check-Constraint. Backup und Restore verwenden für Pflanzen ohne Beet die zusätzliche Liste `unbeddedPlants`; auch Tagebuch-, Ernte- und Foto-Referenzen dieser Pflanzen bleiben erhalten. Ältere Backups ohne diese Liste bleiben kompatibel.

### Höhenbeschreibung

Pflanzen besitzen eine optionale **Höhenbeschreibung** mit höchstens 100 Zeichen, beispielsweise „80–120 cm“. Sie erscheint im Pflanzenformular, in den Details, auf den Übersichtskarten und im Dashboard und wird bei der Pflanzensuche berücksichtigt. Duplikate, Importe sowie Backup und Restore erhalten den Wert; ältere Backups ohne Höhenangabe bleiben kompatibel. Die Migration `0019_plant_height.sql` ergänzt das nullable Datenbankfeld und muss vor dem Deployment dieser Version angewendet werden.

### Saisonverlauf und Folgekulturen

Der Gartenplan enthält einen Saisonverlauf mit Jahresauswahl, Datumsregler und den Filtern **Alle**, **Vorsaison**, **Hauptsaison** und **Nachsaison**. **Alle** ist der Standard und umfasst das ganze Jahr einschließlich Winter. Vorsaison umfasst 01.01–30.04, Hauptsaison 01.05–31.07 und Nachsaison 01.08–30.11; die Filter begrenzen den Datumsregler auf den jeweiligen Zeitraum.

Eine Beetbelegung beginnt am Pflanzdatum und endet am optionalen Feld **„Beet belegt bis“**. Beide Grenzdaten sind einschließlich; ohne Enddatum gilt die Belegung als offen. Das Ernteende bleibt ein separates Feld und kann beim Vorschlag der Kulturzeiten als Ausgangswert für das Beetende dienen. So lassen sich mehrere Kulturen nacheinander im selben Beet erfassen. Im Raster erscheinen nur die am gewählten Datum aktiven Pflanzen, während die Beetdetails alle Kulturen mit Zeitraum und Aktivstatus zeigen.

Die Migration `0018_plant_bed_until.sql` ergänzt `bed_until` und eine Check-Constraint gegen ein Enddatum vor dem Pflanzdatum. Sie muss vor dem Deployment angewendet werden. Import, Duplikate sowie Backup und Restore berücksichtigen das neue Datum; ältere Backups ohne das Feld bleiben kompatibel.

### Weitere Gartenobjekte

Der Gartenplan unterstützt neben Beeten und Wegen auch **Gewächshäuser**, **Pflanzsäcke**, **Töpfe**, **Komposthaufen** und **Tonnen**. Alle Objekte verwenden das gemeinsame 25-cm-Raster und lassen sich verschieben, in der Größe ändern, drehen, duplizieren und über Undo/Redo verändern. Pflanzsack, Topf und Tonne besitzen ein Pflicht-Volumen in Litern; Gewächshaus und Komposthaufen werden über ihre Rastermaße beschrieben. Literangaben werden nicht in eine geschätzte Grundfläche umgerechnet—die Position und Größe wird separat im Raster festgelegt. Ein Pflanzsack startet standardmäßig mit genau einem Rasterfeld (25 × 25 cm).

Ein Pflanzsack kann freistehend oder fest einem Beet beziehungsweise Gewächshaus zugeordnet werden. Dabei muss er vollständig innerhalb des Behälters liegen. Beim Verschieben des Behälters wandert er automatisch mit, auch bei numerischen Positionsänderungen und in Undo/Redo. Die automatische kompakte Anordnung erhält die relative Position innerhalb des Behälters. Behälter mit zugeordneten Pflanzsäcken können nicht gelöscht werden, solange die Verknüpfung besteht. Objekttyp, Volumen, Farbe, Drehung und Behälter-Referenzen bleiben in Backup und Restore erhalten.

Die Migration `0017_garden_objects.sql` ergänzt die Objekt- und Volumenfelder sowie die Behälter-Verknüpfungen an der bestehenden Nicht-Beet-Tabelle und muss vor dem Deployment angewendet werden. Ältere Wege und Backups bleiben kompatibel.

## Saatgut, Sorten und Kategorien

Saatgut und Pflanzen besitzen optionale Felder für **Kategorie** und **Sorte**. Das Kategorie-Dropdown verwendet vorhandene Werte aus Saatgut und Pflanzen; der unterste Eintrag **„＋ Kategorie hinzufügen“** nimmt einen neuen Wert direkt im Formular auf. Doppelte Kategorien werden unabhängig von Groß-/Kleinschreibung zusammengeführt. Eine Kategorie existiert dauerhaft, sobald sie an einem gespeicherten Saatgut oder einer Pflanze verwendet wird.

Im Pflanzenformular findet eine Live-Suche vorhandenes Saatgut schon während der Eingabe, zum Beispiel „Black Cherry“ bei „bla“. Prefix-Treffer werden bevorzugt und höchstens acht Vorschläge angezeigt. Die Auswahl übernimmt Name, Kategorie und Sorte sowie bei noch unverändertem Symbol ein passendes Emoji. Das Lösen der Verknüpfung löscht bereits eingegebene Werte nicht. Beim Löschen von Saatgut bleiben verknüpfte Pflanzen erhalten und ihre Saatgut-Referenz wird datenbankseitig auf `null` gesetzt. Die Migration `0012_seed_variety_category.sql` ergänzt die nullable Felder und den Fremdschlüssel; sie muss vor dem Deployment dieser Version auf der Zieldatenbank angewendet werden.

Im Pflanz-Tagebuch durchsucht ein gemeinsames Suchfeld Beetpflanzen und Saatgut nach Name, Sorte, Kategorie und Lagerort. Statt einer langen Auswahlliste werden höchstens acht Treffer angezeigt; jeder Treffer ist als **Pflanze** oder **Saatgut** gekennzeichnet. Die Saatgut-Verknüpfung wird zusammen mit dem Tagebucheintrag gespeichert und in Backup und Wiederherstellung berücksichtigt. Die Migration `0013_journal_seed.sql` ergänzt das nullable Feld `seed_id` und setzt die Referenz beim Löschen von Saatgut auf `null`.

Das Tagebuch unterstützt neben der datierten **Chronik** auch zeitlose **Erfahrungen & Wissen**. Nur der Notiztext ist erforderlich; Datum und Titel dürfen leer bleiben. Fehlt der Titel, entsteht eine Überschrift aus Eintragstyp und verknüpfter Pflanze, beispielsweise **„Erfahrung zu Habanero“**. Einträge können als Notiz, Erfahrung, Beobachtung, Pflege, Problem oder Erfolg klassifiziert und mit höchstens acht Tags versehen werden. Die Listenansicht bietet zusätzlich eine Volltextsuche über Titel, Inhalt, Pflanzen, Saatgut und Tags sowie Filter nach Ansicht und Eintragstyp. Datum, Titel, Typ und Tags bleiben in Backup und Wiederherstellung erhalten; ältere Backups erhalten beim Lesen die Standards **Notiz** und eine leere Tag-Liste. Die Migration `0016_journal_experiences.sql` lockert Datum und Titel zu nullable Feldern und ergänzt `entry_type` sowie `tags`; sie muss vor dem Deployment dieser Version angewendet werden.

## Standortempfehlungen und Foto-Assistent

Beete können Sonnenverhältnisse, Bodenfeuchte und optional eine Bodenart speichern. Die Empfehlungen bewerten Sonne und Bodenfeuchte regelbasiert und erklären ihre Einschätzung; Frost-, Staunässe-, Bodenart- und Abstandshinweise erscheinen separat. Fehlen Sonne oder Bodenfeuchte, gibt es bewusst keine numerische Bewertung.

Unter **Beete & Pflanzen → Plan aus Foto** kann ein JPEG-, PNG- oder WebP-Bild bis 5 MB hochgeladen werden. Erst nach ausdrücklicher Einwilligung wird es zur Analyse an Mistral übertragen; es wird nicht dauerhaft gespeichert. Die Antwort muss einem strikten Schema entsprechen und wird bei ungültigen oder überlappenden Elementen verworfen. In der Vorschau lassen sich Elemente abwählen, Namen, Rasterwerte und Pflanzen korrigieren. Erst der separate Import legt ausgewählte Elemente transaktional an. Vorhandene Beet- und Wegnamen werden wiederverwendet, Pflanzen-Duplikate übersprungen und nichts gelöscht oder überschrieben. Die Analyse besitzt ein instanz-lokales Rate-Limit von fünf Anfragen pro 15 Minuten.

## Google Calendar

Unter **Erinnerungen → Google Calendar** lassen sich alle Garten-Erinnerungen einseitig als ganztägige Termine in Google Calendar übertragen. Der manuelle Sync erstellt fehlende Termine, aktualisiert vorhandene Termine und löscht Google-Termine, deren Erinnerung in der App nicht mehr vorhanden ist. Erledigte Erinnerungen bleiben mit entsprechend gekennzeichneter Beschreibung erhalten. Da es sich um ganztägige Termine handelt, ist keine Zeitzonenumrechnung erforderlich.

Für die Einrichtung in der Google Cloud Console:

1. Ein Projekt erstellen und die **Google Calendar API** aktivieren.
2. Den **OAuth-Zustimmungsbildschirm** konfigurieren und die eigenen Google-Konten als Testnutzer freigeben, solange die App sich im Testmodus befindet.
3. Unter **Anmeldedaten** einen OAuth-Client vom Typ **Webapplication** erstellen.
4. Als autorisierte Weiterleitungs-URI exakt `https://<deine-domain>/api/google-calendar/callback` eintragen. Für lokale Entwicklung gilt `http://localhost:3000/api/google-calendar/callback`.
5. `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` und `GOOGLE_REDIRECT_URI` in der Serverumgebung setzen und die App neu starten. Die Werte stehen nicht im Repository.
6. Vor der ersten Nutzung die Migration `0014_google_calendar.sql` mit `npm run db:migrate` anwenden.

Die App fordert nur die Scopes `calendar.readonly` und `calendar.events` an. Der Refresh-Token wird mit `API_KEY_ENCRYPTION_KEY` verschlüsselt gespeichert und nie an den Browser zurückgegeben. Unter **Erinnerungen** werden Google-Konto verbunden, ein beschreibbarer Zielkalender ausgewählt und der Sync manuell gestartet. Beim Kalenderwechsel werden alte Sync-Termine nach Bestätigung entfernt. Beim Trennen kann gewählt werden, ob die übertragenen Termine in Google erhalten bleiben oder ebenfalls gelöscht werden.

## Beet-Fahrplan

Unter **`/fahrplan`** erstellt eine Server Component aus lesenden Abfragen auf `beds`, `plants` und `reminders` ein vierseitiges A4-Poster. Der Parameter `?jahr=YYYY` wählt das Fahrplanjahr; Standard ist 2027. Es gibt keine KI-Aufrufe, keine zusätzlichen PDF-Abhängigkeiten und keine Schreibzugriffe. Sämtliche Intervall-, Monats-, Leerlauf-, Voranzucht- und Erntefenster-Berechnungen liegen testbar in `lib/fahrplan.ts`.

Die Blätter erscheinen am Bildschirm in Klebereihenfolge mit sichtbarer Klebekante. **Poster drucken** verwendet ausschließlich `window.print()` und Print-CSS: A4 hochkant, 100 % Skalierung, keine Seitenanpassung und 8 mm Sicherheitsrand. Die Reihenfolge ist oben links, oben rechts, unten links, unten rechts. Kennzahlen wie Beetfläche, belegte Beete, Tage ohne Kultur, Vorlaufwochen und Erntefenster werden aus den Datenbankwerten berechnet. Die Wasserwerte und Technikangaben sind bewusst feste, in `FAHRPLAN_WATER` dokumentierte Annahmen und keine Datenbank-Messwerte.

## Statistiken

Unter **Statistik** lassen sich Ernten nach Jahr filtern und mit dem Vorjahr vergleichen. Die Auswertung enthält Jahres- und Vorjahressummen, Einträge, Durchschnitt pro Eintrag, Top-Pflanze, besten Monat, zwölf Monatswerte sowie Pflanzenanteile an der Jahresernte.

Die **Regenwasser-Schätzung** verwendet Dachfläche, Tankkapazität und einen einstellbaren Abflussbeiwert. Für den gewählten Monat ruft die App tägliche Niederschlagsdaten über das Open-Meteo-Archiv ab; dafür ist ein gespeicherter Gartenstandort erforderlich. Es gilt `1 mm × 1 m² = 1 Liter`. Fehlende oder noch nicht verfügbare Tageswerte werden nicht als null Regen interpretiert, sondern mit einem verständlichen Hinweis abgelehnt.

Das Tankmodell startet am Monatsanfang mit **0 Litern** und rechnet **ohne Wasserentnahmen**. Es zeigt sammelbaren Ertrag, modellierte Füllstandsentwicklung und Überlauf als Schätzung, nicht als gemessene Tankwerte. Tatsächliche Entnahmen und weitere Zuläufe können das Ergebnis verändern. Die Migration `0020_rainwater_statistics.sql` ergänzt die drei nullable Gartenfelder samt Vollständigkeits- und Werte-Constraint und muss vor dem Deployment angewendet werden, weil die Authentifizierung diese Felder mitliest. Backup und Restore berücksichtigen die Einstellungen; beim Restore älterer Backups ohne diese Felder bleiben vorhandene Regenwasser-Einstellungen erhalten.

## Backup & Export

Unter **Mehr → Backup & Export** lässt sich ein versioniertes JSON-Backup (`gartenapp-backup`, Version 1) herunterladen. Es enthält Garten-Einstellungen, Beete und Layouts, Wege, Pflanzen, Erinnerungen, Tagebuch, Ernten, Saatgut und Foto-Metadaten. Base64-Bilddateien, Passwörter, Sitzungen, API-Keys, Google-Zugangstoken und Google-Sync-Verknüpfungen werden nicht exportiert; die Datei kann trotzdem persönliche Garten-, Tagebuch- und Standortdaten enthalten.

Die Wiederherstellung zeigt zuerst eine Vorschau mit neuen und bereits vorhandenen Einträgen sowie dem Zielraster in Spalten × Zeilen. Der Restore läuft transaktional, verwendet vorhandene Beete und Wege anhand eindeutiger Namen wieder, ergänzt fehlende Daten und überspringt Duplikate. Mehrdeutige Namen oder Layout-Kollisionen blockieren den Import. Es wird nichts gelöscht und standardmäßig nichts überschrieben. Garten-Einstellungen werden nur nach ausdrücklicher separater Auswahl übernommen. Aktuelle Backups enthalten die Rasterdimensionen. Ältere Backups ohne diese Angaben werden anhand des bisherigen Maßstabs oder der Gartenmaße proportional in das 25-cm-Raster umgerechnet; bei positionierten Layouts ohne bekannte alte Feldgröße wird der Import mit einer verständlichen Fehlermeldung abgelehnt. Foto-Metadaten werden ausgewiesen, die fehlenden Bilddateien jedoch nicht wiederhergestellt. Kategorie und Sorte sowie die Saatgut-Verknüpfung von Pflanzen werden über stabile Index-Referenzen im Backup exportiert; Saatgut wird beim Restore vor den Pflanzen aufgelöst. Backup-Dateien sind auf 5 MB begrenzt.

## Gartenkalender, Standort und Wetter

Unter **Kalender** erscheinen empfohlene Aussaat-, Pflanz- und Erntezeiträume aus der Pflanzenbibliothek getrennt von den tatsächlich eingetragenen Pflanz- und Erntedaten. Empfehlungen erscheinen am ersten Tag jedes betroffenen Monats; eigene Erntezeiträume erscheinen an Start und Ende statt an jedem Tag dazwischen. Eigene Erinnerungen, Pflanzdaten und Ernte-Einträge lassen sich direkt im Kalender bearbeiten oder löschen, während automatisierte Bibliotheks-Empfehlungen unverändert bleiben. Die Kulturzeiten sind Richtwerte für Mitteleuropa und hängen im Pflanzenformular am gewählten Pflanzjahr. Eine Übernahme in die Erntefelder erfolgt nur nach einem ausdrücklichen Klick. Erinnerungen werden einzeln ausgewählt und transaktional angelegt; vorhandene Titel–Datum–Typ-Kombinationen und Duplikate innerhalb der Auswahl werden übersprungen.

Unter **Wetter** wird ohne gespeicherten Standort keine Standardstadt angenommen und keine Prognose abgefragt. Die Ortssuche erfordert eine ausdrückliche Einwilligung. Nach der Ortsvorschau muss der Standort separat gespeichert werden; erst danach verwendet die Wetter-API seine Koordinaten. Frostwarnungen nennen bekannte frostempfindliche Pflanzen aus der Bibliothek. Gieß-Empfehlungen werden pro Beet gebündelt und zeigen Wasserbedarf, Bodenfeuchte, Regen und Temperatur als Begründung. Sie ersetzen keine Kontrolle der Erde und berechnen keine vermeintlich exakte Wassermenge.

Die Migration `0008_garden_calendar_weather.sql` ergänzt die nullable Standortfelder am Garten. Vor dem Deployment einer Version mit diesen APIs muss sie auf der Zieldatenbank angewendet sein, weil die Authentifizierung die Standortfelder mitliest.

Die responsiven Screenshots, Interaktionsprüfungen und dokumentierten Daten-/Asset-Lücken liegen unter [Design-Verifikation](docs/design-verification/README.md).

## Lokal starten

```bash
npm install
cp .env.example .env.local
```

Setze in `.env.local` deinen PostgreSQL-/Neon-Connection-String in `DATABASE_URL`. Erzeuge außerdem einen lokalen Master-Key und trage ihn als `API_KEY_ENCRYPTION_KEY` ein:

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"
```

Führe die Migrationen aus und lege danach den ersten Benutzer an. Das Skript fragt das Passwort verdeckt ab:

```bash
npm run db:migrate
npm run db:create-user
npm run dev
```

Der erste Benutzer übernimmt bei einer Bestandsdatenbank sämtliche bisherigen Garten-Daten. Diese kontrollierte Zuordnung ist absichtlich nur über das CLI möglich. Danach können weitere Benutzer über **Konto erstellen** registriert werden; jeder erhält einen eigenen, zunächst leeren Garten.

Öffne [http://localhost:3000](http://localhost:3000) und melde dich an.

## Datenbank

Die SQL-Migrationen liegen in `db/migrations/`. Bereits angewendete Migrationen werden in der Tabelle `schema_migrations` tracked:

```bash
npm run db:migrate
```

**Wichtig für ein Update mit Bestandsdaten:** Sichere zuerst die Datenbank und schalte die alte App während des Updates in den Wartungsmodus. Setze `API_KEY_ENCRYPTION_KEY`, führe `db:migrate` und anschließend genau einmal `db:create-user` aus, bevor die neue Version Schreibzugriffe annimmt. Der Master-Key muss anschließend stabil und geheim bleiben; ohne ihn können gespeicherte API-Keys nicht mehr entschlüsselt werden. Mehrere Gärten pro Benutzer, Mitglieder, Einladungen und Rollen sind nicht Teil dieser Stufe.

## PWA und Offline

Die App kann über das Web-App-Manifest auf dem Startbildschirm installiert werden. Der Service Worker speichert ausschließlich öffentliche statische Dateien und die Offline-Seite. Navigations-, Konto- und Garten-API-Anfragen laufen immer über das Netz; persönliche Daten werden nicht benutzerübergreifend im Cache zwischengespeichert. Bei der Aktivierung werden Cache-Bestände der Vorgängerversion gelöscht. Offline sind daher keine persönlichen Gartendaten verfügbar.

## Saison und Gartentipps

Die kompakte Saisonkarte in der Desktop-Sidebar und die ausführliche Karte auf dem Dashboard für alle Bildschirmgrößen berechnen Jahreszeit, ISO-Kalenderwoche und Fortschritt aus dem aktuellen Datum. Grundlage sind die meteorologischen Jahreszeiten; der Winter wird über den Jahreswechsel hinweg berechnet. Die Sidebar zeigt einen monatlichen Tipp und verlinkt zur vollständigen Karte mit drei Tipps zu Aussaat, Pflanzung, Pflege und Gartenarbeit. Die Empfehlungen gelten allgemein für Mitteleuropa und ersetzen keine Prüfung der regionalen Witterung. Die separate Wetterseite verknüpft einen freiwillig gespeicherten Standort mit Warnungen und den vorhandenen Pflanzen.

## Gartenplan-Import

Unter **Mehr → Plan-Import** kannst du einen Gartenplan aus einer externen KI übernehmen:

1. Den [Interview-Prompt](public/gartenplan-ki-prompt.md) herunterladen und bei deiner KI einfügen.
2. Das Interview führen und die erzeugte `gartenplan.json` herunterladen. Falls deine KI keine Datei anhängt, kannst du die JSON-Antwort auch selbst als `gartenplan.json` speichern.
3. Die Datei unter **Gartenplan importieren** hochladen und die Vorschau prüfen.
4. Nur die gewünschten neuen Einträge importieren. Vorhandene Beete können wiederverwendet werden; Duplikate werden standardmäßig übersprungen.

Die [Beispiel-JSON](public/gartenplan-beispiel.json) zeigt das Format und kann direkt zum Testen hochgeladen werden. Importdateien dürfen höchstens 1 MB groß sein. Die Vorschau speichert noch nichts; der ausgewählte Import läuft anschließend transaktional.

## KI-Analyse (BYOK)

Die Pflanzenanalyse, die Diktierfunktion und der Foto-Planassistent verwenden denselben benutzerbezogenen Mistral-API-Key. Unter **Mehr → Konto** kannst du ihn speichern, ersetzen oder löschen. Die App verschlüsselt ihn serverseitig mit AES-256-GCM; der Klartext wird weder an den Browser zurückgegeben noch in Requests an die App-Routen übertragen. Erst die serverseitige KI-Route entschlüsselt ihn für die Weiterleitung an Mistral.

Ein Key aus der alten localStorage-Speicherung wird nicht automatisch übernommen. Die Konto-Seite bietet eine ausdrückliche Migration an und löscht die lokale Kopie erst nach erfolgreicher serverseitiger Speicherung. Alternativ kann sie verworfen werden.

Die Anmelde-, Registrierungs- und Foto-Analyse-Routen besitzen ein instanz-lokales Rate-Limit. Bei einem Deployment mit mehreren Instances sollte dieses für einen verlässlichen Schutz durch ein gemeinsames, persistentes Rate-Limit ersetzt werden.

## Checks

```bash
npm run typecheck
npm run lint
npm run test
npm run build
```
