# PMO-Dashboard AZ: Zielbild, Zielstruktur und Bauplan

Entwurf v03 · Stand 07.12.2026 · Status: Planung, wartet auf Freigabe · Kein Anwendungscode erstellt.

Kennzeichnung: **[INPUT]** aus den Unterlagen in `Input/` belegt · **[EMPFEHLUNG]** Vorschlag · **[OFFEN]** zu klären · **[ANNAHME]** Arbeitshypothese, bis zur Bestätigung

**Änderungen gegenüber v02:** G1 durchgeführt (Abgleich und Rückfragen R-01 bis R-09 in `Input/INPUT-LOG.md`). Das Datenmodell ist um Handlungsfeld, Prozessphase, zwei Rollen und aktuellen Stand erweitert. Die Ansichten folgen dem Aufbau des Referenz-Mockups, das Design folgt der Playbook-Vorlage. Budget, KPIs und Bestandsdaten sind als Erweiterungen eingeordnet.

---

## 0 Grundlage

| Quelle | Rolle für das Dashboard |
|---|---|
| `Input/01_Designvorlage/Playbook_v2.1` | **Gestaltung:** Allianz-Farben, Allianz Neo, Logo, Karten, Pills, Status, Fortschrittsring, Tabs, Toasts, Barrierefreiheit. Außerdem das technische Muster einer statischen Seite mit Speichern im Browser und Export/Import. |
| `Input/02_Referenzmaterial/Bestandsmanagement_Dashboard_V_196 1.html` | **Inhalt und Aufbau:** Maßnahmenportfolio als Managementsicht, Deep Dive je Maßnahme, Meilensteine mit Phasenbezug. Es ist ein lesendes Workshop-Mockup mit Beispieldaten. |
| `Input/03_Anforderungen` | leer |

**Widerspruch R-01, entschieden am 07.12.2026:** Die Designvorlage ist Allianz, das Referenz-Mockup ist ADAC-gebrandet. Das Dashboard wird im **Allianz-Design** gebaut, das ADAC-Mockup dient nur als inhaltliche Vorlage. Weil das Design in `app/web/assets/` gekapselt wird, ließe sich die Marke später tauschen, ohne die Ansichten umzubauen.

---

## 1 Zielbild

### 1.1 Kernaussage

Das Dashboard ist der eine Ort, an dem Initiativen und ihre Meilensteine gepflegt werden. Managementübersicht und aggregierter Projektplan sind **Sichten auf dieselben Daten**. Wer einen Meilenstein in der Initiative ändert und für das Management markiert, sieht ihn nach dem Speichern sofort im Projektplan.

### 1.2 Nutzer

| Rolle | Leitfrage | Einstieg |
|---|---|---|
| Alina (PMO, Gesamtsicht) [ANNAHME] | Wo stehen die Initiativen, was ist für das Management relevant? | Managementübersicht |
| Verantwortliche einer Initiative (Spoke, Projektmanager) [INPUT, Bedeutung OFFEN R-06] | Sind meine Initiative und ihre Meilensteine aktuell? | Initiative |
| Management (lesend) [OFFEN] | Was steht an, was verschiebt sich? | Projektplan, Filter „Management“ |

### 1.3 Kern-Journey (= Abnahmetest AT-01)

```
Managementübersicht ──Klick──▶ Initiative (Deep Dive)
                                  ├─ Meilenstein anlegen oder ändern
                                  ├─ „Für Managementübersicht“ markieren
                                  └─ Speichern
Aggregierter Projektplan ◀── gleiche Daten, keine zweite Eingabe
```

### 1.4 Ansichten

Navigation: Kopfzeile mit Allianz-Logo und Projektname, darunter Tabs **Übersicht · Initiativen · Projektplan** [EMPFEHLUNG]. Die Seitennavigation des Playbooks ist für drei Ansichten zu schwer, die Tab-Leiste entspricht der Referenz.

