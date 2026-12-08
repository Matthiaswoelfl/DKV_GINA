# Bereitstellung auf Posit Connect

Stand: Entwurf. Entscheidung D-01a (Framework, Ablage) und D-10 (Datenklassifizierung, Zugriff) liegen bei der IT und sind vor dem ersten Deployment zu klären.

## Aufbau
- Typ: FastAPI-Anwendung, Einstieg `app.server.main:app`
- Die Oberfläche (`app/web`) wird vom selben Dienst ausgeliefert. Gespeichert wird zentral in einer JSON-Datei.
- Der angemeldete Nutzer kommt aus dem Header `RStudio-Connect-Credentials` und steht im Änderungsprotokoll.

## Umgebungsvariablen (in Posit Connect unter „Vars“)
| Variable | Bedeutung |
|---|---|
| `PMO_DATA_DIR` | Ordner für `pmo.json`. Muss persistent und beschreibbar sein (nicht im Bundle, sonst gehen Daten beim Redeployment verloren). |
| `PMO_ADMINS` | Kennungen der ersten PMO-Personen, kommagetrennt (Posit-Connect-Benutzername). **Pflicht**, sonst kann niemand Rechte vergeben. Weitere Personen pflegt das PMO in der App unter „Berechtigungen“. |
| `PMO_DEV` | Nur lokal. Nie auf Posit Connect setzen: Es schaltet den Ersatzheader `X-PMO-User` und die Testseite frei. |
| `PMO_SEED_SAMPLE` | `1` füllt beim ersten Start mit den fiktiven Beispieldaten (nur Probedeployment). Im Produktivbetrieb nicht setzen. |

## Deployment (Beispiel, `rsconnect-python`)
```powershell
pip install rsconnect-python
rsconnect deploy fastapi --entrypoint app.server.main:app --server <URL> --api-key <KEY> .
```
Das Bundle braucht `app/`, `config/` und `requirements.txt`. `data/sample/` nur beim Probedeployment. `Input/`, `dist/`, `tests/` gehören nicht hinein (über `.rscignore` ausschließen).

## Zugriff
Zugriff in Posit Connect auf die Gruppe des PMO beschränken. Ohne Nutzerkennung schreibt der Dienst „unbekannt“ ins Protokoll.

## Offen
- Allianz Neo auf Posit Connect einsetzbar? (R-09). Ohne Freigabe fällt die Darstellung auf Segoe UI/Arial zurück.
- Sicherung der Datei `pmo.json`.
