# PMO-Dashboard AZ: Erweiterung auf Portfolio-Steuerung (Bauplan v04)

Entwurf v04 · Stand 07.12.2026 · Status: Konzept, wartet auf Freigabe · Es wurde noch nichts davon gebaut.

Kennzeichnung: **[INPUT]** vom Auftraggeber genannt · **[EMPFEHLUNG]** Vorschlag · **[OFFEN]** zu klären · **[ANNAHME]** Arbeitshypothese

**Grundlage:** Der erste Stand (Übersicht, Initiative mit Meilensteinen, Projektplan, Demo und Server) läuft und ist getestet, siehe `01_Baustand.md`. Dieser Plan erweitert ihn.

**Änderungen gegenüber v03 (aus deinen Vorgaben):**
1. Unter jeder Initiative gibt es **Workstreams**, darunter **Aufgaben** (Jira-Tickets o. Ä.). [INPUT]
2. **Projektplan je Initiative** und **übergreifender Projektplan**. [INPUT]
3. **Risikomatrix je Initiative.** Eine aggregierte Risikomatrix über alle Initiativen bleibt ausgeschlossen. [INPUT, bleibt]
4. **Fortschrittstracking**, **KPIs**, **Budget-Burn**. Das waren bisher Ausbau (E-02, E-03), sie rücken in den Kern. [INPUT]
5. Alles ist klickbar: von jeder Zahl und jeder Zeile gelangt man zur Quelle (Abschnitt 2).
6. Weitere PMO-Bausteine aus meiner Sicht (Abschnitt 5).

---

## 1 Struktur und Datenmodell

```
Portfolio
 └─ Initiative ──┬─ Workstream ── Aufgabe (Jira-Ticket oder manuell)
                 ├─ Meilenstein (optional einem Workstream zugeordnet)
                 ├─ Risiko
                 ├─ KPI-Zuordnung ── KPI-Messwert (je Monat)
                 ├─ Budget ── Plan- und Ist-Werte je Monat, Prognose
                 ├─ Statusbericht (Verlauf)
                 ├─ Entscheidung / Eskalation
                 └─ Abhängigkeit (zu anderer Initiative)
```

| Objekt | Wichtige Felder | Neu / geändert |
|---|---|---|
| **Workstream** | id, initiativeId, titel, verantwortlich, start, ende, status (Ampel), fortschrittsmodus (aus Aufgaben / manuell), fortschrittManuell | neu |
| **Aufgabe** | id, workstreamId, titel, jiraKey, jiraUrl, status (offen / in Arbeit / blockiert / erledigt), verantwortlich, faellig, aufwand (optional), quelle (jira / manuell) | neu |
| **Meilenstein** | wie bisher, plus `workstreamId` (optional), `terminBasis` (ursprünglich geplant, für Trend) | erweitert |
| **Risiko** | id, initiativeId, titel, beschreibung, kategorie, wahrscheinlichkeit 1–5, auswirkung 1–5, **Score = W × A (berechnet)**, massnahme, verantwortlich, frist, status (offen / in Behandlung / eingetreten / geschlossen) | neu |
| **KPI** (Stammdaten) | id, name, einheit, richtung (höher/niedriger ist besser), quelle, beschreibung | neu |
| **KPI-Zuordnung** | initiativeId, kpiId, ausgangswert, zielwert, zieltermin | neu |
| **KPI-Messwert** | initiativeId, kpiId, periode (Monat), wert | neu |
| **Budget** | initiativeId, freigegeben, waehrung, planProMonat[], istProMonat[], prognoseBisEnde | neu |
| **Statusbericht** | initiativeId, datum, ampel je Dimension (Zeit, Budget, Risiko, Umfang), zusammenfassung, naechsteSchritte, verfasser | neu |
| **Entscheidung / Eskalation** | id, initiativeId, titel, benoetigtVon, bis, status (offen / entschieden), ergebnis | neu |
| **Abhängigkeit** | vonInitiative, aufInitiative, beschreibung, kritisch (ja/nein) | `abhaengigkeiten` wird von Freitext zu Verweisen |

