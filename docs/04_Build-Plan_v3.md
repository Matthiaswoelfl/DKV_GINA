# Portfolio-Dashboard APKV – Build-Plan v3 (Klick-Prototyp)

Stand 10.12.2026 · Grundlage: Lastenheft „KI-gestütztes QBR- und Portfolio-Tool“ V1.1 (Alina), Notizen aus dem Termin vom 10.12.2026, Build-Plan v2 vom 08.12.2026

Kennzeichnung: [INPUT] entschieden · [ANNAHME] Arbeitshypothese, gilt bis zur Bestätigung · [OFFEN] mit Alina zu klären · [SIMULIERT] im Prototyp nur angedeutet, echte Anbindung folgt später

## 0 Entscheidungen für v3

| Nr. | Entscheidung | Quelle |
| --- | --- | --- |
| E-1 | Gebaut wird ein **Klick-Prototyp**: eine HTML-Datei, läuft auf einem Rechner ohne Server. Mehrere Geräte (Vorstandsmitglieder, Beamer) werden über Browser-Tabs und „Ansicht als“ simuliert. | [INPUT] 10.12. |
| E-2 | Das Tool hat **drei Module**: A Bewertung, B Tracking, C Bi-Weekly Business Review (BWR). Zwischen ihnen wird **oben in der Kopfzeile** gewechselt. | Lastenheft 13.1, [INPUT] |
| E-3 | **Rechte pro Rolle, anpassbar pro Person.** Je Modul: ausgeblendet, lesen, ändern, steuern. Ein ausgeblendetes Modul erscheint nicht im Umschalter. | [INPUT] |
| E-4 | **Übersicht im Tracking nach Alinas Skizze** (Lastenheft 6.5), ohne Spalte für Verantwortliche (Jira-Betriebsvereinbarung). | [INPUT] |
| E-5 | **Bausteine aus v2 bleiben erhalten**: Meilensteine, Plan/Gantt, Projektplan, Risiken, Budget je Vorhaben, KPIs, Statusberichte, Abhängigkeiten, Pflegehinweise, Änderungsprotokoll. Workstreams heißen jetzt **Epics** (Team-Beiträge), ihre Funktionen bleiben. | [INPUT] |
| E-6 | **Outlook, Jira und Confluence werden nur angedeutet.** Alles, was später versendet oder nach Jira geschrieben würde, landet im **Freigabe-Ausgang** mit Vorschau. Nichts verlässt die Datei. | [INPUT] |
| E-7 | **KI-Funktionen werden regelbasiert simuliert** und als „KI-Entwurf (simuliert)“ gekennzeichnet. | Lastenheft 9, [ANNAHME] |
| E-8 | **Alles ist im Dashboard ergänzbar.** Felder, die später aus Jira kommen, tragen ein Jira-Symbol; ihre Änderung erzeugt einen Eintrag „Jira schreiben“ im Ausgang. | Notizen, Konflikt C |
| E-9 | **Termine sind ein eigener Bereich** mit drei Feldern je Termin: „Was wird besprochen“, „Was muss diskutiert werden“, „Was steht“. Die VoSi-Roadmap aus v2 geht darin auf. | Notizen |
| E-10 | **Portfolio-KPIs** über alle Vorhaben, einschließlich Finanz-KPIs und Budget APKV gesamt. Welche KPIs gelten, ist [OFFEN]. | Notizen, Lastenheft 6.3 |
| E-11 | **Transkripte und Dokumente** lassen sich an Terminen und Vorhaben hochladen und erscheinen im Verlauf. Nicht an der Vorstandsbewertung, keine KI-Auswertung. | Notizen, Konflikt A |
| E-12 | **Kein PowerPoint.** Das Dashboard ist die einzige Quelle. Dafür gibt es einen Präsentationsmodus. | Notizen |
| E-13 | **Prozessleiste** unter der Kopfzeile zeigt den QBR-Zyklus und den aktuellen Schritt. Sie ist der erste Baustein der langfristigen Prozessvisualisierung. | Notizen (Vision) |
| E-14 | Status heißt **Auf Kurs / Beobachten / Kritisch** und wird **automatisch aus der Confidence** gebildet. Die Portfoliomanagerin kann ihn mit Pflicht-Begründung übersteuern. | Lastenheft 6.4 |
| E-15 | Titel: **„Portfolio-Dashboard \| APKV \| QBR Q1 2027“** mit Allianz-Logo. | Lastenheft-Skizze |

## 1 Auftrag und Lieferergebnis

Gebaut wird **eine eigenständige HTML-Datei** `qbr-tool-prototyp.html`. Sie zeigt Alina, dem Management und dem Vorstand, wie das QBR-Tool aussehen und sich bedienen lassen wird, mit realistischen Dummy-Daten. Sie ist kein Produktivsystem: keine echten Daten, keine echten Verbindungen, keine echten Rechte.

**Was der Prototyp zeigen muss:**

1. Eine Vorstandsbewertung von Anfang bis Ende durchspielen, mit fünf simulierten Vorstandsmitgliedern und Beamer-Ansicht (Modul A).
2. Den Stand aller Vorhaben auf einen Blick sehen und bis ins Detail aufklappen (Modul B).
3. Einen BWR vorbereiten, durchführen und dokumentieren (Modul C).
4. Alle wichtigen Termine des Zyklus mit Inhalten und Ergebnissen sehen.
5. Zeigen, welche Mails und Jira-Änderungen das Tool später erzeugen würde und wie die Freigabe funktioniert.
6. Rechte so einstellen, dass eine Rolle zum Beispiel nur ein Modul sieht.

**Primäre Nutzerin** ist die Portfoliomanagerin APKV (Lastenheft 1.2). Alle Abläufe richten sich nach ihr.

**Wie dieser Plan zu nutzen ist:** Abschnitte 3 bis 15 sind die Spezifikation, Abschnitt 16 die Bauschritte, Abschnitt 17 die Abnahme. Den Plan einem Coding-Agenten vollständig übergeben und Schritt für Schritt liefern lassen. Die Bausteine aus v2 sind in v2 näher beschrieben. Bei Detailfragen zu Risiken, Budget je Vorhaben, Gantt und KPIs gilt v2, sofern dieser Plan nichts anderes sagt.

## 2 Quellen

| Quelle | Was daraus übernommen wird |
| --- | --- |
| Lastenheft V1.1 (Dezember 2026) | Module A, B, C, Rollen, Sichtrechte, Ampelregeln, BWR-Anlässe, Decision Log, Grundprinzipien, Abnahmekriterien 13.2 |
| Notizen Termin 10.12.2026 | Termine mit drei Feldern, Portfolio-KPIs, alles ergänzbar, Transkripte, kein PPTX, Prozessvisualisierung |
| Build-Plan v2 (08.12.2026) | Technik, Design, Datenmodell und Logik für Meilensteine, Plan, Risiken, Budget je Vorhaben, KPIs, Statusberichte, Abhängigkeiten, Protokoll |
| Abgleich Lastenheft gegen v2 (10.12.2026) | Lücken, Widersprüche, Fragen |
| Projektordner `PMO-Dashboard_AZ` | Tokens, Schriften, Logo, vorhandener Code als Ausgangsbasis |

## 3 Grundprinzipien

Die vier Grundprinzipien des Lastenhefts gelten im Prototyp sichtbar, auch wenn Jira und Outlook nur simuliert sind.

