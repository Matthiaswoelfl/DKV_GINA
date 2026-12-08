# Input-Log

Gesichtet am 07.12.2026 (G1 „Input sichten und Bauplan aktualisieren“). Ergebnis eingearbeitet in `docs/00_Zielbild-und-Bauplan_v03.md`.

## Eingang

| Datum | Datei | Ordner | Gesichtet | Kurzinhalt |
|---|---|---|---|---|
| 07.12.2026 | `Playbook_v2.1/` (946 Dateien, 138 MB) | 01_Designvorlage | ja | AI-/IT-Governance-Playbook der APKV als statische Web-App: Allianz-Design (Tokens, Allianz Neo, Logos), App-Rahmen, Komponenten, localStorage mit Export/Import. Inhalt (Governance, OneTrust, Kontakte) ist für das Dashboard nicht relevant. |
| 07.12.2026 | `Bestandsmanagement_Dashboard_V_196 1.html` | 02_Referenzmaterial | ja | ADAC-Workshop-Mockup „Bestandsmanagement Dashboard 2026“ mit Beispieldaten, nur lesend. Ansichten: Dashboard (KPI-Zeile, Maßnahmenportfolio, Budget, Ambitionsniveau 2031), Bestandsdaten, Budget, Maßnahmen (Steuerung, Deep Dive je Maßnahme), Berichte. |
| – | – | 03_Anforderungen | – | leer |

## Was übernommen wird

| Aus | Übernahme | Wofür |
|---|---|---|
| Designvorlage | Farb-, Schrift-, Abstands- und Radius-Tokens (`tokens.css`), Allianz Neo (WOFF2), Allianz-Logo (SVG) | `app/web/assets/` |
| Designvorlage | Muster: Kopfzeile mit Logo und Projektname, Karten, Pills, Status-Kennzeichen, Fortschrittsring, Tabs, Toast-Meldungen, Fokus- und Kontrastregeln (WCAG) | `app/web/components/` |
| Designvorlage | Technisches Muster: statische Seite mit Hash-Router, Speichern im Browser, Export/Import, strenge Content-Security-Policy | Demo-Build |
| Referenz | Aufbau Portfolio-Zeile: Handlungsfeld · Titel · betroffene KPIs · Status · Phase x/6 · aktuelle Phase bis KW · Verantwortliche | V1 Managementübersicht |
| Referenz | Aufbau Deep Dive: Beschreibung · Ziel · Verantwortung · Bereiche & Abhängigkeiten · Fertigstellung · Prozessphase mit aktuellem Stand · Budget · nächste Meilensteine · KPI-Impact | V2 Initiative |
| Referenz | Meilenstein mit Monat, Titel, Kurzbeschreibung und Phasenbezug | Datenmodell Meilenstein |
| Referenz | Statuswerte „Im Plan · Beobachten · Kritisch“, Prozessphasen 1–6 | Stammwerte (zu bestätigen) |

## Abgleich mit Zielbild und Bauplan

