# PMO-Dashboard AZ – Build-Plan für die HTML-Neufassung

Stand 08.12.2026

## 1 Auftrag und Lieferergebnis

Gebaut wird **eine einzige, eigenständige HTML-Datei** `pmo-dashboard.html`: Sie öffnet per Doppelklick ohne Server und ohne Internet, speichert im Browser und tauscht Daten per JSON-Export und -Import aus. Fachlich deckt sie alles ab, was der bisherige Stand (Inkremente I-1 bis I-7, I-9, I-10) kann, und ergänzt den noch fehlenden Jira-Import (I-8).

**Für wen:** Das PMO (Gesamtsicht und Pflege), Verantwortliche einzelner Initiativen (Spoke, Projektmanager) und das Management (lesend).

**Wie dieser Plan zu nutzen ist:**

1. Abschnitte 3 bis 12 sind die Spezifikation. Was dort steht, gilt verbindlich, Kennzeichnungen \[ANNAHME\] gelten bis zur Bestätigung.
2. Abschnitt 13 gibt die Bauschritte in Reihenfolge vor. Jeder Schritt endet mit einer lauffähigen Datei und einer bestandenen Abnahme.
3. Abschnitt 14 ist die Abnahme-Checkliste für die fertige Datei.
4. Wer mit einem Coding-Agenten baut, übergibt diesen Plan vollständig und lässt Schritt für Schritt liefern, nicht alles auf einmal.

**Kennzeichnung:** \[INPUT\] vom Auftraggeber entschieden · \[ANNAHME\] Arbeitshypothese · \[EMPFEHLUNG\] Vorschlag · \[OFFEN\] zu klären.

## 2 Grundlagen und Quellen

Der Plan fasst die Unterlagen aus dem Projektordner `PMO-Dashboard_AZ` zu einer Bauanleitung zusammen. Bei Widersprüchen gilt die jüngere Quelle.

| Quelle | Stand | Was daraus übernommen wird |
| --- | --- | --- |
| `docs/00_Zielbild-und-Bauplan_v03.md` | 07.12.2026 | Zielbild, Kern-Journey, Grunddatenmodell Initiative und Meilenstein, AT-01 |
| `docs/00_Zielbild-und-Bauplan_v04.md` | 07.12.2026 | Erweiterung auf Portfolio-Steuerung: Workstreams, Aufgaben, Pläne, Risiken, Budget, KPIs, Steuerung, Inkremente I-1 bis I-9 |
| `docs/01_Baustand.md` | 08.12.2026 | Tatsächlich gebaute Regeln, Formeln, Schwellen und Grenzen je Inkrement |
| `docs/02_Rechtekonzept.md` | 08.12.2026 | Rollen PMO, Pflegend, Lesend und Budget-Kennzeichen |
| `Input/INPUT-LOG.md` | 07.12.2026 | Design- und Inhaltsentscheidungen I-01 bis I-16, Rückfragen R-01 bis R-09 |
| `config/stammwerte.json` | 07.12.2026 | Handlungsfelder, Phasen, Statuswerte, Schwellen |
| `app/web/assets/tokens.css`, Schriften, Logos | 07.12.2026 | Allianz-Design |
| `data/sample/beispieldaten.json` | 07.12.2026 | Fiktive Beispieldaten für alle Objektarten |
| `app/web/logic/model.js` | 08.12.2026 | Referenz für Validierung und Berechnungen |

Die Kopfzeile von v04 nennt den Status noch „Konzept, nichts gebaut“. Das ist überholt: Laut Baustand und Git-Historie sind alle Inkremente außer I-8 umgesetzt.

## 3 Grundregeln

Das Dashboard ist der eine Ort, an dem Initiativen gepflegt werden. Übersicht und Projektplan sind Sichten auf dieselben Daten.

1. **Eine Pflegestelle je Objekt.** Ein Meilenstein, Workstream, Risiko usw. existiert genau einmal und gehört zu genau einer Initiative. Übersicht, Projektplan und Entscheidungsliste lesen nur.
2. **Abgeleitetes wird nie gespeichert.** Fortschritt, Soll, Ampeln, nächster Meilenstein, „überfällig“, Phase x/6, Risiko-Score, Burn-Rate, Prognose, KPI-Zielerreichung und Pflegehinweise werden beim Anzeigen berechnet.
3. **Der Status der Initiative bleibt manuell** (Im Plan, Beobachten, Kritisch) \[INPUT, D-05\]. Das Dashboard schlägt aus den Ampeln einen Status vor und zeigt, wenn der gepflegte Status abweicht. Es setzt ihn nie selbst.
4. **Jira bleibt führend.** Importierte Aufgaben sind im Dashboard schreibgeschützt.
5. **Keine aggregierte Risikomatrix** über alle Initiativen \[INPUT\]. In der Übersicht steht je Initiative nur der höchste Score und die Zahl hoher Risiken.
6. **Alles ist klickbar.** Jede Zahl in Übersicht und Überblick öffnet die passende Liste oder den Reiter, vorgefiltert. Jede Zeile führt zur Detailansicht. Brotkrumen führen zurück, Browser-Zurück funktioniert, Adressen sind teilbar.
7. **Jede Änderung steht im Änderungsprotokoll** (Zeit, Person, Objekt, Feld, alt, neu).
8. **Initiativen werden archiviert** (Feld `aktiv`), nicht gelöscht.
9. **Alle Daten in der Datei sind fiktiv.** Echte Budgetzahlen gehören nicht in die HTML-Fassung (Abschnitt 10).

## 4 Technische Vorgaben

Die Datei läuft offline in aktuellen Versionen von Edge und Chrome und enthält alles, was sie braucht.