1. **Ein Datenbestand.** Jedes Objekt existiert einmal. Alle Ansichten lesen denselben Bestand. Es gibt keinen Folienexport (E-12).
2. **Jira ist führend (später).** Felder, die später aus Jira kommen, tragen das Jira-Symbol. Ändert man sie im Dashboard, entsteht ein Ausgangseintrag „Jira schreiben“. Alles andere lebt nur im Dashboard (E-8).
3. **Human in the Loop.** Nichts wird „versendet“ oder „nach Jira geschrieben“ ohne Freigabe im Ausgang. Jede Freigabe wird mit Zeit und Person protokolliert. Sammelfreigabe ist möglich.
4. **Jira-Betriebsvereinbarung.** Auswertungen beziehen sich nur auf Vorhaben, nie auf Personen. Keine Rankings oder Vergleiche zwischen Teams oder Personen. Der Lieferstand wird je Einheit gezeigt, nie je Person. Simulierte KI-Texte machen keine Aussagen über Personen oder Teams.
5. **Transparenz als Standard.** Alle sehen alles, außer der Rangfolge vor der Freigabe und den Einzelstimmen des Vorstands (Abschnitt 7.3).
6. **Abgeleitetes wird nie gespeichert.** Status, Rangfolge, Durchschnitte, Fortschritt, Anlässe, Zähler und Ampeln werden beim Anzeigen berechnet (wie in v2).
7. **Stimmgeheimnis.** Einzelstimmen werden ohne Personenbezug gespeichert (Platz 1–5, nach Abschluss nur noch als anonyme Werteliste) und nur live gezeigt.
8. **Alle Inhalte sind Dummys.** Texte beginnen mit „[Dummy]“. Ein dauerhafter Hinweis in der Fußzeile lautet: „Klick-Prototyp mit Beispieldaten. Keine echten Daten eingeben.“

## 4 Technische Vorgaben

Grundlage ist v2, Abschnitt 4. Unterschiede und Ergänzungen:

| Thema | Vorgabe |
| --- | --- |
| Auslieferung | Eine HTML-Datei ohne Bibliotheken, offline lauffähig, CSP wie in v2. Zielgröße unter 900 KB. |
| Daten | `localStorage`, Schlüssel `qbr-tool-prototyp-v1`. Dateien (Transkripte) in **IndexedDB**, je Datei höchstens 10 MB. Export und Import als JSON; Dateien werden beim Export als Base64 mitgegeben (Schalter „mit Dateien“). |
| Mehrere Tabs | Tabs derselben Datei bleiben über `BroadcastChannel` (Ersatz: `storage`-Ereignis) synchron. So zeigen Beamer-Tab und Abstimmungs-Tabs live dieselbe Sitzung. |
| Geräte-Simulation | Persönliche Links werden als Adressen `#/a/stimme/<token>` erzeugt. Öffnet man einen in einem neuen Tab, erscheint die Abstimmungsansicht des Vorstandsmitglieds. Die Beamer-Ansicht liegt unter `#/a/leinwand`. |
| Navigation | Hash-Router; erste Ebene ist das Modul: `#/a/…`, `#/b/…`, `#/c/…`, dazu `#/termine`, `#/ausgang`, `#/admin`. |
| Code-Aufbau | wie v2: `model`, `store`, `rechte`, `ui`, `views` (je Modul ein Unterordner), `app`. Quelltext als Ordner gepflegt und per Skript zur einen Datei gebündelt. |
| Zeit | Ein **Demo-Datum** ist einstellbar (Admin), Vorgabe ist das echte Datum. Damit lassen sich alle Phasen des Zyklus vorführen (z. B. „heute = 11.01.2027“). |
| Sprache | Deutsch; Begriffe „Rahmen-Initiative“, „Vorhaben“, „Epic“ zentral austauschbar. |

## 5 Design

Allianz-Design wie in v2, Abschnitt 5 (Tokens, Allianz Neo, Ampeln mit Farbe, Symbol und Text, WCAG 2.1 AA). Statuswerte und Farben:

| Status | Farbe | Symbol |
| --- | --- | --- |
| Auf Kurs | Grün `#0B6B45` auf `#E3F4EC` | ● |
| Beobachten | Gelb `#7A4800` auf `#FFF4E0` | ▲ |
| Kritisch | Rot `#A5201A` auf `#FDECEA` | ■ |

**Kopfzeile** (Allianz-Blau, fixiert, eine Zeile):

```
┌──────────────────────────────────────────────────────────────────────────────────────┐
│ [Allianz] │ Portfolio-Dashboard | APKV | QBR Q1 2027   [Bewertung][Tracking][BWR]    │
│                                       Termine · Ausgang (3) · Admin · Ansicht als: ▾ │
├──────────────────────────────────────────────────────────────────────────────────────┤
│ Review ✓ ─ QBR-Bewertung ● 11.01. ─ Planung ─ Big Room ─ Retro ─ Quartal: BWR 1/5    │
├──────────────────────────────────────────────────────────────────────────────────────┤
│ Tracking:  Übersicht · Vorhaben · Projektplan · Portfolio-KPIs                       │
└──────────────────────────────────────────────────────────────────────────────────────┘
```

- **Modul-Umschalter:** Segmentschalter mit drei Knöpfen „A Bewertung“, „B Tracking“, „C BWR“; das aktive Modul ist hervorgehoben. Ohne Recht fehlt der Knopf. Hat eine Rolle nur ein Modul, entfällt der Umschalter, und der Modulname steht als Text da. Tastatur: `Alt+1/2/3`.
- **Rechts in der Kopfzeile:** Termine, Ausgang mit Zahl offener Einträge (nur mit Recht), Admin (nur Admin), „Ansicht als“ (Person wählen).
- **Prozessleiste** (E-13): Schritte des Zyklus als Kette; erledigte mit Haken, aktueller hervorgehoben (nach Demo-Datum), Klick öffnet das passende Modul oder den Termin. Steht auf jeder Seite, einklappbar.
- **Modul-Tabs:** zweite Leiste je Modul (Abschnitte 9 bis 11).
- **Neue Bausteine:** Abstimmungskarte (große Knöpfe A–D bzw. 1–10), Aufdeck-Animation (ohne Bewegung bei `prefers-reduced-motion`), Sparkline, Timebox-Uhr, Ausgangskarte mit Vorschau, Jira-Symbol, Datei-Chip, Präsentationsmodus.
- **Präsentationsmodus** (E-12): Vollbild, Kopfzeile ausgeblendet, Schrift 125 %, Blättern mit Pfeiltasten. Verfügbar für Übersicht B, Agenda C, Bewertungsbogen A und jeden Termin.

## 6 Aufbau und Navigation

| Adresse | Ansicht | Modul |
| --- | --- | --- |
| `#/` | Startseite der Rolle (erstes erlaubtes Modul) | – |
| `#/a/sitzung` | Sitzungssteuerung | A |
| `#/a/pitches` und `#/a/pitches/<id>` | Pitches, Lesevorlage | A |
| `#/a/rangfolge` | Rangfolge | A |
| `#/a/bogen` | Bewertungsbogen | A |
| `#/a/leinwand` | Beamer-Ansicht | A |
| `#/a/stimme/<token>` | Abstimmungsansicht eines Vorstandsmitglieds | A |
| `#/b/uebersicht` | Portfolio-Übersicht | B |
| `#/b/vorhaben` und `#/b/vorhaben/<id>/<reiter>` | Vorhabenliste und Detailseite | B |
| `#/b/projektplan` | Projektplan (Gantt) | B |
| `#/b/kpis` | Portfolio-KPIs und Budget APKV | B |
| `#/c/uebersicht` | BWR-Termine des Quartals | C |
| `#/c/bwr/<termin-id>/<schritt>` | Vorbereitung, Themen, Agenda, Live, Ergebnis | C |
| `#/c/einreichen` | Formular Themeneinreichung | C |
| `#/c/decisionlog` | Decision Log | C |
| `#/c/doku` | Dokumentation nach Quartal und Termin | C |
| `#/termine` und `#/termine/<id>` | Kalender und Termin | übergreifend |
| `#/ausgang` | Freigabe-Ausgang | übergreifend |
| `#/admin/…` | Rechte, Personen, Einstellungen, Stammdaten | Admin |