| Nr. | Vorgabe aus dem Input | Quelle | Betroffene Ansicht oder Feld | Konflikt mit dem Plan | Entscheidung oder Rückfrage |
|---|---|---|---|---|---|
| I-01 | Marke: Designvorlage ist Allianz (Blau, Allianz Neo), Referenz ist ADAC (Gelb/Schwarz, Calibri, ADAC-Logo) | beide | gesamtes Design | ja, Widerspruch | **Entschieden 07.12.2026: Allianz-Design.** ADAC-Mockup nur als Inhaltsvorlage |
| I-02 | Die Referenz spricht von „Maßnahme“, der Auftrag von „Initiative“ | Referenz | Begriffe in allen Ansichten | ja, Begriff | Rückfrage R-02. Arbeitsannahme: „Initiative“, im Code ein Begriff |
| I-03 | Initiative hat Handlungsfeld (Kundenzufriedenheit, -bindung, -durchdringung) und betroffene KPIs | Referenz | Initiative, V1 | teilweise: berührt die Ausbauoption Strategie-Mapping | Handlungsfeld als einfaches Feld ins Grundgerüst, KPI-Zuordnung und Ambitionsniveau als Ausbau (R-04) |
| I-04 | Prozessphase 1–6 (Problem erkennen … Erfolg messen) mit „aktuellem Stand“ | Referenz | Initiative, V1, V2 | nein, Erweiterung | ins Grundgerüst; Phasenliste konfigurierbar (R-05) |
| I-05 | Status als Ampel „Im Plan · Beobachten · Kritisch“, manuell | Referenz | Initiative | nein | übernommen, D-05 damit vorentschieden (Bestätigung durch Alina) |
| I-06 | Zwei Rollen je Initiative: „Spoke“ und „Projektmanager (Hub)“ | Referenz | Initiative | ja: Plan hatte eine verantwortliche Person | zwei Rollenfelder; Bedeutung der Rollen ist zu bestätigen (R-06) |
| I-07 | Budget je Initiative (freigegeben, verbraucht) und Budgetverlauf über das Jahr | Referenz | Initiative, V1 | nicht im Plan | Erweiterung E-02, nicht im Grundgerüst (R-07) |
| I-08 | KPI-Zeile, Ambitionsniveau 2031, Tab „Bestandsdaten“ (Kennzahlen, Diagramme) | Referenz | V1 | nicht im Plan, gehört zu Kennzahlen-Reporting | nicht im Grundgerüst; Ausbau gemeinsam mit Strategie-Mapping (R-04) |
| I-09 | Tab „Berichte“ | Referenz | – | Ausbauoption „automatisiertes Reporting“ | bleibt Ausbau |
| I-10 | Meilensteine sind monatsgenau („Dez 2026“), Phasen „bis KW 04/2027“ | Referenz | Termin-Feld | teilweise: Plan sah Datum oder KW vor | Termin als Datum, KW oder Monat; Anzeige nach Granularität (R-08) |
| I-11 | Referenz ist nur lesend, keine Bearbeitung | Referenz | V2, AP5 | nein | Bearbeitung wird neu gebaut |
| I-12 | Management-Markierung von Meilensteinen existiert in der Referenz nicht | Referenz | Meilenstein | nein | bleibt wie geplant (`managementRelevant`) |
| I-13 | Playbook nutzt Seitennavigation (296 px) für viele Seiten | Design | Navigation | nein | Für 3 Hauptansichten Kopfzeile mit Tabs statt Seitenleiste (wie in der Referenz); Komponenten aus dem Playbook |
| I-14 | Designvorlage enthält Kontaktdaten und interne Dokumente | Design | Datenschutz | – | nur Tokens, Schriften, Logo und Muster übernehmen; keine Inhalte |
| I-15 | Allianz Neo ist eine Hausschrift | Design | Assets | – | Nutzung intern; vor externer Weitergabe klären (R-09) |
| I-16 | Kein Input zu Anforderungen | – | D-02 bis D-06 | – | weiterhin mit Alina zu klären |

## Rückfragen

| Nr. | Frage | Wen |
|---|---|---|
| R-01 | Allianz- oder ADAC-Design? **Entschieden 07.12.2026: Allianz-Design** | erledigt |
| R-02 | Heißen die Einheiten „Initiativen“ oder „Maßnahmen“? | Alina |
| R-03 | Ist die ADAC-Workshopunterlage „Bestandsinitiative Workshop II“ (Desktop) Teil des Inputs? Sie ist noch nicht abgelegt und nicht gesichtet. | Auftraggeber |
| R-04 | Gehören KPI-Zuordnung, Steuerungs-KPIs und Ambitionsniveau in den ersten Stand oder in den Ausbau (Strategie-Mapping)? | Alina |
| R-05 | Gelten die sechs Prozessphasen für alle Initiativen? | Alina |
| R-06 | Was bedeuten „Spoke“ und „Projektmanager (Hub)“, und wer pflegt? | Alina |
| R-07 | Wird Budget im Dashboard gepflegt, und woher kommen die Ist-Kosten? | Alina |
| R-08 | Werden Meilensteine monats-, wochen- oder tagesgenau geplant? | Alina |
| R-09 | Darf Allianz Neo in einer auf Posit Connect bereitgestellten App eingebunden werden? | IT / Marke |
