# PMO-Dashboard AZ: Zielbild, Zielstruktur und Bauplan

Entwurf v01 · Stand 07.12.2026 · Status: Planung, wartet auf Freigabe · Es wurde kein Anwendungscode erstellt und keine Datei verschoben.

Kennzeichnung: **[BESTAND]** im Material belegt · **[EMPFEHLUNG]** Vorschlag, muss bestätigt werden · **[OFFEN]** mit Alina oder nach Sichtung des Inputs zu klären · **[ANNAHME]** Arbeitshypothese

---

## 0 Ausgangslage (Bestandsprüfung)

| Prüfpunkt | Befund |
|---|---|
| Projektordner `PMO-Dashboard_AZ` | **Leer.** Kein Git-Repository, kein Code, keine Daten, kein `Input/`-Ordner. Ein vorhandenes Dashboard liegt hier nicht vor. |
| Verwandtes Vorprojekt | A(I)PKV-Projektcockpit unter `Desktop/AI-IT-Governance-Playbook/00_Uebergreifend/01_Projektplan`: Konzept v01, Building-Plan v01, Cockpit v09 (HTML), Umsetzungsplanung v03 (HTML + JSON), Build-Ordner mit `build.py`, `test.py`, `data.json`, `style.css` und JS-Modulen. **[BESTAND]** |
| Stack des Vorprojekts | Eigenständige HTML-Datei mit eingebettetem JSON, Bau per Python-Skript, Speichern per Download einer neuen HTML-Datei, kein Server. **[BESTAND]** |
| Lokal verfügbar | Python 3.15 und Git. Nicht vorhanden: R, Node.js, GitHub CLI. **[BESTAND]** |
| Nicht passend | `Downloads/dashboard-v2.html` ist ein AI-Governance-Inventar (KI-Systeme, Komponenten) und kein Initiativen-Dashboard. Es dient höchstens als Muster für die Bauweise mit `bauen.js`. |

**Rückfrage:** Falls mit „vorhandenes Dashboard“ eine andere Datei gemeint ist, zum Beispiel eine Excel-Liste der Initiativen oder ein Mockup von Alina, bitte in `Input/` ablegen. Arbeitspaket 0 wird dann wiederholt.

**Was sich aus dem Vorprojekt übernehmen lässt (als Muster, nicht als Kopie):**
- Ein Datenobjekt mit mehreren Ansichten: Aufgaben bzw. Meilensteine werden einmal gespeichert und in jeder Ansicht nur gefiltert. Genau das verlangt das Prinzip „ohne doppelte Pflege“.
- Ableiten vor Pflegen: „Nächster Meilenstein“, „überfällig“ und Zählwerte werden berechnet, nicht separat gepflegt.
- Termine als Datum oder als KW, mit klarer Regel für „überfällig“.
- Die Arbeitsweise „Konzept → Building-Plan → Bau“ und eine Testdatei neben dem Build.

**Was bewusst nicht übernommen wird:** Speichern per HTML-Download. Das funktioniert für eine Person. Sobald mehrere Verantwortliche Meilensteine pflegen, entstehen damit parallele Dateistände (siehe D-01).

---

## 1 Zielbild

### 1.1 Kernaussage

Das Dashboard ist der eine Ort, an dem Initiativen und ihre Meilensteine gepflegt werden. Die Managementübersicht und der aggregierte Projektplan sind **Sichten auf dieselben Daten** und keine eigenen Listen. Wer einen Meilenstein in der Initiative ändert und für das Management markiert, sieht die Änderung nach dem Speichern sofort im Projektplan.

### 1.2 Nutzer und Arbeitsweise

| Rolle | Leitfrage | Einstieg | Typische Handlung |
|---|---|---|---|
| Alina (PMO, Gesamtsicht) [ANNAHME zur Rolle] | Wo stehen die Initiativen, was ist für das Management relevant? | Managementübersicht | Initiativen prüfen, Markierungen kontrollieren, Projektplan für Termine nutzen |
| Verantwortliche einer Initiative | Sind meine Meilensteine aktuell? | Initiative (direkt oder über die Übersicht) | Meilenstein anlegen, Termin oder Status ändern, für das Management markieren |
| Management (lesend) [OFFEN, ob direkt Nutzer] | Was steht an, was verschiebt sich? | Aggregierter Projektplan, gefiltert auf „Management“ | Lesen, gegebenenfalls im Termin präsentiert |