| Thema | Vorgabe |
| --- | --- |
| Auslieferung | Eine HTML-Datei, CSS, JavaScript, Schriften (WOFF2 als data-URI), Logo (SVG als data-URI) und Beispieldaten eingebettet. Zielgröße unter 600 KB. |
| Bibliotheken | Keine. Kein Framework, kein CDN, kein Build-Werkzeug nötig zum Öffnen. Diagramme (Gantt, Matrix, Burn-Kurve, KPI-Verlauf, Ring) als eigenes SVG. |
| Sicherheit | Content-Security-Policy per `<meta>`: `default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data:; font-src data:; base-uri 'none'; form-action 'none'`. Kein `eval`, kein `innerHTML` mit Nutzertext: DOM per `createElement` und `textContent`. |
| Speicherung | `localStorage`, Schlüssel `pmo-dashboard-az-v3`. Fehlt er oder ist er unlesbar, werden die eingebetteten Beispieldaten geladen. Zugriff in `try/catch`; schlägt das Speichern fehl, erscheint eine Warnung mit Hinweis auf Export. |
| Datenaustausch | Fußzeile: „Exportieren“ (JSON-Datei `pmo-daten-JJJJ-MM-TT.json`), „Importieren“ (Datei wählen, prüfen, ersetzen nach Bestätigung), „Zurücksetzen“ (Beispieldaten nach Bestätigung). |
| Datenformat | Ein JSON-Objekt mit je einer Liste pro Objektart plus `protokoll` (Abschnitt 6). Es bleibt **kompatibel** zu `data/sample/beispieldaten.json` und `data/local/pmo.json`, damit der FastAPI-Server dieselben Daten später weiterverwenden kann. |
| Navigation | Hash-Router, Adressen wie `#/initiative/INI-001/risiken` (Abschnitt 8). |
| Code-Aufbau | In der Datei klar getrennte Skriptblöcke: `model` (Termine, Validierung, Berechnungen, ohne DOM), `store` (Speicher, Protokoll, Versionen), `ui` (Bausteine), `views` (eine Funktion je Ansicht), `app` (Router, Kopf, Fuß). Quelltext darf als Ordner gepflegt und per Skript zur einen Datei gebündelt werden, wie heute `scripts/build_demo.py`. |
| Datum | „Heute“ und „überfällig“ nach der Uhr des Browsers. Termine als Text: Monat `2027-02`, Kalenderwoche `2027-W05` (ISO) oder Tag `2027-02-18`. Anzeige deutsch: „Feb 2027“, „KW 05/2027“, „18.02.2027“. Fehlt ein Termin: „Termin offen“. |
| Zahlen | Deutsches Format, Beträge in Euro ohne Nachkommastellen („1.250.000 €“). |
| Sprache | Oberfläche durchgehend Deutsch, Begriff „Initiative“ \[ANNAHME R-02\]. Alle Beschriftungen an einer Stelle gesammelt, damit „Maßnahme“ später per Austausch möglich ist. |

## 5 Design

Das Dashboard folgt dem Allianz-Design aus der Playbook-Vorlage \[INPUT, R-01\]. Das ADAC-Referenz-Mockup liefert nur Inhalt und Aufbau. Übernommen werden ausschließlich Tokens, Schriften, Logo und Komponentenmuster, keine Inhalte des Playbooks (I-14).

**Tokens** (unverändert aus `app/web/assets/tokens.css` übernehmen):

| Gruppe | Werte |
| --- | --- |
| Marke | Allianz-Blau `#003781` (primär, Kopfzeile, Knöpfe), Tiefblau `#122B54` (Tab-Leiste, Überschriften), Mittelblau `#006192` (Hover), Link `#00709F`, Himmelblau `#13A0D3` (nur dekorativ, aktiver Tab), Hellblau `#DFEFF2` (Flächen) |
| Neutral | Text `#1B2433`, Sekundärtext `#4B576F`, Rahmen Eingabefeld `#7C879E`, Linie `#D5DCE6`, Hintergrund `#F5F7FA` |
| Ampel | Im Plan `#0B6B45` auf `#E3F4EC` · Beobachten `#7A4800` auf `#FFF4E0` · Kritisch `#A5201A` auf `#FDECEA` · Info `#00507A` auf `#E6F0FA` |
| Schrift | Allianz Neo (Light, Regular, Italic, Bold, BoldItalic als WOFF2), Ersatz `Segoe UI, system-ui, Arial`. Größen 0,75 bis 3 rem, Zeilenhöhe Fließtext 1,6 |
| Raum und Form | Abstände 0,25 bis 4 rem, Radien 6 / 10 / 16 px und Pill, drei Schattenstufen, Fokusring `0 0 0 3px rgba(0,122,179,.45)` |

**Komponenten:**

- **Kopfzeile** (Allianz-Blau, fixiert): weißes Logo, Titel „PMO-Dashboard“, rechts Datenstand, Speicherstatus und Rolle.
- **Tab-Leiste** (Tiefblau): Übersicht · Initiativen · Projektplan · Entscheidungen; aktiver Tab mit himmelblauer Unterkante.
- **Karte**, **Kachel** (große Zahl, Beschriftung, klickbar), **Pill** für Status und Ampel, **Fortschrittsring** Phase x/6, **Fortschrittsbalken** mit Soll-Strich, **Phasenleiste** 1–6.
- **Filter-Chips**, **Formularfelder** mit Fehlermeldung unter dem Feld, **Knöpfe** (primär, ghost, danger, klein), **Toast** unten rechts, **Leerzustand** mit Handlungsknopf, **Brotkrumen**.
- Inhaltsbreite höchstens 1320 px.

**Barrierefreiheit** (Ziel WCAG 2.1 AA):

- Ampeln nie nur über Farbe: immer Farbe, Symbol (●, ▲, ■) und Text.
- Genau eine `h1` je Ansicht, nach Seitenwechsel erhält sie den Fokus.
- Jedes Eingabefeld hat ein `label`, jeder Knopf einen Namen, Tabellen haben Kopfzeilen, Grafiken eine Textbeschreibung (`role="img"` und `aria-label`).
- Vollständig per Tastatur bedienbar, sichtbarer Fokus, `prefers-reduced-motion` wird beachtet.
- Kontrast Text mindestens 4,5:1, Rahmen von Bedienelementen mindestens 3:1.

## 6 Datenmodell

Die Daten bestehen aus 14 Objektarten plus Protokoll. Jeder Datensatz trägt zusätzlich `id`, `version` (ab 1, +1 je Änderung), `geaendertAm` (ISO-Zeit) und `geaendertVon`. IDs werden fortlaufend je Art vergeben: Präfix, Bindestrich, dreistellige Nummer (`INI-001`).

