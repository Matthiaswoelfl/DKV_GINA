"""Baut den Klick-Prototyp (Build-Plan v3): eine HTML-Datei mit eingebettetem CSS, JS, Schriften, Logo und Beispieldaten.

Aufruf: python scripts/build_demo.py [--data PFAD] [--out PFAD]
Ergebnis: qbr-tool-prototyp.html im Projektordner (läuft per Doppelklick offline, speichert im Browser, Export/Import als JSON).
Die Datei trägt eine strenge Content-Security-Policy als <meta>: keine Netzwerkzugriffe, nur eingebettete Skripte, Schriften und Bilder.
Nur Standardbibliothek, kein Node nötig.
"""
import argparse
import base64
import json
import re
import sys
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
WEB = ROOT / "app" / "qbr"


def b64(path: Path) -> str:
    return base64.b64encode(path.read_bytes()).decode("ascii")


def svg_uri(path: Path) -> str:
    return "data:image/svg+xml;base64," + b64(path)


CSP = ("default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data:; font-src data:; "
       "base-uri 'none'; form-action 'none'")


def build(data_path, out_path: Path, stichtag=None) -> Path:
    html = (WEB / "index.html").read_text(encoding="utf-8")
    stamm0 = json.loads((ROOT / "config" / "stammwerte-qbr.json").read_text(encoding="utf-8"))
    html = html.replace("<title>PMO-Dashboard</title>", "<title>" + stamm0["titel"] + "</title>")
    html = html.replace('<meta charset="utf-8">', '<meta charset="utf-8">\n<meta http-equiv="Content-Security-Policy" content="' + CSP + '">', 1)

    # CSS: Schriften als data-URI einbetten
    tokens = (WEB / "assets" / "tokens.css").read_text(encoding="utf-8")
    tokens = re.sub(r'url\("fonts/([^"]+)"\)', lambda m: 'url("data:font/woff2;base64,' + b64(WEB / "assets" / "fonts" / m.group(1)) + '")', tokens)
    app_css = (WEB / "assets" / "app.css").read_text(encoding="utf-8")
    html = html.replace('<link rel="stylesheet" href="assets/tokens.css">', "<style>\n" + tokens + "\n</style>")
    html = html.replace('<link rel="stylesheet" href="assets/app.css">', "<style>\n" + app_css + "\n</style>")
    html = html.replace('href="assets/favicon.svg"', 'href="' + svg_uri(WEB / "assets" / "favicon.svg") + '"')
    html = html.replace('src="assets/allianz-logo-white.svg"', 'src="' + svg_uri(WEB / "assets" / "allianz-logo-white.svg") + '"')

    # Daten einbetten
    if data_path is None:   # Standard: Dummy-Daten relativ zum Stichtag frisch erzeugen
        sys.path.insert(0, str(ROOT / "scripts"))
        import make_qbr_sample
        data = make_qbr_sample.build()
    else:
        data = json.loads(data_path.read_text(encoding="utf-8"))
    data.pop("_hinweis", None)
    stamm = json.loads((ROOT / "config" / "stammwerte-qbr.json").read_text(encoding="utf-8"))
    stamm.pop("_hinweis", None)
    embed = json.dumps({"data": data, "stammwerte": stamm}, ensure_ascii=False).replace("</", "<\\/")
    html = html.replace("<!--DEMO-EMBED-->", "<script>window.PMO_EMBED=" + embed + ";</script>")

    # Skripte einbetten
    def inline_scripts(m):
        out = []
        for src in re.findall(r'<script src="([^"]+)"></script>', m.group(0)):
            code = (WEB / src).read_text(encoding="utf-8")
            if "</script" in code:
                raise SystemExit("Skript enthält </script: " + src)
            out.append("<script>\n" + code + "\n</script>")
        return "\n".join(out)

    html = re.sub(r"<!--SCRIPTS-->.*?<!--/SCRIPTS-->", inline_scripts, html, flags=re.S)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(html, encoding="utf-8")
    return out_path


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--data", default=None, help="JSON-Datei einbetten; ohne Angabe werden Dummy-Daten frisch erzeugt")
    ap.add_argument("--stichtag", default=date.today().isoformat(), help="Bezugsdatum der Dummy-Daten JJJJ-MM-TT (Standard: heute)")
    ap.add_argument("--out", default=str(ROOT / "qbr-tool-prototyp.html"))
    a = ap.parse_args()
    p = build(Path(a.data) if a.data else None, Path(a.out), date.fromisoformat(a.stichtag))
    print("Gebaut:", p, f"({p.stat().st_size // 1024} KB)")