### 1.3 Ablauf (Kern-Journey, zugleich Abnahmetest AT-01)

```
Managementübersicht ──Klick auf Initiative──▶ Initiative (Detail)
                                                │
                                                ├─ Meilenstein anlegen oder ändern
                                                ├─ Haken „Für Managementübersicht“ setzen
                                                └─ Speichern
                                                        │
Aggregierter Projektplan ◀──── gleiche Datenquelle ─────┘
(zeigt den Meilenstein ohne zweite Eingabe; Filter „nur Management“)
```

### 1.4 Ansichten und Navigation

| Nr. | Ansicht | Zweck | Stufe |
|---|---|---|---|
| V1 | **Managementübersicht** | Alle Initiativen kompakt: Name, Verantwortliche, Status, nächster markierter Meilenstein, Anzahl überfälliger Meilensteine. Klick öffnet V2. | Grundgerüst |
| V2 | **Initiative (Detail)** | Stammdaten der Initiative und Meilensteinliste mit Inline-Bearbeitung bzw. kurzem Formular, Speichern, Hinweis auf ungespeicherte Änderungen | Grundgerüst |
| V3 | **Aggregierter Projektplan** | Meilensteine aller Initiativen auf einer Zeitachse, gruppiert nach Initiative. Filter: nur für das Management markiert, Initiative, Zeitraum, Status. Umschalter Zeitachse/Liste. Klick führt zur Initiative. | Grundgerüst |
| V4 | Änderungsprotokoll | Wer hat wann was geändert | Erweiterung |
| V5 | Stammdatenpflege | Initiativen anlegen oder archivieren, Personen- und Statuslisten | Erweiterung, im Grundgerüst über Konfiguration oder Beispieldaten |
| – | Strategie-Mapping | Zuordnung der Initiativen zu Strategiezielen | Ausbauoption |
| – | Automatisiertes Reporting | Export oder Versand der Managementsicht (PDF/PPTX) | Ausbauoption |
| – | Aggregierte Risikomatrix | – | **Nicht vorgesehen** |

Navigation: Kopfleiste mit drei Einträgen „Übersicht · Initiativen · Projektplan“ **[EMPFEHLUNG]**. „Initiativen“ öffnet die Liste bzw. die zuletzt geöffnete Initiative. Querverweise: Übersicht → Initiative, Projektplan → Initiative (am Meilenstein), Initiative → Projektplan (vorgefiltert). Das konkrete Layout bleibt offen, bis die Designvorlage vorliegt.

### 1.5 Datenobjekte

| Objekt | Pflichtfelder Grundgerüst | Spätere bzw. offene Felder |
|---|---|---|
| **Initiative** | `id`, `titel`, `verantwortlich`, `status`, `kurzbeschreibung`, `start`, `ende`, `aktiv` | Kategorie oder Bereich [OFFEN], Ampel abgeleitet oder manuell [OFFEN], Budget [OFFEN], `strategieZiele[]` (Ausbau) |
| **Meilenstein** | `id`, `initiativeId`, `titel`, `termin` (Datum oder KW), `status` (offen / erreicht / verschoben [OFFEN]), `managementRelevant` (ja/nein), `verantwortlich`, `geaendertAm`, `geaendertVon` | `forecastTermin` neben dem Plantermin [OFFEN], `kommentar`, `reihenfolge` |
| Person / Rolle | `id`, `name`, `rolle` | Rechte je Initiative (abhängig von D-02) |
| Änderungseintrag | `zeit`, `person`, `objekt`, `feld`, `alt`, `neu` | – |
| Konfiguration | Statuswerte, Ampeldefinition, Zeithorizont | – |

**Kernregel gegen Doppelpflege:** Ein Meilenstein existiert genau einmal und gehört genau einer Initiative. `managementRelevant` ist ein Attribut dieses Meilensteins. V1 und V3 halten keine eigenen Kopien. Abgeleitete Werte (nächster Meilenstein, überfällig, Anzahl) werden beim Anzeigen berechnet und nicht gespeichert.

---

## 2 Zielstruktur des Repositorys

Der Baum ist so angelegt, dass er für beide Stack-Optionen aus D-01 gilt. Die Unterordner von `app/` werden nach der Stack-Entscheidung benannt (zum Beispiel Python-Module oder JS-Dateien).

