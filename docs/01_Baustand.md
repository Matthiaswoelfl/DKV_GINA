# Baustand

Stand 07.12.2026 · Freigabe zum Bau durch den Auftraggeber am 07.12.2026 ("Baue direkt jetzt"). Grundlage: `00_Zielbild-und-Bauplan_v03.md`. Die zuvor angekündigten Korrekturen (v04) wurden nicht benannt, der Bau folgt daher v03.

## Arbeitspakete

| AP | Stand | Anmerkung |
|---|---|---|
| AP0 Repository | erledigt (lokal) | Git initialisiert, README. GitHub-Ort offen (D-08), nichts gepusht. |
| AP1 Datenmodell | erledigt mit Annahmen | `config/stammwerte.json`, `scripts/make_sample.py`, `data/sample/beispieldaten.json` (5 Initiativen, 21 Meilensteine, 3 Handlungsfelder). Annahmen R-02, R-05, R-06, R-08 gelten weiter. |
| AP5a Speicherung | erledigt | Browser-Variante und API-Variante, Versionsprüfung, Protokoll. Ablage als JSON-Datei, SQLite wäre austauschbar (D-01a). |
| AP6a Design-Grundlage | erledigt | Allianz-Tokens, Allianz Neo, Logo aus der Designvorlage; Kopfzeile, Tabs, Karten, Pills, Ring, Toast, Formularfelder. |
| AP3 Übersicht und Initiative | erledigt | V1, V2a, V2. KPI-Zeile bewusst nicht enthalten (R-04). |
| AP4 Projektplan | erledigt | Monatsachse, Liste, Filter. Zeitraum 6, 12 oder 24 Monate ab Vormonat (Annahme D-07). |
| AP5b Bearbeitung | erledigt | Initiative und Meilenstein anlegen, ändern, Meilenstein löschen, Management-Markierung, Pflichtfeldprüfung, Hinweis bei Ungespeichertem. |
| AP6b Feinschliff | teilweise | Ansichten gegen Vorlage geprüft (Screenshots). Kontrastprüfung und Druckansicht V1 stehen aus. |
| AP7 Tests und Demo | teilweise | Siehe unten. Probedeployment auf Posit Connect steht aus (Zugang fehlt). |

## Prüfergebnis

| Prüfung | Ergebnis |
|---|---|
| Unit-Tests Python (13): Beispieldaten, Terminformate, API, Konflikte, Validierung, Protokoll, Nutzerkennung, CSP-Header | bestanden |
| AT-01 im Demo-Build (18 Prüfungen, Schritte 1–9) | bestanden |
| AT-01 gegen den lokalen Server mit strenger CSP (19 Prüfungen) | bestanden |

Nicht geprüft: Posit Connect selbst, Internet Explorer/ältere Browser, Screenreader, Kontrastwerte rechnerisch, Mobilansicht, gleichzeitige Bearbeitung durch zwei Personen im Browser (nur auf Serverebene getestet).

## Bekannte Grenzen
- Initiativen werden archiviert (Feld „Aktiv“), nicht gelöscht.
- Löschen eines Meilensteins verlangt eine Browser-Bestätigung, es gibt kein Rückgängig; das Protokoll hält den Titel fest.
- Berechtigungen gibt es nicht: Jede angemeldete Person darf alles ändern (D-02, D-06, E-05).
- Demo: Daten liegen nur im Browser. Wer den Browser-Speicher löscht, verliert Änderungen, wenn nicht exportiert wurde.
- Server: Der Nutzername kommt auf Posit Connect aus dem Anmelde-Header, lokal aus dem Feld „Bearbeiter:in“ und ist dort nicht verlässlich.
- Zeitzone: „Heute“ und „überfällig“ richten sich nach der Uhr des Browsers.

## Nächste Schritte
1. Alina führt AT-01 in der Demo durch; Rückmeldung zu Feldern, Begriffen (R-02) und Phasen (R-05).
2. Offene Rückfragen R-03, R-04, R-06 bis R-09, D-01a, D-10 klären.
3. Posit-Connect-Probedeployment (`deploy/posit-connect/README.md`).
4. Danach Ausbau nach Bedarf: E-01 Protokoll als Ansicht, E-02 Budget, E-03 KPIs, E-04 Reporting.


---

## Inkrement I-1 Struktur (07.12.2026, Grundlage `00_Zielbild-und-Bauplan_v04.md`)

