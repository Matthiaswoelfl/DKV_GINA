# PMO-Dashboard AZ: Zielbild, Zielstruktur und Bauplan

Entwurf v02 · Stand 07.12.2026 · Status: Planung, wartet auf Freigabe · Es wurde kein Anwendungscode erstellt und keine Datei verschoben.

**Änderungen gegenüber v01 (Korrektur vom 07.12.2026):**
- D-01 ist in der Richtung entschieden: Der Aufbau wird von Beginn an auf Posit Connect ausgerichtet, die Oberfläche ist eine HTML-Seite.
- Für die eigene Darstellung gibt es eine eigenständige HTML-Datei (Demo-Build), die ohne Server im Browser läuft.
- Die Ordnerstruktur ist im Projektordner angelegt (leere Ordner mit `.gitkeep`, `Input/` mit Anleitung und Log, `.gitignore`).
- Abschnitt 2 (Zielstruktur), AP5, AP7 und Abschnitt 5 sind entsprechend angepasst.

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

**Was bewusst nicht übernommen wird:** Speichern per HTML-Download. Das funktioniert für eine Person. Sobald mehrere Verantwortliche Meilensteine pflegen, entstehen damit parallele Dateistände. Deshalb speichert die Posit-Connect-Fassung zentral (siehe 2.1).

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

### 2.1 Architektur: eine HTML-Oberfläche, zwei Betriebsarten

```
                 app/web/  (HTML, CSS, JavaScript – eine Oberfläche)
                    │
        ┌───────────┴─────────────┐
        ▼                         ▼
 Demo-Build (dist/)          Posit Connect
 eine HTML-Datei,            app/server/ (kleiner Python-Dienst)
 Daten eingebettet,          liefert dieselbe Oberfläche aus und
 läuft per Doppelklick       speichert zentral über /api
 → zur Darstellung für uns   → gemeinsame Pflege durch die Verantwortlichen
```

- **Eine Oberfläche:** Ansichten, Komponenten und Ableitungslogik liegen nur einmal in `app/web/`. Beide Betriebsarten nutzen genau diesen Code.
- **Austauschbare Speicherung:** Die Oberfläche spricht nur mit einer Speicher-Schnittstelle. Im Demo-Build liest sie die eingebetteten Daten, Änderungen bleiben im Browser bzw. werden als Datei exportiert. Auf Posit Connect schreibt sie über die API des Python-Dienstes.
- **Python als Server [EMPFEHLUNG]:** Python ist lokal vorhanden und wird von Posit Connect unterstützt. Für eine eigene HTML-Oberfläche passt ein schlanker API-Dienst (z. B. FastAPI) besser als Shiny, weil Shiny die Oberfläche selbst erzeugen würde. Die Wahl des Frameworks und der Ablage (Datei, SQLite oder Datenbank der IT) wird mit der IT bestätigt (D-01a, D-10).
- **Kein Node.js nötig:** Der Demo-Build wird mit einem Python-Skript erzeugt, wie im Vorprojekt.

### 2.2 Verzeichnisbaum (angelegt am 07.12.2026)

```
PMO-Dashboard_AZ/
├── README.md                    Zweck, lokaler Start, Verweis auf docs/   (folgt mit AP0)
├── .gitignore                   schließt data/local/, dist/, Input-Unterlagen und Secrets aus
│
├── Input/                       ABLAGE, kein Anwendungscode, wird nicht ausgeliefert
│   ├── README.md                was in welchen Ordner gehört
│   ├── INPUT-LOG.md             Eingang und Abgleich mit dem Plan (G1)
│   ├── 01_Designvorlage/        Vorlagen für Layout und Gestaltung
│   ├── 02_Referenzmaterial/     Initiativenlisten, bestehende Pläne, Beispiele
│   └── 03_Anforderungen/        Notizen mit Alina, Anforderungen, IT-Vorgaben
│
├── docs/                        Projektdokumentation (versioniert)
│   └── 00_Zielbild-und-Bauplan_v02.md   dieses Dokument (v01 bleibt daneben liegen)
│
├── app/
│   ├── web/                     HTML-Oberfläche, für Demo und Posit Connect identisch
│   │   ├── views/               uebersicht, initiative, projektplan
│   │   ├── components/          Statusanzeige, Meilensteinzeile, Zeitachse, Filterleiste, Formular
│   │   ├── logic/               Ableitungen, Aggregation, Validierung, Speicher-Schnittstelle
│   │   └── assets/              Styles, Schriften, Logos (erst nach Sichtung der Designvorlage)
│   └── server/                  Python-Dienst für Posit Connect
│       └── storage/             Lesen, Schreiben, Änderungsprotokoll
│
├── config/                      Stammwerte (Statuswerte, Zeithorizont), Beispielkonfiguration
├── data/
│   ├── schema/                  Schema für Initiative und Meilenstein
│   ├── sample/                  fiktive Beispieldaten (versioniert)
│   └── local/                   operative Daten, NICHT im Git
├── tests/
│   ├── unit/                    Ableitungen, Validierung, API
│   ├── acceptance/              AT-01 in beiden Betriebsarten
│   └── fixtures/
├── scripts/                     Demo-Build (HTML), Beispieldaten, ggf. Excel-Import
├── deploy/
│   └── posit-connect/           Manifest, Anforderungen, Anleitung
└── dist/                        gebaute Demo-HTML (nicht im Git)
```

**Begründung der wichtigsten Trennungen**