```
PMO-Dashboard_AZ/
├── README.md                    Zweck, Start lokal, Verweis auf docs/
├── CLAUDE.md                    Arbeitsregeln für die KI-gestützte Umsetzung (optional)
├── .gitignore                   schließt data/local/, Secrets, Build-Ausgaben und ggf. Input/ aus
│
├── Input/                       ABLAGE, kein Anwendungscode, wird nicht ausgeliefert
│   ├── 01_Designvorlage/        Vorlage(n) für Layout und Gestaltung
│   ├── 02_Referenzmaterial/     Beispiele, Bestandslisten, Screenshots
│   ├── 03_Anforderungen/        ergänzende Anforderungen, Gesprächsnotizen mit Alina
│   └── INPUT-LOG.md             Eingang, Datum, gesichtet ja/nein, Auswirkung auf den Plan
│
├── docs/                        Projektdokumentation (versioniert)
│   ├── 00_Zielbild-und-Bauplan_v01.md   dieses Dokument
│   ├── datenmodell.md           Felder, Regeln, Beispiele
│   ├── entscheidungen.md        D-01 ff. mit Status und Datum
│   ├── abnahme.md               Abnahmetests und Prüfprotokolle
│   └── betrieb.md               lokaler Start, GitHub, Posit Connect
│
├── app/                         Anwendungscode
│   ├── views/                   uebersicht, initiative, projektplan
│   ├── components/              wiederverwendbar: Statusanzeige, Meilensteinzeile,
│   │                            Zeitachse, Filterleiste, Bearbeitungsformular, Hinweise
│   ├── logic/                   Ableitungen (nächster MS, überfällig), Aggregation, Validierung
│   ├── storage/                 Speicher-Schnittstelle: lesen, schreiben, protokollieren
│   │                            (austauschbar: Datei, Datenbank oder Dienst)
│   └── assets/                  Styles, Schriften, Logos (erst nach Sichtung der Designvorlage)
│
├── config/
│   ├── app.example.*            Beispielkonfiguration, keine Secrets
│   └── stammwerte.*             Statuswerte, Ampeldefinition, Zeithorizont
│
├── data/
│   ├── schema/                  formales Schema (z. B. JSON Schema) für Initiative und Meilenstein
│   ├── sample/                  fiktive Beispieldaten für Entwicklung, Tests und Demo (versioniert)
│   └── local/                   operative Projektdaten, NICHT im Git
│
├── tests/
│   ├── unit/                    Ableitungen, Validierung, Speicher-Schnittstelle
│   ├── acceptance/              AT-01 und weitere Ende-zu-Ende-Abläufe
│   └── fixtures/                Testdaten
│
├── scripts/                     Bau, Beispieldaten erzeugen, Import aus Excel (falls benötigt)
└── deploy/                      Posit-Connect-Manifest und Anleitung (erst nach D-01)
```

**Begründung der wichtigsten Trennungen**

| Trennung | Warum |
|---|---|
| `Input/` getrennt von `docs/` | `Input/` ist fremdes Rohmaterial mit unklarer Vertraulichkeit. `docs/` enthält unsere eigenen, versionierten Ergebnisse. Ob `Input/` im Git liegt, ist D-09. Empfehlung: nur `INPUT-LOG.md` versionieren. |
| `data/sample/` getrennt von `data/local/` | Beispieldaten sind fiktiv und dürfen ins Repository. Operative Daten zu Initiativen bleiben außerhalb von GitHub. |
| `app/storage/` als eigene Schicht | Die Speicherentscheidung (D-01) ist die größte Unbekannte. Hinter einer Schnittstelle lässt sie sich wechseln, ohne die Ansichten umzubauen. |
| `components/` getrennt von `views/` | Meilensteinzeile, Statusanzeige und Zeitachse werden in V1, V2 und V3 gebraucht. So erscheint ein Meilenstein überall gleich. |
| `deploy/` separat | Posit Connect ist ein möglicher Weg, noch nicht beschlossen. |

**Beibehalten, ergänzen, später umstrukturieren**
- *Beibehalten:* Es gibt im Projektordner nichts zu erhalten. Aus dem Vorprojekt werden Prinzipien und gegebenenfalls einzelne Logikbausteine übernommen, etwa Termin als Datum oder KW und die Überfällig-Regel. Dateien werden nicht kopiert, ohne sie zu prüfen.
- *Ergänzen:* Git-Repository, `Input/`, `docs/`, Schema und Beispieldaten von Beginn an.
- *Später umstrukturieren:* `app/` erhält nach D-01 die stacktypische Struktur. Für Posit Connect kommen `deploy/` und ein Manifest hinzu. Ausbauoptionen erhalten eigene Unterordner unter `views/`.