**Gebaut:**
- Datenmodell: Workstream und Aufgabe (Jira-Schlüssel und -Adresse als Feld, Quelle jira/manuell), Meilenstein mit optionalem Workstream.
- Initiative mit Reitern **Überblick · Plan · Workstreams**, Brotkrumen, Workstream-Detail mit Aufgabenliste. Der Status einer Aufgabe lässt sich direkt in der Zeile ändern.
- Abgeleitet (nicht gespeichert): Fortschritt je Workstream (erledigte Aufgaben oder manuell geschätzt) und je Initiative (nach Dauer gewichtet), offene, blockierte und überfällige Aufgaben. Der Fortschritt steht im Überblick und in der Übersicht.
- Server und Demo: gemeinsame Objektarten, Löschen eines Workstreams entfernt seine Aufgaben und löst Meilensteine vom Workstream, alles im Protokoll.
- Beispieldaten: 5 Initiativen, 15 Workstreams, 37 Aufgaben (davon 26 mit erfundenem Jira-Schlüssel), 21 Meilensteine. Ein Workstream mit geschätztem Fortschritt.
- Jira-Adressen werden nur mit https angenommen und mit `rel=noopener` geöffnet.

**Prüfergebnis:** Python-Tests 18 bestanden. AT-01 und AT-02 im Demo-Build (31 Prüfungen) und gegen den Server mit strenger CSP (32 Prüfungen) bestanden.

**Noch nicht enthalten (spätere Inkremente):** Gantt in den Plänen (I-2), Ist/Soll und Ampeln (I-3), Risiken (I-4), Budget (I-5), KPIs (I-6), Statusberichte, Entscheidungen, Abhängigkeiten (I-7), Jira-Import (I-8). Der Reiter „Plan“ zeigt vorerst nur die Meilensteinpflege.

**Hinweis:** Der Demo-Speicher im Browser heißt jetzt `pmo-dashboard-az-v2`. Eine ältere Demo-Version (v1) wird nicht übernommen, Beispieldaten laden neu. Eine bestehende `data/local/pmo.json` bleibt gültig, hat aber keine Workstreams, bis welche angelegt werden.

---

## Inkrement I-2 Pläne (07.12.2026)

**Gebaut:**
- Gantt-Baustein (`app/web/components/gantt.js`) und Zeilenaufbau (`app/web/views/plaene.js`). Nichts wird zusätzlich gepflegt, beide Pläne lesen Workstreams, Aufgaben und Meilensteine.
- **Plan je Initiative** (Reiter „Plan“): Workstreams als Balken (Füllung = Fortschritt, Farbe und Linienart nach Status), Meilensteine als Marken (Raute = Management), Heute-Linie, Aufklappen der Aufgaben (Marke = Fälligkeit). Zeitraum folgt den Daten. Darunter weiter die Meilensteinpflege.
- **Übergreifender Projektplan**: Darstellung „Gantt“ (neu, Standard), „Monatsraster“ (bisherige Zeitachse), „Liste“. Gantt: Initiative → Workstream → Aufgabe aufklappbar, „Alle aufklappen/einklappen“, zusätzliche Filter Verantwortlich und Status des Workstreams.
- Klick auf Balken oder Marke öffnet Workstream bzw. Meilenstein. Zeiten ändert man im Workstream, Meilensteine im Reiter „Plan“.

**Prüfergebnis:** Python-Tests 18 bestanden. AT-01 bis AT-03 im Demo-Build (38 Prüfungen) und gegen den Server mit strenger CSP (50 Prüfungen) bestanden. AT-03: Workstream-Zeit ändern, beide Pläne zeigen sie ohne zweite Pflege; Filter; Zurücksetzen.

**Grenzen:** Balken lassen sich nicht ziehen (Pflege per Formular). Aufgaben haben nur Fälligkeit, keinen Zeitraum. Der Gantt-Plan ist visuell geprüft, nicht mit Screenreader (Balken und Marken tragen Textbeschreibungen). Mobilansicht nicht geprüft.

---

## Inkrement I-3 Fortschritt, Soll und Ampeln (07.12.2026)

**Gebaut (alles abgeleitet, nichts zusätzlich gepflegt):**
- **Soll-Fortschritt** = verstrichene Zeit zwischen Start und Ende je Workstream, je Initiative nach Dauer gewichtet. **Abweichung** = Ist minus Soll. Im Fortschrittsbalken steht ein Strich für das Soll.
- **Ampeln je Dimension** (Zeit, Fortschritt) in der Übersicht und im Überblick der Initiative, jeweils Farbe, Symbol und Text. Die Zeit-Ampel nimmt überfällige Meilensteine und die größte Verschiebung, die Fortschritts-Ampel die Abweichung. Daraus ein **Vorschlag** für den Status. Im Überblick steht, ob er vom gepflegten Status abweicht. Der Status bleibt manuell (D-05).
- **Meilenstein-Trend**: Neue Meilensteine merken sich ihren Basistermin (`terminBasis`, nur beim Anlegen gesetzt). Die Verschiebung in Tagen zeigt die Meilensteinliste als Hinweis, sie fließt in die Zeit-Ampel ein.
- Schwellenwerte stehen in `config/stammwerte.json` unter `schwellen` [ANNAHME]: Fortschritt gelb ab −10, rot ab −25 Prozentpunkten; Zeit gelb ab 1 überfälligem Meilenstein oder 14 Tagen Verschiebung, rot ab 2 oder 60 Tagen.
- Beispieldaten: vier Meilensteine mit abweichendem Basistermin.