```
Portfolio
 └─ Initiative ──┬─ Workstream ── Aufgabe (Jira oder manuell)
                 ├─ Meilenstein (optional einem Workstream zugeordnet)
                 ├─ Risiko
                 ├─ KPI-Zuordnung ── KPI-Messwert (je Monat)   ← KPI-Katalog (global)
                 ├─ Budget (genau eins) ── Budgetwert (je Monat)
                 ├─ Statusbericht
                 ├─ Entscheidung / Eskalation
                 └─ Abhängigkeit (auf andere Initiative)
Person (Rolle, Budgetsicht, zugewiesene Initiativen)
```

| Art (Schlüssel) | Präfix | Felder | Pflicht und Regeln |
| --- | --- | --- | --- |
| Initiative (`initiativen`) | INI | titel, beschreibung, ziel, handlungsfeld, status, statusBegruendung, phase (1–6), aktuellerStand, spoke, projektmanager, bereiche (Liste), abhaengigkeiten (Freitext), fertigstellung (Termin), aktiv | titel; handlungsfeld und status aus Stammwerten; Begründung Pflicht bei „Beobachten“ und „Kritisch“; phase gültig; fertigstellung gültiger Termin |
| Workstream (`workstreams`) | WS | initiativeId, titel, verantwortlich, start, ende (Tag), status (Ampel), fortschrittsmodus (aufgaben / manuell), fortschrittManuell | titel; start und ende als Tag, ende nicht vor start; bei „manuell“ ganze Zahl 0–100 |
| Aufgabe (`aufgaben`) | AUF | workstreamId, titel, jiraKey, jiraUrl, status (offen / in-arbeit / blockiert / erledigt), verantwortlich, faellig (Tag), aufwand (optional), quelle (jira / manuell) | titel; jiraKey wie `ABC-123`; jiraUrl nur `https://`, Öffnen mit `rel=noopener`; quelle „jira“ = schreibgeschützt |
| Meilenstein (`meilensteine`) | MS | initiativeId, workstreamId (optional), titel, beschreibung, termin, terminBasis, phase, status (offen / erreicht), managementRelevant | titel (max. 200 Zeichen), termin gültig, phase, status; terminBasis wird nur beim Anlegen gesetzt (= termin) und nie geändert |
| Risiko (`risiken`) | RIS | initiativeId, titel, beschreibung, kategorie, wahrscheinlichkeit (1–5), auswirkung (1–5), massnahme, verantwortlich, frist (Tag), status (offen / in-behandlung / eingetreten / geschlossen) | titel, kategorie aus Stammwerten, beide Stufen 1–5; Score wird nicht gespeichert |
| Budget (`budgets`) | BUD | initiativeId, freigegeben (€), prognoseManuell (optional) | genau eins je Initiative; freigegeben > 0 |
| Budgetwert (`budgetwerte`) | BW | initiativeId, monat (`JJJJ-MM`), plan, ist | ein Eintrag je Initiative und Monat; Beträge ≥ 0 oder leer; Monat bleibt nach Anlegen bestehen |
| KPI (`kpis`) | KPI | titel, einheit, richtung (hoeher / niedriger), quelle, beschreibung | Name Pflicht, eindeutig, max. 100 Zeichen; Katalogeinträge werden nicht gelöscht |
| KPI-Zuordnung (`kpizuordnungen`) | KZ | initiativeId, kpiId, ausgangswert, zielwert, zieltermin | je KPI und Initiative einmal; Ausgangs- und Zielwert Zahlen und verschieden; Entfernen löscht die Messwerte mit |
| KPI-Messwert (`kpiwerte`) | KW | initiativeId, kpiId, monat, wert | ein Wert je Monat; gleicher Monat ersetzt den Wert |
| Statusbericht (`statusberichte`) | SB | initiativeId, datum, ampelZeit, ampelBudget, ampelRisiko, ampelUmfang, zusammenfassung, naechsteSchritte, verfasser | datum, alle vier Ampeln, Zusammenfassung (max. 3000 Zeichen); Berichte bleiben als Historie |
| Entscheidung (`entscheidungen`) | ENT | initiativeId, titel, benoetigtVon, bis (Tag), status (offen / entschieden), ergebnis | titel; ergebnis Pflicht bei „entschieden“ |
| Abhängigkeit (`abhaengigkeiten`) | ABH | initiativeId, aufInitiativeId, titel, beschreibung, kritisch | Zielinitiative existiert, nicht dieselbe, kein Duplikat |
| Person (`personen`) | PER | titel (Name), kennung, rolle (pmo / pflegend / lesend), budgetSicht, initiativen (Liste von IDs) | Kennung eindeutig (ohne Groß-/Kleinschreibung); mindestens eine PMO-Person |

**Protokoll** (`protokoll`): Liste von Einträgen `{zeit, person, objekt, feld, alt, neu}`. Beim Anlegen ein Eintrag „angelegt“, beim Löschen ein Eintrag mit dem Titel, bei Änderungen ein Eintrag je geändertem Feld.

**Stammwerte** (eingebettet, aus `config/stammwerte.json`) \[ANNAHME R-05, D-13\]:

- Handlungsfelder: Kundenzufriedenheit, Kundenbindung, Kundendurchdringung.
- Phasen: 1 Problem erkennen, 2 Ursachen analysieren, 3 Lösung konzipieren, 4 Umsetzen, 5 Einführen, 6 Erfolg messen.
- Status und Ampel: im-plan „Im Plan“, beobachten „Beobachten“, kritisch „Kritisch“.
- Risikokategorien: Termin, Budget, Technik, Organisation, Recht und Datenschutz, Extern.
- Währung EUR, Horizont Projektplan 12 Monate.

**Schwellen** (alle \[ANNAHME\], in den Stammwerten unter `schwellen` änderbar):

| Schwelle | Wert |
| --- | --- |
| Fortschritt gelb / rot ab Abweichung | −10 / −25 Prozentpunkte |
| Zeit gelb / rot ab überfälligen Meilensteinen | 1 / 2 |
| Zeit gelb / rot ab Verschiebung | 14 / 60 Tage |
| Risiko mittel / hoch ab Score | 7 / 15 |
| Budget gelb / rot über Prognose in % der Freigabe | 100 / 110 |
| Statusbericht veraltet nach | 30 Tagen |

## 7 Berechnungslogik