---

## 3 Umgang mit späterem Input

| Jetzt planbar | Offen bis zur Sichtung | Nach Eingang prüfen |
|---|---|---|
| Drei Hauptansichten und Navigationswege | Konkretes Layout, Raster, Platzierung | Passen Navigation und Ansichten zur Vorlage? Fehlen Ansichten, oder sind welche überzählig? |
| Beziehung Initiative 1 : n Meilenstein, Flag `managementRelevant` | Farben, Schriften, Logos, Komponentenstil | Widerspricht die Vorlage dem Datenmodell, z. B. durch zusätzliche Felder oder andere Statuswerte? |
| Bearbeitungsablauf: öffnen → ändern → markieren → speichern → im Plan sehen | Darstellung der Zeitachse (Gantt, Roadmap, Liste) | Welche Entscheidungen D-xx ändern sich dadurch? |
| Speicher-Schnittstelle, Ableitungsregeln, Tests | Zusätzliche Anforderungen aus den Unterlagen | Welche Rückfragen an Alina entstehen? |
| Ordnerstruktur und GitHub-Ablauf | Vorgaben zu Barrierefreiheit oder Corporate Design | Gibt es Vorgaben zu Hosting, Datenschutz oder Zugriff? |

Es werden keine Gestaltungsdetails angenommen. Farben und Schriften aus dem Vorprojekt (Allianz-Navy u. a.) werden nicht automatisch übernommen, sondern erst gegen die Designvorlage geprüft.

**Planungsschritt „Input sichten und Bauplan aktualisieren“ (G1)** ist ein fester Meilenstein im Bauplan (siehe 4). Ergebnis ist eine Abgleichtabelle in `Input/INPUT-LOG.md` mit vier Spalten: Vorgabe · betroffene Ansicht oder Feld · Konflikt mit dem Plan ja/nein · Entscheidung oder Rückfrage. Danach wird dieses Dokument als v02 fortgeschrieben.

---

## 4 Bauplan

### 4.1 Reihenfolge und Abhängigkeiten

```
AP0 Bestand ─▶ AP1 Zielbild & Datenmodell ─▶ [D-01 Stack/Speicherung] ─▶ AP5a Speicher-Grundlage
                        │                                                     │
                        ▼                                                     ▼
                 [G1 Input sichten] ─────────────┐        AP3 Navigation & Detail (funktional, ungestaltet)
                        │                        │                            │
                        ▼                        │                            ▼
                 AP6 Designintegration ◀─────────┘        AP4 Aggregierter Projektplan
                        │                                                     │
                        └──────────────────────▶ AP7 Tests & Demo (AT-01) ◀───┘
                                                 AP5b Bearbeitung vollständig ──┘
```

Kritischer Pfad für den ersten Stand: AP1 → D-01 → AP5a → AP3 → AP4 → AP5b → AP7. AP3 bis AP5 können **funktional und ungestaltet** gebaut werden, bevor der Input vorliegt. Nur AP6 und Layoutfragen in AP3/AP4 warten auf G1.

### 4.2 Arbeitspakete

**AP0 Bestand und Wiederverwendung** *(weitgehend erledigt)*
- Bauen/entscheiden: Bestand dokumentieren (Abschnitt 0), klären, ob ein weiteres „vorhandenes Dashboard“ existiert, Git-Repository initialisieren, Ordnergerüst ohne Code anlegen.
- Wiederverwendbar: Prinzipien und Logik des A(I)PKV-Cockpits. Neu: alles im Projektordner.
- Voraussetzung: Rückmeldung, ob es weiteres Bestandsmaterial gibt.
- Fertig, wenn: Bestand bestätigt, Repository und leere Struktur angelegt, Ziel-Repository auf GitHub geklärt (D-08).

**AP1 Zielbild und Datenmodell**
- Bauen/entscheiden: Zielbild (Abschnitt 1) mit Alina abstimmen. Felder von Initiative und Meilenstein festlegen, Statuswerte, Terminformat, Regel für „überfällig“, wer markieren darf. Schema in `data/schema/`, fiktive Beispieldaten (etwa 5 Initiativen mit je 3–6 Meilensteinen) in `data/sample/`.
- Wiederverwendbar: Terminlogik Datum/KW und Ableitungsregeln aus dem Vorprojekt. Neu: Schema, Beispieldaten.
- Offen: D-02 bis D-06.
- Fertig, wenn: Alina hat Datenmodell und Statuswerte bestätigt, das Schema validiert die Beispieldaten.