**Prüfergebnis:** Python-Tests 18 bestanden. AT-01 bis AT-04 im Demo-Build (47 Prüfungen) und gegen den Server mit strenger CSP (48) bestanden.

**Grenzen:** Die Anzahl der Verschiebungen steht nicht in der Anzeige (der Server liefert das Protokoll nicht mit der Datenabfrage), nur die Tage gegenüber dem Basistermin. Bestehende Meilensteine ohne Basistermin zeigen keine Verschiebung. Budget- und Risiko-Ampel folgen mit I-4 und I-5. Schwellen sind Annahmen und noch nicht mit Alina abgestimmt.

---

## Inkrement I-4 Risiken (07.12.2026)

**Gebaut:**
- Objektart **Risiko** (Titel, Beschreibung, Kategorie, Wahrscheinlichkeit 1–5, Auswirkung 1–5, Maßnahme, Verantwortlich, Frist, Status offen / in Behandlung / eingetreten / geschlossen). Der **Score** (W × A) und die Stufe werden berechnet, nie gespeichert. Anlegen, ändern, löschen, Protokoll, Versionsprüfung wie bei den anderen Objekten, Validierung in `model.js` und `validation.py`.
- Reiter **Risiken** je Initiative: 5×5-Matrix mit nummerierten Punkten (Klick springt ins Register), Register mit Score, Stufe (Farbe, Symbol, Text), Maßnahme, Frist. Risiken ohne Maßnahme und überfällige Fristen sind markiert. Geschlossene Risiken zählen nicht und sind per Schalter sichtbar.
- Im Überblick der Initiative: Karte „Top-Risiken“. In der Übersicht: Ampel „Risiko“ sowie höchster Score und Zahl der hohen Risiken je Initiative (Annahme D-17). **Keine übergreifende Risikomatrix** (Vorgabe).
- Die Risiko-Ampel fließt in den Statusvorschlag ein.
- Stammwerte [ANNAHME D-13]: 5×5, Stufe niedrig 1–6, mittel 7–14, hoch ab 15, Kategorien Termin, Budget, Technik, Organisation, Recht und Datenschutz, Extern. Beispieldaten: 11 fiktive Risiken.

**Prüfergebnis:** Python-Tests 19 bestanden. AT-01 bis AT-05 im Demo-Build (57 Prüfungen) und gegen den Server mit strenger CSP (58) bestanden.

**Grenzen:** Skala, Kategorien und Schwellen sind nicht mit dem Risikomanagement abgestimmt (D-13). Risiken sind nicht an Workstreams oder Meilensteine gebunden. Die Matrix hat keine Veränderungshistorie (nur das Protokoll). Wer Risikodaten sehen darf, ist offen (D-18): Aktuell sieht jede angemeldete Person alles.

---

## Entscheidungen zu R-07 und D-14/D-18 (07.12.2026, Auftraggeber)

| Frage | Entscheidung |
|---|---|
| Quelle der Ist-Kosten (R-07) | Handeingabe im Dashboard, Monatswerte im Reiter Budget. Keine Schnittstelle. |
| Granularität (D-14) | Monat, ein Budget je Initiative. Kein Budget je Workstream. |
| Kostenarten (D-14) | Eine Summe in Euro, keine Trennung Investition/Betrieb. |
| Sichtbarkeit (D-18) | **Nur ausgewählte Personen.** Das braucht ein Rechtekonzept in der App (E-05). Heute sieht und ändert jede angemeldete Person alles. |

**Folge für I-5:** Das Budget ist bauchbar. Die Einschränkung der Sicht braucht vorab ein Rechtekonzept (wer, welche Rolle, Quelle der Rollen auf Posit Connect). Solange es fehlt, wären Budgetdaten für alle mit Zugang sichtbar. Offen: Reihenfolge Rechte vor Budget oder Budget zuerst mit Hinweis, nur mit Beispieldaten nutzen.

---

## Inkrement I-5 Budget und Burn (07.12.2026)

**Grundlage:** Entscheidungen zu R-07 (Handeingabe, Monat, ein Budget je Initiative, eine Summe in Euro). „Budget zuerst“: gebaut vor dem Rechtekonzept.

