"""Speicherung in einer JSON-Datei (Start-Variante, siehe D-01a). Austauschbar gegen SQLite, solange die Methoden gleich bleiben.

Schreibzugriffe sind über eine Sperre serialisiert und werden atomar geschrieben (Temp-Datei, dann Ersetzen).
Gleichzeitige Änderungen am selben Datensatz werden über `version` erkannt (ConflictError).
"""
import copy
import json
import os
import threading
from datetime import datetime, timezone
from pathlib import Path

from ..validation import pruefe_person, pruefe_statusbericht, pruefe_entscheidung, pruefe_abhaengigkeit, pruefe_kpi, pruefe_kpiwert, pruefe_kpizuordnung, pruefe_budget, pruefe_budgetwert, pruefe_risiko, pruefe_aufgabe, pruefe_initiative, pruefe_meilenstein, pruefe_workstream

FIELDS = {
    "initiativen": ["titel", "beschreibung", "ziel", "handlungsfeld", "status", "statusBegruendung", "phase",
                    "aktuellerStand", "spoke", "projektmanager", "bereiche", "abhaengigkeiten", "fertigstellung", "aktiv"],
    "meilensteine": ["initiativeId", "workstreamId", "titel", "beschreibung", "termin", "phase", "status", "managementRelevant"],
    "workstreams": ["initiativeId", "titel", "verantwortlich", "start", "ende", "status", "fortschrittsmodus", "fortschrittManuell"],
    "aufgaben": ["workstreamId", "titel", "jiraKey", "jiraUrl", "status", "verantwortlich", "faellig", "quelle"],
    "budgets": ["initiativeId", "titel", "freigegeben", "prognoseManuell"],
    "budgetwerte": ["initiativeId", "titel", "monat", "plan", "ist"],
    "personen": ["titel", "kennung", "rolle", "budgetSicht", "initiativen"],
    "kpis": ["titel", "einheit", "richtung", "quelle", "beschreibung"],
    "kpizuordnungen": ["initiativeId", "kpiId", "titel", "ausgangswert", "zielwert", "zieltermin"],
    "kpiwerte": ["initiativeId", "kpiId", "titel", "monat", "wert"],
    "statusberichte": ["initiativeId", "titel", "datum", "ampelZeit", "ampelBudget", "ampelRisiko", "ampelUmfang", "zusammenfassung", "naechsteSchritte", "verfasser"],
    "entscheidungen": ["initiativeId", "titel", "benoetigtVon", "bis", "status", "ergebnis"],
    "abhaengigkeiten": ["initiativeId", "aufInitiativeId", "titel", "beschreibung", "kritisch"],
    "risiken": ["initiativeId", "titel", "beschreibung", "kategorie", "wahrscheinlichkeit", "auswirkung", "massnahme", "verantwortlich", "frist", "status"],
}
PREFIX = {"initiativen": "INI", "meilensteine": "MS", "workstreams": "WS", "aufgaben": "AUF", "risiken": "RIS", "budgets": "BUD", "budgetwerte": "BW", "kpis": "KPI", "kpizuordnungen": "KZ", "kpiwerte": "KW", "personen": "PER", "statusberichte": "SB", "entscheidungen": "ENT", "abhaengigkeiten": "ABH"}
LABEL = {"initiativen": "Initiative", "meilensteine": "Meilenstein", "workstreams": "Workstream", "aufgaben": "Aufgabe", "risiken": "Risiko", "budgets": "Budget", "budgetwerte": "Budgetwert", "kpis": "KPI", "kpizuordnungen": "KPI-Zuordnung", "kpiwerte": "KPI-Messwert", "personen": "Person", "statusberichte": "Statusbericht", "entscheidungen": "Entscheidung", "abhaengigkeiten": "Abhängigkeit"}
ARTEN = tuple(FIELDS)
LOESCHBAR = ("meilensteine", "workstreams", "aufgaben", "risiken", "budgets", "budgetwerte", "kpizuordnungen", "kpiwerte", "statusberichte", "entscheidungen", "abhaengigkeiten", "personen")