Ohne Recht auf ein Modul führt dessen Adresse zur Seite „Kein Zugriff“ mit Verweis auf die Startseite. Brotkrumen, Browser-Zurück und teilbare Adressen wie in v2.

## 7 Rollen und Rechte

### 7.1 Rollen und Standardrechte

Rechtestufen je Modul: **ausgeblendet** · **lesen** · **ändern** (Inhalte anlegen und bearbeiten) · **steuern** (Sitzungen führen, freigeben, Rangfolge umsetzen).

| Rolle | A Bewertung | B Tracking | C BWR | Termine | Ausgang | Admin |
| --- | --- | --- | --- | --- | --- | --- |
| Admin | steuern | ändern | steuern | ändern | freigeben | ja |
| Portfoliomanagerin | steuern | ändern | steuern | ändern | freigeben | nein |
| Vorstand | abstimmen (nur live), lesen | lesen | lesen, Thema einreichen | lesen | – | nein |
| EMT | Ergebnis nach Freigabe | lesen | lesen, Thema einreichen | lesen | – | nein |
| Tribe Lead / Tribe Manager / PO | Ergebnis nach Freigabe | ändern (Confidence, Epics, Aufgaben der eigenen Einheit) | lesen, Thema einreichen | lesen | – | nein |
| Einheit ohne Tribe | Ergebnis nach Freigabe | ändern (wie Tribe) | lesen, Thema einreichen (Formular) | lesen | – | nein |
| Agile Master / Agile Coach | Ergebnis nach Freigabe | lesen | lesen | lesen | – | nein |
| Alle weiteren (Lesende) | Ergebnis nach Freigabe | lesen | lesen | lesen | – | nein |

Zusätzlich aus dem Lastenheft (3.2): Team-Backlogs (Aufgaben) sieht eine Tribe-Rolle nur für die eigene Einheit, Einheiten ohne Tribe sehen keine Team-Backlogs.

### 7.2 Einstellen (Admin)

- **Seite „Rechte“:** Matrix Rolle × Bereich (A, B, C, Termine, Ausgang) mit Auswahl je Zelle. Änderungen wirken sofort.
- **Seite „Personen“:** Person anlegen (Name, Rolle, Einheit), und je Modul die Rolle übersteuern („wie Rolle“ / eigene Stufe). Übersteuerte Zellen sind markiert.
- **Beispiel aus dem Auftrag:** Rolle oder Person auf „nur Modul C“ stellen, also A und B ausgeblendet. Der Umschalter verschwindet, die Startseite ist C.
- **Regeln:** Mindestens eine Person mit Admin. Die Rolle Vorstand hat in A immer „abstimmen“, das ist nicht abwählbar. Das Stimmgeheimnis (7.3) lässt sich nicht über Rechte aushebeln.
- **„Ansicht als“:** wechselt die simulierte Person. Ein Hinweis bleibt sichtbar: „Vorschau. In dieser Datei sind Rechte nicht geschützt.“

### 7.3 Stimmgeheimnis und Freigabe der Rangfolge (Lastenheft 3.3)

- Vor der Freigabe sehen die Rangfolge nur die Portfoliomanagerin, Admin und die Abstimmungsansichten der aktiven Sitzung. Alle anderen sehen „Rangfolge wird nach dem EMT-Kreis freigegeben“.
- Einzelstimmen sind nur live sichtbar (Leinwand nach Aufdecken, Steuerung); in Bogen, Doku, Export und simulierten KI-Texten erscheinen nur Kategorie, Durchschnitt und Begründung.
- Die Freigabe ist ein bewusster Klick der Portfoliomanagerin mit Bestätigung, protokolliert.

## 8 Datenmodell

Alle Datensätze tragen `id`, `version`, `geaendertAm`, `geaendertVon` (wie v2). Präfix plus dreistellige Nummer. Felder mit **(J)** kommen später aus Jira und tragen in der Oberfläche das Jira-Symbol.

```
Rahmen-Initiative
 └─ Vorhaben (Pitch, Bewertung, Status) ──┬─ Epic (Team-Beitrag, Einheit) ── Aufgabe
                                          ├─ Confidence-Wert (je Epic und Stichtag)
                                          ├─ Meilenstein · Risiko · Budget (+Monatswerte) · Statusbericht
                                          ├─ KPI-Zuordnung ──▶ KPI (Portfolio-Katalog) ── KPI-Wert
                                          ├─ Abhängigkeit (auf anderes Vorhaben)
                                          └─ Dokument (Transkript, Protokoll)
Termin (alle Typen) ──┬─ Bewertungssitzung ── Stimme (anonym) → Bewertung je Vorhaben
                      ├─ BWR-Thema ── Ergebnis
                      ├─ Decision-Log-Eintrag
                      └─ Dokument
Budget APKV (+Monatswerte) · Ausgang · Person · Rollenrechte · Einstellungen · Protokoll
```