**Gebaut:**
- Objektarten **Budget** (freigegeben, optional manuelle Prognose; genau eines je Initiative) und **Budgetwert** (Monat, Plan, Ist; ein Eintrag je Monat). Protokoll, Versionsprüfung, Validierung doppelt (`model.js`, `validation.py`); der Server weist ein zweites Budget oder einen doppelten Monat ab.
- Reiter **Budget** je Initiative: Kacheln (Freigegeben, Verbraucht, Burn-Rate, Reichweite, Prognose), Burn-Kurve kumuliert (Plan, Ist, Prognose gestrichelt, Freigabe) mit Beschriftung am Linienende, Monatstabelle zum Erfassen von Plan und Ist, „6 weitere Monate“.
- Abgeleitet, nie gespeichert: Verbrauch = Ist ÷ Freigabe. Burn-Rate = Schnitt der Ist-Kosten der letzten 3 Monate bis zum letzten Monat mit Ist (weniger Monate, wenn es noch nicht so viele gibt). Reichweite = Restbudget ÷ Burn-Rate. Prognose = Ist + Burn-Rate × Restmonate bis Fertigstellung, oder die manuelle Prognose.
- **Budget-Ampel** aus der Prognose gegen das Budget: bis 100 % im Plan, bis 110 % beobachten, darüber kritisch [ANNAHME, `schwellen` in den Stammwerten]. Sie fließt in den Statusvorschlag ein.
- Überblick der Initiative: Karte „Budget“. Übersicht: Ampel „Budget“, „x % verbraucht“ je Initiative und Kachel „Budget verbraucht“ für das Portfolio.
- Auf dem Reiter steht ein Hinweis zur Vertraulichkeit. Beispieldaten: Budget und Monatswerte für alle 5 Initiativen (fiktiv, eine davon deutlich über Budget).

**Prüfergebnis:** Python-Tests 20 bestanden. AT-01 bis AT-06 im Demo-Build (65 Prüfungen) und gegen den Server mit strenger CSP (66) bestanden. AT-06: Monatswert erfassen, Kurve, Verbrauch, Burn-Rate und Reichweite rechnen neu, Überblick und Übersicht folgen.

**Grenzen:**
- **Sichtbarkeit offen (D-18):** Jede Person mit Zugang sieht und ändert Budgetzahlen. Echte Zahlen erst nach dem Rechtekonzept (E-05) eintragen. Das ist die größte offene Stelle vor dem Produktivbetrieb.
- Der Monat bleibt nach dem Anlegen bestehen (Ist leeren geht, Löschen eines Monats nicht).
- Kein Budget je Workstream, keine Trennung Investition/Betrieb, keine Anbindung an SAP (Entscheidung R-07).
- Schwellen der Ampel sind Annahmen, nicht mit dem Controlling abgestimmt.

## Inkrement I-6 KPIs (07.12.2026)

**Gebaut:** Neuer Reiter „KPIs“ je Initiative. Der KPI-Katalog ist global (Name, Einheit, „höher oder niedriger ist besser“, Quelle, Beschreibung) und wird im Reiter angelegt. Je Initiative wird eine KPI zugeordnet mit Ausgangswert, Zielwert und optional Zieltermin. Messwerte werden je Monat von Hand erfasst (gleicher Monat ersetzt den Wert). Jede KPI hat eine Karte mit Ausgang, Ist (letzter Messwert), Ziel, Abstand, Zielerreichung als Balken, Trend gegenüber dem Vormonat und einem Verlauf als Linie mit Ziellinie (eigenes SVG). Der Überblick der Initiative hat eine Karte „KPIs“ mit den ersten vier.

**Berechnet, nicht gespeichert:** Ist, Zielerreichung in Prozent (Weg vom Ausgangswert zum Ziel), „Ziel erreicht“ (je nach Richtung), Abstand und Trend.

**Daten:** Drei neue Arten `kpis` (KPI-001), `kpizuordnungen` (KZ-001), `kpiwerte` (KW-001), im Browser-Speicher und im Server. Prüfungen stehen doppelt (`model.js`, `validation.py`): Name Pflicht und im Katalog eindeutig, Richtung gültig, Ausgangs- und Zielwert Zahlen und verschieden, KPI je Initiative nur einmal, Messwert je Monat nur einmal. Beim Entfernen einer Zuordnung werden deren Messwerte mitgelöscht (mit Protokoll). KPIs im Katalog lassen sich nicht löschen. Beispieldaten: 5 KPIs, 8 Zuordnungen, 35 Messwerte (fiktiv).

**Getestet:** 21 Python-Tests, AT-07 (Messwert erfassen, Karte, Ziel erreicht, Überblick) in Demo (74 Prüfungen insgesamt) und Server mit strenger CSP (75). Nicht getestet: Posit Connect, Screenreader, Mobilansicht.

