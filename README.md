# PMO-Dashboard

Ein Ort für Initiativen und ihre Meilensteine. Managementübersicht und aggregierter Projektplan sind Sichten auf dieselben Daten, es gibt keine doppelte Pflege.

**Stand 08.12.2026 (Build-Plan v2, Feedback Management):** Titel „APKV | QPR 2027“, schlanke Übersicht, neues Objekt VoSi-Termin, keine Handlungsfelder, Beispieldaten ersetzt durch zwei Dummy-Initiativen („A(I)PKV Rahmeninitiative“, „Stabilisierung Beitragsleistung“, Inhalte „[Dummy]“, Termine relativ zum Stichtag: `python scripts/make_sample.py --stichtag JJJJ-MM-TT`). Die FastAPI-Variante ist noch auf dem Stand v1 (kein VoSi, `tests/unit/test_server.py` übersprungen).

Stand 07.12.2026: Grundgerüst nach `docs/00_Zielbild-und-Bauplan_v03.md` plus Inkremente I-1 (Workstreams und Aufgaben), I-2 (Gantt-Pläne), I-3 (Soll, Ampeln), I-4 (Risiken), I-5 (Budget) und I-6 (KPIs) und I-7 (Verlauf, Entscheidungen, Abhängigkeiten) I-9 (Export, Druck, Sicht) und I-10 (Rechte) nach `v04`. Fortschritt siehe `docs/01_Baustand.md`. Alle Daten im Repository sind fiktiv.

## Ansichten
| Tab | Inhalt |
|---|---|
| Übersicht | Drei Kennzahlen (laufend, im Plan, kritisch), Tabelle der Initiativen (Bezeichnung, Status, Verantwortlichkeit) und VoSi-Roadmap (Vorstandssitzungen mit zugeordneten Themen). Passt auf 1920×1080 und auf eine A4-Querseite. |
| VoSi-Termine | Pflege der Vorstandssitzungs-Termine (nur PMO); Themen werden in der Initiative über „Vorlage in VoSi“ zugeordnet |
| Initiativen | Liste mit Suche, Initiative anlegen |
| Initiative (Klick) | Reiter **Überblick** (Stammdaten, Fortschritt, Workstreams, nächste Meilensteine), **Plan** (Meilensteine anlegen, ändern, löschen, für das Management markieren), **Workstreams** (Liste, Detail mit Aufgaben und Jira-Verweis), **Risiken**, **KPIs**, **Budget**, **Verlauf** (Statusberichte, Entscheidungen, Abhängigkeiten, Pflegehinweise) |
| Projektplan | Gantt (Initiative → Workstream → Aufgabe, aufklappbar), Monatsraster oder Liste, Filter u. a. „Nur Management“, Verantwortlich. Nur lesend. |

## Klick-Prototyp v3 (qbr-tool-prototyp.html)
Eigene Datei „Portfolio-Dashboard | APKV | QBR Q1 2027“ mit den Modulen Bewertung, Tracking und BWR. Bau: `python3 scripts/build_qbr.py`; Abnahme: `node tests/acceptance/at-qbr.js`. Stand und offene Punkte: `docs/01_Baustand.md`.

## Die eine HTML-Datei (ohne Installation)
`pmo-dashboard.html` im Projektordner per Doppelklick öffnen: läuft offline, ohne Server, ohne Internet (Edge, Chrome). Änderungen werden im Browser gespeichert (`localStorage`, Schlüssel `pmo-dashboard-az-v3`). In der Fußzeile: **Exportieren** (`pmo-daten-JJJJ-MM-TT.json`), **Importieren** (wird vollständig geprüft, ungültige Dateien werden mit den ersten fünf Fehlern abgewiesen, nichts wird teilweise übernommen), **Zurücksetzen** (Beispieldaten) und das Feld **Bearbeiter:in** für das Änderungsprotokoll. Alle Daten sind fiktiv.