| Nr. | Ansicht | Inhalt im Grundgerüst | Später |
|---|---|---|---|
| V1 | **Übersicht** (Management) | Portfolio-Liste je Initiative: Handlungsfeld · Titel · Status (Im Plan / Beobachten / Kritisch) · Phase x/6 als Fortschrittsring · aktuelle Phase und bis wann · Verantwortliche [INPUT]. Daneben „Nächste Management-Meilensteine“ (markierte, nächste 3 Monate). Klick auf eine Zeile öffnet V2. | KPI-Zeile, Ambitionsniveau, Budgetverlauf (E-02, E-03) |
| V2 | **Initiative** (Deep Dive) | Kopf mit Titel und Status, Karten: Beschreibung · Ziel · Verantwortung · Bereiche & Abhängigkeiten · Fertigstellung · Prozessphase mit aktuellem Stand [INPUT]. **Meilensteine** als Zeitleiste mit Bearbeitung: anlegen, ändern, löschen, Management-Markierung, Speichern. Stammdaten der Initiative sind ebenfalls bearbeitbar. | Budget-Karte, KPI-Impact-Karte (E-02, E-03) |
| V2a | Initiativen-Liste | Tabelle aller Initiativen mit Suche und „Initiative anlegen“; Einstieg über den Tab „Initiativen“ | – |
| V3 | **Projektplan** (aggregiert) | Meilensteine aller Initiativen auf einer Monatsachse, eine Zeile je Initiative, Heute-Markierung. Filter: nur Management · Handlungsfeld · Initiative · Status · Zeitraum. Umschalter Zeitachse/Liste. Klick führt zur Initiative. | Druck- bzw. Präsentationsansicht (Reporting) |
| – | Strategie-Mapping, automatisiertes Reporting | – | Ausbauoptionen |
| – | Aggregierte Risikomatrix | – | **nicht vorgesehen** |
| – | Tab „Bestandsdaten“ der Referenz | – | nicht vorgesehen; nur bei ausdrücklichem Wunsch (R-04) |

### 1.5 Datenobjekte

**Initiative**

| Feld | Grundgerüst | Quelle |
|---|---|---|
| `id`, `titel`, `beschreibung`, `ziel` | ja | INPUT |
| `handlungsfeld` (Auswahl aus Stammwerten) | ja | INPUT, Werte OFFEN |
| `status`: im-plan / beobachten / kritisch, manuell, mit Begründung | ja | INPUT |
| `phase` (1–6) und `aktuellerStand` (Text) | ja | INPUT, Phasenliste OFFEN R-05 |
| `rollen`: Spoke, Projektmanager (je Person) | ja | INPUT, Bedeutung OFFEN R-06 |
| `bereiche[]`, `abhaengigkeiten` (Text) | ja | INPUT |
| `fertigstellung` (Termin) | ja | INPUT |
| `aktiv`, `geaendertAm`, `geaendertVon` | ja | Plan |
| `kpis[]`, `kpiImpact[]` | nein, E-03 | INPUT |
| `budget {freigegeben, verbraucht}` | nein, E-02 | INPUT |

**Meilenstein**

| Feld | Grundgerüst | Quelle |
|---|---|---|
| `id`, `initiativeId`, `titel`, `beschreibung` | ja | INPUT |
| `termin` mit Granularität Monat, KW oder Tag | ja | INPUT (Monat), Plan; R-08 |
| `phase` (Bezug zur Prozessphase) | ja | INPUT |
| `status`: offen / erreicht | ja | Plan; weitere Werte OFFEN |
| `managementRelevant` (ja/nein) | ja | Plan (neu gegenüber Referenz) |
| `geaendertAm`, `geaendertVon` | ja | Plan |

**Stammwerte** (`config/`): Handlungsfelder, Prozessphasen, Statuswerte, Personen. **Änderungsprotokoll:** Zeit, Person, Objekt, Feld, alt, neu.

**Regel gegen Doppelpflege:** Ein Meilenstein existiert genau einmal und gehört zu genau einer Initiative. V1 und V3 lesen nur. Werte wie „nächster Meilenstein“, „überfällig“ und „Phase x/6“ werden beim Anzeigen berechnet.

---

## 2 Architektur und Ordnerstruktur

Unverändert gegenüber v02, die Ordner sind angelegt.

```
app/web/  (HTML, CSS, JS – eine Oberfläche)
   ├─▶ Demo-Build: eine HTML-Datei in dist/, Daten eingebettet, Speichern im Browser + Export
   └─▶ Posit Connect: app/server/ (Python-Dienst, Empfehlung FastAPI) liefert die Oberfläche aus und speichert zentral
```

```
PMO-Dashboard_AZ/
├── Input/          Ablage (README, INPUT-LOG, 01_Designvorlage, 02_Referenzmaterial, 03_Anforderungen)
├── docs/           Zielbild und Bauplan (v01–v03)
├── app/web/        views · components · logic · assets
├── app/server/     storage
├── config/         Stammwerte
├── data/           schema · sample · local (nicht im Git)
├── tests/          unit · acceptance · fixtures
├── scripts/        Demo-Build, Beispieldaten
├── deploy/posit-connect/
└── dist/           gebaute Demo-HTML (nicht im Git)
```

**Ergänzung aus G1:** In `app/web/assets/` kommen nur `tokens.css`, die Allianz-Neo-Schriften und das Allianz-Logo aus der Designvorlage, dazu die nötigen Komponentenmuster als eigene, schlanke CSS. Inhalte des Playbooks (Kontakte, Dokumente) werden nicht übernommen (I-14).