**Annahmen und Grenzen (D-15):** Katalog im Dashboard, Messwerte monatlich von Hand. Keine Ampel für KPIs, weil es dafür noch keine abgestimmten Schwellen gibt. Die KPIs fließen nicht in den Statusvorschlag ein. Keine Übersicht über alle KPIs des Portfolios. Katalogeinträge lassen sich noch nicht ändern. Einzelne Messwerte lassen sich nicht löschen, nur überschreiben.

## Inkrement I-7 Steuerung (07.12.2026)

**Gebaut:**
- **Reiter „Verlauf“ je Initiative** mit vier Teilen: Pflegehinweise, Statusberichte als Zeitleiste, Entscheidungen und Eskalationen, Abhängigkeiten.
- **Statusbericht:** Datum, Verfasser, vier Ampeln (Zeit, Budget, Risiko, Umfang), Zusammenfassung, nächste Schritte. Beim Schreiben sind die Ampeln aus den Daten vorbelegt und änderbar. Berichte bleiben als Historie stehen.
- **Entscheidung:** Titel, benötigt von, bis, Status offen oder entschieden, Ergebnis (Pflicht bei „entschieden“). Neue Seite „Entscheidungen“ (Kopfzeile) listet alle offenen über das Portfolio nach Fälligkeit. Gepflegt wird nur in der Initiative.
- **Abhängigkeit:** Verweis von einer Initiative auf eine andere mit Text und Kennzeichen „kritisch“, in beiden Richtungen sichtbar und klickbar. Das Freitextfeld „Abhängigkeiten“ der Initiative bleibt bestehen.
- **Pflegehinweise (abgeleitet):** Statusbericht fehlt oder älter als 30 Tage, kein Projektmanager, überfällige Meilensteine, aktive Risiken ohne Maßnahme, überfällige Entscheidungen. Sichtbar im Verlauf, im Überblick und je Initiative in der Übersicht.
- **Übersicht:** je Initiative Datum des letzten Berichts, offene Entscheidungen, Zahl der Pflegehinweise; zwei neue Kacheln „Offene Entscheidungen“ und „Pflegehinweise“. Der Überblick der Initiative hat Karten „Letzter Statusbericht“, „Offene Entscheidungen“, „Pflegehinweise“.

**Daten:** Neue Arten `statusberichte` (SB), `entscheidungen` (ENT), `abhaengigkeiten` (ABH), Prüfungen doppelt (`model.js`, `validation.py`). Grenze „veraltet“ steht in `config/stammwerte.json` (`berichtVeraltetTage`, 30). Beispieldaten: 5 Berichte, 4 Entscheidungen, 4 Abhängigkeiten.

**Getestet:** 22 Python-Tests, AT-08 (Bericht schreiben, im Verlauf, Überblick und Übersicht; Entscheidung anlegen, überfällig, Liste, Kachel) in der Demo (86 Prüfungen insgesamt) und gegen den Server mit strenger CSP (87). Nicht getestet: Posit Connect, Screenreader, Mobilansicht.

**Annahmen und Grenzen (D-16):** Monatlicher Rhythmus und 30 Tage sind Annahmen. Das Änderungsprotokoll der Initiative (V2f) ist nicht im Verlauf, weil der Server es nicht mit den Daten ausliefert. Abhängigkeiten erscheinen noch nicht im übergreifenden Projektplan (V3). Die Ampeln im Bericht sind frei wählbar und werden nicht gegen die berechneten geprüft. Keine Benachrichtigungen bei überfälligen Entscheidungen.

## Inkrement I-9 Feinschliff (07.12.2026)

**Gebaut:**
- **CSV-Export für Excel** (Semikolon, Dezimalkomma, UTF-8 mit BOM, Formelschutz): Portfolio in der Übersicht (mit der gewählten Filterung), Entscheidungen, Risiken und Budgetmonate je Initiative, Aufgaben je Initiative im Reiter Workstreams.
- **Druckansicht:** Knopf „Drucken“ in der Übersicht und im Kopf jeder Initiative. Das Druckformat blendet Navigation, Knöpfe und Formulare aus, setzt A4 quer und trägt ein Druckdatum. Es gibt keine eigene Folienansicht.
- **Gespeicherte Sicht:** Der Handlungsfeld-Filter der Übersicht und alle Filter des Projektplans bleiben im Browser der Person erhalten (nicht zentral). „Alle“ in der Übersicht setzt zurück.
- **Barrierefreiheit:** Automatische Stichprobe (AT-10) über 13 Ansichten: genau eine Hauptüberschrift, jedes Eingabefeld und jede Schaltfläche mit Namen, keine doppelten Ids, Tabellen mit Kopfzeilen, Grafiken mit Textbeschreibung. Bestanden, ohne Korrektur nötig.
- **Probedeployment vorbereitet:** `scripts/probe_deploy.py <URL> [--key …]` prüft einen laufenden Dienst nur lesend (Startseite, strenge CSP, Health, Datenarten, Nutzerkennung, Testseite gesperrt). `.rscignore` schließt Eingabeordner, Tests, Doku und lokale Daten aus dem Bundle aus. Lokal gegen den Dienst ohne `PMO_DEV`: 8 von 8 bestanden.