| Art (Schlüssel) | Präfix | Wichtigste Felder | Regeln |
| --- | --- | --- | --- |
| Rahmen-Initiative (`rahmen`) | RI | titel, beschreibung, jiraKey (J) | titel Pflicht |
| Vorhaben (`vorhaben`) | VH | rahmenId, titel (J), herkunft (jira / formular), jiraKey (J), einreichendeEinheit, **Pitch:** ausgangslage, outcome (mit zielwert, zieldatum), belege, abhaengigkeitenText, beitragTeams, fragenVorstand; planAufwandPT (J, Excel), phase, aktuellerStand, fertigstellung, spoke, projektmanager, statusOverride {wert, begruendung, von, am}, aktiv | titel, rahmenId; Pitch-Felder im Prototyp optional, Hinweis bei leeren Pflichtfeldern (Lastenheft 8.1) |
| Epic (`epics`, früher Workstream) | EP | vorhabenId, titel (J), einheit, start, ende, status (offen / in-arbeit / erledigt) (J), zugesagt (im QBR, J), neuerScope (berechnet: angelegt nach Commitment-Datum), tshirt (S–XL, Ausbau 2), fortschrittsmodus, fortschrittManuell | einheit Pflicht; Rest wie Workstream v2 |
| Aufgabe (`aufgaben`) | AUF | wie v2, Bezug epicId | wie v2 |
| Confidence-Wert (`confidence`) | CW | epicId, stichtag (Datum), terminId (BWR), wert (100 / 80 / 50 / 20 / 0) (J), erfasstAm | nur die fünf Stufen; ein Wert je Epic und Stichtag |
| Meilenstein, Risiko, Budget, Budgetwert, Statusbericht, Abhängigkeit | wie v2 | wie v2, Bezug vorhabenId; Meilenstein mit terminId (statt vosiId) | wie v2 |
| KPI (`kpis`) | KPI | titel, art (Finanz / Ziel / Budget / Sonstige), ebene (Portfolio / Vorhaben), einheit, richtung, zielwert, zieltermin, quelle, verantwortlicheEinheit | titel eindeutig |
| KPI-Wert (`kpiwerte`) | KW | kpiId, vorhabenId (leer = Portfolio), monat, wert | ein Wert je KPI, Bezug und Monat |
| KPI-Zuordnung (`kpizuordnungen`) | KZ | vorhabenId, kpiId, beitrag (Text), ausgangswert, zielwert | wie v2 |
| Budget APKV (`budgetapkv`) | BA | jahr, freigegeben; Monatswerte plan, ist | ein Datensatz je Jahr |
| Termin (`termine`) | TER | typ, titel, start, ende (Datum und Uhrzeit), quartal, ort, **besprochen** (Liste), **diskutieren** (Liste), **steht** (Liste), vorhabenIds, notiz | typ aus Stammwerten; Einträge in „steht“ erzeugen auf Klick einen Decision-Log-Eintrag |
| Bewertungssitzung (`sitzungen`) | BS | terminId, teilnehmer [{platz 1–5, anzeigename, token, pause}], schwelle (Vorgabe 4), status (vorbereitet / laufend / sanity-check / abgeschlossen / freigegeben), aktuellesVorhabenId, freigegebenAm, freigegebenVon | eine Sitzung je QBR |
| Stimme (`stimmen`, flüchtig) | ST | sitzungId, vorhabenId, platz, runde (kategorie / score-1 / score-2 …), wert | wird beim Abschluss eines Vorhabens zu anonymen Wertelisten verdichtet und gelöscht |
| Bewertung (`bewertungen`) | BW | vorhabenId, sitzungId, kategorie (J), kategorieEinstimmig, kategorieBegruendung, runden [[Werte ohne Platz]], durchschnitt (J), demoBedarf, demoTerminId, rangUrsprung, rangFinal, abgeschlossen | Score nur bei B, C, D |
| BWR-Thema (`themen`) | TH | terminId, vorhabenId, anlass, quelle (automatisch / eingereicht / Vorstand), confidence, aenderung, vorschlag, art (Entscheidung / Feedback), vorstandNoetig, pruefung {ziel: BWR / Vorstandssitzung, grund}, minuten, reihenfolge, einheiten, status (vorgeschlagen / auf Agenda / aussortiert / behandelt / vertagt), ergebnis {einwand, runden, angenommen, feedback} | vorhabenId Pflicht (Lastenheft 7.4) |
| Decision Log (`decisionlog`) | DL | datum, quelle (QBR-Bewertung / Rangänderung / BWR / Termin), terminId, vorhabenId, themaId, art (Entscheidung / Feedback / Entscheidungsbedarf), entscheidung, begruendung, umsetzendeEinheit, frist, watchlist, status (offen / umgesetzt), jiraRelevant | begruendung Pflicht; keine Personen, nur Einheiten [ANNAHME, OFFEN] |
| Dokument (`dokumente`) | DOK | bezug (terminId oder vorhabenId), art (Transkript / Protokoll / Sonstiges), dateiname, typ, groesse, blobKey, hochgeladenAm, hochgeladenVon | höchstens 10 MB; Typen txt, md, docx, pdf; nicht an Terminen vom Typ „QBR-Bewertung“ |
| Ausgang (`ausgang`) | AUS | art (Outlook-Mail / Outlook-Termin / Jira schreiben / Confluence-Seite), betreff, empfaenger (Rollen, Einheiten, Platzhalter), inhalt, bezug, erzeugtDurch (Regel / KI-Entwurf simuliert / Person), status (Entwurf / freigegeben / verworfen), freigegebenAm, freigegebenVon | Freigabe nur mit Recht |
| Person (`personen`) | PER | name, rolle, einheit, rechteOverride {bereich: stufe} | mindestens ein Admin |
| Rollenrechte (`rollenrechte`) | – | rolle × bereich → stufe | Standard aus 7.1 |
| Einstellungen (`einstellungen`) | – | titel, quartal, demoDatum, schwellen (Abschnitt 14), timeboxMin/Max, bwrDauer, endphaseWochen | – |
| Protokoll (`protokoll`) | – | zeit, person, objekt, feld, alt, neu, freigabe (ja/nein) | wie v2 |

**Termin-Typen** (Stammwerte): Review-Woche, QBR-Bewertung, Sanity-Check, EMT-Kreis, Quartalsplanung, Big Room Planning, Retro, BWR, Vorstandssitzung, Sonstiges.

## 9 Modul A – Bewertung durch den Vorstand

Ziel: Eine Bewertungssitzung lässt sich vollständig durchspielen, ohne Nacharbeit (Lastenheft 5, 13.2).

### 9.1 Tabs

| Tab | Inhalt |
| --- | --- |
| Sitzung | Steuerung für die Portfoliomanagerin; für den Vorstand die eigene Abstimmungskarte |
| Pitches | Alle Vorhaben der Sitzung im einheitlichen Format, Herkunft nicht erkennbar; Lesevorlage je Pitch |
| Rangfolge | A oben, dann B, C, D nach Durchschnitt; Gleichstand markiert; Verschieben per Knopf |
| Bewertungsbogen | automatisch befüllt: Kategorie, Score, Demo-Termin, Begründung je Vorhaben; Präsentationsmodus |

### 9.2 Vorbereitung

1. Termin „QBR-Bewertung“ wählen, Sitzung anlegen, Vorhaben auswählen (Vorgabe: alle aktiven, nicht bewerteten).
2. Teilnehmende Mitglieder festlegen (Platz 1–5, Anzeigename „Vorstandsmitglied n“).
3. „Links erzeugen“ legt je Mitglied einen Ausgangseintrag „Outlook-Mail“ mit persönlichem Link an [SIMULIERT]. In der Vorschau ist der Link klickbar und öffnet die Abstimmungsansicht in einem neuen Tab.
4. „Leinwand öffnen“ öffnet `#/a/leinwand` in einem neuen Tab.

### 9.3 Ablauf je Vorhaben (7 Schritte)

| Schritt | Steuerung (Portfoliomanagerin) | Abstimmungsansicht (Vorstand) | Leinwand |
| --- | --- | --- | --- |
| 1 Aufrufen | wählt das nächste Vorhaben | sieht die Lesevorlage | zeigt Titel und Lesevorlage |
| 2 Kategorie | sieht „3 von 5 abgestimmt“ | wählt A, B, C oder D verdeckt | Fortschritt, keine Werte |
| 3 Einigung | bei Einstimmigkeit automatisch übernommen; sonst Kategorie wählen plus Pflicht-Begründung | sieht aufgedeckte Kategorien | deckt auf, sobald alle abgestimmt haben |
| 4 Score (nur B, C, D) | sieht Fortschritt | wählt 1–10 verdeckt | deckt Einzelwerte und Durchschnitt auf |
| 5 Abweichung | bei Spanne ≥ Schwelle Markierung „Starke Abweichung“, Knopf „Neue Runde“ | kann erneut abstimmen | zeigt Runde 2; es zählt die letzte Runde |
| 6 Demo | Demo-Bedarf ja/nein, Zeitpunkt (z. B. „nach 6 Wochen“); das Tool schlägt den passenden BWR-Termin vor | – | zeigt Demo-Termin |
| 7 Abschließen | „Abschließen und weiter“ | – | springt zum nächsten |

- **Pause:** Mitglied auf „Pause / nimmt nicht teil“ setzen; es wird ab sofort nicht abgewartet und zählt nicht zum Durchschnitt; Rückkehr ab dem nächsten Vorhaben. Keine Enthaltung.
- **Demo-Hilfe** [nur Prototyp]: In der Steuerung gibt es „Stimmen simulieren“ (zufällige oder vorgegebene Werte für alle offenen Plätze), damit die Sitzung allein vorführbar ist.

### 9.4 Rangfolge, Sanity-Check, Freigabe