### Abgeleitete Werte (nie gespeichert, kein Doppelpflegen)
- **Fortschritt Workstream** = erledigte Aufgaben ÷ alle (optional gewichtet nach Aufwand), oder manueller Wert.
- **Fortschritt Initiative** = gewichteter Schnitt der Workstreams (Gewicht = Dauer oder Aufwand) [EMPFEHLUNG].
- **Soll-Fortschritt** = verstrichene Zeit zwischen Start und Ende. **Abweichung** = Ist minus Soll. Daraus ein *Vorschlag* für die Zeit-Ampel; der Status bleibt manuell (D-05).
- **Burn-Rate** = Ist-Kosten der letzten 3 Monate ÷ 3. **Verbrauch** = Ist ÷ freigegeben. **Reichweite** = Restbudget ÷ Burn-Rate. **Prognose** = Ist + Burn-Rate × Restmonate, falls nicht manuell überschrieben.
- **Meilenstein-Trend** = Verschiebung in Tagen gegenüber `terminBasis`, Anzahl der Verschiebungen.
- **Planzeitraum der Initiative** = früheste Workstream-Start bis späteste Workstream-Ende.
- **Risiko-Score und Stufe** (grün / gelb / rot) aus der Matrix.
- **Pflegequalität** je Initiative (Abschnitt 5).

**Regel gegen Doppelpflege bleibt:** Jedes Objekt wird an genau einer Stelle gepflegt. **Jira-Tickets bleiben in Jira führend.** Das Dashboard spiegelt sie und pflegt sie nicht doppelt (siehe D-11).

---

## 2 Ansichten und Klickwege

Navigation: **Übersicht · Initiativen · Projektplan · (später) Berichte**. Die Initiative erhält eine eigene Reiternavigation.

```
Übersicht ──▶ Initiative ──▶ Reiter: Überblick | Plan | Workstreams | Risiken | KPIs | Budget | Verlauf
                                          │          │            │
                                          │          └▶ Workstream ──▶ Aufgabe (Link zu Jira)
                                          └▶ Meilenstein
Projektplan (übergreifend) ──▶ Zeile auf-/zuklappen: Initiative ▸ Workstreams ──▶ Initiative / Workstream
```

| Nr. | Ansicht | Inhalt |
|---|---|---|
| V1 | **Übersicht** | Kopf-KPIs des Portfolios (Initiativen nach Status, Gesamtbudget und Verbrauch, überfällige Meilensteine, offene Entscheidungen). Portfolio-Tabelle je Initiative mit **Ampeln je Dimension** (Zeit, Budget, Risiko, Fortschritt), Fortschrittsbalken Ist gegen Soll, Burn in %, höchster Risikoscore, nächster Meilenstein. Sortier- und filterbar. |
| V2 | **Initiative: Überblick** | Stammdaten wie bisher, dazu aktueller Statusbericht, Fortschritt Ist/Soll, Mini-Gantt, Top-Risiken, Budget-Kurzbild, KPI-Kacheln, offene Entscheidungen. Jede Kachel führt in den passenden Reiter. |
| V2a | **Initiative: Plan** | Projektplan der Initiative: Zeitachse mit Workstreams als Balken, Meilensteine als Marker, Heute-Linie, aufklappbar bis auf Aufgabenebene mit Fälligkeit. Ansicht Zeitachse oder Liste. Bearbeiten von Workstream-Zeiten und Meilensteinen direkt hier. |
| V2b | **Initiative: Workstreams** | Tabelle der Workstreams mit Fortschritt, Ampel, Verantwortlichen, offenen und blockierten Aufgaben. Klick öffnet den Workstream mit seinen Aufgaben (Status, Fälligkeit, Link nach Jira). |
| V2c | **Initiative: Risiken** | Risikoregister und **5×5-Matrix** (Wahrscheinlichkeit × Auswirkung), Risiken als nummerierte Punkte. Klick auf einen Punkt öffnet das Risiko mit Maßnahme, Verantwortlichem und Frist. |
| V2d | **Initiative: KPIs** | KPI-Kacheln mit Ausgangswert, Ist, Ziel und Verlauf (Linie), Abstand zum Ziel. KPI zuordnen, Messwerte erfassen. |
| V2e | **Initiative: Budget** | Burn-Kurve: kumuliert **Plan, Ist, Prognose** und Linie Freigabe. Kacheln Verbrauch, Burn-Rate, Reichweite in Monaten, Prognose gegen Budget. Monatstabelle mit Werten zum Erfassen. |
| V2f | **Initiative: Verlauf** | Statusberichte als Zeitleiste, Entscheidungen und Eskalationen, Änderungsprotokoll der Initiative. |
| V3 | **Projektplan übergreifend** | Eine Zeile je Initiative (Balken aus Workstream-Zeiten, Meilensteine als Marker), aufklappbar auf Workstreams. Filter wie bisher, dazu Workstream, Verantwortliche, Ampel. Abhängigkeiten als Verbindungslinien oder Markierung [EMPFEHLUNG: Markierung zuerst]. Klick führt zur Initiative oder zum Workstream. |
| V4 | **Entscheidungen und Eskalationen** (Liste über alle) | Offene Entscheidungen nach Fälligkeit, Klick zur Initiative. |
| – | Aggregierte Risikomatrix | **nicht vorgesehen.** In V1 erscheint je Initiative nur der höchste Score als Zahl, keine Portfolio-Matrix. |