**G1 Input sichten und Bauplan aktualisieren** *(Gate vor AP6 und vor Layoutentscheidungen)*
- Bauen/entscheiden: Unterlagen in `Input/` sichten, Abgleichtabelle erstellen, Widersprüche und Rückfragen festhalten, diesen Plan als v02 fortschreiben.
- Voraussetzung: Unterlagen liegen in `Input/`.
- Fertig, wenn: Jede Vorgabe ist einer Ansicht oder einem Feld zugeordnet oder als Rückfrage markiert, und v02 ist freigegeben.

**AP3 Navigation und Detailansichten** (V1, V2)
- Bauen: App-Rahmen mit Kopfleiste, V1 Managementübersicht, V2 Initiative mit Meilensteinliste (zunächst nur lesend), Querverweise.
- Komponenten neu: Statusanzeige, Meilensteinzeile, Initiativenzeile oder -karte, Leerzustände.
- Offen: Layout (G1), Inhalt der Übersichtszeile (D-05).
- Fertig, wenn: Von V1 aus ist jede Initiative mit einem Klick erreichbar, die angezeigten Werte stimmen mit den Beispieldaten überein, und es gibt keine doppelt gespeicherten Werte.

**AP4 Aggregierter Projektplan** (V3)
- Bauen: Meilensteine aller aktiven Initiativen auf einer gemeinsamen Zeitachse und als Liste, Filter „nur Management“, nach Initiative, Zeitraum und Status, Heute-Markierung, Klick zur Initiative.
- Komponenten: Zeitachse (neu), Filterleiste (neu, auch in V1 nutzbar), Meilensteinzeile (aus AP3).
- Offen: Horizont und Granularität (D-07), Darstellungsform (G1).
- Fertig, wenn: V3 liest ausschließlich aus dem Meilensteinbestand, die Filter wirken korrekt, und ein Meilenstein ohne Termin erscheint als „Termin offen“ statt mit einem erfundenen Datum.

**AP5 Bearbeitung und Speicherung**
- AP5a (früh, direkt nach D-01): Speicher-Schnittstelle mit Lesen, Schreiben, Validierung und Änderungsprotokoll. Umgang mit gleichzeitigen Änderungen nach D-01.
- AP5b: In V2 Meilenstein anlegen, ändern, löschen bzw. archivieren und markieren. Pflichtfeldprüfung, Hinweis auf ungespeicherte Änderungen, Bestätigung nach dem Speichern.
- Komponenten neu: Bearbeitungsformular bzw. Inline-Editor, Hinweis-/Bestätigungsmeldung.
- Offen: D-01 (Speicherort), D-02 (Rechte), D-06 (Freigabe der Markierung).
- Fertig, wenn: Änderungen überstehen einen Neustart bzw. ein Neuladen, ungültige Eingaben werden abgewiesen, und jede Änderung steht im Protokoll.

**AP6 Designintegration** *(erst nach G1)*
- Bauen: Gestaltung aus der Designvorlage in `app/assets/` und in die Komponenten übertragen, Layout von V1 bis V3 anpassen, Druck- oder Präsentationstauglichkeit der Managementsicht prüfen.
- Wiederverwendbar: Komponenten aus AP3 und AP4, die nur noch gestaltet werden.
- Offen: alles, was die Vorlage nicht beantwortet.
- Fertig, wenn: Ein Abgleich Vorlage gegen Umsetzung je Ansicht ist dokumentiert und Abweichungen sind begründet oder freigegeben.

**AP7 Tests und Demo**
- Bauen: Unit-Tests für Ableitungen und Validierung, Abnahmetest AT-01 als automatisierter oder protokollierter Ablauf, Demo-Skript mit Beispieldaten, gegebenenfalls ein Testdeployment auf Posit Connect.
- Fertig, wenn: AT-01 besteht, das Prüfprotokoll liegt in `docs/abnahme.md`, und die Demo mit Alina ist durchgeführt.

### 4.3 Abnahmetest AT-01 (Kern des ersten Stands)