- Automatische Rangfolge nach Abschluss aller Vorhaben: A oben ohne Sortierung, dann B, C, D jeweils nach Durchschnitt absteigend. Gleichstand wird markiert.
- **Verschieben** (Gleichstand, Sanity-Check, später): nur Portfoliomanagerin, mit Pflicht-Begründung; erzeugt einen Decision-Log-Eintrag (Quelle „Rangänderung“).
- **Kategorienwechsel:** B, C, D untereinander → neue Score-Runde; nach A → Score entfernt (intern gespeichert); von A → neue Score-Runde.
- Ursprüngliche und finale Rangfolge werden gespeichert, beide sind im Bogen sichtbar.
- **Sanity-Check:** Status „sanity-check“, gleiche Verschiebe-Funktion, danach „Rangfolge final“.
- **Freigabe** nach dem EMT-Kreis: Klick mit Bestätigung → Rangfolge für alle sichtbar; Ausgangseinträge „Jira schreiben“ (Kategorie, Score je Vorhaben) und eine „Outlook-Mail“ an alle Einheiten mit dem Ergebnis werden als Entwurf angelegt [SIMULIERT].

## 10 Modul B – Tracking und Dashboard

### 10.1 Tabs

| Tab | Inhalt |
| --- | --- |
| Übersicht | Portfolio-Sicht nach Alinas Skizze (10.2) |
| Vorhaben | Liste aller Vorhaben, gruppiert nach Rahmen-Initiative, mit Suche und Filtern; Detailseite (10.3) |
| Projektplan | Gantt über alle Vorhaben wie v2 (V3), dazu Termine als senkrechte Linien |
| Portfolio-KPIs | KPIs über alle Vorhaben und Budget APKV (10.4) |

### 10.2 Übersicht

```
┌────────────────────────────────────────────────────────────────────────────────┐
│ Übersicht · 9 Vorhaben · Stand Stichtag 22.01.2027        [Präsentieren][CSV]  │
│ ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────────┐ ┌───────────────────┐  │
│ │● Auf Kurs│ │▲ Beobach.│ │■ Kritisch│ │ Budget APKV  │ │ Nächster BWR      │  │
│ │    6     │ │    2     │ │    1     │ │ Verbrauch 43%│ │ 26.01.2027        │  │
│ └──────────┘ └──────────┘ └──────────┘ └──────────────┘ └───────────────────┘  │
│ Statuszeile: Nächster BWR in 4 Tagen · 3 Themen vorgeschlagen · 2 Einheiten    │
│              ohne Confidence-Aktualisierung                                    │
│ Vorhaben               Kategorie  Score  Confidence      Fortschritt  Status   │
│ [Dummy] Vorhaben 1.1   A          –      80 % ▁▃▅▅       65 %         ●        │
│ [Dummy] Vorhaben 2.3   B          8,4    50 % ▅▅▃▃       40 %         ▲        │
│ …                                                                              │
│ Portfolio-KPIs (Auswahl)            │ Termine (nächste 8 Wochen)               │
│ Budgetverbrauch 43 % · KPI B …      │ 26.01. BWR · 26.01. Vorstandssitzung …   │
└────────────────────────────────────────────────────────────────────────────────┘
```

- **Kacheln** (Lastenheft 6.5): Auf Kurs, Beobachten, Kritisch (Zahl der Vorhaben), Budget APKV gesamt (Verbrauch in %), Nächster BWR (Datum). Über den Kacheln die Gesamtzahl laufender Vorhaben. Klick auf eine Statuskachel filtert die Liste.
- **Statuszeile:** nächster BWR mit „in x Tagen“, Zahl vorgeschlagener Themen (Klick → C), Zahl der Einheiten ohne Confidence-Aktualisierung seit dem letzten Stichtag (Klick → Vorbereitung in C).
- **Vorhabenliste:** Vorhaben, Kategorie, Score, Confidence (aktueller Wert, kleine Sparkline über die Stichtage des Quartals), Fortschritt in %, Status. Sortierung nach Rangfolge (A, dann nach Score), umschaltbar. Keine Spalte für Verantwortliche. Übersteuerter Status zeigt ein Zeichen „manuell“ mit Begründung als Tooltip. Zeile öffnet die Detailseite.
- **Unter der Liste, zweispaltig:** Portfolio-KPIs (bis zu 4 Kacheln, Auswahl im Tab KPIs) und Termine der nächsten 8 Wochen (Typ, Datum, Klick öffnet den Termin).
- Vor der Freigabe der Rangfolge zeigen Kategorie und Score für Nicht-Berechtigte „nach Freigabe“.

### 10.3 Detailseite eines Vorhabens

Kopf: Brotkrumen (Tracking ▸ Rahmen-Initiative ▸ Vorhaben), Titel, Status-Pill, Kategorie und Score, Knöpfe „Bearbeiten“, „Status übersteuern“, „Präsentieren“.

| Reiter | Inhalt | Herkunft |
| --- | --- | --- |
| Überblick | Pitch-Kurzfassung, Bewertung (Kategorie, Durchschnitt, Begründung, Demo-Termin), Confidence-Verlauf je Epic (größere Sparkline, niedrigster Wert maßgeblich), Fortschritt mit Scope-Linie, Plan-Aufwand in PT, Ziel-KPIs, Ampeln aus v2 als „weitere Signale“ (Zeit, Risiko, Budget), Pflegehinweise, letzte Decision-Log-Einträge, offene BWR-Themen | Lastenheft 6, v2 |
| Pitch | alle Pitch-Felder, bearbeitbar; Hinweis auf leere Pflichtfelder | Lastenheft 8.1 |
| Plan | Gantt des Vorhabens: Epics, Meilensteine, Termine; Meilensteinpflege mit Zuordnung zu einem Termin | v2 |
| Epics | Epics mit Einheit, Zeitraum, Status, zugesagt / neuer Scope, Confidence je Stichtag (eintragbar), Aufgaben (Backlog nach Rechten) | v2 Workstreams, Lastenheft 6.2 |
| Risiken | Register und 5×5-Matrix wie v2 | v2 |
| KPIs | Ziel-KPIs des Vorhabens: Zuordnung, Zielwert, optional Messwerte wie v2 | Lastenheft 6.3, v2 |
| Budget | Budget je Vorhaben wie v2 (Burn-Kurve, Prognose) [OFFEN: Lastenheft sieht nur APKV gesamt vor] | v2 |
| Verlauf | Zeitleiste aus Statusberichten, Decision-Log-Einträgen, BWR-Themen, Statusänderungen und **Dokumenten** (Transkripte) mit Upload-Knopf; Abhängigkeiten; Änderungsprotokoll | v2, Notizen |

### 10.4 Portfolio-KPIs und Budget APKV

- **Budget APKV gesamt:** Jahresfreigabe, Monatswerte Plan und Ist, Verbrauch in %, kumulierte Kurve (wie Burn-Kurve aus v2, aber für die APKV gesamt). Datenquelle später Excel-Import, im Prototyp als „CSV/Excel importieren“ [SIMULIERT: CSV-Import mit Vorschau].
- **KPI-Katalog:** Karten je KPI mit Art (Finanz, Ziel, Budget, Sonstige), Ziel, Ist, Abstand, Trend, Verlauf mit Ziellinie; darunter „Vorhaben, die einzahlen“ mit Link. Anlegen, ändern, Messwert erfassen.
- **Auswahl für die Übersicht:** bis zu 4 KPIs als „auf Übersicht zeigen“ markieren.
- Welche KPIs gelten, ist [OFFEN]. Dummy-KPIs: Budgetverbrauch APKV, Beitragseinnahmen, Verwaltungskostenquote, Kundenzufriedenheit (NPS), jeweils mit „[Dummy]“ gekennzeichnet.

## 11 Modul C – Bi-Weekly Business Review

### 11.1 Tabs