**Klickbarkeit als Regel:** Jede Zahl in V1 und V2 (z. B. „3 überfällig“, „2 rote Risiken“, „82 % Budget“) öffnet die zugehörige Liste oder den Reiter, vorgefiltert. Jede Zeile führt zur Detailansicht. Von jeder Detailansicht gibt es Brotkrumen zurück (Übersicht ▸ Initiative ▸ Workstream). Browser-Zurück funktioniert, Adressen sind teilbar.

---

## 3 Fortschrittstracking im Detail [EMPFEHLUNG]

1. Aufgaben tragen den Status. Der Workstream-Fortschritt wird daraus berechnet.
2. Ist ein Workstream ohne Aufgaben (z. B. frühe Phase), darf der Fortschritt **manuell** geschätzt werden, mit Kennzeichnung „geschätzt“.
3. Die Initiative zeigt **Ist gegen Soll**. Weicht sie um mehr als 10 Prozentpunkte ab, schlägt das Dashboard „Beobachten“ vor, setzt den Status aber nicht selbst [ANNAHME Schwelle].
4. Meilenstein-Trend zeigt, wie oft und wie weit Termine geschoben wurden.
5. Pflege: Fortschritt entsteht beim Pflegen der Aufgaben bzw. beim Jira-Import, nicht durch zusätzliches Eintippen.

---

## 4 Jira-Anbindung [OFFEN, Entscheidung D-11]

| Stufe | Inhalt | Voraussetzung |
|---|---|---|
| **J1 manuell** | Aufgaben im Dashboard anlegen, Jira-Key und Link als Feld. Gut für den Start und die Demo. | keine |
| **J2 Import** | Jira-Export (CSV) importieren; Zuordnung Projekt/Epic/Label → Workstream; erneuter Import aktualisiert, ohne Dubletten (Schlüssel = Jira-Key). Im Dashboard sind importierte Tickets schreibgeschützt. | Exportformat und Feldzuordnung von Alina/IT |
| **J3 Synchronisierung** | Der Server liest Jira regelmäßig über die Schnittstelle (Epics, Status, Fälligkeit). | Jira-Variante (Cloud/Server), Dienstkonto, Freigabe der IT, Netzzugang von Posit Connect |

[EMPFEHLUNG] J1 und J2 jetzt bauen, J3 nach Klärung. Ob ein Jira-Epic je einem Workstream entspricht, muss Alina bestätigen.

---

## 5 Weitere PMO-Bausteine (meine Einschätzung)

Priorisierung: **A** gehört in den ersten erweiterten Stand · **B** danach · **C** später/auf Wunsch.

