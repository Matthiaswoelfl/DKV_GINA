/* Portfolio-KPIs und Budget APKV (Plan 10.4): KPI-Karten mit Pflege, Messwerte, Auswahl für die Übersicht, Budget-Kurve, CSV-Import mit Vorschau [simuliert] */
(function () {
  "use strict";
  var PMO = window.PMO, h = PMO.h, svg = PMO.svg, F = PMO.field, collect = PMO.collect, fail = PMO.fail;
  var editKpi = null, importState = null;
  var ARTEN = ["Finanz", "Ziel", "Budget", "Sonstige"];

  function kann(db) { return PMO.darf(db, "b", "aendern") && PMO.istPmo(db); }
  function werte(db, kid) { return (db.kpiwerte || []).filter(function (x) { return x.kpiId === kid && !x.initiativeId; }).sort(function (a, b) { return a.monat < b.monat ? -1 : 1; }); }
  function num(s) { var x = String(s).trim().replace(/[€\s]/g, ""); if (x === "") return null; if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(x)) x = x.replace(/\./g, ""); return Number(x.replace(",", ".")); }

  /* Verlauf mit Ziellinie */
  function verlauf(k, w) {
    var W = 360, H = 110, L = 8, R = 8, T = 8, B = 8, ziel = k.zielwert === "" || k.zielwert === null ? null : +k.zielwert;
    var vals = w.map(function (x) { return +x.wert; }).concat(ziel === null ? [] : [ziel]);
    if (w.length < 1) return h("p.muted.small", "Noch keine Messwerte.");
    var lo = Math.min.apply(null, vals), hi = Math.max.apply(null, vals); if (lo === hi) { lo -= 1; hi += 1; }
    var n = w.length, x = function (i) { return L + (n > 1 ? i * (W - L - R) / (n - 1) : (W - L - R) / 2); }, y = function (v) { return T + (1 - (v - lo) / (hi - lo)) * (H - T - B); };
    var el = svg("svg", { viewBox: "0 0 " + W + " " + H, width: "100%", role: "img", "aria-label": "Verlauf " + k.titel + ": " + w.map(function (q) { return q.monat + " " + q.wert; }).join(", ") });
    if (ziel !== null) { el.appendChild(svg("line", { x1: L, x2: W - R, y1: y(ziel), y2: y(ziel), stroke: "#0B6B45", "stroke-dasharray": "4 3" })); }
    var d = ""; w.forEach(function (q, i) { d += (i ? "L" : "M") + x(i).toFixed(1) + " " + y(+q.wert).toFixed(1); });
    el.appendChild(svg("path", { d: d, fill: "none", stroke: "#003781", "stroke-width": 2 }));
    w.forEach(function (q, i) { el.appendChild(svg("circle", { cx: x(i), cy: y(+q.wert), r: 3, fill: "#003781" })); });
    return el;
  }

  function kpiKarte(db, ctx, k) {
    var w = werte(db, k.id), ist = w.length ? +w[w.length - 1].wert : null, vor = w.length > 1 ? +w[w.length - 2].wert : null, ziel = k.zielwert === "" || k.zielwert === null ? null : +k.zielwert;
    var abstand = ist !== null && ziel !== null ? ist - ziel : null, besser = k.richtung === "niedriger" ? -1 : 1;
    var trend = ist === null || vor === null || ist === vor ? "→ unverändert" : (ist - vor) * besser > 0 ? "↑ besser" : "↓ schlechter";
    var einz = (db.kpizuordnungen || []).filter(function (z) { return z.kpiId === k.id; });
    var box = h("section.card", { id: k.id }, h("h3", k.titel), h("p.small.muted", k.art + " · " + (k.einheit || "") + " · besser ist " + (k.richtung === "niedriger" ? "niedriger" : "höher") + (k.aufUebersicht ? " · auf Übersicht" : "")),
      h("p.big", ist === null ? "–" : PMO.zahl(ist, k.einheit)),
      h("p.small", "Ziel " + (ziel === null ? "–" : PMO.zahl(ziel, k.einheit) + (k.zieltermin ? " bis " + PMO.monthLabel(k.zieltermin) : "")) + " · Abstand " + (abstand === null ? "–" : (abstand > 0 ? "+" : "") + String(Math.round(abstand * 10) / 10).replace(".", ",")) + " · " + trend),
      verlauf(k, w),
      h("p.small.muted", "Quelle: " + (k.quelle || "–") + " · Verantwortlich: " + (k.verantwortlicheEinheit || "–")),
      einz.length ? h("p.small", "Vorhaben, die einzahlen: ", einz.map(function (z, i) { var v = (db.initiativen || []).filter(function (x) { return x.id === z.initiativeId; })[0]; return [i ? ", " : "", h("a", { href: "#/b/vorhaben/" + z.initiativeId + "/kpis" }, v ? v.titel : z.initiativeId)]; })) : h("p.small.muted", "Noch kein Vorhaben zugeordnet."));
    if (kann(db)) {
      var monat = h("input", { type: "month", value: PMO.heute().slice(0, 7), "aria-label": "Monat" }), wert = PMO.input("wert", "", { type: "number", step: "any", placeholder: "Messwert", "aria-label": "Messwert" });
      var f = h("form.inline-form", { novalidate: true }, monat, wert, h("button.btn.sm", { type: "submit" }, "Messwert erfassen"));
      f.addEventListener("submit", function (ev) {
        ev.preventDefault();
        if (wert.value === "" || isNaN(+wert.value) || !monat.value) { PMO.toast("Bitte Monat und Zahl angeben.", "err"); return; }
        var alt = w.filter(function (x) { return x.monat === monat.value; })[0];
        ctx.store.upsert("kpiwerte", Object.assign({}, alt || {}, { kpiId: k.id, initiativeId: "", titel: monat.value, monat: monat.value, wert: +wert.value }), ctx.user()).then(function () { PMO.toast("Gespeichert", "ok"); ctx.rerender(); }).catch(function (e) { fail(e, ctx); });
      });
      var nUe = (db.kpis || []).filter(function (x) { return x.aufUebersicht && x.ebene === "Portfolio"; }).length;
      box.appendChild(f);
      box.appendChild(h("div.actions",
        h("button.btn.sm.ghost", { type: "button", onclick: function () { editKpi = k.id; ctx.rerender(); } }, "Ändern"),
        h("button.btn.sm.ghost", { type: "button", onclick: function () {
          if (!k.aufUebersicht && nUe >= 4) { PMO.toast("Höchstens 4 KPIs auf der Übersicht.", "err"); return; }
          ctx.store.upsert("kpis", Object.assign({}, k, { aufUebersicht: !k.aufUebersicht }), ctx.user()).then(function () { ctx.rerender(); }).catch(function (e) { fail(e, ctx); });
        } }, k.aufUebersicht ? "Von Übersicht nehmen" : "Auf Übersicht zeigen")));
    }
    return box;
  }

  function kpiForm(db, ctx, k) {
    var isNew = !k.id, f = h("form.card.form", { novalidate: true, "aria-label": isNew ? "KPI anlegen" : "KPI ändern" });
    f.appendChild(h("div.grid",
      F("k-t", "Name der KPI", PMO.input("titel", k.titel || "", { maxlength: 100 }), { required: true, wide: true }),
      F("k-a", "Art", PMO.select("art", ARTEN.map(function (a) { return { value: a, label: a }; }), k.art || "Sonstige"), { required: true }),
      F("k-e", "Einheit", PMO.input("einheit", k.einheit || "", { maxlength: 20 })),
      F("k-r", "Besser ist", PMO.select("richtung", [{ value: "hoeher", label: "Ein höherer Wert" }, { value: "niedriger", label: "Ein niedrigerer Wert" }], k.richtung || "hoeher"), { required: true }),
      F("k-z", "Zielwert", PMO.input("zielwert", k.zielwert === undefined ? "" : k.zielwert, { type: "number", step: "any" })),
      F("k-zt", "Zieltermin", PMO.input("zieltermin", k.zieltermin || "", { type: "month" })),
      F("k-q", "Quelle", PMO.input("quelle", k.quelle || "")),
      F("k-v", "Verantwortliche Einheit", PMO.input("verantwortlicheEinheit", k.verantwortlicheEinheit || ""))));
    f.appendChild(h("div.actions", h("button.btn", { type: "submit" }, "Speichern"), h("button.btn.ghost", { type: "button", onclick: function () { editKpi = null; ctx.rerender(); } }, "Abbrechen")));
    f.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var v = collect(f), errs = {};
      if (!String(v.titel || "").trim()) errs.titel = "Bitte einen Namen angeben.";
      else if ((db.kpis || []).some(function (o) { return o.id !== k.id && o.titel.trim().toLowerCase() === v.titel.trim().toLowerCase(); })) errs.titel = "Diese KPI gibt es schon.";
      PMO.showErrors(f, errs); if (PMO.hasErrors(errs)) { PMO.toast("Bitte die markierten Felder prüfen.", "err"); return; }
      var rec = Object.assign({}, k, v, { ebene: "Portfolio", zielwert: v.zielwert === "" ? "" : +v.zielwert, aufUebersicht: !!k.aufUebersicht, beschreibung: k.beschreibung || "" });
      ctx.store.upsert("kpis", rec, ctx.user()).then(function () { editKpi = null; PMO.toast("Gespeichert", "ok"); ctx.rerender(); }).catch(function (e) { fail(e, ctx); });
    });
    return f;
  }

  /* ---------- Budget APKV ---------- */
  function txt(x, y, anchor, t) { var e = svg("text", { x: x, y: y, "text-anchor": anchor, "font-size": 10 }); e.textContent = t; return e; }
  function kurve(ba) {
    var m = ba.rec.monate || [], W = 520, H = 150, L = 50, R = 10, T = 10, B = 24, cp = 0, ci = 0, pl = [], is = [];
    m.forEach(function (x) { cp += +x.plan || 0; pl.push(cp); if (x.ist !== null && x.ist !== undefined && x.ist !== "") { ci += +x.ist; is.push(ci); } });
    var hi = Math.max(ba.freigegeben, cp, ci, 1), x = function (i) { return L + i * (W - L - R) / Math.max(1, m.length - 1); }, y = function (v) { return T + (1 - v / hi) * (H - T - B); };
    var el = svg("svg", { viewBox: "0 0 " + W + " " + H, width: "100%", role: "img", "aria-label": "Kumuliertes Budget APKV: Plan " + PMO.eur(cp) + ", Ist " + PMO.eur(ci) + " von " + PMO.eur(ba.freigegeben) });
    el.appendChild(svg("line", { x1: L, x2: W - R, y1: y(ba.freigegeben), y2: y(ba.freigegeben), stroke: "#A5201A", "stroke-dasharray": "4 3" }));
    el.appendChild(txt(L - 4, y(ba.freigegeben) + 4, "end", PMO.eur(ba.freigegeben)));
    el.appendChild(svg("path", { d: pl.map(function (v, i) { return (i ? "L" : "M") + x(i).toFixed(1) + " " + y(v).toFixed(1); }).join(""), fill: "none", stroke: "#8A8A8A", "stroke-width": 2 }));
    if (is.length) el.appendChild(svg("path", { d: is.map(function (v, i) { return (i ? "L" : "M") + x(i).toFixed(1) + " " + y(v).toFixed(1); }).join(""), fill: "none", stroke: "#003781", "stroke-width": 2.5 }));
    [0, m.length - 1].forEach(function (i) { if (m[i]) el.appendChild(txt(x(i), H - 6, i ? "end" : "start", PMO.monthLabel(m[i].monat))); });
    return el;
  }

  function csvImport(db, ctx, ba) {
    var box = h("form.card.form", { novalidate: true, "aria-label": "Budget importieren" });
    var file = h("input", { type: "file", accept: ".csv,.txt", "aria-label": "CSV-Datei" }), area = h("div");
    box.appendChild(h("p.small.muted", "Spalten: Monat (JJJJ-MM), Plan, Ist. Excel bitte als CSV speichern. Der Import ist simuliert: erst Vorschau, dann übernehmen."));
    box.appendChild(file); box.appendChild(area);
    function zeige() {
      area.textContent = "";
      if (!importState) return;
      var rows = importState.rows, okRows = rows.filter(function (r) { return !r.fehler; });
      area.appendChild(h("table.tbl", h("thead", h("tr", ["Monat", "Plan", "Ist", "Prüfung"].map(function (x) { return h("th", { scope: "col" }, x); }))),
        h("tbody", rows.map(function (r) { return h("tr", h("td", r.monat), h("td", r.plan === null ? "–" : PMO.eur(r.plan)), h("td", r.ist === null ? "–" : PMO.eur(r.ist)), h("td", r.fehler ? h("span.err-c", r.fehler) : "ok")); }))));
      area.appendChild(h("div.actions", h("button.btn", { type: "button", disabled: !okRows.length, onclick: function () {
        var alt = {}; (ba.rec.monate || []).forEach(function (m) { alt[m.monat] = m; });
        okRows.forEach(function (r) { alt[r.monat] = { monat: r.monat, plan: r.plan === null ? (alt[r.monat] || {}).plan || 0 : r.plan, ist: r.ist }; });
        var monate = Object.keys(alt).sort().map(function (k) { return alt[k]; });
        ctx.store.upsert("budgetapkv", Object.assign({}, ba.rec, { monate: monate }), ctx.user()).then(function () { importState = null; PMO.toast(okRows.length + " Monate übernommen", "ok"); ctx.rerender(); }).catch(function (e) { fail(e, ctx); });
      } }, okRows.length + " Zeilen übernehmen"), h("button.btn.ghost", { type: "button", onclick: function () { importState = null; zeige(); } }, "Verwerfen")));
    }
    file.addEventListener("change", function () {
      var fl = file.files[0]; if (!fl) return;
      var rd = new FileReader();
      rd.onload = function () {
        var c = PMO.parseCsv(String(rd.result)), rows = c.rows.map(function (r) {
          var monat = String(r[0] || "").trim(), plan = num(r[1] || ""), ist = num(r[2] || ""), fehler = "";
          if (!/^\d{4}-\d{2}$/.test(monat)) fehler = "Monat nicht lesbar";
          else if ((plan !== null && isNaN(plan)) || (ist !== null && isNaN(ist))) fehler = "Zahl nicht lesbar";
          return { monat: monat, plan: plan !== null && isNaN(plan) ? null : plan, ist: ist !== null && isNaN(ist) ? null : ist, fehler: fehler };
        });
        importState = { rows: rows }; zeige();
      };
      rd.readAsText(fl);
    });
    zeige();
    return box;
  }

  PMO.viewPortfolioKpis = function (root, ctx) {
    var db = ctx.db, ba = PMO.budgetApkv(db), pm = kann(db);
    root.appendChild(h("div.page-head", h("h1", "Portfolio-KPIs"), pm ? h("button.btn", { type: "button", onclick: function () { editKpi = "neu"; ctx.rerender(); } }, "KPI anlegen") : null));
    if (editKpi === "neu") root.appendChild(kpiForm(db, ctx, { art: "Sonstige", richtung: "hoeher" }));
    else if (editKpi) { var k = (db.kpis || []).filter(function (x) { return x.id === editKpi; })[0]; if (k) root.appendChild(kpiForm(db, ctx, k)); }
    if (ba) {
      var mon = h("input", { type: "number", value: ba.rec.freigegeben, min: 0, "aria-label": "Jahresfreigabe" });
      root.appendChild(h("section.card", h("h2.sec-h", "Budget APKV " + ba.rec.jahr),
        h("p", "Freigegeben ", h("strong", PMO.eur(ba.freigegeben)), " · Plan gesamt " + PMO.eur(ba.plan) + " · Ist " + PMO.eur(ba.ist) + (ba.lastIst ? " (bis " + PMO.monthLabel(ba.lastIst) + ")" : "") + " · Verbrauch ", h("strong", ba.verbrauch + " %")),
        PMO.progressBar(Math.min(100, ba.verbrauch || 0), "Verbrauch", null), kurve(ba),
        h("p.small.muted", "Grau: Plan kumuliert, blau: Ist kumuliert, rot gestrichelt: Jahresfreigabe."),
        pm ? h("form.inline-form", { novalidate: true, onsubmit: function (ev) { ev.preventDefault(); ctx.store.upsert("budgetapkv", Object.assign({}, ba.rec, { freigegeben: +mon.value }), ctx.user()).then(function () { PMO.toast("Gespeichert", "ok"); ctx.rerender(); }).catch(function (e) { fail(e, ctx); }); } }, h("label.small", "Jahresfreigabe (€) ", mon), h("button.btn.sm", { type: "submit" }, "Speichern")) : null));
      if (pm) root.appendChild(csvImport(db, ctx, ba));
    }
    var kp = (db.kpis || []).filter(function (x) { return x.ebene === "Portfolio"; });
    root.appendChild(kp.length ? h("div.cards", kp.map(function (x) { return kpiKarte(db, ctx, x); })) : h("div.card", PMO.empty("Noch keine Portfolio-KPIs.")));
  };
  var alt = PMO.resetKpiView;
  PMO.resetKpiView = function () { editKpi = null; importState = null; if (alt) alt(); };
})();