**Getestet:** 22 Python-Tests, AT-01 bis AT-10 in der Demo (93 Prüfungen) und gegen den Server mit strenger CSP (94). Der Test „4a Toast“ war im Servermodus knapp getaktet und wartet jetzt auf das Ereignis.

**Nicht getestet / Grenzen:** Das eigentliche Deployment auf Posit Connect (dafür fehlen Zugang und Freigabe D-01a, D-10), echte Drucker- und PDF-Ausgabe, Screenreader (nur die automatische Stichprobe), Farbkontraste als gemessene Werte, Mobilansicht. Export gibt es nicht für den Projektplan und die KPIs. Gespeicherte Sichten gelten pro Browser, nicht pro Person.

## Inkrement I-10 Rechte (08.12.2026, nach `02_Rechtekonzept.md`)

**Gebaut:**
- **Drei Rollen** (PMO, Pflegend, Lesend) und ein **Budget-Kennzeichen** je Person, gepflegt auf der neuen Seite „Berechtigungen“ (nur PMO, nur im Servermodus). Neue Datenart `personen` (PER) mit Kennung, Name, Rolle, Budget-Kennzeichen, zugewiesenen Initiativen.
- **Durchsetzung im Server** (`app/server/rechte.py`): Schreiben ohne Recht endet mit 403 und klarer Meldung. Pflegende ändern nur zugewiesene Initiativen, setzen keine Management-Markierung, legen keine Initiativen an und ändern weder KPI-Katalog noch Personen. Ohne Budget-Kennzeichen fehlen `budgets` und `budgetwerte` in der Antwort, auch das Änderungsprotokoll wird um Budget- und Personeneinträge gekürzt. Eine Person kann nicht in eine andere Initiative „verschoben“ werden.
- **Einrichtung:** `PMO_ADMINS` (Kennungen, kommagetrennt) legt die ersten PMO-Personen fest. Unbekannte Kennungen sind Lesend ohne Budget. Die letzte PMO-Person lässt sich nicht entfernen oder herabstufen (solange `PMO_ADMINS` leer ist).
- **Sicherheitslücke geschlossen:** Der Ersatzheader `X-PMO-User` gilt nur noch mit `PMO_DEV=1`. Vorher hätte sich auf Posit Connect jede Person per Header als beliebige Kennung ausgeben können.
- **Oberfläche:** Die Kopfzeile zeigt Kennung und Rolle. Ohne Änderungsrecht für die geöffnete Initiative verschwinden Formulare und Änderungsknöpfe, ein Hinweis „Nur lesen“ erscheint. Ohne Budgetsicht entfallen Reiter und Karte Budget, die Budgetkachel und die Zahl in der Übersicht, die Budget-Ampel steht auf „nicht sichtbar“. CSV und Druck enthalten dann keine Budgetzahlen. In der Demo-Datei gibt es keine Rechte („Demo: alle Rechte“).

**Getestet:** 24 Python-Tests (Rechtematrix je Rolle, Personenprüfung, letzte PMO-Person, Ersatzheader ohne `PMO_DEV`, Posit-Connect-Header). AT-11 mit vier Testpersonen gegen den Server: Demo 94 Prüfungen, Server 110. Nicht getestet: echte Posit-Connect-Anmeldung und -Gruppen, Zugriff über andere Wege auf die Datei.

**Grenzen:** Das Ausblenden in der Oberfläche ist Komfort, geschützt ist es nur durch den Server. `pmo.json` enthält das Budget im Klartext, wer Zugriff auf Server oder Ablage hat, sieht es (D-10). Die Rollen werden von Hand gepflegt. Die Ampeln im Statusbericht (auch „Budget“) bleiben für alle sichtbar (F-3). Pflegende dürfen später auch den Jira-Import ihrer eigenen Initiativen nutzen (F-1, noch nicht gebaut). Die Textfelder Spoke und Projektmanager steuern keine Rechte.


---

## Inkrement I-8 und HTML-Fassung nach Build-Plan (08.12.2026, Grundlage `03_Build-Plan_HTML.md`)

