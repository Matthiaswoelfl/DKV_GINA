"""Prüft einen laufenden Dienst (lokal oder auf Posit Connect) nur lesend.

Aufruf:  python scripts/probe_deploy.py http://127.0.0.1:8773
         python scripts/probe_deploy.py https://connect.example/content/<id> --key <API-Schlüssel>

Es wird nichts geschrieben. Das Ergebnis ist die Grundlage für das Prüfprotokoll des Probedeployments.
"""
import argparse
import json
import sys
import urllib.error
import urllib.request

ERGEBNISSE = []


def pruefen(name, ok, info=""):
    ERGEBNISSE.append(ok)
    print(("OK    " if ok else "FEHLT ") + name + (" – " + str(info) if info else ""))


def abrufen(url, key=None, header=None):
    req = urllib.request.Request(url, headers={"User-Agent": "pmo-probe"})
    if key:
        req.add_header("Authorization", "Key " + key)
    for k, v in (header or {}).items():
        req.add_header(k, v)
    try:
        with urllib.request.urlopen(req, timeout=20) as r:
            return r.status, dict(r.headers), r.read()
    except urllib.error.HTTPError as e:
        return e.code, dict(e.headers), e.read()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("url")
    ap.add_argument("--key")
    a = ap.parse_args()
    basis = a.url.rstrip("/")

    st, hd, body = abrufen(basis + "/", a.key)
    pruefen("Startseite erreichbar", st == 200 and b"PMO" in body, st)
    csp = {k.lower(): v for k, v in hd.items()}.get("content-security-policy", "")
    pruefen("Strenge Content-Security-Policy gesetzt", "default-src 'self'" in csp and "unsafe-inline" not in csp and "unsafe-eval" not in csp, csp[:80])

    st, hd, body = abrufen(basis + "/api/health", a.key)
    pruefen("Health-Abfrage", st == 200, st)

    st, hd, body = abrufen(basis + "/api/data", a.key, {"RStudio-Connect-Credentials": json.dumps({"user": "probe"})})
    try:
        d = json.loads(body)
    except ValueError:
        d = {}
    pruefen("Daten abrufbar", st == 200 and isinstance(d.get("initiativen"), list), st)
    pruefen("Alle Datenarten vorhanden", all(k in d for k in ("initiativen", "meilensteine", "workstreams", "aufgaben", "risiken", "budgets", "budgetwerte", "kpis", "kpizuordnungen", "kpiwerte", "statusberichte", "entscheidungen", "abhaengigkeiten", "stammwerte")),
            ", ".join(sorted(d)) if d else "")
    pruefen("Nutzerkennung wird aus RStudio-Connect-Credentials gelesen", bool(d.get("benutzer")), d.get("benutzer"))
    st, _, _ = abrufen(basis + "/api/unbekannt", a.key)
    pruefen("Unbekannte Datenart wird abgewiesen", st in (404, 405, 422), st)
    st, _, _ = abrufen(basis + "/tests/acceptance/runner.html", a.key)
    pruefen("Testseite ist im Produktivbetrieb nicht erreichbar", st == 404, st)

    fehler = ERGEBNISSE.count(False)
    print("\n" + ("BESTANDEN" if not fehler else f"{fehler} Prüfung(en) fehlgeschlagen") + f" ({len(ERGEBNISSE)} Prüfungen)")
    sys.exit(1 if fehler else 0)


if __name__ == "__main__":
    main()
