"""Validierung von Initiative und Meilenstein. Spiegelt app/web/logic/model.js (gleiche Regeln, gleiche Texte)."""
import re
from datetime import date

_MONAT = re.compile(r"^(\d{4})-(0[1-9]|1[0-2])$")
_KW = re.compile(r"^(\d{4})-W(0[1-9]|[1-4]\d|5[0-3])$")
_TAG = re.compile(r"^(\d{4})-(\d{2})-(\d{2})$")


def termin_gueltig(t) -> bool:
    if not isinstance(t, str):
        return False
    if _MONAT.match(t) or _KW.match(t):
        return True
    m = _TAG.match(t)
    if m:
        try:
            date(int(m[1]), int(m[2]), int(m[3]))
            return True
        except ValueError:
            return False
    return False


def pruefe_meilenstein(m: dict, cfg: dict, initiativen_ids: set, workstreams: list | None = None) -> dict:
    e = {}
    titel = str(m.get("titel") or "").strip()
    if not titel:
        e["titel"] = "Bitte einen Titel angeben."
    elif len(titel) > 200:
        e["titel"] = "Der Titel ist zu lang (höchstens 200 Zeichen)."
    if not m.get("termin"):
        e["termin"] = "Bitte einen Termin angeben."
    elif not termin_gueltig(m.get("termin")):
        e["termin"] = "Der Termin ist ungültig."
    if m.get("phase") not in {p["nr"] for p in cfg["phasen"]}:
        e["phase"] = "Bitte eine Phase wählen."
    if m.get("status") not in {s["id"] for s in cfg["meilensteinStatus"]}:
        e["status"] = "Bitte einen Status wählen."
    if m.get("initiativeId") not in initiativen_ids:
        e["initiativeId"] = "Die Initiative existiert nicht."
    if not isinstance(m.get("managementRelevant"), bool):
        e["managementRelevant"] = "Ja oder Nein erwartet."
    ws_id = m.get("workstreamId")
    if ws_id:
        w = next((x for x in (workstreams or []) if x["id"] == ws_id), None)
        if not w or w["initiativeId"] != m.get("initiativeId"):
            e["workstreamId"] = "Der Workstream gehört nicht zu dieser Initiative."
    return e


def pruefe_initiative(i: dict, cfg: dict) -> dict:
    e = {}
    if not str(i.get("titel") or "").strip():
        e["titel"] = "Bitte einen Titel angeben."
    if i.get("handlungsfeld") not in cfg["handlungsfelder"]:
        e["handlungsfeld"] = "Bitte ein Handlungsfeld wählen."
    if i.get("status") not in {s["id"] for s in cfg["status"]}:
        e["status"] = "Bitte einen Status wählen."
    elif i["status"] != "im-plan" and not str(i.get("statusBegruendung") or "").strip():
        e["statusBegruendung"] = "Bei „Beobachten“ und „Kritisch“ bitte eine Begründung angeben."
    if i.get("phase") not in {p["nr"] for p in cfg["phasen"]}:
        e["phase"] = "Bitte eine Phase wählen."
    if i.get("fertigstellung") and not termin_gueltig(i["fertigstellung"]):
        e["fertigstellung"] = "Der Termin ist ungültig."
    if not isinstance(i.get("bereiche", []), list):
        e["bereiche"] = "Liste erwartet."
    return e


def _tag(t) -> bool:
    return isinstance(t, str) and bool(_TAG.match(t)) and termin_gueltig(t)


_JIRA_KEY = re.compile(r"^[A-Z][A-Z0-9]+-\d+$")
_HTTPS = re.compile(r"^https://\S{1,300}$")