Alle Werte in diesem Abschnitt werden beim Anzeigen berechnet und nie gespeichert. Die Logik steht in einem eigenen Modul ohne DOM-Zugriff, damit sie testbar bleibt. Referenz ist `app/web/logic/model.js`.

**Termine und Meilensteine**

- Ein Termin hat Anfang und Ende: Monat = 1. bis letzter Tag, KW = Montag bis Sonntag (ISO), Tag = dieser Tag.
- **Überfällig**: Meilenstein offen und Termin-Ende vor heute. Aufgabe nicht erledigt und Fälligkeit vor heute. Entscheidung offen und `bis` vor heute.
- **Nächster Meilenstein**: der früheste offene Meilenstein der Initiative.
- **Nächste Management-Meilensteine**: offen, `managementRelevant`, Initiative aktiv, Termin-Anfang bis Ende des dritten Folgemonats; überfällige eingeschlossen.
- **Verschiebung** in Tagen = Ende `termin` minus Ende `terminBasis`. Ohne Basistermin: 0.

**Fortschritt und Soll**

- **Workstream Ist** = erledigte Aufgaben ÷ alle Aufgaben × 100, gerundet. Im Modus „manuell“ der gepflegte Wert, gekennzeichnet „geschätzt“. Ohne Aufgaben und ohne manuellen Wert: kein Wert.
- **Initiative Ist** = Schnitt der Workstreams mit Wert, gewichtet nach Dauer in Tagen (Ende − Start + 1).
- **Soll** je Workstream = verstrichener Anteil der Zeit von Start bis Ende (vor Start 0 %, nach Ende 100 %). Initiative: nach Dauer gewichtet.
- **Abweichung** = Ist − Soll in Prozentpunkten.
- **Planzeitraum der Initiative** = frühester Workstream-Start bis spätestes Workstream-Ende.

**Ampeln je Dimension** (Werte im-plan / beobachten / kritisch; Schwellen aus Abschnitt 6)

| Dimension | Kritisch | Beobachten | Sonst |
| --- | --- | --- | --- |
| Zeit | ≥ 2 überfällige Meilensteine oder größte Verschiebung eines offenen Meilensteins ≥ 60 Tage | ≥ 1 überfälliger oder Verschiebung ≥ 14 Tage | Im Plan |
| Fortschritt | Abweichung < −25 | Abweichung < −10 | Im Plan; ohne Ist: keine Ampel |
| Risiko | höchster aktiver Score ≥ 15 | höchster Score ≥ 7 | Im Plan; ohne aktive Risiken: keine Ampel |
| Budget | Prognose > 110 % der Freigabe | Prognose > 100 % | Im Plan; ohne Budget: keine Ampel |

**Statusvorschlag** = die schlechteste der vorhandenen Ampeln. Weicht er vom gepflegten Status ab, zeigt der Überblick einen Hinweis. Ohne Budgetsicht rechnet der Vorschlag ohne Budget-Ampel.

**Risiken**

- Score = Wahrscheinlichkeit × Auswirkung. Stufe niedrig 1–6, mittel 7–14, hoch 15–25.
- Aktiv = alle außer „geschlossen“. Aktive Risiken werden nach Score absteigend nummeriert; diese Nummer gilt in Matrix und Register.
- Je Initiative: höchster Score, Zahl hoher Risiken, Zahl aktiver Risiken ohne Maßnahme.

**Budget und Burn**

- Monatsreihe: alle erfassten Monate bis zum Fertigstellungsmonat, lückenlos, höchstens 60. Ohne Daten: aktueller Monat plus 11.
- Plan und Ist kumuliert; Ist nur bis zum letzten Monat mit Ist-Wert.
- **Verbrauch** = Ist-Summe ÷ Freigabe.
- **Burn-Rate** = Schnitt der Ist-Kosten der letzten 3 Monate bis zum letzten Monat mit Ist (weniger, wenn es noch nicht so viele gibt).
- **Reichweite** in Monaten = (Freigabe − Ist-Summe) ÷ Burn-Rate, nicht unter 0.
- **Prognose** = Ist-Summe + Burn-Rate × Restmonate bis Fertigstellung; eine manuelle Prognose ersetzt sie.
- **Abweichung zum Plan** = Ist-Summe − kumulierter Plan bis zum letzten Ist-Monat.

**KPIs**

- **Ist** = letzter Messwert. **Zielerreichung** = (Ist − Ausgang) ÷ (Ziel − Ausgang) × 100.
- **Ziel erreicht**: bei „höher ist besser“ Ist ≥ Ziel, sonst Ist ≤ Ziel. **Abstand** = Ziel − Ist.
- **Trend** gegenüber dem Vormesswert: besser, gleich, schlechter, je nach Richtung.
- KPIs fließen nicht in Ampeln oder Statusvorschlag ein (keine abgestimmten Schwellen, D-15).

**Pflegehinweise** je Initiative (jeder Hinweis verlinkt auf den passenden Reiter):

1. Kein Statusbericht oder letzter Bericht älter als 30 Tage → Verlauf.
2. Kein Projektmanager eingetragen → Überblick.
3. Überfällige Meilensteine → Plan.
4. Aktive Risiken ohne Maßnahme → Risiken.
5. Überfällige Entscheidungen → Verlauf.

**Portfolio-Kennzahlen** (Übersicht): Initiativen je Status, Budget gesamt und verbraucht (nur mit Budgetsicht), überfällige Meilensteine, offene Entscheidungen, Zahl der Pflegehinweise.

## 8 Navigation und Ansichten

Die Tab-Leiste zeigt Übersicht, Initiativen, Projektplan und Entscheidungen, als PMO zusätzlich Berechtigungen; die Initiative hat sieben Reiter. Unbekannte Adressen zeigen „Seite nicht gefunden“ mit Knopf zur Übersicht.

| Adresse | Ansicht |
| --- | --- |
| `#/uebersicht` (Start) | V1 Übersicht |
| `#/initiativen` | V2a Initiativen-Liste |
| `#/initiative/neu` | Initiative anlegen |
| `#/initiative/<id>` bzw. `/ueberblick` | V2 Überblick |
| `#/initiative/<id>/plan` | V2a Plan |
| `#/initiative/<id>/workstreams` und `/workstreams/<ws-id>` | V2b Workstreams, Workstream-Detail |
| `#/initiative/<id>/risiken` | V2c Risiken |
| `#/initiative/<id>/kpis` | V2d KPIs |
| `#/initiative/<id>/budget` | V2e Budget (nur mit Budgetsicht) |
| `#/initiative/<id>/verlauf` | V2f Verlauf |
| `#/projektplan` | V3 Projektplan |
| `#/entscheidungen` | V4 Entscheidungen |
| `#/berechtigungen` | V5 Berechtigungen (Abschnitt 10) |

