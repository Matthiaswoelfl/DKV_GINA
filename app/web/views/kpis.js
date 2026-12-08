/* V2d KPIs einer Initiative: Katalog-Auswahl, Ausgangswert/Ziel, Messwerte je Monat, Verlauf als Linie */
(function () {
  "use strict";
  var PMO = window.PMO, h = PMO.h, svg = PMO.svg, F = PMO.field, I = PMO.input, collect = PMO.collect, fail = PMO.fail, guard = PMO.guard;
  var mode = null;   // null | "zuordnen" | "katalog" | Zuordnungs-ID (Ändern)
  PMO.resetKpiView = function () { mode = null; };

  var TREND = { "1": "▲ besser als im Vormonat", "-1": "▼ schlechter als im Vormonat", "0": "■ unverändert" };

  /* ---------- Verlauf ---------- */
  function chart(c) {
    var W = 360, H = 150, L = 46, R = 14, T = 12, B = 28;
    var vals = c.werte.map(function (w) { return +w.wert; }).concat([c.ausgang, c.ziel]);
    var lo = Math.min.apply(null, vals), hi = Math.max.apply(null, vals), pad = (hi - lo) * 0.1 || 1;
    lo -= pad; hi += pad;
    var months = c.werte.map(function (w) { return w.monat; });
    var first = months[0], n = 1; while (PMO.addMonths(first, n - 1) < months[months.length - 1]) n++;
    function x(m) { var i = 0; while (PMO.addMonths(first, i) < m) i++; return L + (n > 1 ? i * (W - L - R) / (n - 1) : (W - L - R) / 2); }
    function y(v) { return T + (1 - (v - lo) / (hi - lo)) * (H - T - B); }
    var einheit = c.kpi.einheit ? " " + c.kpi.einheit : "";
    var el = svg("svg", { viewBox: "0 0 " + W + " " + H, role: "img", width: "100%", "class": "kpi-chart",
      "aria-label": "Verlauf " + c.kpi.titel + ": " + c.werte.map(function (w) { return PMO.monthLabel(w.monat) + " " + PMO.zahl(+w.wert, c.kpi.einheit); }).join(", ") + ". Ziel " + PMO.zahl(c.ziel, c.kpi.einheit) + "." });
    [lo + pad, (lo + hi) / 2, hi - pad].forEach(function (v) {
      el.appendChild(svg("line", { x1: L, x2: W - R, y1: y(v), y2: y(v), "class": "bg-grid" }));
      var t = svg("text", { x: L - 5, y: y(v) + 4, "text-anchor": "end", "class": "bg-t" }); t.textContent = PMO.zahl(v); el.appendChild(t);
    });
    el.appendChild(svg("line", { x1: L, x2: W - R, y1: y(c.ziel), y2: y(c.ziel), "class": "bg-frei" }));
    var tz = svg("text", { x: W - R, y: y(c.ziel) - 4, "text-anchor": "end", "class": "bg-l frei" }); tz.textContent = "Ziel " + PMO.zahl(c.ziel) + einheit; el.appendChild(tz);
    var d = "";
    c.werte.forEach(function (w, i) { d += (i ? "L" : "M") + x(w.monat).toFixed(1) + " " + y(+w.wert).toFixed(1); });
    if (c.werte.length > 1) el.appendChild(svg("path", { d: d, "class": "bg-ist", fill: "none" }));
    c.werte.forEach(function (w) { el.appendChild(svg("circle", { cx: x(w.monat), cy: y(+w.wert), r: 3.5, "class": "kpi-dot" })); });
    [first, months[months.length - 1]].forEach(function (m, i) {
      if (i && m === first) return;
      var t = svg("text", { x: x(m), y: H - 8, "text-anchor": i ? "end" : "start", "class": "bg-t" }); t.textContent = PMO.monthLabel(m); el.appendChild(t);
    });
    return el;
  }

  /* ---------- Formulare ---------- */
  function katalogForm(ctx) {
    var f = h("form.card.form.kpiform", { novalidate: true, "aria-label": "KPI im Katalog anlegen" });
    f.appendChild(h("div.grid",
      F("k-titel", "Name der KPI", I("titel", "", { maxlength: 100 }), { required: true, wide: true }),
      F("k-einheit", "Einheit", I("einheit", "", { maxlength: 20 }), { hint: "Zum Beispiel %, Tage, Punkte." }),
      F("k-richtung", "Besser ist", PMO.select("richtung", [{ value: "", label: "Bitte wählen" }, { value: "hoeher", label: "Ein höherer Wert" }, { value: "niedriger", label: "Ein niedrigerer Wert" }], ""), { required: true }),
      F("k-quelle", "Quelle der Messwerte", I("quelle", ""), { hint: "Wer oder was liefert die Zahl?" }),
      F("k-besch", "Beschreibung", PMO.textarea("beschreibung", "", 2), { wide: true })));
    f.appendChild(h("div.actions", h("button.btn", { type: "submit" }, "KPI anlegen"),
      h("button.btn.ghost", { type: "button", onclick: function () { ctx.dirty = false; mode = null; ctx.rerender(); } }, "Abbrechen")));
    f.addEventListener("input", function () { ctx.dirty = true; });
    f.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var v = collect(f), rec = { titel: v.titel, einheit: v.einheit, richtung: v.richtung, quelle: v.quelle, beschreibung: v.beschreibung };
      var errs = PMO.validateKpi(rec);
      if (!errs.titel && (ctx.db.kpis || []).some(function (k) { return k.titel.trim().toLowerCase() === String(v.titel).trim().toLowerCase(); })) errs.titel = "Diese KPI gibt es schon im Katalog.";
      PMO.showErrors(f, errs);
      if (PMO.hasErrors(errs)) { PMO.toast("Bitte die markierten Felder prüfen.", "err"); return; }
      ctx.store.upsert("kpis", rec, ctx.user()).then(function () { ctx.dirty = false; mode = "zuordnen"; PMO.toast("KPI angelegt", "ok"); ctx.rerender(); }).catch(function (e) { fail(e, ctx); });
    });
    return f;
  }

  function zuordnungForm(ini, z, ctx) {
    var isNew = !z.id, db = ctx.db;
    var taken = {}; (db.kpizuordnungen || []).forEach(function (x) { if (x.initiativeId === ini.id) taken[x.kpiId] = true; });
    var free = (db.kpis || []).filter(function (k) { return !taken[k.id]; });
    var f = h("form.card.form.kpiform", { novalidate: true, "aria-label": isNew ? "KPI zuordnen" : "Zuordnung ändern" });
    var kp = PMO.kpiOf(db, z.kpiId);
    f.appendChild(h("div.grid",
      isNew ? F("kz-kpi", "KPI", PMO.select("kpiId", [{ value: "", label: free.length ? "Bitte wählen" : "Alle KPIs sind schon zugeordnet" }].concat(free.map(function (k) { return { value: k.id, label: k.titel + (k.einheit ? " (" + k.einheit + ")" : "") }; })), ""), { required: true, hint: "Fehlt die KPI? Legen Sie sie zuerst im Katalog an." })
        : F("kz-kpi", "KPI", I("kpiname", kp ? kp.titel : z.kpiId, { disabled: true })),
      F("kz-a", "Ausgangswert", I("ausgangswert", z.ausgangswert === undefined ? "" : z.ausgangswert, { type: "number", step: "any" }), { required: true, hint: "Wert zu Beginn der Initiative." }),
      F("kz-z", "Zielwert", I("zielwert", z.zielwert === undefined ? "" : z.zielwert, { type: "number", step: "any" }), { required: true }),
      F("kz-t", "Zieltermin", I("zieltermin", z.zieltermin || "", { placeholder: "2027-06 oder 2027-06-30" }), { hint: "Optional." })));
    f.appendChild(h("div.actions", h("button.btn", { type: "submit" }, "Speichern"),
      isNew ? h("button.btn.ghost", { type: "button", onclick: function () { guard(ctx, function () { mode = "katalog"; ctx.rerender(); }); } }, "Neue KPI im Katalog anlegen") : null,
      h("button.btn.ghost", { type: "button", onclick: function () { ctx.dirty = false; mode = null; ctx.rerender(); } }, "Abbrechen")));
    f.addEventListener("input", function () { ctx.dirty = true; });
    f.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var v = collect(f), kpiId = isNew ? v.kpiId : z.kpiId, k = PMO.kpiOf(db, kpiId);
      var rec = Object.assign({}, z, { initiativeId: ini.id, kpiId: kpiId, titel: k ? k.titel : "", ausgangswert: v.ausgangswert === "" ? "" : +v.ausgangswert, zielwert: v.zielwert === "" ? "" : +v.zielwert, zieltermin: v.zieltermin });
      var errs = PMO.validateKpiZuordnung(rec);
      PMO.showErrors(f, errs);
      if (PMO.hasErrors(errs)) { PMO.toast("Bitte die markierten Felder prüfen.", "err"); return; }
      ctx.store.upsert("kpizuordnungen", rec, ctx.user()).then(function () { ctx.dirty = false; mode = null; PMO.toast("Gespeichert", "ok"); ctx.rerender(); }).catch(function (e) { fail(e, ctx); });
    });
    return f;
  }

  function messForm(ini, c, ctx) {
    var f = h("form.kpi-mess", { novalidate: true, "aria-label": "Messwert erfassen: " + c.kpi.titel });
    f.appendChild(h("div.mess-row",
      F("m-" + c.kpi.id + "-monat", "Monat", I("monat", PMO.monthKey(PMO.today()), { type: "month" })),
      F("m-" + c.kpi.id + "-wert", "Wert" + (c.kpi.einheit ? " (" + c.kpi.einheit + ")" : ""), I("wert", "", { type: "number", step: "any" })),
      h("button.btn.sm", { type: "submit" }, "Messwert speichern")));
    f.appendChild(h("p.small.muted", "Gibt es für den Monat schon einen Wert, wird er ersetzt."));
    f.addEventListener("input", function () { ctx.dirty = true; });
    f.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var v = collect(f), old = c.werte.filter(function (w) { return w.monat === v.monat; })[0];
      var rec = Object.assign({}, old || {}, { initiativeId: ini.id, kpiId: c.kpi.id, titel: v.monat, monat: v.monat, wert: v.wert === "" ? "" : +v.wert });
      var errs = PMO.validateKpiwert(rec);
      PMO.showErrors(f, errs);
      if (PMO.hasErrors(errs)) { PMO.toast("Bitte Monat und Zahl prüfen.", "err"); return; }
      ctx.store.upsert("kpiwerte", rec, ctx.user()).then(function () { ctx.dirty = false; PMO.toast("Messwert gespeichert", "ok"); ctx.rerender(); }).catch(function (e) { fail(e, ctx); });
    });
    return f;
  }

  /* ---------- Karte je KPI ---------- */
  function kpiCard(ini, c, ctx) {
    var u = c.kpi.einheit, z = c.zuordnung;
    var status = c.ist === null ? h("span.pill.warn", h("span", { "aria-hidden": "true" }, "▲"), "Noch kein Messwert")
      : c.erreicht ? h("span.pill.ok", h("span", { "aria-hidden": "true" }, "●"), "Ziel erreicht")
      : h("span.pill.blue", h("span", { "aria-hidden": "true" }, "◆"), c.pct + " % des Wegs");
    var body = [h("div.kpi-head", h("h3", c.kpi.titel), status),
      h("p.small.muted", (c.kpi.richtung === "hoeher" ? "Höher ist besser" : "Niedriger ist besser") + (c.kpi.quelle ? " · Quelle: " + c.kpi.quelle : "")),
      h("dl.kpi-vals",
        h("dt", "Ausgang"), h("dd", PMO.zahl(c.ausgang, u)),
        h("dt", "Ist" + (c.monat ? " (" + PMO.monthLabel(c.monat) + ")" : "")), h("dd", h("strong", PMO.zahl(c.ist, u))),
        h("dt", "Ziel" + (z.zieltermin ? " (" + PMO.formatTermin(z.zieltermin) + ")" : "")), h("dd", PMO.zahl(c.ziel, u)),
        h("dt", "Abstand zum Ziel"), h("dd", c.abstand === null ? "–" : c.erreicht ? "erreicht" : PMO.zahl(Math.abs(c.abstand), u)))];
    if (c.pct !== null) body.push(PMO.progressBar(Math.max(0, Math.min(100, c.pct)), "Zielerreichung " + c.kpi.titel));
    if (c.trend !== null) body.push(h("p.small", TREND[String(c.trend)]));
    body.push(c.werte.length ? chart(c) : PMO.empty("Noch keine Messwerte.", "Tragen Sie unten den ersten Wert ein."));
    body.push(messForm(ini, c, ctx));
    body.push(h("div.actions",
      h("button.btn.sm.ghost", { type: "button", "aria-label": "Zuordnung " + c.kpi.titel + " ändern", onclick: function () { guard(ctx, function () { mode = z.id; ctx.rerender(); }); } }, "Ziel ändern"), " ",
      h("button.btn.sm.danger", { type: "button", "aria-label": "KPI " + c.kpi.titel + " von der Initiative entfernen", onclick: function () {
        if (!window.confirm("KPI „" + c.kpi.titel + "“ von dieser Initiative entfernen? Die " + c.werte.length + " Messwerte werden mit entfernt. Der Katalog bleibt unverändert.")) return;
        ctx.store.remove("kpizuordnungen", z.id, ctx.user()).then(function () { PMO.toast("KPI entfernt", "ok"); ctx.rerender(); }).catch(function (e) { fail(e, ctx); });
      } }, "Entfernen")));
    return h("section.card.kpi-card", { id: "kpi-" + c.kpi.id, "aria-label": "KPI " + c.kpi.titel }, body);
  }

  PMO.viewKpis = function (content, ctx, ini) {
    var db = ctx.db, list = PMO.kpisOf(db, ini.id), s = PMO.kpiSummary(db, ini.id);
    content.appendChild(h("div.page-head", h("h2", "KPIs"),
      h("div.head-r", list.length ? PMO.csvButton("Messwerte als CSV exportieren", "kpi-messwerte", function () {
        var rows = [];
        list.forEach(function (c) { c.werte.forEach(function (w) { rows.push([c.kpi.titel, c.kpi.einheit || "", w.monat, +w.wert, c.ausgang, c.ziel, c.kpi.richtung === "hoeher" ? "höher ist besser" : "niedriger ist besser"]); }); });
        return [["KPI", "Einheit", "Monat", "Messwert", "Ausgangswert", "Zielwert", "Richtung"], rows];
      }) : null, h("button.btn", { type: "button", onclick: function () { guard(ctx, function () { mode = "zuordnen"; ctx.rerender(); }); } }, "KPI zuordnen"))));
    content.appendChild(h("p.muted.small", s.n ? s.n + " KPIs, " + s.erreicht + " mit erreichtem Ziel" + (s.ohneWert ? ", " + s.ohneWert + " ohne Messwert" : "") + "." : "Noch keine KPIs zugeordnet."));
    if (mode === "katalog") content.appendChild(katalogForm(ctx));
    else if (mode === "zuordnen") content.appendChild(zuordnungForm(ini, {}, ctx));
    else if (mode) { var cur = (db.kpizuordnungen || []).filter(function (x) { return x.id === mode; })[0]; if (cur) content.appendChild(zuordnungForm(ini, cur, ctx)); }
    if (!list.length) { if (!mode) content.appendChild(PMO.empty("Für diese Initiative sind noch keine KPIs festgelegt.", "Ordnen Sie eine KPI aus dem Katalog zu und tragen Sie Ausgangswert und Ziel ein.")); }
    else content.appendChild(h("div.kpi-grid", list.map(function (c) { return kpiCard(ini, c, ctx); })));
    if (mode) setTimeout(function () { var x = content.querySelector(".kpiform input:not([disabled]), .kpiform select"); if (x) x.focus(); }, 30);
  };
})();