def pruefe_workstream(w: dict, cfg: dict, initiativen_ids: set) -> dict:
    e = {}
    if not str(w.get("titel") or "").strip():
        e["titel"] = "Bitte einen Titel angeben."
    if not _tag(w.get("start")):
        e["start"] = "Bitte einen gültigen Starttermin angeben."
    if not _tag(w.get("ende")):
        e["ende"] = "Bitte einen gültigen Endtermin angeben."
    elif "start" not in e and w["ende"] < w["start"]:
        e["ende"] = "Das Ende liegt vor dem Start."
    if w.get("status") not in {s["id"] for s in cfg["status"]}:
        e["status"] = "Bitte einen Status wählen."
    if w.get("fortschrittsmodus") not in {m["id"] for m in cfg["fortschrittsmodi"]}:
        e["fortschrittsmodus"] = "Bitte eine Methode wählen."
    elif w["fortschrittsmodus"] == "manuell":
        v = w.get("fortschrittManuell")
        if isinstance(v, bool) or not isinstance(v, (int, float)) or v < 0 or v > 100 or int(v) != v:
            e["fortschrittManuell"] = "Bitte eine ganze Zahl von 0 bis 100 angeben."
    if w.get("initiativeId") not in initiativen_ids:
        e["initiativeId"] = "Die Initiative existiert nicht."
    return e


def pruefe_aufgabe(a: dict, cfg: dict, workstream_ids: set) -> dict:
    e = {}
    if not str(a.get("titel") or "").strip():
        e["titel"] = "Bitte einen Titel angeben."
    if a.get("workstreamId") not in workstream_ids:
        e["workstreamId"] = "Der Workstream existiert nicht."
    if a.get("status") not in {s["id"] for s in cfg["aufgabenStatus"]}:
        e["status"] = "Bitte einen Status wählen."
    if a.get("faellig") and not _tag(a["faellig"]):
        e["faellig"] = "Das Datum ist ungültig."
    if a.get("jiraKey") and not _JIRA_KEY.match(str(a["jiraKey"])):
        e["jiraKey"] = "Jira-Schlüssel wie ABC-123 angeben."
    if a.get("jiraUrl") and not _HTTPS.match(str(a["jiraUrl"])):
        e["jiraUrl"] = "Bitte eine Adresse mit https:// angeben."
    return e


def _ganz(v, lo, hi) -> bool:
    return isinstance(v, int) and not isinstance(v, bool) and lo <= v <= hi


def pruefe_risiko(r: dict, cfg: dict, initiativen_ids: set) -> dict:
    e = {}
    titel = str(r.get("titel") or "").strip()
    if not titel:
        e["titel"] = "Bitte einen Titel angeben."
    elif len(titel) > 200:
        e["titel"] = "Der Titel ist zu lang (höchstens 200 Zeichen)."
    if r.get("initiativeId") not in initiativen_ids:
        e["initiativeId"] = "Die Initiative existiert nicht."
    if r.get("kategorie") not in cfg["risikoKategorien"]:
        e["kategorie"] = "Bitte eine Kategorie wählen."
    if not _ganz(r.get("wahrscheinlichkeit"), 1, 5):
        e["wahrscheinlichkeit"] = "Bitte eine Stufe von 1 bis 5 wählen."
    if not _ganz(r.get("auswirkung"), 1, 5):
        e["auswirkung"] = "Bitte eine Stufe von 1 bis 5 wählen."
    if r.get("status") not in {s["id"] for s in cfg["risikoStatus"]}:
        e["status"] = "Bitte einen Status wählen."
    if r.get("frist") and not _tag(r["frist"]):
        e["frist"] = "Das Datum ist ungültig."
    return e


def _betrag(v, erlaubt_leer: bool) -> bool:
    if v is None or v == "":
        return erlaubt_leer
    return isinstance(v, (int, float)) and not isinstance(v, bool) and 0 <= v <= 1_000_000_000


def pruefe_budget(b: dict, cfg: dict, initiativen_ids: set, andere: list) -> dict:
    e = {}
    if b.get("initiativeId") not in initiativen_ids:
        e["initiativeId"] = "Die Initiative existiert nicht."
    elif any(x["initiativeId"] == b["initiativeId"] for x in andere):
        e["initiativeId"] = "Für diese Initiative gibt es schon ein Budget."
    if not _betrag(b.get("freigegeben"), False) or not b.get("freigegeben"):
        e["freigegeben"] = "Bitte einen Betrag über 0 angeben."
    if not _betrag(b.get("prognoseManuell"), True):
        e["prognoseManuell"] = "Bitte einen Betrag von 0 oder mehr angeben."
    return e