Filter werden als Abfrage angehängt (`#/uebersicht?feld=Kundenbindung`), damit vorgefilterte Ansichten teilbar sind. Bei ungespeicherten Formulareingaben fragt der Seitenwechsel nach.

### V1 Übersicht

- **Kachelreihe** (jede klickbar): Initiativen nach Status, Budget verbraucht in %, überfällige Meilensteine, offene Entscheidungen, Pflegehinweise.
- **Filter** Handlungsfeld als Chips („Alle“ setzt zurück), Suche, Sortierung je Spalte.
- **Portfolio-Tabelle** je aktiver Initiative: Handlungsfeld, Titel, Status (Pill), Ampeln Zeit, Fortschritt, Risiko, Budget, Fortschrittsbalken Ist mit Soll-Strich, Phase x/6 als Ring, nächster Meilenstein, höchster Risiko-Score und Zahl hoher Risiken, Budget verbraucht in %, letzter Bericht, offene Entscheidungen, Zahl der Pflegehinweise, Spoke und Projektmanager. Zeile führt zur Initiative.
- **Nebenspalte** „Nächste Management-Meilensteine“ (3 Monate).
- Knöpfe „CSV exportieren“ und „Drucken“.

### V2a Initiativen-Liste

Tabelle aller Initiativen mit Suche, Schalter „Archivierte zeigen“, Knopf „Initiative anlegen“.

### V2 Initiative

Kopf mit Brotkrumen (Übersicht ▸ Initiative ▸ Workstream), Titel, Status-Pill, Knöpfe „Stammdaten bearbeiten“ und „Drucken“, darunter die Reiter.

| Reiter | Inhalt |
| --- | --- |
| Überblick | Karten: Beschreibung, Ziel, Verantwortung, Bereiche und Abhängigkeiten, Fertigstellung, Phasenleiste mit aktuellem Stand, Fortschritt Ist/Soll, Ampeln mit Statusvorschlag, Mini-Gantt, nächste Meilensteine, Top-Risiken, Budget-Kurzbild, KPI-Kacheln (erste vier), letzter Statusbericht, offene Entscheidungen, Pflegehinweise. Jede Karte führt in ihren Reiter. |
| Plan | Gantt der Initiative: Workstreams als Balken (Füllung = Fortschritt, Farbe und Linienart nach Status), Meilensteine als Marken (Raute = Management), Heute-Linie, aufklappbar bis zu den Aufgaben (Marke = Fälligkeit). Zeitraum folgt den Daten. Darunter Meilensteinliste mit Verschiebung, Anlegen, Ändern, Löschen, Management-Markierung. |
| Workstreams | Tabelle: Titel, Verantwortlich, Zeitraum, Ampel, Fortschritt Ist/Soll, offene, blockierte und überfällige Aufgaben. Detail: Workstream-Formular und Aufgabenliste mit Status direkt in der Zeile änderbar, Jira-Link, CSV-Export der Aufgaben. |
| Risiken | 5×5-Matrix (Wahrscheinlichkeit × Auswirkung, Felder nach Stufe eingefärbt) mit nummerierten Punkten, Klick springt ins Register. Register: Nr., Titel, Kategorie, Score, Stufe, Maßnahme, Verantwortlich, Frist, Status; ohne Maßnahme und überfällige Frist markiert. Schalter „Geschlossene zeigen“. CSV-Export. |
| KPIs | Karte je KPI: Ausgang, Ist, Ziel, Abstand, Zielerreichung als Balken, Trend, Verlauf als Linie mit Ziellinie. KPI zuordnen (aus Katalog oder neu anlegen), Messwert erfassen, Zuordnung entfernen. |
| Budget | Hinweis zur Vertraulichkeit. Kacheln Freigegeben, Verbraucht, Burn-Rate, Reichweite, Prognose. Burn-Kurve kumuliert: Plan, Ist, Prognose gestrichelt, Linie Freigabe, Beschriftung am Linienende. Monatstabelle zum Erfassen von Plan und Ist, Knopf „6 weitere Monate“. CSV-Export. |
| Verlauf | Pflegehinweise; Statusberichte als Zeitleiste (neuester oben) mit „Bericht schreiben“, Ampeln aus den Daten vorbelegt; Entscheidungen und Eskalationen; Abhängigkeiten in beide Richtungen, klickbar; Änderungsprotokoll der Initiative (in der HTML-Fassung möglich, da das Protokoll lokal vorliegt). |

### V3 Projektplan

- Darstellungen **Gantt** (Standard), **Monatsraster**, **Liste**.
- Gantt: Zeile je Initiative (Balken aus Workstream-Zeiten, Meilensteine als Marken), aufklappbar auf Workstreams und Aufgaben, „Alle auf-/zuklappen“, Heute-Linie.
- Filter: nur Management, Handlungsfeld, Initiative, Status, Workstream-Status, Verantwortlich, Zeitraum 6 / 12 / 24 Monate ab Vormonat.
- Kritische Abhängigkeiten als Markierung an der Zeile mit Verweis \[EMPFEHLUNG; Verbindungslinien später\].
- Nur lesend. Klick auf Balken oder Marke öffnet Workstream bzw. Meilenstein in der Initiative.

### V4 Entscheidungen

Alle offenen Entscheidungen über das Portfolio nach Fälligkeit, überfällige markiert, Schalter „Entschiedene zeigen“, CSV-Export. Gepflegt wird nur in der Initiative.

## 9 Bearbeitung, Validierung und Protokoll

Gepflegt wird ausschließlich in der Initiative und auf der Seite Berechtigungen; alle anderen Ansichten lesen nur.