| Tab | Inhalt |
| --- | --- |
| Übersicht | BWR-Termine des Quartals mit Status (geplant, in Vorbereitung, durchgeführt), Zahl der Themen, nächste Schritte |
| BWR (je Termin) | Schritte Vorbereitung → Themen → Agenda → Live → Ergebnis |
| Thema einreichen | Formular (Lastenheft 7.4) |
| Decision Log | alle Einträge aus QBR, BWR, Rangänderungen und Terminen, filterbar, mit Watch-List |
| Dokumentation | nach Quartal, darunter nach Termin; je Termin Agenda, Ergebnisse, Decision Log, Dokumente; für alle lesbar, ohne Personenbezug |

### 11.2 Ablauf je BWR

| Schritt | Inhalt |
| --- | --- |
| **Vorbereitung** | Stichtag (4 Tage vorher) und Erinnerungstermin (7 Tage vorher) anzeigen. Liste je **Einheit**: Confidence aktualisiert ja/nein (fehlt ≠ Rückgang). Knopf „Erinnerung vorbereiten“ → Ausgang: Outlook-Mail an Einheiten [SIMULIERT]. Knopf „Stichtag ziehen“ friert die aktuellen Confidence-Werte als Stichtag ein. |
| **Themen** | Automatisch vorgeschlagene Themen aus den Anlässen (Abschnitt 14.3) plus eingereichte und Vorstandsthemen. Je Thema: Anlass, Quelle, Confidence-Verlauf, Vorschlag. „Themenprüfung (KI-Entwurf, simuliert)“ markiert Governance- und Strategiethemen als „für die Vorstandssitzung“ mit Grund. Aufnehmen, aussortieren, vertagen. |
| **Agenda** | „Agenda-Entwurf (KI-Entwurf, simuliert)“: Reihenfolge nach Entscheidungsbedarf und Schwere des Anlasses, Entscheidung 10 Minuten, Feedback 5 Minuten, Warnung bei mehr als 120 Minuten. Opening-Überblick wird automatisch erzeugt: alle Themen, Confidence-Verlauf je Thema, Änderungen seit dem letzten BWR, Entscheidungsbedarf, Gesamtstatus, Budget APKV. Teilnehmervorschlag je Thema aus den Einheiten der Epics. „Einladungen vorbereiten“ → Ausgang: Outlook-Termine je Zeitfenster [SIMULIERT]. |
| **Live** | Präsentationsmodus mit Timebox-Uhr je Thema (Warnung bei Ablauf). Safe-to-try: „Fundamental Objection?“ Ergebnis eintragen (nein → Vorschlag angenommen; ja → Argumente der Extrempositionen notieren, zweite Runde). Bei Demos Feedback statt Entscheidung. Zuständigkeit: Vorstand entscheidet selbst oder Team verantwortet. Gespeichert wird nur das Ergebnis, nicht wer wie gestimmt hat. |
| **Ergebnis** | „Decision-Log-Entwurf (KI-Entwurf, simuliert)“ aus den Ergebnissen und Notizen der Portfoliomanagerin; prüfen, ändern, übernehmen. Je Eintrag mit Jira-Bezug → Ausgang „Jira schreiben“. Dokumente (Transkript, Protokoll) hochladen. Termin auf „durchgeführt“ setzen. |

### 11.3 Formular „Thema einreichen“

Vorhaben (Auswahl, Pflicht) · Anlass (Auswahl) · aktuelle Confidence (vorbelegt) · Was hat sich geändert? (optional) · Entscheidungsvorschlag des Teams · Art (Entscheidung / Feedback) · Vorstandsentscheidung nötig? (ja/nein) · BWR-Termin (Vorgabe: nächster). Vorstand kann Themen mit Begründung direkt auf die Agenda setzen.

## 12 Termine (übergreifend)

- **Kalender** `#/termine`: Liste und Monatsansicht aller Termine, Filter nach Typ und Quartal. Jeder Typ hat eine Farbe und ein Symbol.
- **Termin-Detail:** Typ, Zeit, Ort, Bezug zu Vorhaben und darunter die drei Felder (E-9):

| Feld | Inhalt |
| --- | --- |
| Was wird besprochen | Themen, Vorhaben, Agenda-Punkte (bei BWR automatisch aus der Agenda) |
| Was muss diskutiert werden | offene Fragen, Entscheidungsbedarf (bei BWR aus Themen mit Art „Entscheidung“) |
| Was steht | Ergebnisse und Entscheidungen; „Ins Decision Log übernehmen“ je Eintrag |

- Dazu Dokumente (Upload, Liste, Anzeige von Text, Download von docx und pdf) und Präsentationsmodus.
- **Upload-Regel** (Konflikt A): nicht bei „QBR-Bewertung“ und „Sanity-Check“; Hinweis beim Upload: „Nur nach Zustimmung von Datenschutz und Betriebsrat mit echten Inhalten nutzen. Keine KI-Auswertung.“
- **Prozessleiste** (5) liest die Termine: Der aktuelle Schritt ergibt sich aus dem Demo-Datum.

## 13 Simulierte Anbindungen

| Anbindung | Darstellung im Prototyp |
| --- | --- |
| **Freigabe-Ausgang** `#/ausgang` | Liste aller Entwürfe mit Art, Betreff, Empfänger, Bezug, Herkunft (Regel / KI-Entwurf / Person). Vorschau wie eine Mail, ein Kalendertermin oder ein Jira-Diff (Feld, alt, neu). Einzeln oder gesammelt freigeben oder verwerfen. Nach Freigabe: Status „freigegeben (simuliert, nicht versendet)“, Protokolleintrag. |
| **Outlook** | Erinnerungen, Einladungen, Bewertungslinks, Ergebnismails nur als Ausgangseinträge. |
| **Jira** | Jira-Symbol an Feldern (J). Änderung erzeugt „Jira schreiben“. Knopf „Aus Jira aktualisieren“ ist sichtbar, zeigt aber „Anbindung folgt“. |
| **Confluence** | Dokumentation eines BWR kann als „Confluence-Seite“ in den Ausgang gelegt werden (Vorschau der Seite) [ANNAHME]. |
| **KI-Entwürfe** | Agenda, Themenprüfung, Decision Log und Bewertungsbogen werden regelbasiert erzeugt. Kennzeichnung „KI-Entwurf (simuliert)“ bzw. beim Bogen „automatisch (ohne KI)“. Immer bearbeitbar, nie automatisch übernommen. |
| **Importe** | Excel-Jahrespriorisierung (Vorhaben-ID, Bezeichnung, PT) und Budget APKV als CSV-Import mit Spaltenzuordnung und Vorschau (Muster: Jira-Import aus v2). |

## 14 Berechnungen

### 14.1 Confidence und Status (Lastenheft 6.2, 6.4)

- Stufen 100 / 80 / 50 / 20 / 0. Verlauf je Epic über die Stichtage des Quartals; Neustart mit jedem QBR (Ausgangswert = Wert im QBR).
- **Confidence des Vorhabens** = niedrigster aktueller Wert seiner Epics.
- **Endphase** = letzte 4 Wochen des Quartals [ANNAHME, einstellbar].
- **Status je Vorhaben**, erste zutreffende Regel gewinnt (je Epic geprüft, schlechtestes Ergebnis zählt):

| Status | Regel |
| --- | --- |
| Kritisch | Rückgang > 20 Punkte zum letzten Stichtag · Wert 0 % · Wert 20 % in der Endphase |
| Beobachten | Rückgang genau 20 Punkte (100 → 80) · Wert 20 % · Wert 50 % in der Endphase |
| Auf Kurs | sonst |

