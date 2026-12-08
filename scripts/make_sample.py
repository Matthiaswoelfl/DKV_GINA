"""Erzeugt data/sample/beispieldaten.json: Dummy-Daten für Demo und Tests (Build-Plan v2, Abschnitt 12).

Aufruf: python scripts/make_sample.py [--stichtag JJJJ-MM-TT]

Es gibt genau zwei Initiativen (Titel vom Management, alle übrigen Inhalte sind Platzhalter), vier VoSi-Termine
und vier Personen. Alle Termine werden relativ zum Stichtag gebildet (Standard: heute), damit Überfälligkeiten,
Soll-Werte und die VoSi-Roadmap bei jeder Demo stimmen. Alle Namen, Jira-Schlüssel und Adressen sind erfunden.
"""
import argparse
import calendar
import json
from datetime import date, timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MONATE = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"]


def build(stichtag: date) -> dict:
    stamp = stichtag.isoformat() + "T09:00:00Z"

    def meta(rec):
        rec.update({"version": 1, "geaendertAm": stamp, "geaendertVon": "Beispiel"})
        return rec

    def tag(delta_tage):
        return (stichtag + timedelta(days=delta_tage)).isoformat()

    def monat(delta):
        y, m = stichtag.year, stichtag.month + delta
        y += (m - 1) // 12
        m = (m - 1) % 12 + 1
        return f"{y}-{m:02d}"

    def monatsende(delta):
        y, m = int(monat(delta)[:4]), int(monat(delta)[5:])
        return f"{y}-{m:02d}-{calendar.monthrange(y, m)[1]:02d}"

    def monatsanfang(delta):
        return monat(delta) + "-01"

    # ---------- Initiativen ----------
    def ini(i, titel, status, grund, phase, pm, fertig):
        return meta({"id": f"INI-{i:03d}", "titel": titel, "beschreibung": "[Dummy] Beschreibung folgt nach Abstimmung.",
                     "ziel": "[Dummy] Ziel folgt nach Abstimmung.", "status": status, "statusBegruendung": grund, "phase": phase,
                     "aktuellerStand": "[Dummy] Aktueller Stand folgt nach Abstimmung.", "spoke": "N. N.", "projektmanager": pm,
                     "bereiche": ["[Dummy] Bereich"], "abhaengigkeiten": "[Dummy] Abhängigkeiten folgen.", "fertigstellung": fertig, "aktiv": True})

    initiativen = [
        ini(1, "A(I)PKV Rahmeninitiative", "im-plan", "", 3, "Platzhalter PM 1", monat(12)),
        ini(2, "Stabilisierung Beitragsleistung", "beobachten", "Platzhalter für die Demo", 2, "Platzhalter PM 2", monat(9)),
    ]
    initiativen[0].update({"statusVorher": "im-plan", "statusSeit": tag(-30)})
    initiativen[1].update({"statusVorher": "im-plan", "statusSeit": tag(-10)})

    # ---------- VoSi-Termine (Vorstandssitzung, Platzhalter) ----------
    def vosi(n, delta_tage):
        d = stichtag + timedelta(days=delta_tage)
        return meta({"id": f"VOS-{n:03d}", "datum": d.isoformat(), "titel": f"VoSi {MONATE[d.month - 1]} {d.year}", "gremium": "Vorstandssitzung",
                     "notiz": "[Dummy] Termin als Platzhalter, echte Termine pflegt das PMO."})

    vositermine = [vosi(1, -40), vosi(2, 21), vosi(3, 82), vosi(4, 143)]

    # ---------- Workstreams: 3 je Initiative, der dritte mit geschätztem Fortschritt ----------
    WS = {1: [(-5, 3), (-2, 6), (1, 11)], 2: [(-4, 2), (-1, 5), (2, 9)]}
    workstreams, aufgaben = [], []
    for n in (1, 2):
        for k, (von, bis) in enumerate(WS[n], start=1):
            wid = f"WS-{(n - 1) * 3 + k:03d}"
            manuell = k == 3
            workstreams.append(meta({"id": wid, "initiativeId": f"INI-{n:03d}", "titel": f"[Dummy] Workstream {k}", "verantwortlich": "N. N.",
                                     "start": monatsanfang(von), "ende": monatsende(bis), "status": "beobachten" if (n == 2 and k == 1) else "im-plan",
                                     "fortschrittsmodus": "manuell" if manuell else "aufgaben", "fortschrittManuell": (15 if n == 1 else 5) if manuell else None}))

    # ---------- Aufgaben: 6 je Initiative (alle vier Status), 4 mit Jira-Schlüssel DUMMY-n ----------
    # (Workstream-Nr., Titel, Status, Fälligkeit relativ in Tagen, Jira ja/nein)
    T = {1: [(1, "[Dummy] Aufgabe 1", "erledigt", -60, 1), (1, "[Dummy] Aufgabe 2", "erledigt", -30, 1), (1, "[Dummy] Aufgabe 3", "in-arbeit", 20, 0),
             (2, "[Dummy] Aufgabe 4", "in-arbeit", 45, 1), (2, "[Dummy] Aufgabe 5", "blockiert", -5, 1), (2, "[Dummy] Aufgabe 6", "offen", 90, 0)],
         2: [(1, "[Dummy] Aufgabe 1", "erledigt", -45, 1), (1, "[Dummy] Aufgabe 2", "in-arbeit", 10, 1), (1, "[Dummy] Aufgabe 3", "blockiert", -10, 0),
             (2, "[Dummy] Aufgabe 4", "offen", 30, 1), (2, "[Dummy] Aufgabe 5", "offen", 75, 0), (2, "[Dummy] Aufgabe 6", "in-arbeit", 60, 0)]}
    jira = 0
    for n in (1, 2):
        for (k, titel, status, delta, mitjira) in T[n]:
            nr = len(aufgaben) + 1
            key = ""
            if mitjira:
                jira += 1
                key = f"DUMMY-{jira}"
            aufgaben.append(meta({"id": f"AUF-{nr:03d}", "workstreamId": f"WS-{(n - 1) * 3 + k:03d}", "titel": titel, "jiraKey": key,
                                  "jiraUrl": f"https://jira.example.invalid/browse/{key}" if key else "", "status": status, "verantwortlich": "N. N.",
                                  "faellig": tag(delta), "quelle": "jira" if key else "manuell"}))

    # ---------- Meilensteine: 4 je Initiative; 2 für das Management, davon 1 einem VoSi-Termin zugeordnet ----------
    meilensteine = []

    def ms(n, titel, termin, phase, status, mgmt, wsnr=None, vosi_id="", basis=None):
        meilensteine.append(meta({"id": f"MS-{len(meilensteine) + 1:03d}", "initiativeId": f"INI-{n:03d}", "titel": titel, "beschreibung": "",
                                  "termin": termin, "terminBasis": basis or termin, "phase": phase, "status": status, "managementRelevant": mgmt or bool(vosi_id),
                                  "workstreamId": f"WS-{(n - 1) * 3 + wsnr:03d}" if wsnr else "", "vosiId": vosi_id}))

    ms(1, "[Dummy] Meilenstein 1", monat(-1), 3, "erreicht", False, 1)
    ms(1, "[Dummy] Meilenstein 2", tag(14), 3, "offen", True, 2, "VOS-002")
    ms(1, "[Dummy] Meilenstein 3", monat(4), 4, "offen", False, 2, "", monat(3))
    ms(1, "[Dummy] Meilenstein 4", monat(11), 6, "offen", True)
    ms(2, "[Dummy] Meilenstein 1", tag(-12), 2, "offen", False, 1, "", monat(-2))
    ms(2, "[Dummy] Meilenstein 2", tag(70), 3, "offen", True, 2, "VOS-003")
    ms(2, "[Dummy] Meilenstein 3", monat(5), 4, "offen", False, 2)
    ms(2, "[Dummy] Meilenstein 4", monat(9), 6, "offen", True)

    # ---------- Risiken: 3 je Initiative (niedrig, mittel, hoch), eines ohne Maßnahme ----------
    R = {1: [("Termin", 2, 2, "[Dummy] Maßnahme folgt.", "offen"), ("Budget", 3, 3, "", "offen"), ("Technik", 4, 4, "[Dummy] Maßnahme folgt.", "in-behandlung")],
         2: [("Extern", 2, 3, "[Dummy] Maßnahme folgt.", "offen"), ("Organisation", 3, 4, "[Dummy] Maßnahme folgt.", "offen"), ("Recht und Datenschutz", 4, 5, "", "offen")]}
    risiken = []
    for n in (1, 2):
        for (kat, w, a, mass, status) in R[n]:
            risiken.append(meta({"id": f"RIS-{len(risiken) + 1:03d}", "initiativeId": f"INI-{n:03d}", "titel": f"[Dummy] Risiko {kat}", "beschreibung": "",
                                 "kategorie": kat, "wahrscheinlichkeit": w, "auswirkung": a, "massnahme": mass, "verantwortlich": "N. N.",
                                 "frist": tag(30 + 15 * len(risiken)), "status": status}))

    # ---------- Budget: 1 je Initiative, 12 Monate (-5 bis +6), Ist bis Vormonat; INI-002 leicht über Plan ----------
    budgets, budgetwerte = [], []
    for n, (freigabe, ist) in {1: (85000, 4500), 2: (72000, 5200)}.items():
        budgets.append(meta({"id": f"BUD-{n:03d}", "initiativeId": f"INI-{n:03d}", "titel": "Budget", "freigegeben": freigabe, "prognoseManuell": None}))
        for delta in range(-5, 7):
            budgetwerte.append(meta({"id": f"BW-{len(budgetwerte) + 1:03d}", "initiativeId": f"INI-{n:03d}", "titel": monat(delta), "monat": monat(delta),
                                     "plan": 5000, "ist": ist if delta <= -1 else None}))

    # ---------- KPIs: Katalog mit 2 Platzhaltern, je Initiative beide zugeordnet, 3 Messwerte je Zuordnung ----------
    kpis = [meta({"id": "KPI-001", "titel": "KPI A", "einheit": "%", "richtung": "hoeher", "quelle": "[Dummy]", "beschreibung": "[Dummy] Platzhalter-KPI"}),
            meta({"id": "KPI-002", "titel": "KPI B", "einheit": "Tage", "richtung": "niedriger", "quelle": "[Dummy]", "beschreibung": "[Dummy] Platzhalter-KPI"})]
    kpizuordnungen, kpiwerte = [], []
    for n in (1, 2):
        for (kid, aus, ziel, werte) in ((1, 40, 70, [40, 44, 49]), (2, 14, 8, [14, 13, 12])):
            kpizuordnungen.append(meta({"id": f"KZ-{len(kpizuordnungen) + 1:03d}", "initiativeId": f"INI-{n:03d}", "kpiId": f"KPI-{kid:03d}",
                                        "titel": kpis[kid - 1]["titel"], "ausgangswert": aus, "zielwert": ziel, "zieltermin": monat(11)}))
            for j, v in enumerate(werte):
                kpiwerte.append(meta({"id": f"KW-{len(kpiwerte) + 1:03d}", "initiativeId": f"INI-{n:03d}", "kpiId": f"KPI-{kid:03d}", "titel": monat(j - 3),
                                      "monat": monat(j - 3), "wert": v}))

    # ---------- Steuerung: 1 Statusbericht je Initiative (INI-002 älter als 30 Tage), Entscheidungen, Abhängigkeit ----------
    statusberichte = [
        meta({"id": "SB-001", "initiativeId": "INI-001", "titel": tag(-10), "datum": tag(-10), "ampelZeit": "im-plan", "ampelBudget": "im-plan", "ampelRisiko": "im-plan",
              "ampelUmfang": "im-plan", "zusammenfassung": "[Dummy] Zusammenfassung folgt.", "naechsteSchritte": "[Dummy] Nächste Schritte folgen.", "verfasser": "Platzhalter PM 1"}),
        meta({"id": "SB-002", "initiativeId": "INI-002", "titel": tag(-45), "datum": tag(-45), "ampelZeit": "beobachten", "ampelBudget": "beobachten", "ampelRisiko": "im-plan",
              "ampelUmfang": "im-plan", "zusammenfassung": "[Dummy] Zusammenfassung folgt.", "naechsteSchritte": "[Dummy] Nächste Schritte folgen.", "verfasser": "Platzhalter PM 2"}),
    ]
    entscheidungen = [
        meta({"id": "ENT-001", "initiativeId": "INI-001", "titel": "[Dummy] Entscheidung zur Vorlage im Vorstand", "benoetigtVon": "Vorstand", "bis": vositermine[1]["datum"],
              "status": "offen", "ergebnis": "", "vosiId": "VOS-002"}),
        meta({"id": "ENT-002", "initiativeId": "INI-002", "titel": "[Dummy] Entscheidung zum Vorgehen", "benoetigtVon": "Lenkungskreis", "bis": tag(20),
              "status": "offen", "ergebnis": "", "vosiId": ""}),
    ]
    abhaengigkeiten = [meta({"id": "ABH-001", "initiativeId": "INI-002", "aufInitiativeId": "INI-001", "titel": "[Dummy] Wartet auf Ergebnisse der Rahmeninitiative",
                             "beschreibung": "[Dummy] Beschreibung folgt.", "kritisch": True})]

    # ---------- Personen (fiktiv): je Rolle eine, eine mit Budgetsicht, Pflegende der INI-002 zugewiesen ----------
    PE = [("Demo-Nutzer", "Demo-Nutzer (PMO)", "pmo", True, []), ("lesend.test", "Lesende Person", "lesend", False, []),
          ("pflege.test", "Pflegende Person (INI-002)", "pflegend", False, ["INI-002"]), ("budget.test", "Lesende Person mit Budgetsicht", "lesend", True, [])]
    personen = [meta({"id": f"PER-{n:03d}", "kennung": r[0], "titel": r[1], "rolle": r[2], "budgetSicht": r[3], "initiativen": r[4]}) for n, r in enumerate(PE, start=1)]

    return {"_hinweis": "Dummy-Daten für Demo und Tests. Alle Inhalte sind Platzhalter, keine echten Personen, Tickets oder Zahlen.",
            "stichtag": stichtag.isoformat(),
            "initiativen": initiativen, "workstreams": workstreams, "aufgaben": aufgaben, "risiken": risiken, "budgets": budgets, "budgetwerte": budgetwerte,
            "statusberichte": statusberichte, "entscheidungen": entscheidungen, "abhaengigkeiten": abhaengigkeiten, "personen": personen,
            "kpis": kpis, "kpizuordnungen": kpizuordnungen, "kpiwerte": kpiwerte, "meilensteine": meilensteine, "vositermine": vositermine, "protokoll": []}


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--stichtag", default=date.today().isoformat(), help="Bezugsdatum JJJJ-MM-TT (Standard: heute)")
    a = ap.parse_args()
    out = build(date.fromisoformat(a.stichtag))
    target = ROOT / "data" / "sample" / "beispieldaten.json"
    target.write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
    print("geschrieben:", target, "Stichtag", a.stichtag, "|", {k: len(v) for k, v in out.items() if isinstance(v, list)})
