/* Modul B Tracking: Portfolio-Übersicht nach Alinas Skizze (10.2), Vorhabenliste je Rahmen-Initiative, Status-Karte mit Übersteuerung.
   Nur lesend, außer Status übersteuern und Rahmen-Initiative anlegen (Portfoliomanagement). Keine Spalte für Verantwortliche (E-4). */
(function () {
  "use strict";
  var PMO = window.PMO, h = PMO.h, svg = PMO.svg, F = PMO.field;

  /* Sparkline über die Stichtage (Confidence 0 bis 100). Ohne Wert eine Lücke. */
  PMO.sparkline = function (serie, label) {
    var W = 56, H = 18, pts = serie.length;
    var el = svg("svg", { viewBox: "0 0 " + W + " " + H, width: W, height: H, role: "img", "class": "spark", "aria-label": label || ("Verlauf: " + serie.map(function (v) { return v === null ? "kein Wert" : v + " %"; }).join(", ")) });
    var d = "";
    serie.forEach(function (v, i) {
      if (v === null) return;
      var x = pts > 1 ? 3 + i * (W - 6) / (pts - 1) : W / 2, y = 2 + (100 - v) / 100 * (H - 4);
      d += (d ? " L" : "M") + x.toFixed(1) + " " + y.toFixed(1);
      el.appendChild(svg("circle", { cx: x.toFixed(1), cy: y.toFixed(1), r: i === pts - 1 ? 2.4 : 1.4, "class": "spark-dot" + (i === pts - 1 ? " last" : "") }));
    });
    if (d) el.insertBefore(svg("path", { d: d, "class": "spark-line" }), el.firstChild);
    return el;
  };

  function statusHinweis(ini) {
    var s = PMO.vorhabenStatus(window.PMO.ctx.db, ini);
    return s.manuell ? h("span.small.muted", { title: "Übersteuert: " + (s.begruendung || "") }, " manuell") : null;
  }

  /* Rangfolge: A zuerst, dann B, C, D nach Durchschnitt; Unbewertete zuletzt */
  function rang(db, i) {
    var b = PMO.bewertungOf(db, i.id);
    if (!b) return [9, 0];
    return [{ A: 0, B: 1, C: 2, D: 3 }[b.kategorie], -(+b.durchschnitt || 0)];
  }
  function sortiere(db, list, modus) {
    var ORD = { kritisch: 0, beobachten: 1, "im-plan": 2 };
    return list.slice().sort(function (a, b) {
      if (modus === "status") { var d = ORD[a.status] - ORD[b.status]; if (d) return d; }
      var ra = rang(db, a), rb = rang(db, b);
      return (ra[0] - rb[0]) || (ra[1] - rb[1]) || (a.titel < b.titel ? -1 : 1);
    });
  }
  var sortModus = "rang";

  function kategorieZelle(db, i) {
    var b = PMO.bewertungOf(db, i.id);
    if (!b) return [h("td", "–"), h("td", "–")];
    if (!PMO.rangfolgeFrei(db)) return [h("td.small.muted", { colspan: 2 }, "nach Freigabe")];
    return [h("td", h("strong", b.kategorie)), h("td", b.kategorie === "A" || b.durchschnitt === null || b.durchschnitt === undefined ? "–" : String(b.durchschnitt).replace(".", ","))];
  }

  function kpiKachel(db, k) {
    var w = (db.kpiwerte || []).filter(function (x) { return x.kpiId === k.id && !x.initiativeId; }).sort(function (a, b) { return a.monat < b.monat ? -1 : 1; });
    var ist = w.length ? +w[w.length - 1].wert : null, vor = w.length > 1 ? +w[w.length - 2].wert : null;
    var besser = k.richtung === "niedriger" ? -1 : 1, trend = ist !== null && vor !== null ? Math.sign((ist - vor) * besser) : 0;
    var erreicht = ist !== null && k.zielwert !== "" && k.zielwert !== null && (k.richtung === "niedriger" ? ist <= +k.zielwert : ist >= +k.zielwert);
    return h("a.kpi-t", { href: "#/b/kpis#" + k.id },
      h("span.small.muted", k.titel.replace("[Dummy] ", "")),
      h("span.kpi-v", ist === null ? "–" : PMO.zahl(ist, k.einheit)),
      h("span.small", (trend > 0 ? "↑ besser" : trend < 0 ? "↓ schlechter" : "→ unverändert") + (k.zielwert !== "" ? " · Ziel " + PMO.zahl(+k.zielwert, k.einheit) + (erreicht ? " erreicht" : "") : "")));
  }

  PMO.viewUebersicht = function (root, ctx) {
    var db = ctx.db, cfg = db.stammwerte, k = PMO.portfolioKennzahlen(db), ba = PMO.budgetApkv(db);
    var aktiv = db.initiativen.filter(function (i) { return i.aktiv; });
    var st = PMO.stichtage(db), stichtag = st[st.length - 1];
    var bwr = PMO.naechsterTermin(db, "BWR");
    function tile(label, n, cls, icon, href, aria) {
      return h("a.tile" + (cls ? "." + cls : ""), { href: href, "aria-label": aria }, h("span.tile-n", n), h("span.tile-l", icon ? [h("span", { "aria-hidden": "true" }, icon + " "), label] : label));
    }
    var tiles = h("div.tiles.tiles5",
      tile("Auf Kurs", k.imPlan, "ok", "●", "#/b/vorhaben?status=im-plan", k.imPlan + " Vorhaben auf Kurs, Liste öffnen"),
      tile("Beobachten", k.beobachten, "warn", "▲", "#/b/vorhaben?status=beobachten", k.beobachten + " Vorhaben im Status Beobachten, Liste öffnen"),
      tile("Kritisch", k.kritisch, "err", "■", "#/b/vorhaben?status=kritisch", k.kritisch + " Vorhaben kritisch, Liste öffnen"),
      PMO.darf(db, "b", "lesen") && ba ? tile("Budget APKV", ba.verbrauch === null ? "–" : ba.verbrauch + " %", "", "", "#/b/kpis", "Budget APKV, " + ba.verbrauch + " Prozent verbraucht") : null,
      bwr ? tile("Nächster BWR", PMO.formatTermin(bwr.start.slice(0, 10)).slice(0, 6), "", "", "#/termine/" + bwr.id, "Nächster BWR am " + PMO.formatTermin(bwr.start.slice(0, 10))) : tile("Nächster BWR", "–", "", "", "#/termine", "Kein BWR geplant"));

    var teile = [];
    if (bwr) { var t = PMO.tageBis(bwr.start); teile.push(h("span", "Nächster BWR " + (t === 0 ? "heute" : t === 1 ? "morgen" : "in " + t + " Tagen"))); }
    var ohne = PMO.einheitenOhneUpdate(db);
    if (ohne.length) teile.push(h("span", ohne.length + " Einheit" + (ohne.length === 1 ? "" : "en") + " ohne Confidence-Aktualisierung (" + ohne.join(", ") + ")"));
    var zeile = teile.length ? h("p.statuszeile", teile.map(function (x, i) { return [i ? " · " : "", x]; })) : null;

    var list = sortiere(db, aktiv.map(function (i) { return i; }), sortModus);
    var table = list.length ? h("div.card.tablecard", h("table.tbl.ini-table",
      h("caption.sr-only", "Vorhaben, sortiert nach " + (sortModus === "rang" ? "Rangfolge" : "Status")),
      h("thead", h("tr", ["Vorhaben", "Kategorie", "Score", "Confidence", "Fortschritt", "Status"].map(function (t) { return h("th", { scope: "col" }, t); }))),
      h("tbody", list.map(function (i) {
        var c = PMO.vorhabenConfidence(db, i.id), fp = PMO.vorhabenFortschritt(db, i.id);
        return h("tr.portfolio-row.clickrow", { onclick: function (ev) { if (ev.target.tagName !== "A") location.hash = "#/b/vorhaben/" + i.id; } },
          h("td", h("a.row-link", { href: "#/b/vorhaben/" + i.id }, h("strong", i.titel))),
          kategorieZelle(db, i),
          h("td", c.aktuell === null ? "–" : h("span.conf", h("span.conf-n", c.aktuell + " %"), PMO.sparkline(c.serie))),
          h("td", fp.pct === null ? "–" : fp.pct + " %", fp.neuerScope ? h("span.small.muted", " +" + fp.neuerScope + " neu") : null),
          h("td", PMO.statusPill(cfg, i.status), statusHinweis(i)));
      })))) : PMO.empty("Keine laufenden Vorhaben.", "Legen Sie unter „Vorhaben“ eines an.", h("a.btn", { href: "#/b/vorhaben/neu" }, "Vorhaben anlegen"));

    function csv() {
      return [["Vorhaben", "Rahmen-Initiative", "Kategorie", "Score", "Confidence", "Fortschritt", "Status"], list.map(function (i) {
        var b = PMO.bewertungOf(db, i.id), fr = PMO.rangfolgeFrei(db), c = PMO.vorhabenConfidence(db, i.id), fp = PMO.vorhabenFortschritt(db, i.id), r = PMO.rahmenOf(db, i.rahmenId);
        return [i.titel, r ? r.titel : "", b && fr ? b.kategorie : "", b && fr && b.durchschnitt !== null ? b.durchschnitt : "", c.aktuell === null ? "" : c.aktuell, fp.pct === null ? "" : fp.pct, PMO.statusName(cfg, i.status)];
      })];
    }
    var kpis = (db.kpis || []).filter(function (x) { return x.ebene === "Portfolio" && x.aufUebersicht; }).slice(0, 4);
    var heute = PMO.heute(), bis = PMO.dayKey(new Date(PMO.today().getTime() + 56 * 864e5));
    var sorter = h("button.btn.sm.ghost", { type: "button", onclick: function () { sortModus = sortModus === "rang" ? "status" : "rang"; ctx.rerender(); } }, "Sortierung: " + (sortModus === "rang" ? "Rangfolge" : "Status") + " (umschalten)");

    root.appendChild(h("section.uebersicht",
      h("div.page-head", h("div", h("h1", "Übersicht"), h("p.muted.small", aktiv.length + " Vorhaben" + (stichtag ? " · Stand Stichtag " + PMO.formatTermin(stichtag) : ""))),
        h("div.head-r", PMO.csvButton("Als CSV exportieren", "portfolio", csv), PMO.printButton())),
      tiles, zeile,
      h("div.sec-bar", h("h2.sec-h", "Vorhaben"), sorter),
      table,
      h("section.card.kpis-breit", h("h3", "Portfolio-KPIs"), kpis.length ? h("div.kpi-grid", kpis.map(function (x) { return kpiKachel(db, x); })) : h("p.muted", "Keine KPI für die Übersicht markiert.")),
      PMO.terminRoadmap(db),
      db.initiativen.some(function (i) { return /^\[Dummy\]/.test(i.titel || ""); }) ? h("p.small.muted.hint-placeholder", "Inhalte der Vorhaben sind Platzhalter.") : null));
  };

  /* ---------- Termin-Roadmap (Muster: VoSi-Roadmap aus v2): Zeitachse der nächsten 8 Wochen, darunter eine Karte je Termintag ---------- */
  PMO.terminRoadmap = function (db) {
    var svg = PMO.svg, heute = PMO.heute(), t0 = new Date(heute + "T00:00:00"), tage = 56, bis = PMO.dayKey(new Date(t0.getTime() + tage * 864e5));
    var list = PMO.termineSortiert(db).filter(function (t) { var d = (t.ende || t.start).slice(0, 10); return d >= heute && t.start.slice(0, 10) <= bis; });
    var gr = {}, keys = [];
    list.forEach(function (t) { var k = t.start.slice(0, 10); if (!gr[k]) { gr[k] = []; keys.push(k); } gr[k].push(t); });
    var W = 1200, H = 92, L = 20, R = 20, axisY = 52;
    function x(k) { return L + Math.max(0, Math.min(tage, (new Date(k + "T00:00:00") - t0) / 864e5)) / tage * (W - L - R); }
    var desc = keys.length ? "Termine der nächsten 8 Wochen: " + keys.map(function (k) { return PMO.formatTermin(k) + " " + gr[k].map(function (t) { return t.typ; }).join(", "); }).join("; ") + "." : "Keine Termine in den nächsten 8 Wochen.";
    var el = svg("svg", { viewBox: "0 0 " + W + " " + H, role: "img", "aria-label": desc, "class": "rm-svg", width: "100%" });
    for (var w = 0; w <= tage; w += 7) {
      var d = new Date(t0.getTime() + w * 864e5), px = L + w / tage * (W - L - R);
      el.appendChild(svg("line", { x1: px, x2: px, y1: axisY - 6, y2: axisY + 6, "class": "rm-tick" }));
      var tl = svg("text", { x: px, y: axisY + 26, "text-anchor": "middle", "class": "rm-m" }); tl.textContent = ("0" + d.getDate()).slice(-2) + "." + ("0" + (d.getMonth() + 1)).slice(-2) + "."; el.appendChild(tl);
    }
    el.appendChild(svg("line", { x1: L, x2: W - R, y1: axisY, y2: axisY, "class": "rm-axis" }));
    var th = svg("text", { x: L + 4, y: 14, "class": "rm-heute-t" }); th.textContent = "heute"; el.appendChild(th);
    el.appendChild(svg("line", { x1: L, x2: L, y1: 12, y2: axisY + 8, "class": "rm-heute" }));
    keys.forEach(function (k, i) {
      var px = x(k), cls = "rm-raute" + (i === 0 ? " next" : "");
      el.appendChild(svg("path", { d: "M" + px + " " + (axisY - 10) + " l9 10 l-9 10 l-9 -10 z", "class": cls }));
      var t = svg("text", { x: px, y: axisY - 16, "text-anchor": "middle", "class": "rm-d" + (i === 0 ? " next" : "") }); t.textContent = PMO.formatTermin(k).slice(0, 6); el.appendChild(t);
    });
    var cards = h("div.rm-cards", { role: "list" }, keys.slice(0, 5).map(function (k, i) {
      var tg = PMO.tageBis(k), wann = tg === 0 ? "heute" : tg === 1 ? "morgen" : "in " + tg + " Tagen";
      return h("section.rm-card" + (i === 0 ? ".next" : ""), { role: "listitem", "aria-label": PMO.formatTermin(k) },
        h("h3.rm-h", h("span.rm-mark", { "aria-hidden": "true" }, "◆"), " ", PMO.formatTermin(k)),
        h("p.small.muted", wann + (i === 0 ? " (nächster Termin)" : "")),
        h("ul.rm-themen", gr[k].map(function (t) {
          var n = t.typ === "BWR" ? (db.themen || []).filter(function (x) { return x.terminId === t.id && x.status !== "aussortiert"; }).length : 0;
          return h("li", h("a", { href: t.typ === "BWR" ? "#/c/bwr/" + t.id : "#/termine/" + t.id }, h("span.ter-s", { "aria-hidden": "true" }, PMO.TERMIN_SYMBOL[t.typ] || "•"), " ", h("strong", t.typ)), " ", h("span.small.muted", String(t.start).slice(11, 16) + " Uhr"), n ? h("span.pill.blue", { style: "margin-left:.4rem" }, n + (n === 1 ? " Thema" : " Themen")) : null);
        })));
    }));
    return h("section.card.roadmap", { "aria-labelledby": "rm-h" }, h("div.page-head.rm-head", h("h2#rm-h", "Anstehende Termine"), h("div.head-r", h("a.btn.sm.ghost", { href: "#/termine" }, "Alle Termine"))),
      keys.length ? [h("div.rm-chart", el), cards] : PMO.empty("Keine Termine in den nächsten 8 Wochen."));
  };

  /* ---------- Vorhabenliste, gruppiert nach Rahmen-Initiative ---------- */
  var q = "";
  PMO.viewVorhabenListe = function (root, ctx) {
    var db = ctx.db, cfg = db.stammwerte, query = (ctx.route && ctx.route.query) || {};
    var status = query.status !== undefined ? query.status : PMO.sicht.get("vh-status", "");
    if (!cfg.status.some(function (s) { return s.id === status; })) status = "";
    PMO.sicht.set("vh-status", status);
    var search = h("input", { type: "search", id: "ini-q", value: q, placeholder: "Titel suchen", "aria-label": "Vorhaben durchsuchen" });
    var body = h("div.gruppen");
    function fill() {
      body.textContent = "";
      var term = q.trim().toLowerCase(), n = 0;
      (db.rahmen || []).concat([{ id: "", titel: "Ohne Rahmen-Initiative" }]).forEach(function (r) {
        var list = sortiere(db, db.initiativen.filter(function (i) { return (i.rahmenId || "") === r.id && (!status || i.status === status) && (!term || i.titel.toLowerCase().indexOf(term) >= 0); }), "rang");
        if (!list.length) return;
        n += list.length;
        body.appendChild(h("section.card.tablecard", h("h2.sec-h.grp", r.titel), h("table.tbl",
          h("thead", h("tr", ["Vorhaben", "Status", "Confidence", "Fortschritt", "Phase", "Epics"].map(function (t) { return h("th", { scope: "col" }, t); }))),
          h("tbody", list.map(function (i) {
            var c = PMO.vorhabenConfidence(db, i.id), fp = PMO.vorhabenFortschritt(db, i.id);
            return h("tr" + (i.aktiv ? "" : ".inactive"), h("td", h("a", { href: "#/b/vorhaben/" + i.id }, i.titel), i.aktiv ? null : h("span.pill", "archiviert")),
              h("td", PMO.statusPill(cfg, i.status), statusHinweis(i)), h("td", c.aktuell === null ? "–" : h("span.conf", h("span.conf-n", c.aktuell + " %"), PMO.sparkline(c.serie))),
              h("td", fp.pct === null ? "–" : fp.pct + " %"), h("td", i.phase + "/" + cfg.phasen.length), h("td", PMO.workstreamsOf(db, i.id).length));
          })))));
      });
      if (!n) body.appendChild(h("div.card", PMO.empty("Kein Vorhaben gefunden.")));
    }
    search.addEventListener("input", function () { q = search.value; fill(); });
    fill();
    function chip(label, val) {
      return h("button.chip", { type: "button", "aria-pressed": status === val ? "true" : "false", onclick: function () { PMO.sicht.set("vh-status", val); location.hash = "#/b/vorhaben" + (val ? "?status=" + val : "?status="); } }, label);
    }
    var rahmenForm = null;
    if (PMO.istPmo(db)) {
      var ti = h("input", { type: "text", id: "ri-titel", "aria-label": "Titel der neuen Rahmen-Initiative", placeholder: "Neue Rahmen-Initiative", maxlength: 150 });
      rahmenForm = h("form.inline-form", { onsubmit: function (ev) {
        ev.preventDefault();
        if (!ti.value.trim()) { PMO.toast("Bitte einen Titel angeben.", "err"); return; }
        ctx.store.upsert("rahmen", { titel: ti.value.trim(), beschreibung: "", jiraKey: "" }, ctx.user()).then(function () { PMO.toast("Rahmen-Initiative angelegt", "ok"); ctx.rerender(); }).catch(function (e) { PMO.fail(e, ctx); });
      } }, ti, h("button.btn.sm.ghost", { type: "submit" }, "Rahmen-Initiative anlegen"));
    }
    root.appendChild(h("section", h("div.page-head", h("h1", "Vorhaben"), PMO.istPmo(db) ? h("div.head-r", h("button.btn.ghost", { type: "button", onclick: function () { PMO.ptImportStart(); ctx.rerender(); } }, "Plan-Aufwand importieren"), h("a.btn", { href: "#/b/vorhaben/neu" }, "Vorhaben anlegen")) : null),
      PMO.ptImportOffen() ? PMO.ptImportPanel(db, ctx) : null,
      h("div.bar", h("label.sr-only", { for: "ini-q" }, "Suche"), search,
        h("div.chips", { role: "group", "aria-label": "Nach Status filtern" }, chip("Alle", ""), cfg.status.map(function (s) { return chip(s.name, s.id); }))),
      body, rahmenForm));
  };

  /* ---------- Status-Karte mit Übersteuerung (14.1) ---------- */
  PMO.statusKarte = function (db, ini, ctx) {
    var cfg = db.stammwerte, s = PMO.vorhabenStatus(db, ini), c = PMO.vorhabenConfidence(db, ini.id);
    var body = [h("div.status-big", PMO.statusPill(cfg, s.status), s.manuell ? h("span.pill", "manuell übersteuert") : null),
      h("p.small.mt", s.manuell ? "Berechnet wäre: " + PMO.statusName(cfg, s.abgeleitet) + ". Übersteuert bis zum nächsten Stichtag. Begründung: " + s.begruendung : "Automatisch aus der Confidence der Epics gebildet (schlechtester Wert zählt)."),
      c.aktuell !== null ? h("p.small", "Confidence des Vorhabens: ", h("strong", c.aktuell + " %"), " (niedrigster Wert der Epics) ", PMO.sparkline(c.serie)) : h("p.small.muted", "Noch keine Confidence erfasst.")];
    if (PMO.istPmo(db)) {
      var wert = PMO.select("wert", cfg.status.map(function (x) { return { value: x.id, label: x.name }; }), s.manuell ? s.status : s.abgeleitet);
      var grund = PMO.input("begruendung", s.manuell ? s.begruendung : "", { maxlength: 300 });
      var f = h("form.override", { novalidate: true, "aria-label": "Status übersteuern" },
        F("o-wert", "Status übersteuern", wert), F("o-grund", "Begründung (Pflicht)", grund),
        h("div.actions", h("button.btn.sm", { type: "submit" }, "Übersteuern"), s.override && s.manuell ? h("button.btn.sm.ghost", { type: "button", onclick: function () {
          ctx.store.upsert("initiativen", Object.assign({}, ini, { statusOverride: null }), ctx.user()).then(function () { PMO.toast("Übersteuerung aufgehoben", "ok"); ctx.rerender(); }).catch(function (e) { PMO.fail(e, ctx); });
        } }, "Aufheben") : null));
      f.addEventListener("submit", function (ev) {
        ev.preventDefault();
        var v = PMO.collect(f);
        if (!String(v.begruendung || "").trim()) { PMO.showErrors(f, { begruendung: "Die Begründung ist Pflicht." }); PMO.toast("Bitte eine Begründung angeben.", "err"); return; }
        ctx.store.upsert("initiativen", Object.assign({}, ini, { statusOverride: { wert: v.wert, begruendung: v.begruendung.trim(), von: ctx.user(), am: PMO.heute() } }), ctx.user())
          .then(function () { PMO.toast("Status übersteuert", "ok"); ctx.rerender(); }).catch(function (e) { PMO.fail(e, ctx); });
      });
      body.push(h("details.mt", h("summary", "Status übersteuern"), f));
    }
    return body;
  };
})();