**Gebaut:**
- **Jira-Import (I-8, B9):** `views/jira.js`, Parser und Abgleich in `model.js` (`parseCsv`, `jiraVorschau`). Trennzeichen, BOM, Anführungszeichen und Zeilenumbrüche werden erkannt; Datumsformate `2027-02-18`, `18.02.2027`, `18/Feb/27`. Abgleich über den Jira-Key, Vorschau vor dem Schreiben, ein Schreibvorgang für alle Zeilen (alles oder nichts), Protokoll je geändertem Feld. Aufgaben mit `quelle: jira` sind in der Oberfläche und im Browser-Speicher schreibgeschützt. Eine von Hand eingetragene Aufgabe mit Jira-Key bleibt `manuell` (nur Verweis).
- **Rechte-Vorschau in der HTML-Datei (B10):** `PMO.pruefenSchreiben` und `PMO.ermittelnPerson` in `model.js` spiegeln `app/server/rechte.py`. „Ansicht als“ in der Kopfzeile, Seite Berechtigungen auch ohne Server, letzte PMO-Person nicht entfernbar oder herabstufbar, Budgetdaten fehlen in der Sicht ohne Budgetsicht (auch in CSV und Druck), Hinweis „Vorschau. In dieser Datei sind Rechte nicht geschützt.“
- **Rahmen (B0/B11):** Speicherschlüssel `pmo-dashboard-az-v3`; Import prüft alle 14 Objektarten (`PMO.validateDb`), weist ungültige Dateien mit den ersten fünf Fehlern ab; Änderungen sind atomar (bei Fehler bleibt der Bestand unverändert); Protokoll auf 5.000 Einträge begrenzt; `storage`-Ereignis für den zweiten Tab; Speicherstatus „Ungespeicherte Änderungen“ in der Kopfzeile; Bearbeiter:in in der Fußzeile; Exportdatei `pmo-daten-JJJJ-MM-TT.json`; CSP als `<meta>` in der gebauten Datei.
- **CSV neu:** Projektplan als Liste, KPI-Messwerte je Initiative; Portfolio-CSV ohne Budgetspalten ohne Budgetsicht.

**Prüfergebnis:** Testläufer (AT-01 bis AT-11, 125 Prüfungen) gegen `pmo-dashboard.html` bestanden, keine Konsolenfehler. Von Hand per Playwright: Export, Import (gültig und ungültig), Reload, zweiter Tab, keine Netzwerkanfrage beim Öffnen. Datei 490 KB.

**Numbering:** AT-09 ist jetzt der Jira-Import, AT-10 Barrierefreiheit, AT-11 Rechte-Vorschau. Die frühere AT-09-Prüfung (Export, Druck, Sicht) läuft als „AX“.

**Nicht geprüft / Grenzen:** Edge und Chrome von Hand (nur Chromium automatisiert), Screenreader, Druckvorschau auf A4 quer von Hand, Leistungsziele bei 50 Initiativen und 1.000 Aufgaben, Jira-Exporte echter Systeme (nur Test-CSV). Jira-Aufgaben lassen sich löschen (zum Aufräumen), nicht ändern. Beispieldaten haben feste Termine (Stand November 2026); `make_sample.py --stichtag` ist nicht umgesetzt.

## Build-Plan v2: Feedback Management (08.12.2026)
Umgesetzt in der HTML-Fassung (`pmo-dashboard.html`), Abnahme `tests/acceptance/runner.html` (141 Prüfungen, inkl. neuem AT-12):
- Titel „APKV | QPR 2027“ (Kopfzeile, Tab, Druck, `config/stammwerte.json`).
- Übersicht: drei Kacheln (laufend / im Plan / kritisch, klickbar auf gefilterte Liste), Tabelle mit drei Spalten, VoSi-Roadmap statt „Nächste Management-Meilensteine“; ein Bildschirm bei 1920×1080, eine A4-Querseite im Druck. Hinweis „Inhalte der Initiativen sind Platzhalter.“
- Handlungsfelder entfernt (Modell, Formulare, Filter, Stammwerte, Daten).
- Neues Objekt VoSi-Termin (`vositermine`, ID VOS-…), Pflegeseite V6 `#/vosi` (nur PMO), `vosiId` an Meilenstein und Entscheidung („Vorlage in VoSi“); Zuordnung setzt die Management-Markierung; Löschen eines Termins mit Zuordnungen wird abgewiesen; VoSi-Linien im Projektplan-Gantt.
- Beispieldaten: genau zwei Dummy-Initiativen, relativ zum Stichtag erzeugt.

Annahmen (offen, bitte bestätigen): VoSi = Vorstandssitzung; „Verantwortlichkeit“ = Projektmanager, Spoke als Zusatzzeile; die Meilensteine ohne VoSi bleiben im Projektplan über „Nur Management“ sichtbar.
Nicht umgesetzt: FastAPI-Server (`app/server`) kennt VoSi noch nicht; `tests/unit/test_server.py` ist auf Stand v1 und wird übersprungen. Der Build-Plan v2 liegt nur als Anhang der Anfrage vor, nicht im Repository.

