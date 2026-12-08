"""PMO-Dashboard: Dienst für Posit Connect (FastAPI). Liefert die Oberfläche aus app/web und speichert zentral.

Lokal starten:  python -m uvicorn app.server.main:app --port 8000   (im Projektordner)
Posit Connect:  siehe deploy/posit-connect/README.md

Umgebungsvariablen:
  PMO_DATA_DIR      Ablage der Daten (Standard: data/local). Auf Posit Connect ein persistenter Pfad.
  PMO_SEED_SAMPLE   "1" = beim ersten Start mit den Beispieldaten befüllen (nur für Probedeployments).
  PMO_ADMINS        Kennungen der ersten PMO-Personen, kommagetrennt (siehe docs/02_Rechtekonzept.md).
  PMO_DEV           "1" = nur lokal: Testseite unter /tests und Ersatzheader X-PMO-User zulassen.
"""
import json
import os
from pathlib import Path
from urllib.parse import unquote

from fastapi import FastAPI, Header, HTTPException, Request
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles

from . import rechte
from .storage.jsonfile import ARTEN, ConflictError, JsonFileStorage, NotFoundError, ValidationError

ROOT = Path(__file__).resolve().parent.parent.parent
WEB = ROOT / "app" / "web"


def lade_stammwerte() -> dict:
    cfg = json.loads((ROOT / "config" / "stammwerte.json").read_text(encoding="utf-8"))
    cfg.pop("_hinweis", None)
    return cfg


def create_app(daten_datei: Path | None = None) -> FastAPI:
    cfg = lade_stammwerte()
    daten_dir = Path(os.environ.get("PMO_DATA_DIR", ROOT / "data" / "local"))
    seed = ROOT / "data" / "sample" / "beispieldaten.json" if os.environ.get("PMO_SEED_SAMPLE") == "1" else None
    speicher = JsonFileStorage(daten_datei or daten_dir / "pmo.json", cfg, seed)
    app = FastAPI(title="PMO-Dashboard", docs_url=None, redoc_url=None, openapi_url=None)
    admins = rechte.admins_aus_umgebung(os.environ.get("PMO_ADMINS"))

    def wer(d, cred, pmo_user):
        return rechte.ermitteln(d, benutzer(cred, pmo_user), admins)

    def sperre(ich, art, neu, alt, d):
        grund = rechte.pruefen_schreiben(ich, art, neu, alt, d)
        if grund:
            raise HTTPException(403, grund)

    def benutzer(connect_credentials: str | None, pmo_user: str | None) -> str:
        # Posit Connect liefert den angemeldeten Nutzer im Header RStudio-Connect-Credentials.
        if connect_credentials:
            try:
                u = json.loads(connect_credentials).get("user")
                if u:
                    return str(u)[:80]
            except ValueError:
                pass
        if pmo_user and os.environ.get("PMO_DEV") == "1":  # Ersatzheader nur lokal, sonst könnte sich jeder als PMO ausgeben
            return unquote(pmo_user).strip()[:80] or "unbekannt"
        return "unbekannt"

    @app.middleware("http")
    async def sicherheit(request: Request, call_next):
        resp = await call_next(request)
        if not request.url.path.startswith("/tests"):
            resp.headers["Content-Security-Policy"] = "default-src 'self'; img-src 'self' data:; frame-ancestors 'self'; base-uri 'none'; form-action 'none'"
        resp.headers["X-Content-Type-Options"] = "nosniff"
        resp.headers["Cache-Control"] = "no-store" if request.url.path.startswith("/api") else "no-cache"
        return resp

    @app.exception_handler(ConflictError)
    async def _konflikt(_, e):
        return JSONResponse({"detail": str(e)}, status_code=409)

    @app.exception_handler(ValidationError)
    async def _ungueltig(_, e):
        return JSONResponse({"detail": str(e), "fehler": e.fehler}, status_code=422)

    @app.exception_handler(NotFoundError)
    async def _fehlt(_, e):
        return JSONResponse({"detail": f"Nicht gefunden: {e}"}, status_code=404)

    @app.get("/api/health")
    def health():
        return {"status": "ok"}

    @app.get("/api/data")
    def daten(rstudio_connect_credentials: str | None = Header(None), x_pmo_user: str | None = Header(None)):
        d = speicher.daten()
        d["stammwerte"] = cfg
        if rstudio_connect_credentials:
            d["benutzer"] = benutzer(rstudio_connect_credentials, None)
        return rechte.filtern_daten(d, wer(d, rstudio_connect_credentials, x_pmo_user))

    @app.get("/api/protokoll")
    def protokoll(limit: int = 200, rstudio_connect_credentials: str | None = Header(None), x_pmo_user: str | None = Header(None)):
        ich = wer(speicher.daten(), rstudio_connect_credentials, x_pmo_user)
        return rechte.filtern_protokoll(speicher.protokoll(1000), ich)[:min(max(limit, 1), 1000)]

    def _body_pruefen(obj):
        if not isinstance(obj, dict):
            raise HTTPException(422, "Objekt erwartet.")
        return obj

    def _letzte_pmo(art, d, ohne_id, neu_rolle=None):
        if art != "personen" or admins:
            return
        rest = [p for p in d["personen"] if p["id"] != ohne_id and p.get("rolle") == "pmo"]
        if neu_rolle == "pmo":
            rest.append({})
        if not rest:
            raise HTTPException(422, "Es muss mindestens eine PMO-Person bleiben.")

    @app.post("/api/{art}", status_code=201)
    def anlegen(art: str, obj: dict, rstudio_connect_credentials: str | None = Header(None), x_pmo_user: str | None = Header(None)):
        _art_pruefen(art)
        d = speicher.daten()
        ich = wer(d, rstudio_connect_credentials, x_pmo_user)
        sperre(ich, art, _body_pruefen(obj), None, d)
        return speicher.speichern(art, obj, ich["kennung"] or "unbekannt")

    @app.put("/api/{art}/{obj_id}")
    def aendern(art: str, obj_id: str, obj: dict, rstudio_connect_credentials: str | None = Header(None), x_pmo_user: str | None = Header(None)):
        _art_pruefen(art)
        d = speicher.daten()
        ich = wer(d, rstudio_connect_credentials, x_pmo_user)
        alt = next((x for x in d[art] if x["id"] == obj_id), None)
        sperre(ich, art, _body_pruefen(obj), alt, d)
        _letzte_pmo(art, d, obj_id, obj.get("rolle"))
        return speicher.speichern(art, obj, ich["kennung"] or "unbekannt", obj_id)

    @app.delete("/api/{art}/{obj_id}", status_code=204)
    def loeschen(art: str, obj_id: str, rstudio_connect_credentials: str | None = Header(None), x_pmo_user: str | None = Header(None)):
        _art_pruefen(art)
        d = speicher.daten()
        ich = wer(d, rstudio_connect_credentials, x_pmo_user)
        alt = next((x for x in d[art] if x["id"] == obj_id), None)
        sperre(ich, art, None, alt, d)
        _letzte_pmo(art, d, obj_id)
        speicher.loeschen(art, obj_id, ich["kennung"] or "unbekannt")

    def _art_pruefen(art: str):
        if art not in ARTEN:
            raise HTTPException(404, "Unbekannte Art.")

    if os.environ.get("PMO_DEV") == "1":  # nur lokal: Abnahmetest-Seite unter /tests ausliefern
        app.mount("/tests", StaticFiles(directory=ROOT / "tests", html=True), name="tests")
    app.mount("/", StaticFiles(directory=WEB, html=True), name="web")
    return app


app = create_app()
