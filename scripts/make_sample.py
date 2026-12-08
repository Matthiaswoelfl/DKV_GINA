"""Erzeugt data/sample/beispieldaten.json (fiktive Daten für Demo und Tests).

Aufruf: python scripts/make_sample.py
Alle Namen, Jira-Schlüssel und Adressen sind erfunden (jira.example.invalid existiert nicht).
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
STAMP = "2026-11-20T09:00:00Z"


def meta(rec):
    rec.update({"version": 1, "geaendertAm": STAMP, "geaendertVon": "Beispiel"})
    return rec


def ini(i, titel, beschr, ziel, hf, status, grund, phase, stand, spoke, pm, bereiche, abh, fertig):
    return meta({
        "id": f"INI-{i:03d}", "titel": titel, "beschreibung": beschr, "ziel": ziel, "handlungsfeld": hf,
        "status": status, "statusBegruendung": grund, "phase": phase, "aktuellerStand": stand,
        "spoke": spoke, "projektmanager": pm, "bereiche": bereiche, "abhaengigkeiten": abh,
        "fertigstellung": fertig, "aktiv": True})


initiativen = [
    ini(1, "Digitale Schadenmeldung", "Kunden melden Schäden über einen durchgängigen digitalen Weg statt per Telefon.",
        "Weniger Rückfragen, kürzere Bearbeitungszeit.", "Kundenzufriedenheit", "im-plan", "", 4,
        "Pilot mit zwei Teams läuft, Rückmeldungen werden gesammelt.", "A. Muster", "B. Beispiel",
        ["Schaden", "IT"], "Abstimmung mit der IT-Plattform nötig.", "2027-06"),
    ini(2, "Proaktive Kundenansprache", "Kunden werden vor Vertragsende aktiv kontaktiert.",
        "Mehr Verlängerungen im Bestand.", "Kundenbindung", "beobachten", "Datenqualität der Kontaktdaten noch unklar.", 3,
        "Konzept liegt im Entwurf vor.", "C. Vorlage", "B. Beispiel", ["Vertrieb", "Marketing"],
        "Datenschutzfreigabe.", "2027-03"),
    ini(3, "Kündigungsprävention", "Frühwarnsystem für kündigungsgefährdete Verträge.",
        "Kündigungsquote senken.", "Kundenbindung", "kritisch", "Ein Meilenstein überschritten, Kapazität fehlt.", 2,
        "Ursachenanalyse verzögert sich.", "D. Probe", "E. Test", ["Bestand", "Analytik"],
        "Zugriff auf Bestandsdaten.", "2027-09"),
    ini(4, "Cross-Selling im Bestand", "Passende Zusatzprodukte im Kundenkontakt anbieten.",
        "Höhere Produktdichte je Kunde.", "Kundendurchdringung", "im-plan", "", 5,
        "Einführung in der ersten Region.", "F. Muster", "E. Test", ["Vertrieb"], "", "2027-02"),
    ini(5, "Kundenfeedback in Echtzeit", "Kurzbefragungen nach Kontaktpunkten, Auswertung im Dashboard.",
        "Zufriedenheit schneller messen und steuern.", "Kundenzufriedenheit", "im-plan", "", 1,
        "Bedarf wird erhoben.", "G. Vorlage", "B. Beispiel", ["Service", "Analytik"], "", "2027-12"),
]

# je Initiative drei Workstreams: (Titel, Verantwortlich, Start, Ende, Status)
WS = {
    1: [("Technische Plattform", "H. Technik", "2026-06-01", "2027-01-31", "im-plan"),
        ("Pilotbetrieb", "A. Muster", "2026-09-01", "2027-02-28", "im-plan"),
        ("Rollout-Vorbereitung", "B. Beispiel", "2027-01-04", "2027-06-30", "im-plan")],
    2: [("Datenbasis", "I. Daten", "2026-08-03", "2027-01-29", "beobachten"),
        ("Konzept und Datenschutz", "C. Vorlage", "2026-10-01", "2027-02-26", "im-plan"),
        ("Kampagnenaufbau", "J. Markt", "2027-01-11", "2027-04-30", "im-plan")],
    3: [("Ursachenanalyse", "D. Probe", "2026-07-01", "2026-12-18", "kritisch"),
        ("Frühwarn-Modell", "K. Modell", "2026-12-01", "2027-05-31", "beobachten"),
        ("Einführung", "E. Test", "2027-05-03", "2027-09-30", "im-plan")],
    4: [("Region 1", "F. Muster", "2026-09-01", "2026-12-18", "im-plan"),
        ("Region 2", "L. Region", "2026-12-01", "2027-02-26", "im-plan"),
        ("Erfolgsmessung", "E. Test", "2027-01-04", "2027-03-31", "im-plan")],
    5: [("Bedarfserhebung", "G. Vorlage", "2026-11-02", "2027-01-29", "im-plan"),
        ("Befragungstool", "M. Tool", "2027-01-04", "2027-07-30", "im-plan"),
        ("Auswertung", "B. Beispiel", "2027-04-01", "2027-12-17", "im-plan")],
}
KEY = {1: "SCHAD", 2: "KANS", 3: "KUEP", 4: "XSELL", 5: "FEED"}

# Aufgaben je Workstream: (Titel, Status, Verantwortlich, fällig oder None, Jira ja/nein)
T = {
    (1, 1): [("Schnittstelle Schadensystem bauen", "erledigt", "H. Technik", "2026-09-30", 1),
             ("Login mit Kundenkonto anbinden", "erledigt", "H. Technik", "2026-10-30", 1),
             ("Foto-Upload testen", "erledigt", "N. Test", "2026-11-15", 1),
             ("Lasttest vorbereiten", "in-arbeit", "H. Technik", "2026-12-15", 1)],
    (1, 2): [("Pilotteams schulen", "erledigt", "A. Muster", "2026-10-15", 0),
             ("Rückmeldungen wöchentlich auswerten", "in-arbeit", "A. Muster", "2026-12-18", 1),
             ("Abschlussbericht Pilot", "offen", "A. Muster", "2027-01-29", 1)],
    (1, 3): [("Rollout-Plan erstellen", "offen", "B. Beispiel", "2027-02-12", 1),
             ("Schulungsunterlagen erstellen", "offen", "O. Lehre", "2027-03-31", 1),
             ("Kommunikation an Filialen", "offen", "B. Beispiel", "2027-04-30", 0)],
    (2, 1): [("Kontaktdaten bereinigen", "in-arbeit", "I. Daten", "2026-12-04", 1),
             ("Einwilligungen prüfen", "blockiert", "I. Daten", "2026-12-11", 1),
             ("Datenübergabe an Kampagnensystem", "offen", "I. Daten", "2027-01-22", 1)],
    (2, 2): [("Ansprache-Konzept entwerfen", "in-arbeit", "C. Vorlage", "2026-12-18", 1),
             ("Datenschutz-Folgenabschätzung", "offen", "P. Recht", "2027-01-29", 1),
             ("Abstimmung Betriebsrat", "offen", "C. Vorlage", "2027-02-12", 0)],
    (2, 3): [("Textbausteine erstellen", "offen", "J. Markt", "2027-02-26", 1),
             ("Erste Kampagne konfigurieren", "offen", "J. Markt", "2027-03-31", 1)],
    (3, 1): [("Kündigungsgründe auswerten", "erledigt", "D. Probe", "2026-09-30", 1),
             ("Interviews mit Vertrieb", "in-arbeit", "D. Probe", "2026-11-27", 1),
             ("Datenzugriff Bestand klären", "blockiert", "D. Probe", "2026-11-13", 1),
             ("Ursachenbericht schreiben", "offen", "D. Probe", "2026-12-18", 1)],
    (3, 2): [("Merkmale festlegen", "offen", "K. Modell", "2027-01-22", 1),
             ("Prototyp trainieren", "offen", "K. Modell", "2027-03-31", 1)],
    (3, 3): [("Pilotregion wählen", "offen", "E. Test", "2027-05-14", 0)],
    (4, 1): [("Schulung Berater Region 1", "erledigt", "F. Muster", "2026-11-13", 1),
             ("Einführung begleiten", "in-arbeit", "F. Muster", "2026-12-18", 1),
             ("Feedback Berater einsammeln", "in-arbeit", "F. Muster", "2026-12-11", 0)],
    (4, 2): [("Schulung Berater Region 2", "offen", "L. Region", "2027-01-15", 1),
             ("Einführung Region 2", "offen", "L. Region", "2027-02-05", 1)],
    (4, 3): [("Messkonzept abstimmen", "offen", "E. Test", "2027-01-29", 1),
             ("Auswertung Produktdichte", "offen", "E. Test", "2027-03-26", 1)],
    (5, 1): [("Workshop Fachbereiche", "erledigt", "G. Vorlage", "2026-11-20", 0),
             ("Anforderungen dokumentieren", "in-arbeit", "G. Vorlage", "2026-12-18", 1),
             ("Priorisierung abstimmen", "offen", "G. Vorlage", "2027-01-15", 0)],
    (5, 2): [("Anbieter vergleichen", "offen", "M. Tool", "2027-02-26", 1),
             ("Prototyp Kurzbefragung", "offen", "M. Tool", "2027-05-28", 1)],
    (5, 3): [("Dashboard-Entwurf", "offen", "B. Beispiel", "2027-07-30", 1)],
}

workstreams, aufgaben = [], []
for n in range(1, 6):
    for k, (titel, verantw, start, ende, status) in enumerate(WS[n], start=1):
        wid = f"WS-{(n - 1) * 3 + k:03d}"
        workstreams.append(meta({"id": wid, "initiativeId": f"INI-{n:03d}", "titel": titel, "verantwortlich": verantw,
                                 "start": start, "ende": ende, "status": status,
                                 "fortschrittsmodus": "aufgaben", "fortschrittManuell": None}))
        for (t, st, wer, faellig, jira) in T[(n, k)]:
            nr = len(aufgaben) + 1
            key = f"{KEY[n]}-{100 + nr}" if jira else ""
            aufgaben.append(meta({"id": f"AUF-{nr:03d}", "workstreamId": wid, "titel": t, "jiraKey": key,
                                  "jiraUrl": f"https://jira.example.invalid/browse/{key}" if key else "",
                                  "status": st, "verantwortlich": wer, "faellig": faellig,
                                  "quelle": "jira" if key else "manuell"}))
# Ein Workstream ohne Aufgaben, Fortschritt manuell geschätzt (zeigt beide Modi)
for w in workstreams:
    if w["id"] == "WS-009":
        w["fortschrittsmodus"] = "manuell"
        w["fortschrittManuell"] = 10
aufgaben = [a for a in aufgaben if a["workstreamId"] != "WS-009"]

_ms = [0]


def ms(n, titel, termin, phase, status, mgmt, wsidx=None, beschr=""):
    _ms[0] += 1
    return meta({"id": f"MS-{_ms[0]:03d}", "initiativeId": f"INI-{n:03d}", "titel": titel, "beschreibung": beschr,
                 "termin": termin, "phase": phase, "status": status, "managementRelevant": mgmt,
                 "workstreamId": f"WS-{(n - 1) * 3 + wsidx:03d}" if wsidx else ""})


meilensteine = [
    ms(1, "Technische Anbindung fertig", "2026-10", 4, "erreicht", False, 1),
    ms(1, "Pilot abgeschlossen", "2026-12", 4, "offen", True, 2, "Auswertung der Pilotphase."),
    ms(1, "Rollout-Entscheidung", "2027-02", 5, "offen", True, 3),
    ms(1, "Flächeneinführung", "2027-05", 5, "offen", False, 3),
    ms(1, "Wirkung gemessen", "2027-06", 6, "offen", True),
    ms(2, "Bedarf bestätigt", "2026-09", 1, "erreicht", False, 1),
    ms(2, "Konzept abgestimmt", "2027-01", 3, "offen", True, 2, "Konzept mit Datenschutz und Vertrieb."),
    ms(2, "Datenschutzfreigabe", "2027-02", 3, "offen", False, 2),
    ms(2, "Start erste Kampagne", "2027-03", 4, "offen", True, 3),
    ms(3, "Ursachenanalyse fertig", "2026-11", 2, "offen", True, 1, "Ursprünglich für November geplant."),
    ms(3, "Frühwarn-Konzept", "2027-03", 3, "offen", True, 2),
    ms(3, "Prototyp", "2027-06", 4, "offen", False, 2),
    ms(3, "Einführung", "2027-09", 5, "offen", False, 3),
    ms(4, "Schulung abgeschlossen", "2026-11", 4, "erreicht", False, 1),
    ms(4, "Einführung Region 1", "2026-12-18", 5, "offen", True, 1),
    ms(4, "Einführung Region 2", "2027-W05", 5, "offen", False, 2),
    ms(4, "Erfolgsmessung", "2027-02", 6, "offen", True, 3),
    ms(5, "Bedarfserhebung abgeschlossen", "2027-01", 1, "offen", True, 1),
    ms(5, "Analyse der Befragungsdaten", "2027-04", 2, "offen", False, 3),
    ms(5, "Lösungskonzept", "2027-07", 3, "offen", True, 2),
    ms(5, "Umsetzungsstart", "2027-10", 4, "offen", False, 3),
]

BASIS = {"MS-010": "2026-09", "MS-007": "2026-12", "MS-012": "2027-04", "MS-015": "2026-11-27"}
for _m in meilensteine:
    _m["terminBasis"] = BASIS.get(_m["id"], _m["termin"])

def risiko(n, titel, kat, w, a, mass, wer, frist, status="offen", beschr=""):
    return {"initiativeId": f"INI-{n:03d}", "titel": titel, "beschreibung": beschr, "kategorie": kat, "wahrscheinlichkeit": w,
            "auswirkung": a, "massnahme": mass, "verantwortlich": wer, "frist": frist, "status": status}


_risiken = [
    risiko(1, "Schnittstelle zum Bestandssystem verzögert sich", "Technik", 4, 4, "Zusätzliche Testfenster mit dem Betreiber vereinbart.", "H. Technik", "2026-12-20", "in-behandlung"),
    risiko(1, "Pilotgruppe zu klein für belastbare Aussagen", "Organisation", 3, 3, "Zweite Pilotgruppe prüfen.", "A. Muster", "2027-01-15"),
    risiko(1, "Datenschutzfreigabe liegt nicht rechtzeitig vor", "Recht und Datenschutz", 2, 5, "Frühe Abstimmung mit dem Datenschutz.", "B. Beispiel", "2027-01-31"),
    risiko(2, "Kampagnenbudget nicht freigegeben", "Budget", 3, 4, "", "C. Vorlage", "2027-01-20"),
    risiko(2, "Einwilligungen der Kunden fehlen", "Recht und Datenschutz", 4, 4, "Einwilligungsprozess vor Kampagnenstart prüfen.", "D. Muster", "2027-02-10", "offen", "Ohne Einwilligung ist keine Ansprache möglich."),
    risiko(3, "Frühwarnmodell liefert zu viele Fehlalarme", "Technik", 4, 5, "Schwellen mit Fachbereich kalibrieren; Pilot mit Rückmeldung.", "E. Test", "2027-03-01", "in-behandlung"),
    risiko(3, "Fachbereich hat keine Kapazität für Rückmeldungen", "Organisation", 4, 3, "", "F. Beispiel", "2027-02-15"),
    risiko(3, "Datenqualität im Quellsystem", "Technik", 3, 4, "Bereinigung vor Modelltraining.", "E. Test", "2026-12-15", "eingetreten"),
    risiko(4, "Schulungstermine kollidieren mit Jahresabschluss", "Termin", 2, 2, "Schulung auf Januar verlegt.", "B. Beispiel", "2026-12-10", "geschlossen"),
    risiko(4, "Akzeptanz bei Vertriebspartnern gering", "Extern", 3, 3, "Partnerworkshop vor Einführung.", "B. Beispiel", "2027-01-31"),
    risiko(5, "Befragungsergebnisse nicht repräsentativ", "Extern", 2, 3, "Stichprobenplan mit Statistik abstimmen.", "G. Vorlage", "2027-02-28"),
]
risiken = []
for _i, _r in enumerate(_risiken, start=1):
    _r["id"] = f"RIS-{_i:03d}"
    risiken.append(meta(_r))

# Budget: fiktive Werte je Initiative und Monat (Plan bis Fertigstellung, Ist bis November 2026)
BUD = {1: ("2026-06", "2027-06", 40000, 1.00), 2: ("2026-09", "2027-03", 25000, 1.12), 3: ("2026-08", "2027-09", 30000, 1.42),
       4: ("2026-07", "2027-02", 20000, 0.93), 5: ("2026-10", "2027-10", 15000, 1.05)}


def _monate(a, b):
    y, m = int(a[:4]), int(a[5:])
    while f"{y}-{m:02d}" <= b:
        yield f"{y}-{m:02d}"
        m += 1
        if m > 12:
            y, m = y + 1, 1


budgets, budgetwerte = [], []
for _n, (_von, _bis, _basis, _faktor) in BUD.items():
    _mon = list(_monate(_von, _bis))
    budgets.append(meta({"id": f"BUD-{_n:03d}", "initiativeId": f"INI-{_n:03d}", "titel": "Budget",
                         "freigegeben": int(round(_basis * len(_mon) / 5000.0) * 5000), "prognoseManuell": None}))
    for _m in _mon:
        _ist = int(round(_basis * _faktor / 100.0) * 100) if _m <= "2026-11" else None
        budgetwerte.append(meta({"id": f"BW-{len(budgetwerte) + 1:03d}", "initiativeId": f"INI-{_n:03d}", "titel": _m,
                                 "monat": _m, "plan": _basis, "ist": _ist}))

# KPIs: Katalog, Zuordnung je Initiative (Ausgangswert, Ziel, Zieltermin) und Messwerte je Monat (fiktiv)
kpis = [meta({"id": f"KPI-{i:03d}", "titel": t, "einheit": e, "richtung": r, "quelle": q, "beschreibung": b}) for i, (t, e, r, q, b) in enumerate([
    ("Kundenzufriedenheit (NPS)", "Punkte", "hoeher", "Kundenbefragung", "Net Promoter Score, quartalsweise erhoben"),
    ("Durchlaufzeit Schadenfall", "Tage", "niedriger", "Fachbereich Schaden", "Mittlere Zeit von Meldung bis Abschluss"),
    ("Automatisierungsgrad", "%", "hoeher", "Prozess-Monitoring", "Anteil automatisch bearbeiteter Vorgänge"),
    ("Fehlerquote", "%", "niedriger", "Qualitätssicherung", "Anteil fehlerhafter Vorgänge"),
    ("Aktive Nutzer", "Personen", "hoeher", "Nutzungsstatistik", "Monatlich aktive Personen"),
], start=1)]
# (Initiative, KPI, Ausgangswert, Ziel, Zieltermin, Messwerte ab 2026-06 je Monat)
_KZ = [(1, 1, 30, 45, "2027-06", [30, 31, 33, 34, 36, 37]), (1, 3, 40, 70, "2027-06", [40, 44, 47, 52, 55, 58]),
       (2, 2, 14, 8, "2027-03", [14, 13.5, 13, 12.5]), (2, 4, 6, 2, "2027-03", [6, 5.5, 5.2, 4.9]),
       (3, 5, 200, 800, "2027-09", [200, 210, 260]), (4, 4, 8, 3, "2027-02", [8, 7, 6, 5, 4.4, 3.6]),
       (4, 3, 20, 60, "2027-02", [20, 28, 35, 41, 50, 63]), (5, 1, 25, 40, "2027-10", [])]
kpizuordnungen, kpiwerte = [], []
for _n, (_ini, _kpi, _a, _z, _t, _w) in enumerate(_KZ, start=1):
    kpizuordnungen.append(meta({"id": f"KZ-{_n:03d}", "initiativeId": f"INI-{_ini:03d}", "kpiId": f"KPI-{_kpi:03d}", "titel": kpis[_kpi - 1]["titel"],
                                "ausgangswert": _a, "zielwert": _z, "zieltermin": _t}))
    for _j, _v in enumerate(_w):
        _y, _m = divmod(5 + _j, 12)
        _mon = f"{2026 + _y}-{_m + 1:02d}"
        kpiwerte.append(meta({"id": f"KW-{len(kpiwerte) + 1:03d}", "initiativeId": f"INI-{_ini:03d}", "kpiId": f"KPI-{_kpi:03d}", "titel": _mon, "monat": _mon, "wert": _v}))

# Steuerung: Statusberichte (Verlauf), Entscheidungen, Abhängigkeiten (fiktiv)
_SB = [  # Initiative, Datum, Zeit, Budget, Risiko, Umfang, Zusammenfassung, nächste Schritte, Verfasser
    (1, "2026-10-30", "im-plan", "im-plan", "im-plan", "im-plan", "Pilot gestartet, erste Rückmeldungen positiv.", "Auswertung Pilotphase vorbereiten.", "A. Beispiel"),
    (1, "2026-11-27", "im-plan", "im-plan", "beobachten", "im-plan", "Pilot läuft stabil, ein Risiko zur Datenqualität neu bewertet.", "Maßnahme zur Datenqualität festlegen.", "A. Beispiel"),
    (2, "2026-11-20", "beobachten", "beobachten", "im-plan", "im-plan", "Zeitplan wackelt wegen verspäteter Lieferung, Kosten leicht über Plan.", "Gespräch mit Lieferant, Budgetanpassung prüfen.", "B. Muster"),
    (3, "2026-10-15", "beobachten", "kritisch", "beobachten", "beobachten", "Budget deutlich über Plan, Umfang wird geprüft.", "Entscheidung zum Umfang herbeiführen.", "C. Vorlage"),
    (4, "2026-11-25", "im-plan", "im-plan", "im-plan", "im-plan", "Ziele nahezu erreicht, Abschluss im Februar.", "Abschlussbericht planen.", "D. Probe"),
]
statusberichte = [meta({"id": f"SB-{n:03d}", "initiativeId": f"INI-{r[0]:03d}", "titel": r[1], "datum": r[1], "ampelZeit": r[2], "ampelBudget": r[3],
                        "ampelRisiko": r[4], "ampelUmfang": r[5], "zusammenfassung": r[6], "naechsteSchritte": r[7], "verfasser": r[8]}) for n, r in enumerate(_SB, start=1)]
_EN = [  # Initiative, Titel, benötigt von, bis, Status, Ergebnis
    (3, "Umfang der Kampagne reduzieren oder Budget erhöhen", "Lenkungskreis", "2026-11-30", "offen", ""),
    (2, "Lieferant wechseln oder Verzug akzeptieren", "Bereichsleitung", "2026-12-18", "offen", ""),
    (1, "Datenquelle für Pilot freigeben", "Datenschutz", "2027-01-15", "offen", ""),
    (4, "Abschlusstermin auf Februar festlegen", "Lenkungskreis", "2026-11-15", "entschieden", "Abschluss im Februar 2027 beschlossen."),
]
entscheidungen = [meta({"id": f"ENT-{n:03d}", "initiativeId": f"INI-{r[0]:03d}", "titel": r[1], "benoetigtVon": r[2], "bis": r[3], "status": r[4], "ergebnis": r[5]}) for n, r in enumerate(_EN, start=1)]
_AB = [(3, 1, "Wartet auf Freigabe der Datenquelle aus dem Pilot", "Ohne die Datenquelle kann die Kampagne nicht zielgenau starten.", True),
       (2, 4, "Nutzt Ergebnisse aus dem Pilot im Bestand", "", False), (5, 2, "Braucht die neue Schnittstelle", "", True), (4, 1, "Abstimmung der Kommunikation", "", False)]
abhaengigkeiten = [meta({"id": f"ABH-{n:03d}", "initiativeId": f"INI-{r[0]:03d}", "aufInitiativeId": f"INI-{r[1]:03d}", "titel": r[2], "beschreibung": r[3], "kritisch": r[4]}) for n, r in enumerate(_AB, start=1)]

# Personen und Rollen (fiktiv). Kennungen entsprechen den Namen, die in Tests und Demo als Bearbeiter:in eingetragen werden.
_PE = [("Demo-Nutzer", "Demo-Nutzer (PMO)", "pmo", True, []), ("lesend.test", "Lesende Person", "lesend", False, []),
       ("pflege.test", "Pflegende Person (INI-001)", "pflegend", False, ["INI-001"]), ("budget.test", "Lesende Person mit Budgetsicht", "lesend", True, [])]
personen = [meta({"id": f"PER-{n:03d}", "kennung": r[0], "titel": r[1], "rolle": r[2], "budgetSicht": r[3], "initiativen": r[4]}) for n, r in enumerate(_PE, start=1)]

out = {"_hinweis": "Fiktive Beispieldaten für Demo und Tests. Keine echten Personen, Tickets oder Zahlen.",
       "initiativen": initiativen, "workstreams": workstreams, "aufgaben": aufgaben, "risiken": risiken, "budgets": budgets, "budgetwerte": budgetwerte,
       "statusberichte": statusberichte, "entscheidungen": entscheidungen, "abhaengigkeiten": abhaengigkeiten,
       "personen": personen,
       "kpis": kpis, "kpizuordnungen": kpizuordnungen, "kpiwerte": kpiwerte,
       "meilensteine": meilensteine, "protokoll": []}
target = ROOT / "data" / "sample" / "beispieldaten.json"
target.write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
print("geschrieben:", target, len(initiativen), "Initiativen,", len(workstreams), "Workstreams,", len(aufgaben), "Aufgaben,", len(meilensteine), "Meilensteine")
