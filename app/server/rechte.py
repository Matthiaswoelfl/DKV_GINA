"""Rechte: Rollen PMO, Pflegende, Lesende. Durchgesetzt wird hier im Server, die Oberfläche blendet nur aus.

Siehe docs/02_Rechtekonzept.md. Die Liste der Personen steht im Datenbestand (Art `personen`),
die ersten PMO-Personen kommen aus der Umgebungsvariable PMO_ADMINS.
"""

ROLLEN = ("pmo", "pflegend", "lesend")
BUDGET_ARTEN = ("budgets", "budgetwerte")


def admins_aus_umgebung(wert: str | None) -> set:
    return {x.strip().lower() for x in (wert or "").split(",") if x.strip()}


def ermitteln(d: dict, kennung: str, admins: set) -> dict:
    """Wer ist das und was darf die Person? Unbekannte Personen: Lesend ohne Budget."""
    k = (kennung or "").strip().lower()
    p = next((x for x in d.get("personen", []) if str(x.get("kennung", "")).strip().lower() == k), None) if k else None
    if k and k in admins:
        return {"kennung": kennung, "rolle": "pmo", "budgetSicht": True, "initiativen": []}
    if not p:
        return {"kennung": kennung, "rolle": "lesend", "budgetSicht": False, "initiativen": []}
    rolle = p["rolle"] if p.get("rolle") in ROLLEN else "lesend"
    return {"kennung": kennung, "rolle": rolle, "budgetSicht": rolle == "pmo" or bool(p.get("budgetSicht")),
            "initiativen": list(p.get("initiativen") or []) if rolle == "pflegend" else []}


def _initiative_von(d: dict, art: str, obj: dict) -> str | None:
    if art == "initiativen":
        return obj.get("id")
    if art == "aufgaben":
        w = next((x for x in d.get("workstreams", []) if x["id"] == obj.get("workstreamId")), None)
        return w["initiativeId"] if w else None
    return obj.get("initiativeId")


def pruefen_schreiben(ich: dict, art: str, neu: dict | None, alt: dict | None, d: dict) -> str | None:
    """None = erlaubt, sonst Text für die 403-Antwort. `alt` ist der bestehende Datensatz (Ändern, Löschen)."""
    if ich["rolle"] == "pmo":
        return None
    if ich["rolle"] == "lesend":
        return "Ihre Rolle ist „Lesend“. Änderungen sind nicht erlaubt."
    # Pflegende
    if art in ("personen", "kpis"):
        return "Das darf nur das PMO."
    if art == "initiativen" and alt is None:
        return "Neue Initiativen darf nur das PMO anlegen."
    if art in BUDGET_ARTEN and not ich["budgetSicht"]:
        return "Für das Budget fehlt Ihnen die Berechtigung."
    ziele = set()
    for rec in (alt, neu):
        if rec is not None:
            ini = _initiative_von(d, art, rec)
            if ini is not None:
                ziele.add(ini)
    if not ziele or any(z not in ich["initiativen"] for z in ziele):
        return "Diese Initiative ist Ihnen nicht zur Pflege zugewiesen."
    if art == "meilensteine" and bool((neu or {}).get("managementRelevant")) != bool((alt or {}).get("managementRelevant", False)):
        return "Die Management-Markierung setzt nur das PMO."
    return None


def filtern_daten(d: dict, ich: dict) -> dict:
    if not ich["budgetSicht"]:
        d["budgets"], d["budgetwerte"] = [], []
    if ich["rolle"] != "pmo":
        d["personen"] = []
    d["ich"] = ich
    return d


def filtern_protokoll(eintraege: list, ich: dict) -> list:
    aus = []
    if not ich["budgetSicht"]:
        aus += ["Budget ", "Budgetwert "]
    if ich["rolle"] != "pmo":
        aus += ["Person "]
    return [e for e in eintraege if not any(str(e.get("objekt", "")).startswith(p) for p in aus)]