- Kein Wert am Stichtag: letzter Wert gilt, Kennzeichnung „nicht aktualisiert“, kein Rückgang.
- **Übersteuerung:** Portfoliomanagerin setzt einen Status mit Pflicht-Begründung; sichtbar als „manuell“; gilt bis zum nächsten Stichtag [ANNAHME].
- Termine und Aufwand fließen im Prototyp nicht ein (Lastenheft 6.4). Die v2-Ampeln Zeit, Risiko und Budget erscheinen nur als „weitere Signale“ auf der Detailseite.

### 14.2 Fortschritt (Lastenheft 6.3)

- **Fortschritt** = erledigte Epics ÷ im QBR zugesagte Epics × 100.
- **Neuer Scope** = Epics, die nach dem Commitment angelegt wurden. Sie zählen getrennt („+2 neuer Scope“) und erscheinen als Scope-Linie im Verlauf.
- Fortschritt je Epic aus Aufgaben wie v2 (für die Detailseite).

### 14.3 BWR-Anlässe (Lastenheft 7.3)

| Anlass | Regel im Prototyp |
| --- | --- |
| Confidence-Rückgang | Rückgang > 20 Punkte zum letzten Stichtag oder erstmaliger Wert 20 % bzw. 0 % (je Epic) |
| Demo mit Feedback-Bedarf | Demo-Termin aus der Bewertung fällt auf diesen BWR |
| Scope-Änderung | neues Epic nach Commitment oder Epic entfernt |
| Risiko im Run-Betrieb | nur über Einreichung |
| Verpasster Termin mit Folgen | im Prototyp aus (Hinweis „folgt mit Big Room“) |
| Aufwand erheblich über Plan | im Prototyp aus |
| Thema des Vorstands | manuell |

Die Sonderfälle 100 → 80 lösen kein Thema aus, aber „Beobachten“.

### 14.4 Bewertung (Lastenheft 5)

- **Durchschnitt** = Mittel der letzten Runde über die teilnehmenden Mitglieder, eine Nachkommastelle.
- **Abweichung** = höchster minus niedrigster Wert der Runde; markiert ab Schwelle (Vorgabe 4).
- **Rangfolge:** A oben, dann B, C, D nach Durchschnitt; gleiche Durchschnitte innerhalb einer Kategorie = gleichrangig.
- **Demo-Zuordnung:** „nach x Wochen“ → erster BWR-Termin ab QBR-Datum + x Wochen.

### 14.5 Aus v2 übernommen

Risiko-Score und Stufen, Budget je Vorhaben (Burn-Rate, Reichweite, Prognose), KPI-Zielerreichung und Trend, Meilenstein-Verschiebung, Pflegehinweise: wie v2, Abschnitt 7. Pflegehinweise zusätzlich: „Confidence nicht aktualisiert“, „Pitch-Pflichtfeld leer“.

## 15 Dummy-Daten

Alle Inhalte sind Platzhalter mit „[Dummy]“. Nur die Namen der Rahmen-Initiativen stammen vom Management.

| Inhalt | Umfang |
| --- | --- |
| Rahmen-Initiativen | „A(I)PKV Rahmeninitiative“, „Stabilisierung Beitragsleistung“ |
| Vorhaben | 9: je Rahmen-Initiative 4 bewertete (zusammen 1 × A, 3 × B, 3 × C, 1 × D) und insgesamt 1 neuer Pitch ohne Bewertung (für die Demo von Modul A; in der Liste mit Kategorie „–“) |
| Epics | 3–4 je Vorhaben, Einheiten „Tribe 1–3“, „Betrieb“, „Fachbereich“; 2 Epics als neuer Scope |
| Confidence | 4 Stichtage; so verteilt, dass alle Regeln aus 14.1 vorkommen: 6 Auf Kurs, 2 Beobachten, 1 Kritisch |
| Aufgaben, Meilensteine, Risiken, Budgets, Statusberichte, Abhängigkeiten | je Vorhaben wie bei den Dummys in v2 (reduziert) |
| KPIs | 4 Portfolio-KPIs (Abschnitt 10.4) mit 6 Monatswerten; je Vorhaben 1–2 Zuordnungen |
| Budget APKV | Jahr 2027, 12 Monate Plan, 3 Monate Ist |
| Termine | Review-Woche 16.–18.12.2026; QBR-Woche 11.–14.01.2027 (Bewertung 09:30–15:30, Sanity-Check 15:30–16:30, EMT-Kreis 16:30–17:30, Planung, Big Room, Retro); BWR alle 2 Wochen ab 26.01.2027 bis Ende März, je mit Vorstandssitzung am selben Tag [ANNAHME]; nächste QBR-Woche April 2027 |
| BWR | erster BWR mit vorbereiteten Themen; ein vergangener BWR (für das Demo-Datum später) mit Ergebnis, Decision Log und einem Dummy-Transkript (txt) |
| Bewertungssitzung | 5 Plätze „Vorstandsmitglied 1–5“; abgeschlossene Bewertung für 8 Vorhaben, 1 Vorhaben offen |
| Personen | Admin, Portfoliomanagerin, Vorstandsmitglied 1–5, EMT-Mitglied, Tribe Lead Tribe 1, PO Tribe 2, Einheit Betrieb, Agile Coach, Leser; eine Person mit Override „nur Modul C“ als Beispiel |
| Ausgang | 3 offene Entwürfe (Erinnerung, Einladung, Jira-Änderung) |

Demo-Datum-Voreinstellungen im Admin: „Review-Woche“ (17.12.2026), „Bewertungstag“ (11.01.2027, 09:00), „Vor erstem BWR“ (22.01.2027), „Nach erstem BWR“ (27.01.2027).

## 16 Bauschritte

Jeder Schritt endet mit einer lauffähigen Datei, bestandener Abnahme und einer kurzen Notiz. Grundlage ist der Code aus v2; was wiederverwendet wird, steht in der Spalte „Baut auf“.

| Schritt | Inhalt | Baut auf | Abnahme |
| --- | --- | --- | --- |
| **B0 Gerüst** | Kopfzeile mit Titel, Modul-Umschalter, Prozessleiste, Modul-Tabs; Router mit Modulebene; Speicher (localStorage, IndexedDB, BroadcastChannel); Datenmodell; Dummy-Daten; Demo-Datum; Protokoll | v2 B0 | Datei öffnet offline; Wechsel A/B/C per Klick und `Alt+1/2/3` |
| **B1 Rechte** | Rollenrechte, Personen mit Override, „Ansicht als“, Admin-Seiten, Ausblenden von Modulen und Funktionen | B0, v2 B10 | AT-R |
| **B2 Tracking Kern** | Übersicht nach Skizze, Vorhabenliste, Detailseite mit allen Reitern (v2-Reiter umgebaut auf Vorhaben und Epics), Confidence, Status, Fortschritt | B1, v2 B1–B8 | AT-B1, AT-B2 |
| **B3 Termine** | Kalender, Termin-Detail mit drei Feldern, Dokument-Upload, Prozessleiste aus Terminen, Präsentationsmodus | B2 | AT-T |
| **B4 Portfolio-KPIs** | KPI-Katalog, Budget APKV, CSV-Import, Auswahl für die Übersicht | B2 | AT-B3 |
| **B5 Modul A** | Sitzung, Abstimmungsansicht, Leinwand, Sync über Tabs, Rangfolge, Sanity-Check, Freigabe, Bogen | B1, B3 | AT-A |
| **B6 Modul C** | Vorbereitung, Themen, Anlässe, Agenda, Live, Ergebnis, Einreichen, Decision Log, Dokumentation | B3, B2 | AT-C |
| **B7 Ausgang und KI-Simulation** | Freigabe-Ausgang mit Vorschau, Sammelfreigabe; alle Erzeuger aus A, B, C anbinden; KI-Entwürfe kennzeichnen | B5, B6 | AT-F |
| **B8 Projektplan** | Gantt über alle Vorhaben (v2 V3) mit Termin-Linien | B3 | Gantt zeigt Epics und Termine |
| **B9 Feinschliff** | CSV-Exporte, Druck als Ablage, Barrierefreiheit, Größe und Ladezeit, README mit Demo-Drehbuch | alle | Gesamtlauf aller Tests |