Neu bauen nach Änderungen am Quelltext (nur Python-Standardbibliothek):
```powershell
python scripts/build_demo.py
```
Die Datei trägt eine strenge Content-Security-Policy per `<meta>` (keine Netzwerkzugriffe, nur eingebettete Skripte, Schriften, Bilder).

**Rechte-Vorschau:** Oben rechts schaltet „Ansicht als“ die Oberfläche auf eine Person aus der Liste (Seite Berechtigungen, nur als PMO). Das ist nur eine Vorschau, in der Datei sind Rechte nicht geschützt. Keine echten Budgetzahlen eintragen.

**Jira-Import (CSV):** Initiative → Reiter Workstreams → „Jira-CSV importieren“: Spalten zuordnen, Epic/Label einem Workstream und Jira-Status einem Status zuordnen, Vorschau (neu, geändert, unverändert, nicht zuordenbar), dann bestätigen. Der Jira-Schlüssel gleicht ab: ein zweiter Import aktualisiert, legt keine Dubletten an. Importierte Aufgaben sind schreibgeschützt. Zuordnungen und Basisadresse merkt sich der Browser.

## Mit Server (wie auf Posit Connect)
```powershell
pip install -r requirements.txt
$env:PMO_SEED_SAMPLE = "1"; python -m uvicorn app.server.main:app --port 8000
```
Danach `http://127.0.0.1:8000`. Daten liegen in `data/local/pmo.json` (nicht im Git). Bereitstellung: `deploy/posit-connect/README.md`.

## Tests
```powershell
pip install -r requirements-dev.txt
python -m unittest discover -s tests/unit -t .
```
Abnahmetests AT-01 bis AT-11 (Browser): Für die HTML-Datei `python -m http.server 8772` im Projektordner starten und `/tests/acceptance/runner.html` öffnen (Standardziel `/pmo-dashboard.html`). Ergebnis steht auf der Seite. Mit dem Server: `PMO_DEV=1` starten, dann `/tests/acceptance/runner.html?ziel=/` öffnen.

## Aufbau
```
app/web/      Oberfläche (HTML, CSS, JS ohne Build-Schritt)
  logic/      model.js (Termine, Regeln, abgeleitete Werte), store.js (Speicher: Browser oder API)
  components/ ui.js   views/ Ansichten   assets/ Allianz-Tokens, Schriften, Logo, app.css
app/server/   FastAPI-Dienst, Validierung, Speicherung (storage/jsonfile.py)
config/       stammwerte.json (Titel, Phasen, Status)
data/sample/  fiktive Beispieldaten   data/local/ Betriebsdaten (nicht im Git)
scripts/      build_demo.py (baut pmo-dashboard.html), make_sample.py
tests/        unit/ (Python)   acceptance/ (AT-01 im Browser)
deploy/       posit-connect/
Input/        Designvorlage, Referenz, Anforderungen (nicht im Git, bis auf README und INPUT-LOG)
docs/         Zielbild und Bauplan, Baustand
```

## Regeln
- Ein Meilenstein existiert genau einmal und gehört zu genau einer Initiative. Übersicht und Projektplan lesen nur.
- „Nächster Meilenstein“, „überfällig“ und „Phase x/6“ werden berechnet, nicht gespeichert.
- Termine: Monat `2027-02`, Kalenderwoche `2027-W05` oder Tag `2027-02-18`.
- Jede Änderung steht im Änderungsprotokoll (Zeit, Person, Objekt, Feld, alt, neu). Gleichzeitige Änderungen werden über die Versionsnummer je Datensatz erkannt.
- Validierungsregeln stehen doppelt: `app/web/logic/model.js` und `app/server/validation.py`. Änderungen immer an beiden Stellen.

## Prüfung eines laufenden Dienstes
```powershell
python scripts/probe_deploy.py http://127.0.0.1:8773
python scripts/probe_deploy.py https://<connect-server>/content/<id>/ --key <API-Schlüssel>
```
Die Prüfung liest nur und schreibt nichts.