class ConflictError(Exception):
    pass


class NotFoundError(Exception):
    pass


class ValidationError(Exception):
    def __init__(self, fehler: dict):
        super().__init__("; ".join(f"{k}: {v}" for k, v in fehler.items()))
        self.fehler = fehler


def _now() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def _show(v) -> str:
    if isinstance(v, list):
        return ", ".join(str(x) for x in v)
    return "" if v is None else str(v)


class JsonFileStorage:
    def __init__(self, path: Path, stammwerte: dict, seed: Path | None = None):
        self.path = Path(path)
        self.cfg = stammwerte
        self._lock = threading.RLock()
        if not self.path.exists():
            self.path.parent.mkdir(parents=True, exist_ok=True)
            daten = {a: [] for a in ARTEN} | {"protokoll": []}
            if seed and Path(seed).exists():
                daten = json.loads(Path(seed).read_text(encoding="utf-8"))
                daten.pop("_hinweis", None)
            self._write(daten)

    # ---- Dateizugriff
    def _read(self) -> dict:
        d = json.loads(self.path.read_text(encoding="utf-8"))
        for a in ARTEN:
            d.setdefault(a, [])
        d.setdefault("protokoll", [])
        return d

    def _write(self, d: dict) -> None:
        tmp = self.path.with_suffix(".tmp")
        tmp.write_text(json.dumps(d, ensure_ascii=False, indent=1), encoding="utf-8")
        os.replace(tmp, self.path)

    # ---- Lesen
    def daten(self) -> dict:
        with self._lock:
            d = self._read()
            d.pop("protokoll", None)
            return d

    def protokoll(self, limit: int = 200) -> list:
        with self._lock:
            return list(reversed(self._read()["protokoll"]))[:limit]

    # ---- Schreiben
    def speichern(self, art: str, obj: dict, benutzer: str, obj_id: str | None = None) -> dict:
        with self._lock:
            d = self._read()
            liste = d[art]
            vorhanden = next((x for x in liste if x["id"] == obj_id), None) if obj_id else None
            if obj_id and not vorhanden:
                raise NotFoundError(obj_id)
            fehler = self._pruefen(art, obj, d, obj_id)
            if fehler:
                raise ValidationError(fehler)
            ts, eintraege = _now(), []
            if vorhanden:
                if obj.get("version") != vorhanden["version"]:
                    raise ConflictError(f"Dieser Eintrag wurde zwischenzeitlich von {vorhanden.get('geaendertVon') or 'jemand anderem'} geändert. Bitte neu laden.")
                rec = copy.deepcopy(vorhanden)
                for f in FIELDS[art]:
                    if _show(vorhanden.get(f)) != _show(obj.get(f)):
                        eintraege.append({"zeit": ts, "person": benutzer, "objekt": f"{LABEL[art]} {rec['id']}", "feld": f,
                                          "alt": _show(vorhanden.get(f)), "neu": _show(obj.get(f))})
                    rec[f] = obj.get(f)
                rec["version"] = vorhanden["version"] + 1
            else:
                rec = {f: obj.get(f) for f in FIELDS[art]}
                rec["id"] = self._neue_id(liste, PREFIX[art])
                rec["version"] = 1
                if art == "meilensteine":
                    rec["terminBasis"] = rec.get("termin")
                eintraege.append({"zeit": ts, "person": benutzer, "objekt": f"{LABEL[art]} {rec['id']}", "feld": "(neu angelegt)", "alt": "", "neu": rec["titel"]})
            rec["geaendertAm"], rec["geaendertVon"] = ts, benutzer
            if vorhanden:
                liste[liste.index(vorhanden)] = rec
            else:
                liste.append(rec)
            d["protokoll"].extend(eintraege)
            self._write(d)
            return rec

    def loeschen(self, art: str, obj_id: str, benutzer: str) -> None:
        if art not in LOESCHBAR:
            raise NotFoundError(art)
        with self._lock:
            d = self._read()
            rec = next((x for x in d[art] if x["id"] == obj_id), None)
            if not rec:
                raise NotFoundError(obj_id)
            ts = _now()
            d[art].remove(rec)
            d["protokoll"].append({"zeit": ts, "person": benutzer, "objekt": f"{LABEL[art]} {obj_id}", "feld": "(gelöscht)", "alt": rec["titel"], "neu": ""})
            if art == "kpizuordnungen":  # Messwerte dieser Zuordnung mitlöschen
                for w in [x for x in d["kpiwerte"] if x["initiativeId"] == rec["initiativeId"] and x["kpiId"] == rec["kpiId"]]:
                    d["kpiwerte"].remove(w)
                    d["protokoll"].append({"zeit": ts, "person": benutzer, "objekt": f"KPI-Messwert {w['id']}", "feld": "(gelöscht)", "alt": w["titel"], "neu": f"mit KPI-Zuordnung {obj_id}"})
            if art == "workstreams":  # Aufgaben mitlöschen, Meilensteine bleiben ohne Zuordnung
                for a in [x for x in d["aufgaben"] if x["workstreamId"] == obj_id]:
                    d["aufgaben"].remove(a)
                    d["protokoll"].append({"zeit": ts, "person": benutzer, "objekt": f"Aufgabe {a['id']}", "feld": "(gelöscht)", "alt": a["titel"], "neu": f"mit Workstream {obj_id}"})
                for m in d["meilensteine"]:
                    if m.get("workstreamId") == obj_id:
                        m["workstreamId"] = ""
                        m["version"] += 1
            self._write(d)

    # ---- intern
    def _pruefen(self, art: str, obj: dict, d: dict, obj_id: str | None = None) -> dict:
        ini_ids = {i["id"] for i in d["initiativen"]}
        if art == "initiativen":
            return pruefe_initiative(obj, self.cfg)
        if art == "workstreams":
            return pruefe_workstream(obj, self.cfg, ini_ids)
        if art == "budgets":
            return pruefe_budget(obj, self.cfg, ini_ids, [x for x in d["budgets"] if x["id"] != obj_id])
        if art == "budgetwerte":
            return pruefe_budgetwert(obj, ini_ids, [x for x in d["budgetwerte"] if x["id"] != obj_id])
        if art == "personen":
            return pruefe_person(obj, ini_ids, [x for x in d["personen"] if x["id"] != obj_id])
        if art == "statusberichte":
            return pruefe_statusbericht(obj, self.cfg, ini_ids)
        if art == "entscheidungen":
            return pruefe_entscheidung(obj, ini_ids)
        if art == "abhaengigkeiten":
            return pruefe_abhaengigkeit(obj, ini_ids, [x for x in d["abhaengigkeiten"] if x["id"] != obj_id])
        if art == "kpis":
            return pruefe_kpi(obj, [x for x in d["kpis"] if x["id"] != obj_id])
        if art == "kpizuordnungen":
            return pruefe_kpizuordnung(obj, ini_ids, {k["id"] for k in d["kpis"]}, [x for x in d["kpizuordnungen"] if x["id"] != obj_id])
        if art == "kpiwerte":
            return pruefe_kpiwert(obj, d["kpizuordnungen"], [x for x in d["kpiwerte"] if x["id"] != obj_id])
        if art == "risiken":
            return pruefe_risiko(obj, self.cfg, ini_ids)
        if art == "aufgaben":
            return pruefe_aufgabe(obj, self.cfg, {w["id"] for w in d["workstreams"]})
        return pruefe_meilenstein(obj, self.cfg, ini_ids, d["workstreams"])

    @staticmethod
    def _neue_id(liste: list, prefix: str) -> str:
        hoechste = max((int(x["id"].split("-")[1]) for x in liste), default=0)
        return f"{prefix}-{hoechste + 1:03d}"