---

## 3 Komponenten (aus G1 abgeleitet)

| Komponente | Vorbild | Einsatz |
|---|---|---|
| Kopfzeile mit Logo, Projektname, Datenstand, Speichern-Status | Playbook `.hdr` | alle |
| Tab-Leiste | Playbook `.tabs`, Referenz-Navigation | alle |
| Karte | Playbook `.card` | V1, V2 |
| Status-Pill (Im Plan / Beobachten / Kritisch) | Playbook `.pill`, `--ok/--warn/--err` | V1, V2, V3 |
| Fortschrittsring Phase x/6 | Playbook `.ring`, Referenz-Fortschrittskreis | V1, V2 |
| Phasenleiste 1–6 mit aktuellem Schritt | Referenz „Aktuelle Prozessphase“ | V2 |
| Meilensteinzeile (Monat, Titel, Beschreibung, Phase, Management-Kennzeichen) | Referenz „Nächste Meilensteine“ | V1, V2, V3 |
| Zeitachse nach Monaten | neu | V3 |
| Filterleiste mit Chips | Playbook `.chip` | V1, V3 |
| Bearbeitungsformular, Pflichtfeldprüfung | Playbook `.field`, `.input`, `.select` | V2 |
| Toast „Gespeichert“ / „Ungespeicherte Änderungen“ | Playbook `.toast` | V2 |
| Leerzustand | Playbook `.empty` | alle |

---

## 4 Bauplan

### 4.1 Reihenfolge

```
AP0 Repository ─▶ AP1 Datenmodell & Beispieldaten ─▶ AP5a Speicher-Schnittstelle
                                                          │
       G1 ✔ ─▶ AP6a Design-Grundlage (Tokens, Shell) ─────┤
                                                          ▼
                       AP3 Übersicht & Initiative ─▶ AP4 Projektplan ─▶ AP5b Bearbeitung
                                                          │
                       AP6b Feinschliff Design ◀──────────┘ ─▶ AP7 Tests & Demo (AT-01)
```

G1 ist erledigt. Die Design-Grundlage kann daher von Anfang an mitlaufen, die Ansichten entstehen direkt im Allianz-Design.

### 4.2 Arbeitspakete

| AP | Was gebaut oder entschieden wird | Wiederverwendung / neu | Voraussetzung, offen | Fertig, wenn |
|---|---|---|---|---|
| **AP0** Repository | Git initialisieren, README, Startanleitung | Ordner vorhanden | D-08 (GitHub-Ort) | Repository mit erstem Commit, Struktur dokumentiert |
| **AP1** Datenmodell | Schema für Initiative und Meilenstein (1.5), Stammwerte, fiktive Beispieldaten: 5 Initiativen in 3 Handlungsfeldern mit je 4–6 Meilensteinen | Feldaufbau aus der Referenz | R-02, R-05, R-06, R-08 (bis dahin Annahmen) | Schema validiert die Beispieldaten; Alina hat die Felder bestätigt |
| **AP5a** Speicherung | Speicher-Schnittstelle in `app/web/logic/` mit Browser-Variante (Demo) und API-Variante; Python-Dienst mit Lesen, Schreiben, Validierung und Protokoll | Muster localStorage/Export aus dem Playbook | D-01a, D-10 | Beide Varianten bestehen dieselben Tests |
| **AP6a** Design-Grundlage | Tokens, Schriften, Logo übernehmen; Shell mit Kopfzeile und Tabs; Basiskomponenten aus Abschnitt 3 | Playbook-CSS als Vorbild | R-09 | Shell läuft im Demo-Build, Kontraste nach WCAG AA |
| **AP3** Übersicht & Initiative | V1, V2a, V2 lesend, Navigation und Querverweise | Aufbau aus der Referenz | R-04 (KPI-Zeile ja/nein) | Jede Initiative ist von V1 mit einem Klick erreichbar; Werte stimmen mit den Beispieldaten |
| **AP4** Projektplan | V3 mit Monatsachse, Filtern, Liste | neu | R-08, Zeithorizont D-07 | V3 liest nur aus dem Meilensteinbestand; Filter korrekt; „Termin offen“ statt erfundener Termine |
| **AP5b** Bearbeitung | In V2 Initiative und Meilensteine anlegen, ändern, löschen, markieren; Speichern mit Rückmeldung; Hinweis auf Ungespeichertes | Formularmuster aus dem Playbook | D-02, D-06 | Ungültige Eingaben werden abgewiesen, jede Änderung steht im Protokoll |
| **AP6b** Feinschliff | Abgleich je Ansicht gegen Designvorlage und Referenz, Druckansicht V1 | – | – | Abgleich dokumentiert, Abweichungen begründet |
| **AP7** Tests & Demo | Unit-Tests, AT-01 im Demo-Build und mit lokalem Server, Demo-Build in `dist/`, Probedeployment Posit Connect | `test.py`-Muster aus dem Vorprojekt | Zugang Posit Connect | AT-01 besteht, Prüfprotokoll in `docs/`, Demo mit Alina |

