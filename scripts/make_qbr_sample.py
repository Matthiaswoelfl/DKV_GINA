"""Erzeugt Dummy-Daten für den Klick-Prototyp (Build-Plan v3, Abschnitt 15).

Aufruf: python scripts/make_qbr_sample.py
Schreibt data/sample/qbr-beispieldaten.json. Alle Inhalte sind Platzhalter mit „[Dummy]“, nur die Namen der
Rahmen-Initiativen stammen vom Management. Interne Schlüssel: initiativen = Vorhaben, workstreams = Epics,
initiativeId = Vorhaben-Bezug (die Oberfläche sagt „Vorhaben“ und „Epic“).
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
STAMP = "2026-12-10T09:00:00Z"
STICHTAGE = ["2027-01-14", "2027-01-22", "2027-02-05", "2027-02-19"]
DEMO_DATUM = "2027-02-22"
EINHEITEN = ["Tribe 1", "Tribe 2", "Tribe 3", "Betrieb", "Fachbereich"]
MONATE = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"]


def meta(rec):
    rec.update({"version": 1, "geaendertAm": STAMP, "geaendertVon": "Beispiel"})
    return rec


def mon(y, m, d=1):
    return f"{y}-{m:02d}-{d:02d}"


def build() -> dict:
    # ---------- Rahmen-Initiativen und Vorhaben ----------
    rahmen = [meta({"id": "RI-001", "titel": "A(I)PKV Rahmeninitiative", "beschreibung": "[Dummy] Beschreibung folgt nach Abstimmung.", "jiraKey": "DUMMY-RI1"}),
              meta({"id": "RI-002", "titel": "Stabilisierung Beitragsleistung", "beschreibung": "[Dummy] Beschreibung folgt nach Abstimmung.", "jiraKey": "DUMMY-RI2"})]
    # (rahmen, Kategorie, Score)
    V = [(1, "A", None), (1, "B", 8.4), (1, "C", 6.2), (1, "B", 7.8), (2, "B", 8.0), (2, "C", 5.6), (2, "C", 6.6), (2, "D", 3.4), (1, None, None)]
    initiativen, bewertungen = [], []
    for n, (r, kat, score) in enumerate(V, start=1):
        vid = f"VH-{n:03d}"
        initiativen.append(meta({
            "id": vid, "rahmenId": f"RI-{r:03d}", "titel": f"[Dummy] Vorhaben {r}.{sum(1 for x in V[:n] if x[0] == r)}",
            "beschreibung": "[Dummy] Beschreibung folgt.", "ziel": "[Dummy] Ziel folgt.", "herkunft": "jira" if n % 2 else "formular", "jiraKey": f"DUMMY-V{n}",
            "einreichendeEinheit": EINHEITEN[n % 3], "ausgangslage": "[Dummy] Ausgangslage folgt.", "outcome": "[Dummy] Outcome folgt.", "outcomeZielwert": "", "outcomeZieldatum": "",
            "belege": "[Dummy] Belege folgen.", "abhaengigkeitenText": "", "beitragTeams": "[Dummy] Beitrag der Teams folgt.", "fragenVorstand": "[Dummy] Fragen folgen.",
            "planAufwandPT": 120 + 30 * n, "phase": 2 + n % 4, "aktuellerStand": "[Dummy] Aktueller Stand folgt.", "fertigstellung": mon(2027, 6 + n % 6, 30),
            "spoke": "N. N.", "projektmanager": "Platzhalter PM", "statusOverride": None, "aktiv": True,
            "statusBegruendung": "", "bereiche": [], "abhaengigkeiten": ""}))
        if kat:
            bewertungen.append(meta({"id": f"BWT-{len(bewertungen) + 1:03d}", "vorhabenId": vid, "sitzungId": "BS-001", "kategorie": kat, "kategorieEinstimmig": n % 2 == 0,
                                     "kategorieBegruendung": "[Dummy] Begründung folgt.", "runden": [[8, 9, 8, 8, 9]] if score else [], "durchschnitt": score, "demoBedarf": n in (2, 5),
                                     "demoTerminId": "TER-012" if n in (2, 5) else "", "rangUrsprung": len(bewertungen) + 1, "rangFinal": len(bewertungen) + 1, "abgeschlossen": True}))

    # ---------- Epics (3-4 je Vorhaben) und Confidence-Verlauf ----------
    # Endstand je Vorhaben: Auf Kurs, außer VH-003 und VH-006 (Beobachten) und VH-008 (Kritisch)
    workstreams, aufgaben, confidence = [], [], []
    scope_neu = {"VH-002": 3, "VH-005": 4}   # (Vorhaben: Epic-Nr. ist neuer Scope)
    for n in range(1, 10):
        vid = f"VH-{n:03d}"
        anzahl = 4 if n % 2 else 3
        for k in range(1, anzahl + 1):
            eid = f"EP-{len(workstreams) + 1:03d}"
            neu = scope_neu.get(vid) == k
            einheit = EINHEITEN[(n + k) % 5]
            manuell = k == anzahl and n % 3 == 0
            workstreams.append(meta({"id": eid, "initiativeId": vid, "titel": f"[Dummy] Epic {k}", "einheit": einheit, "verantwortlich": "N. N.",
                                     "start": mon(2027, 1, 11), "ende": mon(2027, 3 + k, 28), "status": "erledigt" if (n + k) % 3 == 0 and not neu else "in-arbeit", "zugesagt": not neu, "tshirt": "",
                                     "fortschrittsmodus": "manuell" if manuell else "aufgaben", "fortschrittManuell": 20 if manuell else None}))
            # Confidence je Stichtag (Reihenfolge 14.01., 22.01., 05.02., 19.02.)
            werte = [None, None, 80, 80] if neu else [100, 100, 100, 100]
            if vid == "VH-003" and k == 1:
                werte = [100, 100, 100, 80]          # Rückgang genau 20 Punkte → Beobachten
            if vid == "VH-006" and k == 2:
                werte = [20, 20, 20, 20]             # Wert 20 % → Beobachten
            if vid == "VH-008" and k == 1:
                werte = [80, 80, 80, 50]             # Rückgang 30 Punkte → Kritisch
            if vid == "VH-002" and k == 2:
                werte = [100, 80, 100, 100]          # Rückgang und Erholung (Sparkline)
            for s, w in zip(STICHTAGE, werte):
                if w is not None:
                    confidence.append(meta({"id": f"CW-{len(confidence) + 1:03d}", "epicId": eid, "stichtag": s, "terminId": "", "wert": w, "erfasstAm": s}))
            for t in (1, 2):
                st = ["erledigt", "in-arbeit", "offen", "in-arbeit"][(n + k + t) % 4]
                aufgaben.append(meta({"id": f"AUF-{len(aufgaben) + 1:03d}", "workstreamId": eid, "titel": f"[Dummy] Aufgabe {t}", "jiraKey": "", "jiraUrl": "", "status": st,
                                      "verantwortlich": "N. N.", "faellig": mon(2027, 2 + t, 15), "quelle": "manuell"}))

    # ---------- Meilensteine (4 je Vorhaben, einer mit Termin-Bezug), Risiken, Budget, Statusberichte ----------
    meilensteine, risiken, budgets, budgetwerte, statusberichte = [], [], [], [], []
    for n in range(1, 10):
        vid = f"VH-{n:03d}"
        for k, (monat, phase, status, mgmt) in enumerate([(1, 3, "erreicht", False), (3, 4, "offen", True), (5, 5, "offen", False), (9, 6, "offen", True)], start=1):
            meilensteine.append(meta({"id": f"MS-{len(meilensteine) + 1:03d}", "initiativeId": vid, "titel": f"[Dummy] Meilenstein {k}", "beschreibung": "", "termin": f"2027-{monat:02d}",
                                      "terminBasis": f"2027-{monat:02d}", "phase": phase, "status": status, "managementRelevant": mgmt, "workstreamId": "", "terminId": ""}))
        for w, a in ((2, 2), (3, 3 + n % 2)):
            risiken.append(meta({"id": f"RIS-{len(risiken) + 1:03d}", "initiativeId": vid, "titel": f"[Dummy] Risiko {len(risiken) % 2 + 1}", "beschreibung": "", "kategorie": "Technik",
                                 "wahrscheinlichkeit": w, "auswirkung": a, "massnahme": "[Dummy] Maßnahme folgt.", "verantwortlich": "N. N.", "frist": "2027-03-31", "status": "offen"}))
        budgets.append(meta({"id": f"BUD-{n:03d}", "initiativeId": vid, "titel": "Budget", "freigegeben": 60000 + 5000 * n, "prognoseManuell": None}))
        for m in range(1, 13):
            budgetwerte.append(meta({"id": f"BW-{len(budgetwerte) + 1:03d}", "initiativeId": vid, "titel": f"2027-{m:02d}", "monat": f"2027-{m:02d}", "plan": 5000, "ist": 4800 if m <= 2 else None}))
        statusberichte.append(meta({"id": f"SB-{n:03d}", "initiativeId": vid, "titel": "2027-02-19", "datum": "2027-02-19", "ampelZeit": "im-plan", "ampelBudget": "im-plan", "ampelRisiko": "im-plan",
                                    "ampelUmfang": "im-plan", "zusammenfassung": "[Dummy] Zusammenfassung folgt.", "naechsteSchritte": "[Dummy] Nächste Schritte folgen.", "verfasser": "Platzhalter PM"}))
    abhaengigkeiten = [meta({"id": "ABH-001", "initiativeId": "VH-005", "aufInitiativeId": "VH-001", "titel": "[Dummy] Wartet auf Ergebnisse des Vorhabens", "beschreibung": "[Dummy] Beschreibung folgt.", "kritisch": False})]
    entscheidungen = []

    # ---------- Portfolio-KPIs ----------
    kpis = [meta({"id": "KPI-001", "titel": "[Dummy] Budgetverbrauch APKV", "art": "Budget", "ebene": "Portfolio", "einheit": "%", "richtung": "niedriger", "zielwert": 100, "zieltermin": "2027-12", "quelle": "[Dummy]", "beschreibung": "", "verantwortlicheEinheit": "Controlling", "aufUebersicht": True}),
            meta({"id": "KPI-002", "titel": "[Dummy] Beitragseinnahmen", "art": "Finanz", "ebene": "Portfolio", "einheit": "Mio. €", "richtung": "hoeher", "zielwert": 120, "zieltermin": "2027-12", "quelle": "[Dummy]", "beschreibung": "", "verantwortlicheEinheit": "Controlling", "aufUebersicht": True}),
            meta({"id": "KPI-003", "titel": "[Dummy] Verwaltungskostenquote", "art": "Finanz", "ebene": "Portfolio", "einheit": "%", "richtung": "niedriger", "zielwert": 9, "zieltermin": "2027-12", "quelle": "[Dummy]", "beschreibung": "", "verantwortlicheEinheit": "Controlling", "aufUebersicht": True}),
            meta({"id": "KPI-004", "titel": "[Dummy] Kundenzufriedenheit (NPS)", "art": "Ziel", "ebene": "Portfolio", "einheit": "Punkte", "richtung": "hoeher", "zielwert": 50, "zieltermin": "2027-12", "quelle": "[Dummy]", "beschreibung": "", "verantwortlicheEinheit": "Fachbereich", "aufUebersicht": True})]
    basis = {1: (30, 2), 2: (100, 2), 3: (11, -0.1), 4: (35, 2)}
    kpiwerte = []
    for kid, (start, schritt) in basis.items():
        for j in range(6):
            kpiwerte.append(meta({"id": f"KW-{len(kpiwerte) + 1:03d}", "kpiId": f"KPI-{kid:03d}", "initiativeId": "", "vorhabenId": "", "titel": f"2026-{7 + j:02d}", "monat": f"2026-{7 + j:02d}", "wert": round(start + schritt * j, 1)}))
    kpizuordnungen, zid = [], 0
    for n in range(1, 10):
        for kid in ((4,) if n % 2 else (2, 4)):
            zid += 1
            kpizuordnungen.append(meta({"id": f"KZ-{zid:03d}", "initiativeId": f"VH-{n:03d}", "kpiId": f"KPI-{kid:03d}", "titel": kpis[kid - 1]["titel"], "beitrag": "[Dummy] Beitrag folgt.",
                                        "ausgangswert": 35, "zielwert": 50, "zieltermin": "2027-12"}))

    # ---------- Budget APKV ----------
    budgetapkv = [meta({"id": "BA-001", "jahr": 2027, "freigegeben": 1200000, "titel": "Budget APKV 2027",
                        "monate": [{"monat": f"2027-{m:02d}", "plan": 100000, "ist": [92000, 88000, 97000][m - 1] if m <= 3 else None} for m in range(1, 13)]})]

    # ---------- Termine ----------
    termine = []

    def ter(typ, titel, start, ende, ort="", besprochen=(), diskutieren=(), steht=(), quartal="Q1 2027"):
        termine.append(meta({"id": f"TER-{len(termine) + 1:03d}", "typ": typ, "titel": titel, "start": start, "ende": ende, "quartal": quartal, "ort": ort,
                             "besprochen": list(besprochen), "diskutieren": list(diskutieren), "steht": list(steht), "vorhabenIds": [], "notiz": ""}))

    ter("Review-Woche", "[Dummy] Review-Woche", "2026-12-16T09:00", "2026-12-18T17:00", "Teams", ["[Dummy] Reviews der Vorhaben"], quartal="Q4 2026")
    ter("QBR-Bewertung", "[Dummy] QBR-Bewertung", "2027-01-11T09:30", "2027-01-11T15:30", "Raum Vorstand", ["[Dummy] Pitches der Vorhaben"], ["[Dummy] Kategorien und Scores"])
    ter("Sanity-Check", "[Dummy] Sanity-Check", "2027-01-11T15:30", "2027-01-11T16:30", "Raum Vorstand")
    ter("EMT-Kreis", "[Dummy] EMT-Kreis", "2027-01-11T16:30", "2027-01-11T17:30", "Raum EMT")
    ter("Quartalsplanung", "[Dummy] Quartalsplanung", "2027-01-12T09:00", "2027-01-12T17:00", "Teams")
    ter("Big Room Planning", "[Dummy] Big Room Planning", "2027-01-13T09:00", "2027-01-13T17:00", "Großer Saal")
    ter("Retro", "[Dummy] Retro", "2027-01-14T09:00", "2027-01-14T12:00", "Teams")
    for d, tag in (("2027-01-26", "26.01."), ("2027-02-09", "09.02."), ("2027-02-23", "23.02."), ("2027-03-09", "09.03."), ("2027-03-23", "23.03.")):
        besp = ["[Dummy] Themen des BWR folgen."]
        steht = ["[Dummy] Ergebnis folgt."] if d < DEMO_DATUM else []
        ter("BWR", f"[Dummy] BWR {tag}", f"{d}T10:00", f"{d}T12:00", "Teams", besp, [], steht)
        ter("Vorstandssitzung", f"[Dummy] Vorstandssitzung {tag}", f"{d}T14:00", f"{d}T16:00", "Raum Vorstand")
    ter("QBR-Bewertung", "[Dummy] QBR-Bewertung April", "2027-04-12T09:30", "2027-04-12T15:30", "Raum Vorstand", quartal="Q2 2027")
    ter("Retro", "[Dummy] Retro April", "2027-04-15T09:00", "2027-04-15T12:00", "Teams", quartal="Q2 2027")

    # ---------- Sitzung (abgeschlossen, noch nicht freigegeben), Personen, Einstellungen ----------
    sitzungen = [meta({"id": "BS-001", "terminId": "TER-002", "teilnehmer": [{"platz": i, "anzeigename": f"Vorstandsmitglied {i}", "token": f"tok-{i}", "pause": False} for i in range(1, 6)],
                       "schwelle": 4, "status": "abgeschlossen", "aktuellesVorhabenId": "", "freigegebenAm": "", "freigegebenVon": ""})]
    PE = [("admin.test", "Admin", "admin", "", {}), ("pm.test", "Portfoliomanagerin", "pm", "", {}),
          ("vorstand1.test", "Vorstandsmitglied 1", "vorstand", "", {}), ("vorstand2.test", "Vorstandsmitglied 2", "vorstand", "", {}),
          ("vorstand3.test", "Vorstandsmitglied 3", "vorstand", "", {}), ("vorstand4.test", "Vorstandsmitglied 4", "vorstand", "", {}),
          ("vorstand5.test", "Vorstandsmitglied 5", "vorstand", "", {}), ("emt.test", "EMT-Mitglied", "emt", "", {}),
          ("tribe1.test", "Tribe Lead Tribe 1", "tribe", "Tribe 1", {}), ("po2.test", "PO Tribe 2", "tribe", "Tribe 2", {}),
          ("betrieb.test", "Einheit Betrieb", "einheit", "Betrieb", {}), ("coach.test", "Agile Coach", "agile", "", {}),
          ("leser.test", "Leser", "lesend", "", {}), ("nur-c.test", "Leser nur Modul C (Beispiel)", "lesend", "", {"a": "aus", "b": "aus"})]
    personen = [meta({"id": f"PER-{n:03d}", "kennung": k, "titel": t, "rolle": r, "einheit": e, "rechteOverride": o, "budgetSicht": True, "initiativen": []}) for n, (k, t, r, e, o) in enumerate(PE, start=1)]
    ausgang = [meta({"id": "AUS-001", "art": "Outlook-Mail", "betreff": "[Dummy] Erinnerung Confidence-Aktualisierung", "empfaenger": "Alle Einheiten", "inhalt": "[Dummy] Bitte Confidence bis zum Stichtag aktualisieren.", "bezug": "TER-008", "erzeugtDurch": "Regel", "status": "Entwurf", "freigegebenAm": "", "freigegebenVon": ""}),
              meta({"id": "AUS-002", "art": "Outlook-Termin", "betreff": "[Dummy] Einladung BWR 09.02.", "empfaenger": "Tribe 1, Tribe 2", "inhalt": "[Dummy] Einladung folgt.", "bezug": "TER-010", "erzeugtDurch": "KI-Entwurf (simuliert)", "status": "Entwurf", "freigegebenAm": "", "freigegebenVon": ""}),
              meta({"id": "AUS-003", "art": "Jira schreiben", "betreff": "[Dummy] Kategorie VH-001 nach Jira", "empfaenger": "Jira", "inhalt": "kategorie: – → A", "bezug": "VH-001", "erzeugtDurch": "Regel", "status": "Entwurf", "freigegebenAm": "", "freigegebenVon": ""})]
    einstellungen = {"titel": "Portfolio-Dashboard | APKV | QBR Q1 2027", "quartal": "Q1 2027", "demoDatum": DEMO_DATUM, "quartalsEnde": "2027-03-31", "commitmentDatum": "2027-01-14",
                     "endphaseWochen": 4, "schwelleAbweichung": 4, "timeboxMin": 5, "timeboxMax": 10, "bwrDauer": 120}
    return {"_hinweis": "Dummy-Daten für den Klick-Prototyp. Alle Inhalte sind Platzhalter.",
            "rahmen": rahmen, "initiativen": initiativen, "workstreams": workstreams, "aufgaben": aufgaben, "confidence": confidence, "meilensteine": meilensteine,
            "risiken": risiken, "budgets": budgets, "budgetwerte": budgetwerte, "statusberichte": statusberichte, "abhaengigkeiten": abhaengigkeiten, "entscheidungen": entscheidungen,
            "kpis": kpis, "kpiwerte": kpiwerte, "kpizuordnungen": kpizuordnungen, "budgetapkv": budgetapkv, "termine": termine, "sitzungen": sitzungen, "bewertungen": bewertungen,
            "personen": personen, "ausgang": ausgang, "einstellungen": einstellungen, "rollenrechte": {}, "protokoll": []}


if __name__ == "__main__":
    out = build()
    target = ROOT / "data" / "sample" / "qbr-beispieldaten.json"
    target.write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
    print("geschrieben:", target, {k: len(v) for k, v in out.items() if isinstance(v, list)})