def pruefe_budgetwert(w: dict, initiativen_ids: set, andere: list) -> dict:
    e = {}
    if w.get("initiativeId") not in initiativen_ids:
        e["initiativeId"] = "Die Initiative existiert nicht."
    if not isinstance(w.get("monat"), str) or not _MONAT.match(w["monat"]):
        e["monat"] = "Bitte einen Monat wie 2027-02 angeben."
    elif any(x["initiativeId"] == w.get("initiativeId") and x["monat"] == w["monat"] for x in andere):
        e["monat"] = "Für diesen Monat gibt es schon einen Eintrag."
    if not _betrag(w.get("plan"), True):
        e["plan"] = "Bitte einen Betrag von 0 oder mehr angeben."
    if not _betrag(w.get("ist"), True):
        e["ist"] = "Bitte einen Betrag von 0 oder mehr angeben."
    return e


def _zahl(v) -> bool:
    return isinstance(v, (int, float)) and not isinstance(v, bool) and abs(v) <= 1e12


def pruefe_kpi(k: dict, andere: list) -> dict:
    e = {}
    titel = str(k.get("titel") or "").strip()
    if not titel:
        e["titel"] = "Bitte einen Namen angeben."
    elif len(titel) > 100:
        e["titel"] = "Der Name ist zu lang (höchstens 100 Zeichen)."
    elif any(str(x.get("titel", "")).strip().lower() == titel.lower() for x in andere):
        e["titel"] = "Diese KPI gibt es schon im Katalog."
    if len(str(k.get("einheit") or "")) > 20:
        e["einheit"] = "Die Einheit ist zu lang (höchstens 20 Zeichen)."
    if k.get("richtung") not in ("hoeher", "niedriger"):
        e["richtung"] = "Bitte wählen, ob ein höherer oder niedrigerer Wert besser ist."
    return e


def pruefe_kpizuordnung(z: dict, initiativen_ids: set, kpi_ids: set, andere: list) -> dict:
    e = {}
    if z.get("initiativeId") not in initiativen_ids:
        e["initiativeId"] = "Die Initiative existiert nicht."
    if z.get("kpiId") not in kpi_ids:
        e["kpiId"] = "Die KPI existiert nicht."
    elif any(x["initiativeId"] == z.get("initiativeId") and x["kpiId"] == z["kpiId"] for x in andere):
        e["kpiId"] = "Diese KPI ist der Initiative schon zugeordnet."
    if not _zahl(z.get("ausgangswert")):
        e["ausgangswert"] = "Bitte eine Zahl angeben."
    if not _zahl(z.get("zielwert")):
        e["zielwert"] = "Bitte eine Zahl angeben."
    elif _zahl(z.get("ausgangswert")) and z["zielwert"] == z["ausgangswert"]:
        e["zielwert"] = "Das Ziel muss sich vom Ausgangswert unterscheiden."
    if z.get("zieltermin") and not termin_gueltig(z["zieltermin"]):
        e["zieltermin"] = "Bitte einen Termin wie 2027-06 oder 2027-06-30 angeben."
    return e


def pruefe_kpiwert(w: dict, zuordnungen: list, andere: list) -> dict:
    e = {}
    if not any(z["initiativeId"] == w.get("initiativeId") and z["kpiId"] == w.get("kpiId") for z in zuordnungen):
        e["kpiId"] = "Die KPI ist dieser Initiative nicht zugeordnet."
    if not isinstance(w.get("monat"), str) or not _MONAT.match(w["monat"]):
        e["monat"] = "Bitte einen Monat wie 2026-11 angeben."
    elif any(x["initiativeId"] == w.get("initiativeId") and x["kpiId"] == w.get("kpiId") and x["monat"] == w["monat"] for x in andere):
        e["monat"] = "Für diesen Monat gibt es schon einen Messwert."
    if not _zahl(w.get("wert")):
        e["wert"] = "Bitte eine Zahl angeben."
    return e


def _tag_ok(t) -> bool:
    m = _TAG.match(t) if isinstance(t, str) else None
    if not m:
        return False
    try:
        date(int(m[1]), int(m[2]), int(m[3]))
        return True
    except ValueError:
        return False


