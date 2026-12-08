# Rechtekonzept (umgesetzt in I-10, Stand 08.12.2026)

Stand 07.12.2026. Grundlage: Entscheidungen des Auftraggebers zu D-18 (Budget nur für ausgewählte Personen) und E-05. Umgesetzt in Inkrement I-10, siehe `01_Baustand.md`. F-1 bis F-4 wurden mit den Empfehlungen übernommen.

## 1 Entscheidungen (vom Auftraggeber)

| Frage | Entscheidung |
|---|---|
| Rollenquelle | Liste im Dashboard, vom PMO gepflegt. Die Kennung kommt von Posit Connect. |
| Rollen | Drei: **PMO**, **Pflegende**, **Lesende** |
| Budgetsicht | PMO plus **benannte Personen** (Kennzeichen je Person) |
| Risikosicht | Nicht eingeschränkt, Risiken sehen alle mit Zugang |

## 2 Wer darf was

| | PMO | Pflegende | Lesende |
|---|---|---|---|
| Alle Initiativen, Pläne, Risiken, KPIs, Berichte lesen | ja | ja | ja |
| Eigene Initiativen ändern (Meilensteine, Workstreams, Aufgaben, Risiken, KPI-Werte, Berichte, Entscheidungen, Abhängigkeiten) | ja | ja, nur die zugewiesenen | nein |
| Initiative anlegen, Stammdaten anderer ändern, Management-Markierung | ja | nein | nein |
| KPI-Katalog ändern | ja | nein | nein |
| Budget sehen und ändern | ja | nur mit Budget-Kennzeichen und nur eigene Initiativen ändern | nur mit Budget-Kennzeichen sehen |
| Personenliste und Rollen pflegen | ja | nein | nein |

„Eigene Initiativen“ heißt: Die Person ist in der Personenliste bestimmten Initiativen zugeordnet. Das PMO pflegt diese Zuordnung. Die Textfelder Spoke und Projektmanager bleiben Anzeige und steuern keine Rechte, weil dort Namen statt Kennungen stehen.

## 3 Umsetzung

**Identität.** Der Server liest die Kennung nur aus `RStudio-Connect-Credentials` (setzt Posit Connect selbst). Der bisherige Ersatzheader `X-PMO-User` wird außerhalb des Entwicklungsmodus (`PMO_DEV=1`) **nicht mehr akzeptiert**, sonst könnte sich jede Person als PMO ausgeben. Das schließt eine Lücke, die heute schon besteht.

**Erste Einrichtung.** Die Umgebungsvariable `PMO_ADMINS` (Kennungen, kommagetrennt) legt die ersten PMO-Personen fest. So sperrt sich niemand aus. Alle anderen pflegt das PMO danach in der App.

**Unbekannte Personen.** Wer nicht in der Liste steht, ist **Lesend ohne Budget**. [EMPFEHLUNG, siehe Frage F-2]

**Neue Art `personen`.** Felder: Kennung, Name, Rolle, Budget-Kennzeichen, Initiativen (Liste). Wie alle Arten mit Version, Protokoll und Prüfung auf Server und Client. Kennung eindeutig. Es muss immer mindestens eine PMO-Person bleiben.

**Durchsetzung nur im Server.** Die Oberfläche blendet Knöpfe aus, aber geschützt wird auf dem Server:
- Schreiben ohne Recht: Antwort 403 mit klarer Meldung.
- `GET /api/data` liefert zusätzlich `ich` (Kennung, Rolle, Budget-Kennzeichen, Initiativen). Ohne Budget-Kennzeichen fehlen `budgets` und `budgetwerte` in der Antwort vollständig.
- `GET /api/protokoll`: Einträge zu Budget und Budgetwerten (enthalten alte und neue Beträge) werden ohne Budget-Kennzeichen entfernt.
- Schreiben auf Budget ohne Kennzeichen: 403, auch wenn die Person die Initiative pflegt.

**Folgen in der Oberfläche ohne Budget-Kennzeichen:** Reiter Budget und Karte „Budget“ entfallen, Kachel „Budget verbraucht“ entfällt, die Budget-Ampel wird als „nicht sichtbar“ gezeigt (nicht als „kein Budget“), CSV und Druck enthalten keine Budgetzahlen, weil sie aus denselben Daten entstehen. Statusbericht und Statusvorschlag rechnen ohne Budget-Ampel weiter.

**Neue Seite „Berechtigungen“** (nur PMO): Liste der Personen, anlegen, ändern, entfernen. Kopfzeile zeigt „Angemeldet als <Kennung> (Rolle)“.

**Demo-Modus** (lokale HTML-Datei) kennt keine Rechte: Die Person ist dort immer PMO mit Budgetsicht. Das steht sichtbar in der Kopfzeile.

## 4 Test (AT-11 und Unit-Tests)

- Unit: Rechtematrix je Rolle (lesen, schreiben fremd/eigen, Budget lesen und schreiben, Protokoll gefiltert, letzte PMO-Person nicht entfernbar, `X-PMO-User` ohne Entwicklungsmodus wirkungslos).
- AT-11 im Servermodus mit drei Testpersonen: Lesende ohne Budget sieht keinen Budget-Reiter und in der Antwort keine Budgetdaten; Pflegende ändert eigenen Meilenstein, bei fremdem kommt die Sperre; PMO vergibt Budget-Kennzeichen und die Person sieht danach das Budget.

## 5 Offene Fragen an Sie

| Nr. | Frage | Empfehlung |
|---|---|---|
| F-1 | Dürfen **Pflegende** ihre Initiative nicht nur ändern, sondern auch **Aufgaben aus Jira** später importieren (I-8)? | Ja, nur eigene |
| F-2 | Was gilt für Personen, die **nicht** in der Liste stehen: Lesend ohne Budget oder kein Zugang? | Lesend ohne Budget |
| F-3 | Die Ampeln im Statusbericht (auch „Budget“) sind Einschätzungen, keine Zahlen. Dürfen sie für alle sichtbar bleiben? | Ja |
| F-4 | Wer pflegt die Personenliste, wenn das PMO wechselt? Reicht `PMO_ADMINS` plus die Liste in der App? | Ja |

## 6 Grenzen, die bleiben

- Die Datei `pmo.json` enthält das Budget im Klartext. Wer Zugriff auf den Server oder die Ablage hat (IT, Administration), sieht es. Das gehört in D-10 (Klassifizierung, Ablage, Sicherung).
- Posit Connect entscheidet zuerst, wer die App überhaupt öffnen darf. Das Rechtekonzept der App ergänzt das und ersetzt es nicht.
- Kein Einmalanmeldung-/Rollenabgleich mit Konzernverzeichnissen. Pflege von Hand in der Liste.
- Die Rechte sind nicht gegen Posit-Connect-Administratoren geschützt.

## 7 Aufwand und Reihenfolge

Ein Inkrement **I-10 Rechte**: Datenart und Prüfung, Rechteprüfung im Server, gefilterte Antworten, Oberfläche (Kopfzeile, Berechtigungen, Ausblenden), Tests, Doku. Danach können das Probedeployment und die Klärung D-10 mit der IT erfolgen.