| Schritt | Erwartung |
|---|---|
| 1 Übersicht öffnen, Initiative „X“ anklicken | Detailansicht von X öffnet sich mit den bestehenden Meilensteinen |
| 2 Meilenstein anlegen (Titel, Termin, verantwortlich) oder bestehenden ändern | Pflichtfelder werden geprüft |
| 3 „Für Managementübersicht“ markieren | Markierung ist am Meilenstein sichtbar |
| 4 Speichern | Bestätigung erscheint, Änderung steht im Protokoll |
| 5 Projektplan öffnen, Filter „nur Management“ | Meilenstein erscheint bei Initiative X mit dem neuen Termin |
| 6 Neu laden bzw. neu starten, Projektplan erneut öffnen | Meilenstein ist weiterhin da (Persistenz) |
| 7 Prüfung der Datenablage | Der Meilenstein existiert genau einmal. Es gab keine zweite Eingabe. |
| 8 Markierung entfernen, speichern | Meilenstein verschwindet aus „nur Management“, bleibt aber in der Initiative |

---

## 5 Offene Entscheidungen

| ID | Frage | Empfehlung | Mit wem |
|---|---|---|---|
| **D-01** | **Betriebsform und Speicherung:** (a) eigenständige HTML-Datei mit Datei-Speichern wie im Vorprojekt oder (b) kleine Web-App mit zentraler Ablage, später auf Posit Connect | **(b)**, sobald mehr als eine Person pflegt. Für Python sprechen die lokale Verfügbarkeit und die Unterstützung durch Posit Connect (z. B. Shiny for Python). Statische HTML auf Posit Connect kann nicht speichern. Vorab mit der IT klären, ob Posit Connect verfügbar ist und wo die Daten liegen dürfen. | Alina, IT |
| D-02 | Wer pflegt: Alina zentral oder jede verantwortliche Person ihre eigene Initiative? Braucht es Rechte je Initiative? | Grundgerüst: alle Pflegenden dürfen alles, das Änderungsprotokoll macht Änderungen nachvollziehbar. Rechte folgen als Erweiterung. | Alina |
| D-03 | Was ist eine Initiative, welche Attribute braucht sie, wie viele gibt es ungefähr? Gibt es einen Startbestand, etwa als Excel? | Startbestand importieren statt abtippen | Alina |
| D-04 | Meilenstein: Datum oder KW? Plan- und Forecast-Termin getrennt? Welche Statuswerte? | Termin als Datum oder KW, nur ein Termin im Grundgerüst, Forecast als Erweiterung | Alina |
| D-05 | Status bzw. Ampel der Initiative: manuell oder abgeleitet? Was zeigt die Übersichtszeile? | Manuell mit Begründung, „überfällig“ berechnet und getrennt angezeigt (wie im Vorprojekt) | Alina |
| D-06 | Darf jede verantwortliche Person für das Management markieren, oder gibt Alina frei? | Grundgerüst: direkte Markierung. Freigabeschritt optional später. | Alina |
| D-07 | Zeithorizont und Granularität des Projektplans (Monate, Quartale, KW)? | Nach G1 und D-03 | Alina |
| D-08 | GitHub: welche Organisation, privat oder intern, wer hat Zugriff? | Privates Repository, keine operativen Daten im Git | Alina, IT |
| D-09 | Liegt `Input/` im Git oder nur lokal bzw. auf OneDrive? | Nur `INPUT-LOG.md` versionieren, Unterlagen lokal | Alina |
| D-10 | Datenklassifizierung der Initiativendaten und Zugriff in Posit Connect | Vor dem ersten Deployment klären | IT, Datenschutz |

Ausbauoptionen ohne Entscheidungsbedarf für den ersten Stand: Strategie-Mapping und automatisiertes Reporting. Beide sind über zusätzliche Felder bzw. Ansichten anschlussfähig, weil Initiativen und Meilensteine zentral liegen. Eine aggregierte Risikomatrix ist nicht vorgesehen.

---

## 6 Nächster Schritt

1. Freigabe dieses Plans oder Korrekturen.
2. Abstimmung mit Alina zu D-01 bis D-06. D-01 entscheidet über den Stack und sollte zuerst geklärt werden.
3. Design und Input in `Input/` ablegen, dann G1.
4. Erst danach beginnt der Bau mit AP0 (Repository und Ordnergerüst) und AP1 (Schema und Beispieldaten).