- **Formulare** öffnen in der Ansicht (kein Pop-up). Pflichtfelder sind gekennzeichnet. Fehler erscheinen beim Speichern unter dem Feld, der Fokus springt zum ersten Fehler. Meldungstexte wie in `model.js` (z. B. „Bitte einen Titel angeben.“).
- **Speichern** schreibt sofort in den Browser-Speicher und zeigt den Toast „Gespeichert“. Ungespeicherte Eingaben zeigt die Kopfzeile als „Ungespeicherte Änderungen“ an.
- **Termineingabe** akzeptiert Monat, KW oder Tag (Abschnitt 4); Workstream-Start und -Ende, Fälligkeiten, Fristen und Berichtsdaten nur als Tag.
- **Löschen** nur mit Bestätigung; es gibt kein Rückgängig. Folgen: Workstream löschen entfernt seine Aufgaben und löst zugeordnete Meilensteine vom Workstream. KPI-Zuordnung entfernen löscht ihre Messwerte. Initiativen werden nur archiviert. Budgetmonate, KPI-Katalogeinträge und einzelne Messwerte werden nicht gelöscht (Ist leeren bzw. überschreiben geht).
- **Bearbeiter:in**: Feld in der Fußzeile, Wert im Browser gemerkt. Er erscheint in `geaendertVon` und im Protokoll. Leer: „unbekannt“.
- **Versionsprüfung**: Jede Änderung sendet die gelesene `version` mit. Weicht sie ab, wird nicht gespeichert, Meldung „Dieser Eintrag wurde zwischenzeitlich von … geändert. Bitte neu laden.“ In der HTML-Fassung tritt das auf, wenn die Datei in zwei Browser-Tabs offen ist: Das `storage`-Ereignis lädt den anderen Tab neu bzw. warnt.
- **Import** prüft jede Objektart mit denselben Regeln. Ungültige Dateien werden abgewiesen, mit Angabe der ersten fünf Fehler; nichts wird teilweise übernommen. Fehlende Arten werden als leere Listen ergänzt (ältere Dateien bleiben gültig).
- **Protokoll**: neueste Einträge zuerst, höchstens 5.000; ältere werden beim Speichern abgeschnitten \[ANNAHME\].

## 10 Rollen und Rechte in der HTML-Fassung

Eine HTML-Datei kann Rechte nicht schützen: Wer die Datei und den Browser hat, sieht alle Daten. Das Rechtekonzept (PMO, Pflegend, Lesend, Budget-Kennzeichen) wird deshalb nur als **Vorschau** gebaut \[EMPFEHLUNG\].

- Standard: „Demo: alle Rechte“, sichtbar in der Kopfzeile.
- **Umschalter „Ansicht als“** in der Kopfzeile: eine Person aus der Personenliste wählen. Die Oberfläche verhält sich dann wie für diese Person: ohne Recht verschwinden Formulare und Änderungsknöpfe, ein Hinweis „Nur lesen“ mit Begründung erscheint; ohne Budgetsicht entfallen Reiter und Karte Budget, die Budgetkachel und die Prozentzahl, die Budget-Ampel steht auf „nicht sichtbar“, CSV und Druck enthalten keine Budgetzahlen.
- **Rechtematrix** wie `docs/02_Rechtekonzept.md`: Alle lesen alles außer Budget. Pflegende ändern nur zugewiesene Initiativen, ohne Management-Markierung, ohne neue Initiativen, ohne KPI-Katalog und Personen. Budget sehen nur PMO und Personen mit Kennzeichen; ändern nur PMO und Pflegende mit Kennzeichen in eigenen Initiativen.
- **Seite Berechtigungen** (V5, nur als PMO): Personen anlegen, ändern, entfernen; die letzte PMO-Person lässt sich nicht entfernen oder herabstufen.
- Auf der Seite und im Budget-Reiter steht dauerhaft: „Vorschau. In dieser Datei sind Rechte nicht geschützt. Keine echten Budgetzahlen eintragen.“

Der echte Schutz bleibt Aufgabe des Servers auf Posit Connect (`app/server/rechte.py`). Weil das Datenformat gleich bleibt, kann die HTML-Fassung später wieder an den Server angeschlossen werden.

## 11 Export, Druck, gespeicherte Sichten und Jira-Import

**CSV-Export für Excel**: Semikolon als Trenner, Dezimalkomma, UTF-8 mit BOM, Formelschutz (Zellen, die mit `=`, `+`, `-` oder `@` beginnen, erhalten ein vorangestelltes Hochkomma). Verfügbar für:

- Portfolio in der Übersicht (mit aktiver Filterung)
- Entscheidungen (V4)
- Risiken, Budgetmonate und Aufgaben je Initiative
- neu gegenüber dem Bestand: Projektplan als Liste und KPI-Messwerte je Initiative

**Druckansicht**: Knopf „Drucken“ in der Übersicht und im Kopf jeder Initiative. Das Druckformat blendet Navigation, Knöpfe und Formulare aus, setzt A4 quer, druckt Ampeln mit Symbol und Text und trägt ein Druckdatum. Ziel ist ein Einseiter je Initiative für den Lenkungskreis.

**Gespeicherte Sicht**: Handlungsfeld-Filter der Übersicht und alle Filter des Projektplans bleiben im Browser erhalten. „Alle“ bzw. „Zurücksetzen“ löscht sie.

**Jira-Import (I-8, neu)** \[ANNAHME D-11, Stufe J2\]:

1. Im Reiter Workstreams: „Jira-CSV importieren“, Datei wählen.
2. Spaltenzuordnung festlegen und im Browser merken: Schlüssel, Zusammenfassung, Status, Zuständig, Fälligkeit, Epic bzw. Label.
3. Zuordnung Epic oder Label → Workstream wählen; Jira-Status → offen / in Arbeit / blockiert / erledigt zuordnen.
4. Vorschau: neu, geändert, unverändert, nicht zuordenbar. Erst nach Bestätigung wird geschrieben.
5. Schlüssel ist der Jira-Key: Ein zweiter Import aktualisiert, legt keine Dubletten an. Importierte Aufgaben haben `quelle: jira` und sind schreibgeschützt; jede Änderung steht im Protokoll.
6. Jira-URL wird aus einer einstellbaren Basisadresse plus Key gebildet (nur `https://`).

## 12 Beispieldaten

Die Datei bettet die vorhandenen fiktiven Beispieldaten aus `data/sample/beispieldaten.json` unverändert ein. Sie decken jeden Zustand ab, den die Ansichten zeigen müssen.