## Build-Plan v3: Klick-Prototyp „Portfolio-Dashboard | APKV | QBR Q1 2027“ (Stand 10.12.2026)
Eigene Datei `qbr-tool-prototyp.html` (Quellen `app/qbr`, Bau `python3 scripts/build_qbr.py`, Beispieldaten `scripts/make_qbr_sample.py`, Stammwerte `config/stammwerte-qbr.json`). `pmo-dashboard.html` (v2) bleibt unverändert. Plan: `docs/04_Build-Plan_v3.md`. Abnahme: `node tests/acceptance/at-qbr.js` (50 Prüfungen, bestanden; Größe 684 KB, keine Netzwerkzugriffe).

Umgesetzt:
- B0/B1: drei Module A Bewertung, B Tracking, C BWR im Kopf umschaltbar; Rechte je Rolle und Person und Modul (aus/lesen/ändern/steuern), Admin-Seiten Rechte, Personen, Einstellungen (inkl. Demo-Datum); Prozessleiste; „Ansicht als“; letzter Admin nicht löschbar.
- B2: Übersicht nach Skizze, Rahmen-Initiativen, Vorhaben (Pitch-Tab, Bewertung, Fortschritt zugesagter Epics, Statuskarte mit Überschreiben), Epics mit Einheit, Zusage/neuer Scope und Confidence (100/80/50/20/0); Status aus Confidence abgeleitet (Plan 14.1).
- B4: Portfolio-KPIs pflegen (Karten mit Ziel, Abstand, Trend, Verlauf, Messwerte, Auswahl für die Übersicht, max. 4), Budget APKV mit Kurve, Jahresfreigabe und CSV-Import mit Vorschau (simuliert).
- B3: Termine mit drei Feldern (bei BWR automatisch aus den Themen ergänzt), „Ins Decision Log übernehmen“, Dokumente (Upload txt/md/docx/pdf bis 10 MB, Ablage in IndexedDB im Browser, Anzeige von Text, Download, nicht bei QBR-Bewertung und Sanity-Check, Datenschutz-Hinweis), Präsentationsmodus.
- B5: Modul A mit Leinwand (`#/a/leinwand`) und persönlichen Abstimmungslinks (`#/a/stimme/<token>`) in eigenen Tabs, Abgleich über das localStorage-Ereignis; Sitzung, Abstimmung (auch im Hauptfenster): Sitzung, Abstimmung (verdeckt, Pause, neue Runde ab Schwelle, Demo-Termin-Vorschlag), Pitches, Rangfolge mit begründetem Verschieben, Sanity-Check, Freigabe mit Ausgang-Entwürfen, Bewertungsbogen. Stimmen werden nicht protokolliert und nach dem Vorhaben gelöscht.
- B6: Modul C: Übersicht, BWR je Termin (Vorbereitung, Themen mit automatischen Anlässen, Agenda, Live-Ergebnis, Ergebnis), Thema einreichen, Decision Log mit Watch-List, Dokumentation.
- B7: Freigabe-Ausgang mit Filtern, Vorschau je Art (Mail, Termin, Jira-Diff, Confluence-Seite), Kennzeichnung KI-Entwurf (simuliert), Jira-Symbol ⓙ an Feldern, Änderungen erzeugen „Jira schreiben“, „Aus Jira aktualisieren“ zeigt „Anbindung folgt“, Confluence-Seite aus dem BWR.

Abweichungen vom Plan: interne Schlüssel bleiben `initiativen` (Vorhaben) und `workstreams` (Epics); Budget ist für alle mit Lesen auf B sichtbar; Start im Modul B.

Noch offen: B5 Kategorienwechsel in der Rangfolge; Alle Bauschritte des Plans sind umgesetzt (ohne Server-Anbindung). Der FastAPI-Server kennt v3 nicht.

Feinschliff (B8/B9): Übersicht: Status-Kacheln, Vorhabenliste, KPIs über die volle Breite, darunter Termin-Roadmap (Zeitachse der nächsten 8 Wochen mit Karten je Termintag, Muster der VoSi-Roadmap aus v2); Druck auf einer A4-Querseite (ohne Zeitachse); Timebox-Uhr je BWR-Thema (Countdown, Warnung bei Ablauf); Termin-Texte bereinigt; Tastatur (Alt+1/2/3, Fokus) und Druck der übrigen Seiten geprüft (je 1–3 Seiten).

Zusätzlich: Kategorienwechsel in der Rangfolge (nach A: Score entfällt, bleibt gespeichert; B/C/D untereinander: neue Score-Runde in der Sitzung; Begründung Pflicht, Eintrag im Decision Log, Ursprungsrang bleibt); Import der Jahrespriorisierung (CSV, Spaltenzuordnung, Vorschau, setzt Plan-Aufwand in PT je Vorhaben).