| Prio | Baustein | Nutzen für das PMO |
|---|---|---|
| A | **Ampeln je Dimension** (Zeit, Budget, Risiko, Fortschritt) statt einer Gesamtampel | zeigt, *warum* eine Initiative kritisch ist; Gesamtstatus bleibt manuell mit Begründung |
| A | **Statusberichte mit Historie** (Datum, Ampeln, Zusammenfassung, nächste Schritte) | Verlauf statt Momentaufnahme; Grundlage für späteres Reporting |
| A | **Pflegequalität / Aktualität** („Stand älter als 30 Tage“, kein Verantwortlicher, überfällige Meilensteine, Risiko ohne Maßnahme) | Alina sieht sofort, wo nachgefasst werden muss; Datenqualität ist sonst die Schwachstelle jedes Dashboards |
| A | **Entscheidungen und Eskalationen** mit Frist und Adressat | zeigt, wo das Management gebraucht wird |
| A | **Abhängigkeiten zwischen Initiativen** als Verweise | kritische Pfade über Initiativen hinweg, klickbar |
| B | **Meilenstein-Trend** (Basistermin gegen aktuell) | früher Hinweis auf Verzug |
| B | **Excel-/CSV-Export** je Ansicht | PMO arbeitet erfahrungsgemäß weiter in Excel und PowerPoint |
| B | **Druck-/Präsentationsansicht** der Übersicht und je Initiative (Einseiter) | ersetzt das manuelle Foliebauen vor Lenkungskreisen |
| B | **Gespeicherte Filter / Sichten** (z. B. „Mein Handlungsfeld“) | Alltagstauglichkeit |
| B | **Rechte** (lesen / eigene Initiative pflegen / PMO alles) | sobald mehr als das PMO-Team schreibt (E-05) |
| C | **Kapazität und Ressourcen** (FTE je Workstream und Monat) | Engpässe sichtbar machen; braucht Datenquelle |
| C | **Nutzen-/Benefits-Tracking** (geplanter gegen realisierter Nutzen in Euro) | Business Case über die Laufzeit; hängt an KPI und Budget |
| C | **Stage-Gates** (Freigaben je Phase mit Kriterien) | formale Steuerung, wenn gewünscht |
| C | **Strategie-Mapping, automatisiertes Reporting** | bleiben Ausbau wie vereinbart |
| C | **Szenario/Priorisierung** (Scoring, Portfolio-Bewertung) | erst nach Klärung der Steuerungslogik |

Nicht in den Kern: Zeiterfassung, Rechnungswesen, eigene Ticketverwaltung.

---

## 6 Bauplan (Inkremente)

Jedes Inkrement ist für sich lauffähig, testbar und ergänzt die Demo. Reihenfolge nach Abhängigkeit und Nutzen.

| Inkr. | Inhalt | Abhängig von | Abnahme |
|---|---|---|---|
| **I-1 Struktur** | Datenmodell Workstream und Aufgabe, Beispieldaten erweitert, Reiter-Navigation in der Initiative, Brotkrumen, Workstreams-Reiter mit Aufgaben (J1) | D-11 (nur J1), R-02 | **AT-02:** Initiative → Workstream → Aufgabe anlegen, Fortschritt springt |
| **I-2 Pläne** | Plan je Initiative (Gantt aus Workstreams, Meilensteine, aufklappbar), übergreifender Plan mit aufklappbaren Workstreams, Filter | I-1 | **AT-03:** Workstream-Zeit ändern → beide Pläne zeigen es ohne zweite Pflege |
| **I-3 Fortschritt** | Ist/Soll, Ampel-Vorschläge, Meilenstein-Trend, Ampeln je Dimension in V1 | I-1, I-2 | **AT-04:** Aufgabe auf erledigt → Workstream, Initiative und Übersicht ändern sich korrekt |
| **I-4 Risiken** | Risikoregister, 5×5-Matrix je Initiative, Score, Maßnahmen | I-1 | **AT-05:** Risiko anlegen → Matrix, Initiative und Übersicht (höchster Score) |
| **I-5 Budget-Burn** | Budget, Monatswerte, Burn-Kurve, Burn-Rate, Reichweite, Prognose | R-07 (Quelle der Ist-Kosten) | **AT-06:** Monatswert erfassen → Kurve, Verbrauch, Reichweite rechnen neu |
| **I-6 KPIs** | KPI-Stamm, Zuordnung, Messwerte, Verlauf | KPI-Katalog | **AT-07:** Messwert erfassen → Kachel und Verlauf |
| **I-7 Steuerung** | Statusberichte mit Verlauf, Entscheidungen, Abhängigkeiten, Pflegequalität | I-1 | **AT-08:** Statusbericht schreiben → erscheint im Verlauf und in V1 |
| **I-8 Jira-Import** | J2: Import und Zuordnung | D-11 | **AT-09:** Import zweimal → keine Dubletten, Status aktualisiert |
| **I-9 Feinschliff** | Export, Druckansicht, gespeicherte Filter, Barrierefreiheit, Server-Probedeployment | I-1 bis I-7 | Prüfprotokoll |