| Objektart | Anzahl | Besonderheit |
| --- | --- | --- |
| Initiativen | 5 | 3 Handlungsfelder, alle drei Status vertreten |
| Workstreams | 15 | einer mit geschätztem Fortschritt |
| Aufgaben | 37 | 26 mit erfundenem Jira-Schlüssel |
| Meilensteine | 21 | 4 mit abweichendem Basistermin |
| Risiken | 11 | verschiedene Stufen, einzelne ohne Maßnahme |
| Budgets / Budgetwerte | 5 / 55 | eine Initiative deutlich über Budget |
| KPIs / Zuordnungen / Messwerte | 5 / 8 / 35 | – |
| Statusberichte | 5 | – |
| Entscheidungen | 4 | mindestens eine überfällig |
| Abhängigkeiten | 4 | – |
| Personen | 4 | je eine Person pro Rolle, eine mit Budgetsicht |

Die Termine in `scripts/make_sample.py` sind fest (Stand November 2026, Laufzeiten bis Ende 2027). Weil „heute“ weiterläuft, altern Überfälligkeiten und Soll-Werte. \[EMPFEHLUNG\] Das Skript um einen Parameter `--stichtag` erweitern, der alle Termine relativ verschiebt, und vor jeder Demo neu bauen.

## 13 Bauschritte

Der Bau läuft in zwölf Schritten B0 bis B11. Nach jedem Schritt liegt eine lauffähige Datei vor, die neue Abnahme und alle früheren bestehen. Die Reihenfolge folgt den Abhängigkeiten; B9 und B10 können getauscht werden.

| Schritt | Inhalt | Baut auf | Abnahme |
| --- | --- | --- | --- |
| **B0 Gerüst** | Dateirahmen mit CSP, Tokens, Schriften, Logo; Kopfzeile, Tabs, Fußzeile; Hash-Router; Speicher mit Laden, Speichern, Export, Import, Zurücksetzen, Protokoll und Versionsprüfung für alle 14 Arten; Terminlogik; Beispieldaten eingebettet; Bausteine Karte, Pill, Toast, Leerzustand, Formularfeld | – | Datei öffnet offline per Doppelklick ohne Konsolenfehler; Export, Zurücksetzen, Import ergibt identische Daten |
| **B1 Kern** | V1 Übersicht (ohne Ampeln), V2a Liste, Initiative anlegen und bearbeiten, Reiter Überblick und Plan mit Meilensteinpflege, V3 Projektplan als Monatsraster und Liste mit Filtern | B0 | AT-01 |
| **B2 Struktur** | Workstreams und Aufgaben, Reiter Workstreams mit Detail, Aufgabenstatus in der Zeile, Brotkrumen, Fortschritt Ist | B1 | AT-02 |
| **B3 Pläne** | Gantt-Baustein als SVG; Plan je Initiative; V3 mit Gantt als Standard, Aufklappen, weitere Filter | B2 | AT-03 |
| **B4 Fortschritt** | Soll, Abweichung, Ampeln Zeit und Fortschritt, Statusvorschlag, Verschiebung, Ampelspalten in V1 | B3 | AT-04 |
| **B5 Risiken** | Risikoregister, 5×5-Matrix, Score und Stufe, Top-Risiken, Risiko-Ampel und Spalten in V1 | B2 | AT-05 |
| **B6 Budget** | Budget und Monatswerte, Burn-Kurve, Kacheln, Budget-Ampel, Karte, Kachel und Spalte in V1 | B4 | AT-06 |
| **B7 KPIs** | Katalog, Zuordnung, Messwerte, KPI-Karten mit Verlauf, Karte im Überblick | B1 | AT-07 |
| **B8 Steuerung** | Reiter Verlauf: Statusberichte, Entscheidungen, Abhängigkeiten, Pflegehinweise, Protokoll der Initiative; V4 Entscheidungen; Kacheln und Spalten in V1; Abhängigkeits-Markierung in V3 | B4, B5, B6 | AT-08 |
| **B9 Jira-Import** | CSV-Import mit Spaltenzuordnung, Vorschau, Aktualisierung ohne Dubletten, Schreibschutz | B2 | AT-09 |
| **B10 Rechte-Vorschau** | Personen, Seite Berechtigungen, Umschalter „Ansicht als“, Ausblenden ohne Recht oder Budgetsicht, Hinweistexte | B8 | AT-11 |
| **B11 Feinschliff** | CSV-Exporte, Druckansicht, gespeicherte Sichten, Barrierefreiheitsprüfung, Größen- und Ladezeitprüfung, README mit Bedienhinweisen | alle | AT-10 und Gesamtlauf AT-01 bis AT-11 |

**Lieferung je Schritt:** die HTML-Datei, eine kurze Notiz (gebaut, geprüft, bekannte Grenzen) und das Ergebnis der automatischen Abnahme. Der vorhandene Testläufer `tests/acceptance/runner.html` wird auf die neue Datei umgestellt und um AT-09 erweitert.

**Nicht-funktionale Ziele für B11:** Dateigröße unter 600 KB; erste Ansicht in unter 1 Sekunde auf einem Standard-Notebook; Wechsel zwischen Ansichten unter 200 ms bei 50 Initiativen und 1.000 Aufgaben \[ANNAHME\].

## 14 Abnahmetests

Die fertige Datei ist abgenommen, wenn alle elf Tests mit den Beispieldaten bestehen, automatisch im Testläufer und einmal von Hand.

**AT-01 Meilenstein pflegen und im Projektplan sehen**

- [ ] Übersicht öffnen, Initiative anklicken: Initiative öffnet mit ihren Meilensteinen.
- [ ] Meilenstein anlegen (Titel, Monat, Phase); leere Pflichtfelder werden abgewiesen.
- [ ] „Für Management“ markieren und speichern: Toast „Gespeichert“, Eintrag im Protokoll.
- [ ] Projektplan mit Filter „nur Management“: Meilenstein steht bei der Initiative im richtigen Monat.
- [ ] Übersicht: Meilenstein steht unter „Nächste Management-Meilensteine“, sofern in den nächsten 3 Monaten.
- [ ] Neu laden sowie Export und Import: Meilenstein bleibt, existiert genau einmal.
- [ ] Markierung entfernen: verschwindet aus „nur Management“ und Übersicht, bleibt in der Initiative.

