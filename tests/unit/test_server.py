"""Tests für Validierung, Speicherung und API. Aufruf im Projektordner: python -m unittest discover -s tests/unit -t ."""
import json
import os
import tempfile
import unittest
from unittest import mock
from pathlib import Path

raise unittest.SkipTest("Server-Variante noch auf Stand v1 (Daten, VoSi); siehe docs/01_Baustand.md")
from fastapi.testclient import TestClient

from app.server.main import create_app, lade_stammwerte
from app.server.validation import pruefe_aufgabe, pruefe_initiative, pruefe_meilenstein, pruefe_workstream, termin_gueltig

ROOT = Path(__file__).resolve().parent.parent.parent
SAMPLE = json.loads((ROOT / "data" / "sample" / "beispieldaten.json").read_text(encoding="utf-8"))
CFG = lade_stammwerte()


class Beispieldaten(unittest.TestCase):
    def test_beispieldaten_sind_gueltig(self):
        ids = {i["id"] for i in SAMPLE["initiativen"]}
        for i in SAMPLE["initiativen"]:
            self.assertEqual(pruefe_initiative(i, CFG), {}, i["id"])
        for m in SAMPLE["meilensteine"]:
            self.assertEqual(pruefe_meilenstein(m, CFG, ids, SAMPLE["workstreams"]), {}, m["id"])
        for w in SAMPLE["workstreams"]:
            self.assertEqual(pruefe_workstream(w, CFG, ids), {}, w["id"])
        ws_ids = {w["id"] for w in SAMPLE["workstreams"]}
        for a in SAMPLE["aufgaben"]:
            self.assertEqual(pruefe_aufgabe(a, CFG, ws_ids), {}, a["id"])

    def test_mengen_und_eindeutigkeit(self):
        self.assertEqual(len(SAMPLE["initiativen"]), 5)
        self.assertEqual(len({m["id"] for m in SAMPLE["meilensteine"]}), len(SAMPLE["meilensteine"]))
        self.assertEqual(len({i["handlungsfeld"] for i in SAMPLE["initiativen"]}), 3)
        for i in SAMPLE["initiativen"]:
            n = sum(1 for m in SAMPLE["meilensteine"] if m["initiativeId"] == i["id"])
            self.assertTrue(4 <= n <= 6, f"{i['id']}: {n}")


    def test_hierarchie(self):
        self.assertEqual(len(SAMPLE["workstreams"]), 15)
        for i in SAMPLE["initiativen"]:
            self.assertEqual(sum(1 for w in SAMPLE["workstreams"] if w["initiativeId"] == i["id"]), 3)
        ws_ids = {w["id"] for w in SAMPLE["workstreams"]}
        self.assertTrue(all(a["workstreamId"] in ws_ids for a in SAMPLE["aufgaben"]))
        self.assertEqual(len({a["id"] for a in SAMPLE["aufgaben"]}), len(SAMPLE["aufgaben"]))
        for m in SAMPLE["meilensteine"]:
            if m["workstreamId"]:
                w = next(x for x in SAMPLE["workstreams"] if x["id"] == m["workstreamId"])
                self.assertEqual(w["initiativeId"], m["initiativeId"], m["id"])


class Termine(unittest.TestCase):
    def test_gueltig(self):
        for t in ["2027-02", "2027-W05", "2027-W53", "2028-02-29"]:
            self.assertTrue(termin_gueltig(t), t)

    def test_ungueltig(self):
        for t in ["", None, "2027-13", "2027-W54", "2027-02-30", "02/2027", 5]:
            self.assertFalse(termin_gueltig(t), str(t))