def pruefe_statusbericht(b: dict, cfg: dict, initiativen_ids: set) -> dict:
    e = {}
    if b.get("initiativeId") not in initiativen_ids:
        e["initiativeId"] = "Die Initiative existiert nicht."
    if not _tag_ok(b.get("datum")):
        e["datum"] = "Bitte ein Datum angeben."
    ids = {s["id"] for s in cfg["status"]}
    for k in ("ampelZeit", "ampelBudget", "ampelRisiko", "ampelUmfang"):
        if b.get(k) not in ids:
            e[k] = "Bitte eine Ampel wählen."
    z = str(b.get("zusammenfassung") or "").strip()
    if not z:
        e["zusammenfassung"] = "Bitte eine Zusammenfassung schreiben."
    elif len(z) > 3000:
        e["zusammenfassung"] = "Der Text ist zu lang (höchstens 3000 Zeichen)."
    if len(str(b.get("naechsteSchritte") or "")) > 3000:
        e["naechsteSchritte"] = "Der Text ist zu lang (höchstens 3000 Zeichen)."
    if len(str(b.get("verfasser") or "")) > 100:
        e["verfasser"] = "Der Name ist zu lang."
    return e


def pruefe_entscheidung(x: dict, initiativen_ids: set) -> dict:
    e = {}
    if x.get("initiativeId") not in initiativen_ids:
        e["initiativeId"] = "Die Initiative existiert nicht."
    t = str(x.get("titel") or "").strip()
    if not t:
        e["titel"] = "Bitte einen Titel angeben."
    elif len(t) > 200:
        e["titel"] = "Der Titel ist zu lang (höchstens 200 Zeichen)."
    if x.get("status") not in ("offen", "entschieden"):
        e["status"] = "Bitte einen Status wählen."
    if x.get("bis") and not _tag_ok(x["bis"]):
        e["bis"] = "Bitte ein Datum angeben."
    if x.get("status") == "entschieden" and not str(x.get("ergebnis") or "").strip():
        e["ergebnis"] = "Bitte das Ergebnis festhalten."
    return e


def pruefe_abhaengigkeit(a: dict, initiativen_ids: set, andere: list) -> dict:
    e = {}
    if a.get("initiativeId") not in initiativen_ids:
        e["initiativeId"] = "Die Initiative existiert nicht."
    if a.get("aufInitiativeId") not in initiativen_ids:
        e["aufInitiativeId"] = "Die Initiative existiert nicht."
    elif a.get("aufInitiativeId") == a.get("initiativeId"):
        e["aufInitiativeId"] = "Eine Initiative kann nicht von sich selbst abhängen."
    elif any(x["initiativeId"] == a.get("initiativeId") and x["aufInitiativeId"] == a["aufInitiativeId"] for x in andere):
        e["aufInitiativeId"] = "Diese Abhängigkeit gibt es schon."
    t = str(a.get("titel") or "").strip()
    if not t:
        e["titel"] = "Bitte kurz benennen, worauf gewartet wird."
    elif len(t) > 200:
        e["titel"] = "Der Text ist zu lang (höchstens 200 Zeichen)."
    if not isinstance(a.get("kritisch"), bool):
        e["kritisch"] = "Ja oder Nein erwartet."
    return e


def pruefe_person(x: dict, initiativen_ids: set, andere: list) -> dict:
    e = {}
    name = str(x.get("titel") or "").strip()
    if not name:
        e["titel"] = "Bitte einen Namen angeben."
    elif len(name) > 100:
        e["titel"] = "Der Name ist zu lang (höchstens 100 Zeichen)."
    k = str(x.get("kennung") or "").strip()
    if not k:
        e["kennung"] = "Bitte die Kennung angeben (so wie sie in Posit Connect heißt)."
    elif len(k) > 80:
        e["kennung"] = "Die Kennung ist zu lang (höchstens 80 Zeichen)."
    elif any(str(o.get("kennung", "")).strip().lower() == k.lower() for o in andere):
        e["kennung"] = "Diese Kennung gibt es schon."
    if x.get("rolle") not in ("pmo", "pflegend", "lesend"):
        e["rolle"] = "Bitte eine Rolle wählen."
    if not isinstance(x.get("budgetSicht"), bool):
        e["budgetSicht"] = "Ja oder Nein erwartet."
    ini = x.get("initiativen")
    if not isinstance(ini, list) or any(i not in initiativen_ids for i in ini):
        e["initiativen"] = "Bitte nur vorhandene Initiativen zuordnen."
    return e