### 4.3 Abnahmetest AT-01

| Schritt | Erwartung |
|---|---|
| 1 Übersicht öffnen, Initiative anklicken | Deep Dive öffnet mit den bestehenden Meilensteinen |
| 2 Meilenstein anlegen (Titel, Monat, Phase) oder ändern | Pflichtfelder werden geprüft |
| 3 „Für Managementübersicht“ markieren | Kennzeichen ist am Meilenstein sichtbar |
| 4 Speichern | Toast „Gespeichert“, Eintrag im Protokoll |
| 5 Projektplan öffnen, Filter „nur Management“ | Meilenstein erscheint bei der Initiative im richtigen Monat |
| 6 Übersicht öffnen | Meilenstein steht unter „Nächste Management-Meilensteine“, sofern in den nächsten 3 Monaten |
| 7 Neu laden (Demo: Export und Import) | Meilenstein ist weiterhin da |
| 8 Datenablage prüfen | Meilenstein existiert genau einmal |
| 9 Markierung entfernen, speichern | verschwindet aus „nur Management“ und aus der Übersicht, bleibt in der Initiative |

---

## 5 Offene Entscheidungen und Rückfragen

| ID | Frage | Stand / Empfehlung | Mit wem |
|---|---|---|---|
| D-01 | Betriebsform | entschieden: Posit Connect, HTML-Oberfläche, Demo-HTML | – |
| D-01a | Framework und Ablage auf Posit Connect | FastAPI, Datei oder SQLite zum Start | IT |
| R-01 | Allianz- oder ADAC-Design? | **entschieden 07.12.2026: Allianz-Design** | – |
| R-02 | Initiative oder Maßnahme? | Annahme „Initiative“ | Alina |
| R-03 | Gehört die ADAC-Unterlage „Bestandsinitiative Workshop II“ zum Input? | nicht gesichtet | Auftraggeber |
| R-04 | KPIs, Ambitionsniveau und Bestandsdaten im ersten Stand? | Empfehlung: Ausbau | Alina |
| R-05 | Gelten die sechs Prozessphasen für alle Initiativen? | Annahme ja, konfigurierbar | Alina |
| R-06 | Rollen Spoke / Projektmanager (Hub): Bedeutung, wer pflegt? | – | Alina |
| R-07 | Budget im Dashboard pflegen? Quelle der Ist-Kosten? | Empfehlung: Ausbau E-02 | Alina |
| R-08 | Meilensteine monats-, wochen- oder tagesgenau? | alle drei erlaubt, Anzeige monatlich | Alina |
| R-09 | Allianz Neo auf Posit Connect einsetzbar? | Fallback Segoe UI/Arial ist im Token definiert | IT / Marke |
| D-02 | Wer pflegt: Alina zentral oder alle Verantwortlichen? | Grundgerüst: alle, mit Protokoll | Alina |
| D-05 | Status manuell oder abgeleitet? | durch Referenz vorentschieden: manuell | Alina bestätigt |
| D-06 | Darf jede verantwortliche Person für das Management markieren? | Grundgerüst: ja | Alina |
| D-07 | Zeithorizont des Projektplans | Annahme: aktuelles und folgendes Jahr | Alina |
| D-08 | GitHub-Ort und Zugriff | privates Repository | Alina, IT |
| D-10 | Datenklassifizierung, Zugriff Posit Connect | vor dem ersten Deployment | IT |

**Erweiterungen:** E-01 Änderungsprotokoll als Ansicht · E-02 Budget je Initiative und Budgetverlauf · E-03 KPI-Zuordnung und KPI-Impact (Teil des Strategie-Mappings) · E-04 Reporting und Druckvorlagen · E-05 Rechte je Initiative.

---

## 6 Nächster Schritt

1. Freigabe von v03 (R-01 ist entschieden: Allianz-Design). Die übrigen Rückfragen können parallel laufen, bis dahin gelten die Annahmen.
2. Nach Freigabe: AP0 und AP1, danach AP5a und AP6a parallel. Erstes sichtbares Ergebnis ist der Demo-Build mit V1 und V2 auf Beispieldaten.