AT-01 (Meilenstein pflegen und im Projektplan sehen) bleibt und läuft nach jedem Inkrement mit. Für **I-1 bis I-3** ist keine Klärung nötig, sie können sofort starten. I-4 und I-6 lassen sich mit meinen Annahmen bauen. I-5 hängt an R-07.

---

## 7 Offene Entscheidungen und Rückfragen (neu)

| ID | Frage | Empfehlung | Mit wem |
|---|---|---|---|
| D-11 | Jira: Cloud oder Server? Soll Jira führend bleiben? Entspricht ein Epic einem Workstream? Import oder Schnittstelle? | Jira führend, zuerst Import (J2) | Alina, IT |
| D-12 | Fortschritt: Aufgaben zählen, nach Aufwand (Story Points/Stunden) gewichten oder manuell? | zählen, später gewichten | Alina |
| D-13 | Risikoskala: 5×5 oder 3×3, und gibt es eine Konzernvorgabe für Kategorien und Schwellen? | 5×5 mit Stufen grün (1–6), gelb (7–14), rot (15–25) | Alina, Risikomanagement |
| D-14 | Budget: Woher kommen die Ist-Kosten (Handeingabe, SAP-Export)? Granularität Monat? Währung, Investition/Betrieb getrennt? Budget auch je Workstream? | Monat, Handeingabe, je Initiative | Alina, Controlling (R-07) |
| D-15 | KPI-Katalog: Welche KPIs gibt es, wer liefert die Messwerte, wie oft? | Stamm im Dashboard, Messwerte monatlich | Alina (R-04) |
| D-16 | Reporting-Rhythmus: Wie oft Statusbericht (monatlich?), ab wann gilt ein Stand als veraltet? | monatlich, veraltet nach 30 Tagen | Alina |
| D-17 | Aggregierte Risikomatrix bleibt ausgeschlossen. Soll es wenigstens die Zahl „rote Risiken“ je Initiative in der Übersicht geben? | ja, als Zahl | Alina |
| D-18 | Wer darf Budget- und Risikodaten sehen? (vertraulich) | Rechtekonzept vor Produktivbetrieb | IT (D-10) |

Bestehende offene Punkte R-02 bis R-09, D-01a, D-02, D-06 bis D-08, D-10 gelten weiter. Das Begriffsthema R-02 (Initiative oder Maßnahme) und die Frage, ob „Workstream“ so genannt wird, sollte Alina in einem Zug beantworten.

---

## 8 Folgen für den bestehenden Code

- `store.js` und `storage.py` werden von zwei auf mehrere Objektarten verallgemeinert (heute fest verdrahtet auf `initiativen`, `meilensteine`). Das ist die wichtigste Vorarbeit in I-1.
- Die Validierung steht doppelt (JS und Python). Bei wachsendem Modell wird sie aus einer gemeinsamen Beschreibung (`data/schema/`) erzeugt oder geprüft, damit sie nicht auseinanderläuft.
- Die Initiative-Ansicht wird in Reiter zerlegt; die Meilenstein-Pflege wandert in den Plan-Reiter.
- Bestehende Daten bleiben gültig (neue Felder sind optional). Eine Datenmigration im Server ist nicht nötig.
- Diagramme (Gantt, Burn, Matrix, KPI-Verlauf) werden als eigenes SVG ohne Bibliothek gebaut, damit die strenge CSP und der Betrieb ohne Internet erhalten bleiben.

## 9 Nächster Schritt

1. Freigabe von v04 oder Korrekturen. Besonders prüfen: Umfang A/B/C in Abschnitt 5, Reihenfolge in Abschnitt 6.
2. Nach Freigabe starte ich mit **I-1 Struktur** und liefere nach jedem Inkrement eine neue Demo plus Testlauf.