| Trennung | Warum |
|---|---|
| `Input/` getrennt von `docs/` | `Input/` ist fremdes Rohmaterial mit unklarer Vertraulichkeit. `docs/` enthält unsere eigenen, versionierten Ergebnisse. Ob `Input/` im Git liegt, ist D-09. Empfehlung: nur `INPUT-LOG.md` versionieren. |
| `data/sample/` getrennt von `data/local/` | Beispieldaten sind fiktiv und dürfen ins Repository. Operative Daten zu Initiativen bleiben außerhalb von GitHub. |
| `app/web/` getrennt von `app/server/` | Die HTML-Oberfläche funktioniert ohne Server (Demo) und mit Server (Posit Connect). Der Server enthält keine Darstellung. |
| Speicher-Schnittstelle in `app/web/logic/` | Demo und Posit Connect unterscheiden sich nur in der Speicherung. Die Ansichten bleiben unverändert. |
| `components/` getrennt von `views/` | Meilensteinzeile, Statusanzeige und Zeitachse werden in V1, V2 und V3 gebraucht. So erscheint ein Meilenstein überall gleich. |
| `deploy/posit-connect/` separat | Alles Betriebsspezifische an einem Ort, damit die App lokal ohne Posit Connect startbar bleibt. |
| `dist/` nicht im Git | Die Demo-HTML wird aus dem Code gebaut und kann eingebettete Daten enthalten. |

**Beibehalten, ergänzen, später umstrukturieren**
- *Beibehalten:* Es gibt im Projektordner nichts zu erhalten. Aus dem Vorprojekt werden Prinzipien und gegebenenfalls einzelne Logikbausteine übernommen, etwa Termin als Datum oder KW und die Überfällig-Regel. Dateien werden nicht kopiert, ohne sie zu prüfen.
- *Ergänzen:* Git-Repository, `Input/`, `docs/`, Schema und Beispieldaten von Beginn an.
- *Später umstrukturieren:* Nach der Bestätigung von Framework und Ablage (D-01a) werden die Dateien in `app/server/` und `deploy/posit-connect/` angelegt. Ausbauoptionen erhalten eigene Unterordner unter `app/web/views/`.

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
AP0 Bestand ─▶ AP1 Zielbild & Datenmodell ─▶ [D-01a Framework/Ablage] ─▶ AP5a Speicher-Grundlage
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

Kritischer Pfad für den ersten Stand: AP1 → D-01a → AP5a → AP3 → AP4 → AP5b → AP7. AP3 bis AP5 können **funktional und ungestaltet** gebaut werden, bevor der Input vorliegt. Nur AP6 und Layoutfragen in AP3/AP4 warten auf G1.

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
- AP5a (früh): Speicher-Schnittstelle in der Oberfläche mit zwei Umsetzungen. *Demo:* eingebettete Daten, Änderungen im Browser, Export als JSON. *Posit Connect:* Python-Dienst mit API zum Lesen und Schreiben, Validierung und Änderungsprotokoll. Gleichzeitige Änderungen werden über einen Versionsstand je Datensatz erkannt.
- AP5b: In V2 Meilenstein anlegen, ändern, löschen bzw. archivieren und markieren. Pflichtfeldprüfung, Hinweis auf ungespeicherte Änderungen, Bestätigung nach dem Speichern.
- Komponenten neu: Bearbeitungsformular bzw. Inline-Editor, Hinweis-/Bestätigungsmeldung.
- Offen: D-01a (Framework, Ablage), D-02 (Rechte), D-06 (Freigabe der Markierung).
- Fertig, wenn: Änderungen überstehen einen Neustart bzw. ein Neuladen, ungültige Eingaben werden abgewiesen, und jede Änderung steht im Protokoll.

**AP6 Designintegration** *(erst nach G1)*
- Bauen: Gestaltung aus der Designvorlage in `app/assets/` und in die Komponenten übertragen, Layout von V1 bis V3 anpassen, Druck- oder Präsentationstauglichkeit der Managementsicht prüfen.
- Wiederverwendbar: Komponenten aus AP3 und AP4, die nur noch gestaltet werden.
- Offen: alles, was die Vorlage nicht beantwortet.
- Fertig, wenn: Ein Abgleich Vorlage gegen Umsetzung je Ansicht ist dokumentiert und Abweichungen sind begründet oder freigegeben.

**AP7 Tests und Demo**
- Bauen: Unit-Tests für Ableitungen, Validierung und API. Abnahmetest AT-01 in beiden Betriebsarten. Demo-Build als eine HTML-Datei in `dist/` mit Beispieldaten. Lokaler Start des Python-Dienstes als Probe für Posit Connect, danach ein Testdeployment, sobald der Zugang geklärt ist.
- Fertig, wenn: AT-01 besteht im Demo-Build (Schritt 6 dort als Export und erneutes Öffnen) und lokal mit Server, das Prüfprotokoll liegt in `docs/abnahme.md`, und die Demo mit Alina ist durchgeführt.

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
| **D-01** | **Betriebsform** | **Entschieden 07.12.2026:** Ausrichtung auf Posit Connect, Oberfläche als HTML, zusätzlich eine eigenständige Demo-HTML zur eigenen Darstellung (siehe 2.1) | erledigt |
| D-01a | Python-Framework für den Dienst und Ablageort der Daten auf Posit Connect | FastAPI mit Datei- oder SQLite-Ablage für den Start, sofern die IT nichts anderes vorgibt | IT |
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

1. Designvorlage und weiteren Input in `Input/` ablegen (siehe `Input/README.md`).
2. G1: Input auf Inhalt und Design auslesen, Abgleich in `Input/INPUT-LOG.md`, Plan als v03 fortschreiben.
3. Parallel: D-01a und D-10 mit der IT klären, D-02 bis D-06 mit Alina.
4. Nach Freigabe beginnt der Bau mit AP0 (Git-Repository, README) und AP1 (Schema und Beispieldaten).