**Schnellster Weg zu einer ersten Vorführung bei Alina:** B0, B1, B2, B5. Danach sind Modulwechsel, Rechte, Übersicht und die Vorstandsbewertung zeigbar.

## 17 Abnahmetests

**AT-R Rechte und Modulwechsel**

- [ ] Als Portfoliomanagerin sind alle drei Module im Umschalter; Wechsel per Klick und Tastatur.
- [ ] Im Admin die Rolle „Lesende“ auf A ausgeblendet, B ausgeblendet, C lesen setzen; „Ansicht als Leser“: nur C, kein Umschalter, Startseite ist C, Adresse `#/b/uebersicht` zeigt „Kein Zugriff“.
- [ ] Person-Override „nur Modul C“ wirkt, obwohl die Rolle mehr darf; Zelle ist markiert.
- [ ] Letzten Admin entfernen wird abgelehnt.

**AT-A Vorstandsbewertung** (Lastenheft 13.2)

- [ ] Links erzeugen: 5 Ausgangseinträge; Link öffnet die Abstimmungsansicht in neuem Tab; Leinwand in weiterem Tab.
- [ ] Kategorie abstimmen: Leinwand und Steuerung zeigen keine Werte, bis alle 5 abgestimmt haben; Mitglied auf Pause → wird nicht abgewartet.
- [ ] Uneinige Kategorie: Übernahme nur mit Begründung.
- [ ] Score mit Spanne 5: Markierung, zweite Runde, Durchschnitt aus Runde 2; beide Runden im Datensatz ohne Personenbezug.
- [ ] A-Vorhaben hat keinen Score und steht oben.
- [ ] Rang verschieben nur mit Begründung, Eintrag im Decision Log.
- [ ] Vor Freigabe sieht „Ansicht als EMT“ keine Rangfolge; nach Freigabe-Klick schon; Bogen ist befüllt, enthält keine Einzelstimmen.

**AT-B1 Übersicht**

- [ ] Kacheln 6 / 2 / 1, Budget in %, nächster BWR; Liste mit 6 Spalten, keine Verantwortlichen.
- [ ] Confidence eines Epics von 80 auf 50 setzen: Vorhaben wird kritisch, Kacheln und Sparkline folgen, Thema wird in C vorgeschlagen.
- [ ] Status übersteuern nur mit Begründung; Kennzeichen „manuell“.

**AT-B2 Detailseite**

- [ ] Alle Reiter vorhanden; Risiken, Budget, Plan, KPIs, Verlauf funktionieren wie in v2.
- [ ] Neues Epic nach Commitment: erscheint als neuer Scope, Fortschritt-Nenner unverändert, Anlass „Scope-Änderung“ in C.
- [ ] Änderung an einem (J)-Feld erzeugt einen Eintrag „Jira schreiben“ im Ausgang.

**AT-B3 Portfolio-KPIs**

- [ ] KPI anlegen, Messwert erfassen, auf Übersicht zeigen: erscheint unter der Liste.
- [ ] Budget-CSV importieren: Vorschau, dann Verbrauch in Kachel und Kurve.

**AT-T Termine**

- [ ] Termin anlegen, drei Felder füllen, „Was steht“ ins Decision Log übernehmen.
- [ ] Transkript (txt) hochladen: im Termin und im Verlauf des Vorhabens sichtbar; Upload an „QBR-Bewertung“ nicht möglich.
- [ ] Demo-Datum auf 11.01.2027: Prozessleiste markiert „QBR-Bewertung“.

**AT-C BWR**

- [ ] Vorbereitung zeigt je Einheit den Aktualisierungsstand, ohne Personen.
- [ ] Anlässe aus AT-B1 und AT-B2 erscheinen als Themen; Themenprüfung markiert ein Governance-Thema „für die Vorstandssitzung“.
- [ ] Agenda-Entwurf: Warnung bei mehr als 120 Minuten.
- [ ] Live: Timebox läuft; Safe-to-try mit Einwand → zweite Runde; nur das Ergebnis wird gespeichert.
- [ ] Decision-Log-Entwurf übernehmen; Dokumentation zeigt den BWR unter Q1 2027.

**AT-F Ausgang**

- [ ] Sammelfreigabe von 3 Entwürfen: Status „freigegeben (simuliert)“, je ein Protokolleintrag mit Person und Zeit; nichts verlässt die Datei (Netzwerk-Reiter leer).

**Zusätzlich:** keine Konsolenfehler, keine Netzwerkanfragen, Barrierefreiheit wie v2 AT-10, Präsentationsmodus in A, B, C und Terminen.

## 18 Offene Punkte und Abgrenzung

| ID | Frage | Annahme im Bau | Mit wem |
| --- | --- | --- | --- |
| O-1 | Welche Portfolio- und Finanz-KPIs gelten, mit Ziel und Quelle? | 4 Dummy-KPIs | Alina, Controlling |
| O-2 | Budget je Vorhaben behalten, obwohl das Lastenheft nur APKV gesamt vorsieht? Zustimmung Controlling? | Reiter bleibt, mit Hinweis | Alina, Controlling |
| O-3 | Felder des Decision Log (Kapitel 14 fehlt im Lastenheft); Einheit statt Person bei „wer“? | Felder aus Abschnitt 8, nur Einheiten | Alina, Betriebsrat |
| O-4 | Transkripte: Zustimmung Datenschutz und Betriebsrat; welche Termine? | nicht an der Vorstandsbewertung, keine KI | Alina, Datenschutz |
| O-5 | Endphase der Etappe, BWR-Termine Q1, Termine der Vorstandssitzungen | letzte 4 Wochen; BWR ab 26.01. alle 2 Wochen | Alina |
| O-6 | Definition der Kategorien A–D | Platzhaltertexte in der Lesevorlage | Alina, Vorstand |
| O-7 | Übersteuerung des Status: bis wann gültig? | bis zum nächsten Stichtag | Alina |
| O-8 | Spoke und Projektmanager auf der Detailseite zulässig? | sichtbar nur auf der Detailseite | Alina, Betriebsrat |
| O-9 | Confluence für die BWR-Dokumentation gewünscht? | als Ausgangsart angedeutet | Alina |
| O-10 | Feedback von Max | noch nicht enthalten | Max |

**Nicht im Prototyp:** echte Verbindungen zu Jira, Outlook, Confluence und Miro; echter Login und Rechteschutz; echte KI; Mehrbenutzerbetrieb über Geräte; Ausbaustufen 1–4 des Lastenhefts (Pitch-Einreichung durch Tribes, KI-Pitchprüfung, Quartalsplanung mit T-Shirt-Größen, Big Room mit Foto-Erkennung, Jahres-Roadmap, Fragen in normaler Sprache, Retro-Vorbereitung). Das Datenmodell ist so angelegt, dass diese Stufen später ohne Umbau ergänzt werden können (Felder `tshirt`, `zugesagt`, Termin-Typen Big Room und Retro sind vorhanden). Die volle Prozessvisualisierung von Review bis Decision Log ist Vision und baut auf der Prozessleiste auf.