class Api(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        pfad = Path(self.tmp.name) / "pmo.json"
        pfad.write_text(json.dumps(SAMPLE, ensure_ascii=False), encoding="utf-8")
        self.env = mock.patch.dict(os.environ, {"PMO_DEV": "1", "PMO_ADMINS": "Tester,alina"})
        self.env.start()
        self.c = TestClient(create_app(pfad))
        self.pfad = pfad
        self.h = {"X-PMO-User": "Tester"}

    def tearDown(self):
        self.env.stop()
        self.tmp.cleanup()

    def als(self, kennung):
        return {"X-PMO-User": kennung}

    def neuer_ms(self, **kw):
        m = {"initiativeId": "INI-001", "titel": "AT Meilenstein", "beschreibung": "", "termin": "2027-01",
             "phase": 5, "status": "offen", "managementRelevant": True}
        m.update(kw)
        return m

    def test_lesen(self):
        d = self.c.get("/api/data").json()
        self.assertEqual(len(d["initiativen"]), 5)
        self.assertIn("phasen", d["stammwerte"])
        self.assertNotIn("protokoll", d)

    def test_anlegen_einmal_und_protokoll(self):
        r = self.c.post("/api/meilensteine", json=self.neuer_ms(), headers=self.h)
        self.assertEqual(r.status_code, 201)
        neu = r.json()
        self.assertEqual(neu["version"], 1)
        self.assertEqual(neu["geaendertVon"], "Tester")
        d = self.c.get("/api/data").json()
        self.assertEqual(sum(1 for m in d["meilensteine"] if m["titel"] == "AT Meilenstein"), 1)
        prot = self.c.get("/api/protokoll").json()
        self.assertEqual(prot[0]["feld"], "(neu angelegt)")

    def test_markierung_aendern(self):
        neu = self.c.post("/api/meilensteine", json=self.neuer_ms(), headers=self.h).json()
        neu["managementRelevant"] = False
        r = self.c.put(f"/api/meilensteine/{neu['id']}", json=neu, headers=self.h)
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.json()["version"], 2)
        prot = self.c.get("/api/protokoll").json()
        self.assertEqual((prot[0]["feld"], prot[0]["alt"], prot[0]["neu"]), ("managementRelevant", "True", "False"))

    def test_konflikt_bei_alter_version(self):
        neu = self.c.post("/api/meilensteine", json=self.neuer_ms(), headers=self.h).json()
        veraltet = dict(neu)
        neu["titel"] = "Geändert"
        self.assertEqual(self.c.put(f"/api/meilensteine/{neu['id']}", json=neu, headers=self.h).status_code, 200)
        veraltet["titel"] = "Zweite Änderung"
        r = self.c.put(f"/api/meilensteine/{neu['id']}", json=veraltet, headers=self.h)
        self.assertEqual(r.status_code, 409)

    def test_ungueltige_eingaben(self):
        for kw in [{"titel": " "}, {"termin": "2027-13"}, {"phase": 9}, {"initiativeId": "INI-999"}, {"status": "x"}]:
            r = self.c.post("/api/meilensteine", json=self.neuer_ms(**kw), headers=self.h)
            self.assertEqual(r.status_code, 422, str(kw))

    def test_status_braucht_begruendung(self):
        i = self.c.get("/api/data").json()["initiativen"][0]
        i["status"] = "kritisch"
        i["statusBegruendung"] = ""
        self.assertEqual(self.c.put(f"/api/initiativen/{i['id']}", json=i, headers=self.h).status_code, 422)
        i["statusBegruendung"] = "Kapazität fehlt"
        self.assertEqual(self.c.put(f"/api/initiativen/{i['id']}", json=i, headers=self.h).status_code, 200)

    def test_loeschen_und_unbekannt(self):
        neu = self.c.post("/api/meilensteine", json=self.neuer_ms(), headers=self.h).json()
        self.assertEqual(self.c.delete(f"/api/meilensteine/{neu['id']}", headers=self.h).status_code, 204)
        self.assertEqual(self.c.delete(f"/api/meilensteine/{neu['id']}", headers=self.h).status_code, 404)
        self.assertEqual(self.c.post("/api/unsinn", json={}).status_code, 404)

    def test_benutzer_aus_connect_header(self):
        cred = json.dumps({"user": "alina"})
        m = self.c.post("/api/meilensteine", json=self.neuer_ms(), headers={"RStudio-Connect-Credentials": cred}).json()
        self.assertEqual(m["geaendertVon"], "alina")
        self.assertEqual(self.c.get("/api/data", headers={"RStudio-Connect-Credentials": cred}).json()["benutzer"], "alina")

    def neuer_ws(self, **kw):
        w = {"initiativeId": "INI-001", "titel": "AT Workstream", "verantwortlich": "X", "start": "2027-03-01",
             "ende": "2027-04-30", "status": "im-plan", "fortschrittsmodus": "aufgaben", "fortschrittManuell": None}
        w.update(kw)
        return w

    def test_workstream_und_aufgaben_kette(self):
        r = self.c.post("/api/workstreams", json=self.neuer_ws(), headers=self.h)
        self.assertEqual(r.status_code, 201)
        ws = r.json()
        self.assertTrue(ws["id"].startswith("WS-"))
        a = {"workstreamId": ws["id"], "titel": "AT Aufgabe", "jiraKey": "AT-1", "jiraUrl": "https://jira.example.invalid/browse/AT-1",
             "status": "offen", "verantwortlich": "", "faellig": "2027-03-15", "quelle": "jira"}
        ra = self.c.post("/api/aufgaben", json=a, headers=self.h)
        self.assertEqual(ra.status_code, 201)
        ms = self.neuer_ms(workstreamId=ws["id"])
        self.assertEqual(self.c.post("/api/meilensteine", json=ms, headers=self.h).status_code, 201)
        # Löschen des Workstreams entfernt die Aufgabe und löst den Meilenstein vom Workstream
        self.assertEqual(self.c.delete(f"/api/workstreams/{ws['id']}", headers=self.h).status_code, 204)
        d = self.c.get("/api/data").json()
        self.assertFalse(any(x["titel"] == "AT Aufgabe" for x in d["aufgaben"]))
        self.assertEqual(next(m for m in d["meilensteine"] if m["titel"] == "AT Meilenstein")["workstreamId"], "")
        felder = [p["feld"] for p in self.c.get("/api/protokoll").json()]
        self.assertGreaterEqual(felder.count("(gelöscht)"), 2)

    def test_risiken(self):
        r = {"initiativeId": "INI-001", "titel": "AT Risiko", "beschreibung": "", "kategorie": "Technik", "wahrscheinlichkeit": 4,
             "auswirkung": 5, "massnahme": "", "verantwortlich": "", "frist": "2027-01-31", "status": "offen"}
        ok = self.c.post("/api/risiken", json=r, headers=self.h)
        self.assertEqual(ok.status_code, 201)
        self.assertTrue(ok.json()["id"].startswith("RIS-"))
        self.assertNotIn("score", ok.json())
        for kw in ({"wahrscheinlichkeit": 6}, {"auswirkung": 0}, {"wahrscheinlichkeit": True}, {"kategorie": "x"}, {"status": "x"},
                   {"initiativeId": "INI-999"}, {"titel": " "}, {"frist": "2027-13-01"}):
            self.assertEqual(self.c.post("/api/risiken", json={**r, **kw}, headers=self.h).status_code, 422, str(kw))
        self.assertEqual(self.c.delete(f"/api/risiken/{ok.json()['id']}", headers=self.h).status_code, 204)

    def test_budget(self):
        b = {"initiativeId": "INI-001", "titel": "Budget", "freigegeben": 100000, "prognoseManuell": None}
        self.assertEqual(self.c.post("/api/budgets", json=b, headers=self.h).status_code, 422)  # Beispieldaten haben schon eins
        anders = self.c.get("/api/data", headers=self.h).json()["budgets"]
        self.assertEqual(len(anders), 5)
        w = {"initiativeId": "INI-001", "titel": "2027-08", "monat": "2027-08", "plan": 1000, "ist": None}
        ok = self.c.post("/api/budgetwerte", json=w, headers=self.h)
        self.assertEqual(ok.status_code, 201)
        self.assertEqual(self.c.post("/api/budgetwerte", json=w, headers=self.h).status_code, 422)  # Monat doppelt
        w_put = {**ok.json(), "ist": 900}
        self.assertEqual(self.c.put(f"/api/budgetwerte/{ok.json()['id']}", json=w_put, headers=self.h).status_code, 200)
        for kw in ({"plan": -1}, {"ist": "x"}, {"monat": "2027-13"}, {"monat": "2027-9"}, {"plan": True}, {"initiativeId": "INI-999"}):
            self.assertEqual(self.c.post("/api/budgetwerte", json={**w, "monat": "2027-09", **kw}, headers=self.h).status_code, 422, str(kw))
        bad = {**anders[0], "freigegeben": 0}
        self.assertEqual(self.c.put(f"/api/budgets/{anders[0]['id']}", json=bad, headers=self.h).status_code, 422)
        self.assertEqual(self.c.delete(f"/api/budgetwerte/{ok.json()['id']}", headers=self.h).status_code, 204)

    def test_kpis(self):
        d = self.c.get("/api/data").json()
        self.assertEqual((len(d["kpis"]), len(d["kpizuordnungen"]), len(d["kpiwerte"])), (5, 8, 35))
        k = {"titel": "Neue Kennzahl", "einheit": "Stück", "richtung": "hoeher", "quelle": "", "beschreibung": ""}
        ok = self.c.post("/api/kpis", json=k, headers=self.h)
        self.assertEqual(ok.status_code, 201)
        self.assertEqual(self.c.post("/api/kpis", json={**k, "titel": "neue kennzahl"}, headers=self.h).status_code, 422)  # doppelt im Katalog
        for kw in ({"titel": " "}, {"richtung": "x"}, {"einheit": "x" * 21}):
            self.assertEqual(self.c.post("/api/kpis", json={**k, "titel": "Andere", **kw}, headers=self.h).status_code, 422, str(kw))
        self.assertEqual(self.c.delete(f"/api/kpis/{ok.json()['id']}", headers=self.h).status_code, 404)  # Katalog nicht löschbar
        z = {"initiativeId": "INI-002", "kpiId": ok.json()["id"], "titel": "Neue Kennzahl", "ausgangswert": 10, "zielwert": 20, "zieltermin": "2027-06"}
        zo = self.c.post("/api/kpizuordnungen", json=z, headers=self.h)
        self.assertEqual(zo.status_code, 201)
        self.assertEqual(self.c.post("/api/kpizuordnungen", json=z, headers=self.h).status_code, 422)  # schon zugeordnet
        for kw in ({"ausgangswert": "x"}, {"zielwert": 10}, {"zieltermin": "2027-13"}, {"kpiId": "KPI-999"}, {"initiativeId": "INI-999"}):
            self.assertEqual(self.c.post("/api/kpizuordnungen", json={**z, "kpiId": "KPI-001", **kw}, headers=self.h).status_code, 422, str(kw))
        w = {"initiativeId": "INI-002", "kpiId": ok.json()["id"], "titel": "2026-12", "monat": "2026-12", "wert": 12.5}
        wo = self.c.post("/api/kpiwerte", json=w, headers=self.h)
        self.assertEqual(wo.status_code, 201)
        self.assertEqual(self.c.post("/api/kpiwerte", json=w, headers=self.h).status_code, 422)  # Monat doppelt
        for kw in ({"wert": "x"}, {"wert": None}, {"monat": "2026-13"}, {"initiativeId": "INI-003"}, {"wert": True}):
            self.assertEqual(self.c.post("/api/kpiwerte", json={**w, "monat": "2027-01", **kw}, headers=self.h).status_code, 422, str(kw))
        self.assertEqual(self.c.put(f"/api/kpiwerte/{wo.json()['id']}", json={**wo.json(), "wert": 13}, headers=self.h).status_code, 200)
        self.assertEqual(self.c.delete(f"/api/kpizuordnungen/{zo.json()['id']}", headers=self.h).status_code, 204)
        self.assertEqual([x for x in self.c.get("/api/data").json()["kpiwerte"] if x["id"] == wo.json()["id"]], [])  # Messwerte mitgelöscht

    def test_steuerung(self):
        d = self.c.get("/api/data").json()
        self.assertEqual((len(d["statusberichte"]), len(d["entscheidungen"]), len(d["abhaengigkeiten"])), (5, 4, 4))
        b = {"initiativeId": "INI-005", "titel": "2026-12-01", "datum": "2026-12-01", "ampelZeit": "im-plan", "ampelBudget": "im-plan", "ampelRisiko": "beobachten",
             "ampelUmfang": "im-plan", "zusammenfassung": "Läuft.", "naechsteSchritte": "", "verfasser": "Test"}
        ok = self.c.post("/api/statusberichte", json=b, headers=self.h)
        self.assertEqual(ok.status_code, 201)
        for kw in ({"datum": "2026-02-30"}, {"ampelZeit": "rot"}, {"zusammenfassung": " "}, {"initiativeId": "INI-999"}, {"zusammenfassung": "x" * 3001}):
            self.assertEqual(self.c.post("/api/statusberichte", json={**b, **kw}, headers=self.h).status_code, 422, str(kw))
        self.assertEqual(self.c.delete(f"/api/statusberichte/{ok.json()['id']}", headers=self.h).status_code, 204)
        e = {"initiativeId": "INI-005", "titel": "Frage", "benoetigtVon": "X", "bis": "2027-01-01", "status": "offen", "ergebnis": ""}
        eo = self.c.post("/api/entscheidungen", json=e, headers=self.h)
        self.assertEqual(eo.status_code, 201)
        self.assertEqual(self.c.put(f"/api/entscheidungen/{eo.json()['id']}", json={**eo.json(), "status": "entschieden"}, headers=self.h).status_code, 422)  # Ergebnis fehlt
        self.assertEqual(self.c.put(f"/api/entscheidungen/{eo.json()['id']}", json={**eo.json(), "status": "entschieden", "ergebnis": "Ja"}, headers=self.h).status_code, 200)
        for kw in ({"titel": ""}, {"status": "x"}, {"bis": "morgen"}):
            self.assertEqual(self.c.post("/api/entscheidungen", json={**e, **kw}, headers=self.h).status_code, 422, str(kw))
        a = {"initiativeId": "INI-005", "aufInitiativeId": "INI-001", "titel": "Wartet", "beschreibung": "", "kritisch": False}
        ao = self.c.post("/api/abhaengigkeiten", json=a, headers=self.h)
        self.assertEqual(ao.status_code, 201)
        self.assertEqual(self.c.post("/api/abhaengigkeiten", json=a, headers=self.h).status_code, 422)  # doppelt
        for kw in ({"aufInitiativeId": "INI-005"}, {"aufInitiativeId": "INI-999"}, {"titel": ""}, {"kritisch": "ja"}):
            self.assertEqual(self.c.post("/api/abhaengigkeiten", json={**a, "aufInitiativeId": "INI-002", **kw}, headers=self.h).status_code, 422, str(kw))
        self.assertEqual(self.c.delete(f"/api/abhaengigkeiten/{ao.json()['id']}", headers=self.h).status_code, 204)

    def test_rechte(self):
        ms = self.neuer_ms(managementRelevant=False)
        # Lesende: nichts schreiben, kein Budget in der Antwort, Protokoll ohne Budget
        les = self.als("lesend.test")
        d = self.c.get("/api/data", headers=les).json()
        self.assertEqual((d["budgets"], d["budgetwerte"], d["personen"]), ([], [], []))
        self.assertEqual(d["ich"]["rolle"], "lesend")
        self.assertEqual(self.c.post("/api/meilensteine", json=ms, headers=les).status_code, 403)
        self.assertEqual(self.c.get("/api/data", headers=self.als("Unbekannt")).json()["ich"]["rolle"], "lesend")
        # Budget-Kennzeichen: sehen ja, schreiben nein
        bud = self.als("budget.test")
        self.assertEqual(len(self.c.get("/api/data", headers=bud).json()["budgets"]), 5)
        self.assertEqual(self.c.post("/api/budgetwerte", json={"initiativeId": "INI-001", "titel": "x", "monat": "2028-01", "plan": 1, "ist": None}, headers=bud).status_code, 403)
        # Pflegende: nur eigene Initiative, keine Management-Markierung, kein Budget
        pf = self.als("pflege.test")
        ok = self.c.post("/api/meilensteine", json=ms, headers=pf)
        self.assertEqual(ok.status_code, 201)
        self.assertEqual(self.c.post("/api/meilensteine", json=self.neuer_ms(initiativeId="INI-002", managementRelevant=False), headers=pf).status_code, 403)
        self.assertEqual(self.c.post("/api/meilensteine", json=self.neuer_ms(managementRelevant=True), headers=pf).status_code, 403)
        self.assertEqual(self.c.put(f"/api/meilensteine/{ok.json()['id']}", json={**ok.json(), "managementRelevant": True}, headers=pf).status_code, 403)
        self.assertEqual(self.c.put(f"/api/meilensteine/{ok.json()['id']}", json={**ok.json(), "initiativeId": "INI-002"}, headers=pf).status_code, 403)
        self.assertEqual(self.c.post("/api/budgetwerte", json={"initiativeId": "INI-001", "titel": "x", "monat": "2028-01", "plan": 1, "ist": None}, headers=pf).status_code, 403)
        self.assertEqual(self.c.post("/api/kpis", json={"titel": "X", "einheit": "", "richtung": "hoeher", "quelle": "", "beschreibung": ""}, headers=pf).status_code, 403)
        self.assertEqual(self.c.post("/api/initiativen", json=SAMPLE["initiativen"][0], headers=pf).status_code, 403)
        self.assertEqual(self.c.delete(f"/api/meilensteine/{ok.json()['id']}", headers=pf).status_code, 204)
        fremd = SAMPLE["meilensteine"][-1]["id"]
        self.assertEqual(self.c.delete(f"/api/meilensteine/{fremd}", headers=pf).status_code, 403)
        # Protokoll: Budgeteinträge nur mit Budgetsicht
        self.c.post("/api/budgetwerte", json={"initiativeId": "INI-001", "titel": "2028-02", "monat": "2028-02", "plan": 5, "ist": None}, headers=self.h)
        self.assertTrue(any(e["objekt"].startswith("Budgetwert") for e in self.c.get("/api/protokoll", headers=bud).json()))
        self.assertFalse(any(e["objekt"].startswith("Budgetwert") for e in self.c.get("/api/protokoll", headers=les).json()))

    def test_personen_und_ersatzheader(self):
        p = {"kennung": "neu.person", "titel": "Neue Person", "rolle": "pflegend", "budgetSicht": False, "initiativen": ["INI-002"]}
        pm = self.als("Demo-Nutzer")  # in den Beispieldaten PMO
        self.assertEqual(self.c.post("/api/personen", json=p, headers=self.als("lesend.test")).status_code, 403)
        ok = self.c.post("/api/personen", json=p, headers=pm)
        self.assertEqual(ok.status_code, 201)
        self.assertEqual(self.c.post("/api/personen", json={**p, "kennung": "NEU.person"}, headers=pm).status_code, 422)  # Kennung doppelt
        for kw in ({"rolle": "chef"}, {"initiativen": ["INI-999"]}, {"titel": ""}, {"budgetSicht": "ja"}, {"kennung": ""}):
            self.assertEqual(self.c.post("/api/personen", json={**p, "kennung": "x.y", **kw}, headers=pm).status_code, 422, str(kw))
        self.assertEqual(self.c.get("/api/data", headers=self.als("neu.person")).json()["ich"]["initiativen"], ["INI-002"])
        self.assertEqual(len(self.c.get("/api/data", headers=pm).json()["personen"]), 5)
        # letzte PMO-Person bleibt (PMO_ADMINS zählt hier mit, deshalb ohne Admins prüfen)
        with mock.patch.dict(os.environ, {"PMO_ADMINS": ""}):
            c2 = TestClient(create_app(self.pfad))
            self.assertEqual(c2.delete("/api/personen/PER-001", headers=pm).status_code, 422)
            self.assertEqual(c2.put("/api/personen/PER-001", json={**SAMPLE["personen"][0], "rolle": "lesend", "version": 1}, headers=pm).status_code, 422)
        # Ersatzheader ohne PMO_DEV wirkungslos
        with mock.patch.dict(os.environ, {"PMO_DEV": "0"}):
            c3 = TestClient(create_app(self.pfad))
            self.assertEqual(c3.get("/api/data", headers=pm).json()["ich"]["rolle"], "lesend")
            self.assertEqual(c3.post("/api/meilensteine", json=self.neuer_ms(), headers=pm).status_code, 403)
        # Posit-Connect-Header zählt
        cred = {"RStudio-Connect-Credentials": json.dumps({"user": "Demo-Nutzer"})}
        with mock.patch.dict(os.environ, {"PMO_DEV": "0"}):
            self.assertEqual(TestClient(create_app(self.pfad)).get("/api/data", headers=cred).json()["ich"]["rolle"], "pmo")

    def test_ungueltige_workstreams_und_aufgaben(self):
        for kw in [{"titel": ""}, {"start": "2027-05-01"}, {"ende": "2027-02-30"}, {"status": "x"},
                   {"fortschrittsmodus": "manuell", "fortschrittManuell": 120}, {"fortschrittsmodus": "manuell", "fortschrittManuell": None},
                   {"initiativeId": "INI-999"}]:
            self.assertEqual(self.c.post("/api/workstreams", json=self.neuer_ws(**kw), headers=self.h).status_code, 422, str(kw))
        ok = self.neuer_ws(fortschrittsmodus="manuell", fortschrittManuell=40)
        self.assertEqual(self.c.post("/api/workstreams", json=ok, headers=self.h).status_code, 201)
        base = {"workstreamId": "WS-001", "titel": "T", "jiraKey": "", "jiraUrl": "", "status": "offen", "verantwortlich": "", "faellig": "", "quelle": "manuell"}
        for kw in [{"titel": " "}, {"workstreamId": "WS-999"}, {"status": "x"}, {"faellig": "morgen"}, {"jiraKey": "abc"},
                   {"jiraUrl": "javascript:alert(1)"}, {"jiraUrl": "http://unsicher.example.invalid"}]:
            self.assertEqual(self.c.post("/api/aufgaben", json={**base, **kw}, headers=self.h).status_code, 422, str(kw))

    def test_meilenstein_workstream_muss_zur_initiative_gehoeren(self):
        # WS-004 gehört zu INI-002
        r = self.c.post("/api/meilensteine", json=self.neuer_ms(workstreamId="WS-004"), headers=self.h)
        self.assertEqual(r.status_code, 422)
        self.assertEqual(self.c.post("/api/meilensteine", json=self.neuer_ms(workstreamId="WS-001"), headers=self.h).status_code, 201)

    def test_initiativen_nicht_loeschbar(self):
        self.assertEqual(self.c.delete("/api/initiativen/INI-001", headers=self.h).status_code, 404)

    def test_oberflaeche_und_header(self):
        r = self.c.get("/")
        self.assertEqual(r.status_code, 200)
        self.assertIn("PMO-Dashboard", r.text)
        self.assertIn("default-src 'self'", r.headers["content-security-policy"])
        self.assertEqual(self.c.get("/assets/tokens.css").status_code, 200)


if __name__ == "__main__":
    unittest.main()