**AT-02 Struktur**

- [ ] Workstream anlegen, Aufgabe anlegen, Aufgabe auf „Erledigt“: Fortschritt von Workstream und Initiative springt.

**AT-03 Pläne**

- [ ] Workstream-Zeitraum ändern: Plan der Initiative und Projektplan zeigen ihn ohne zweite Pflege; Filter und Zurücksetzen wirken.

**AT-04 Fortschritt**

- [ ] Aufgabe auf „Erledigt“: Ist, Abweichung, Fortschritts-Ampel und Statusvorschlag in Workstream, Initiative und Übersicht ändern sich korrekt.

**AT-05 Risiken**

- [ ] Risiko mit W 4, A 4 anlegen: Punkt in Matrix (Feld 4/4), Score 16, Stufe hoch, Risiko-Ampel „Kritisch“, höchster Score in der Übersicht.

**AT-06 Budget**

- [ ] Ist-Wert eines Monats erfassen: Kurve, Verbrauch, Burn-Rate, Reichweite und Prognose rechnen neu; Überblick und Übersicht folgen.

**AT-07 KPIs**

- [ ] Messwert erfassen, der das Ziel erreicht: Karte zeigt „Ziel erreicht“, Verlauf hat einen Punkt mehr, Überblick folgt.

**AT-08 Steuerung**

- [ ] Statusbericht schreiben: Ampeln sind vorbelegt, Bericht erscheint im Verlauf, im Überblick und als Datum in der Übersicht; Pflegehinweis „Bericht veraltet“ verschwindet.
- [ ] Entscheidung mit Frist gestern anlegen: als überfällig markiert, in V4 und in der Kachel gezählt.

**AT-09 Jira-Import**

- [ ] Test-CSV mit 5 Tickets importieren: 5 Aufgaben im richtigen Workstream, schreibgeschützt.
- [ ] Dieselbe CSV mit 2 geänderten Status erneut importieren: keine Dubletten, 2 Aufgaben aktualisiert, Protokoll vollständig.

**AT-10 Barrierefreiheit (Stichprobe über alle Ansichten)**

- [ ] Genau eine `h1`, jedes Feld und jeder Knopf mit Namen, keine doppelten IDs, Tabellen mit Kopfzeilen, Grafiken mit Textbeschreibung, Ampeln mit Text.
- [ ] Kompletter AT-01-Ablauf nur mit der Tastatur möglich.

**AT-11 Rechte-Vorschau**

- [ ] „Ansicht als“ Lesende ohne Budget: kein Budget-Reiter, keine Budgetzahl in Übersicht, CSV und Druck; keine Änderungsknöpfe.
- [ ] „Ansicht als“ Pflegende: eigene Initiative änderbar, fremde nur lesend.
- [ ] Als PMO Budget-Kennzeichen vergeben: die Person sieht danach das Budget. Letzte PMO-Person lässt sich nicht entfernen.

**Zusätzlich:** Keine Fehler in der Browser-Konsole, keine Netzwerkanfrage beim Öffnen (Entwicklerwerkzeuge, Reiter Netzwerk), Druckvorschau der Übersicht passt auf A4 quer.

## 15 Annahmen, offene Entscheidungen und Abgrenzung

Gebaut werden kann sofort; die folgenden Punkte gelten mit der genannten Annahme, bis sie geklärt sind.

| ID | Frage | Annahme im Bau | Mit wem |
| --- | --- | --- | --- |
| R-02 | Initiative oder Maßnahme? Heißt es „Workstream“? | „Initiative“, „Workstream“; Begriffe zentral austauschbar | Alina |
| R-05 | Gelten die sechs Phasen für alle Initiativen? | ja, in Stammwerten änderbar | Alina |
| R-06 | Bedeutung von Spoke und Projektmanager (Hub) | zwei Textfelder, steuern keine Rechte | Alina |
| R-09 | Darf Allianz Neo eingebettet werden? | intern ja; vor externer Weitergabe klären, Ersatzschrift ist definiert | IT, Marke |
| D-05 | Schwellen der Ampeln | Werte aus Abschnitt 6 | Alina |
| D-11 | Jira: Cloud oder Server, Epic = Workstream, Exportformat? | CSV-Import mit frei wählbarer Spaltenzuordnung | Alina, IT |
| D-12 | Fortschritt gewichten (Story Points, Stunden)? | Aufgaben zählen; Feld `aufwand` vorbereitet | Alina |
| D-13 | Risikoskala und Kategorien, Konzernvorgabe? | 5×5, Stufen 1–6 / 7–14 / 15–25 | Alina, Risikomanagement |
| D-15 | KPI-Katalog, Lieferant und Rhythmus der Messwerte | Katalog im Dashboard, monatlich von Hand | Alina |
| D-16 | Reporting-Rhythmus | monatlich, veraltet nach 30 Tagen | Alina |
| D-10 | Datenklassifizierung, Ablage, Sicherung | HTML-Fassung nur mit fiktiven Daten | IT |
| neu | Soll die HTML-Fassung die Server-Fassung ersetzen oder ergänzen? | ergänzen: Demo und Offline-Nutzung, gleiches Datenformat | Auftraggeber |

**Bekannte Grenzen der HTML-Fassung:**

- Daten liegen nur im Browser einer Person; wer den Browser-Speicher löscht, verliert ungesicherte Änderungen. Gemeinsames Arbeiten nur über Export und Import.
- Rechte sind Vorschau, kein Schutz (Abschnitt 10).
- „Heute“ folgt der Uhr des Rechners.

**Bewusst nicht enthalten:**

- Aggregierte Risikomatrix über alle Initiativen \[INPUT\].
- Zeiterfassung, Rechnungswesen, eigene Ticketverwaltung.
- Jira-Synchronisierung über die Schnittstelle (J3), Benachrichtigungen, Ziehen von Gantt-Balken, Budget je Workstream, Trennung Investition/Betrieb, SAP-Anbindung \[INPUT R-07\].
- Ausbau Stufe C: Kapazität und Ressourcen, Nutzen-Tracking, Stage-Gates, Strategie-Mapping, automatisiertes Reporting, Szenario und Priorisierung, Ambitionsniveau, Tab „Bestandsdaten“ der Referenz.
