/* V2e Budget einer Initiative: Kacheln, Burn-Kurve (kumuliert), Monatstabelle zum Erfassen */
(function () {
  "use strict";
  var PMO = window.PMO, h = PMO.h, svg = PMO.svg, F = PMO.field, I = PMO.input, collect = PMO.collect, fail = PMO.fail, guard = PMO.guard;
  var editBudget = false;
  var extra = 0;
  PMO.resetBudgetView = function () { editBudget = false; extra = 0; };

  function tile(label, value, sub, cls) {
    return h("div.tile" + (cls ? "." + cls : ""), h("span.tile-n.tile-money", value), h("span.tile-l", label), sub ? h("span.small.muted", sub) : null);
  }

  /* ---------- Kurve ---------- */
  function chart(c) {
    var W = 720, H = 280, L = 62, R = 120, T = 16, B = 44, n = c.months.length;
    var maxV = Math.max(c.frei, c.planCum[n - 1] || 0, c.istSum, c.prognose || 0, 1) * 1.08;
    function x(i) { return L + (n > 1 ? i * (W - L - R) / (n - 1) : 0); }
    function y(v) { return T + (1 - v / maxV) * (H - T - B); }
    function path(arr, from) {
      var d = "";
      arr.forEach(function (v, i) { if (v === null || v === undefined || (from !== undefined && i < from)) return; d += (d ? "L" : "M") + x(i).toFixed(1) + " " + y(v).toFixed(1); });
      return d;
    }
    var el = svg("svg", { viewBox: "0 0 " + W + " " + H, role: "img", width: "100%", "class": "burn",
      "aria-label": "Burn-Kurve kumuliert. Freigegeben " + PMO.eur(c.frei) + ", Ist " + PMO.eur(c.istSum) + (c.prognose !== null ? ", Prognose " + PMO.eur(c.prognose) : "") + ". Werte stehen in der Tabelle darunter." });
    // Raster und y-Achse
    for (var k = 0; k <= 4; k++) {
      var v = maxV * k / 4, yy = y(v);
      el.appendChild(svg("line", { x1: L, x2: W - R, y1: yy, y2: yy, "class": "bg-grid" }));
      var tl = svg("text", { x: L - 6, y: yy + 4, "text-anchor": "end", "class": "bg-t" }); tl.textContent = Math.round(v / 1000).toLocaleString("de-DE") + " T€"; el.appendChild(tl);
    }
    // x-Achse
    var step = Math.max(1, Math.ceil(n / 8));
    c.months.forEach(function (m, i) {
      if (i % step) return;
      var tx = svg("text", { x: x(i), y: H - B + 16, "text-anchor": "middle", "class": "bg-t" }); tx.textContent = PMO.monthLabel(m).replace(/^(\S{3})\S*/, "$1").concat(" ", m.slice(2, 4)); el.appendChild(tx);
    });
    // Freigabe, Plan, Prognose, Ist
    el.appendChild(svg("line", { x1: L, x2: W - R, y1: y(c.frei), y2: y(c.frei), "class": "bg-frei" }));
    el.appendChild(svg("path", { d: path(c.planCum), "class": "bg-plan", fill: "none" }));
    var li = c.months.indexOf(c.lastIst);
    if (c.prognoseCum.some(function (v) { return v !== null; })) el.appendChild(svg("path", { d: path(c.prognoseCum, li), "class": "bg-prog", fill: "none" }));
    el.appendChild(svg("path", { d: path(c.istCum), "class": "bg-ist", fill: "none" }));
    // direkte Beschriftung am Linienende
    function lab(txt, v, cls, idx, dy) { var t = svg("text", { x: x(idx) + 6, y: y(v) + 4 + (dy || 0), "class": "bg-l " + cls }); t.textContent = txt; el.appendChild(t); }
    lab("Freigabe", c.frei, "frei", n - 1, -7);
    lab("Plan", c.planCum[n - 1], "plan", n - 1, 8);
    if (c.lastIst) lab("Ist", c.istSum, "ist", li);
    if (c.prognoseCum[n - 1] !== null) lab("Prognose", c.prognoseCum[n - 1], "prog", n - 1);
    return el;
  }

  /* ---------- Budget festlegen/ändern ---------- */
  function budgetForm(ini, b, cfg, ctx) {
    var isNew = !b.id;
    var f = h("form.card.form.budgetform", { novalidate: true, "aria-label": isNew ? "Budget festlegen" : "Budget ändern" });
    f.appendChild(h("div.grid",
      F("b-frei", "Freigegebenes Budget in Euro", I("freigegeben", b.freigegeben === undefined ? "" : b.freigegeben, { type: "number", min: 0, step: 1 }), { required: true }),
      F("b-prog", "Prognose bis Ende in Euro (optional)", I("prognoseManuell", b.prognoseManuell === null || b.prognoseManuell === undefined ? "" : b.prognoseManuell, { type: "number", min: 0, step: 1 }), { hint: "Leer lassen: Die Prognose wird aus der Burn-Rate berechnet." })));
    f.appendChild(h("div.actions", h("button.btn", { type: "submit" }, "Speichern"),
      h("button.btn.ghost", { type: "button", onclick: function () { ctx.dirty = false; editBudget = false; ctx.rerender(); } }, "Abbrechen")));
    f.addEventListener("input", function () { ctx.dirty = true; });
    f.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var v = collect(f);
      var rec = Object.assign({ titel: "Budget" }, b, { initiativeId: ini.id, freigegeben: v.freigegeben === "" ? "" : +v.freigegeben, prognoseManuell: v.prognoseManuell === "" ? null : +v.prognoseManuell });
      var errs = PMO.validateBudget(rec);
      PMO.showErrors(f, errs);
      if (PMO.hasErrors(errs)) { PMO.toast("Bitte die markierten Felder prüfen.", "err"); return; }
      ctx.store.upsert("budgets", rec, ctx.user()).then(function () { ctx.dirty = false; editBudget = false; PMO.toast("Gespeichert", "ok"); ctx.rerender(); }).catch(function (e) { fail(e, ctx); });
    });
    return f;
  }

  /* ---------- Monatstabelle ---------- */
  function monthTable(db, ini, c, ctx) {
    var byM = {}; PMO.budgetwerteOf(db, ini.id).forEach(function (w) { byM[w.monat] = w; });
    var now = PMO.monthKey(PMO.today());
    var form = h("form.card.tablecard", { "aria-label": "Monatswerte erfassen", novalidate: true });
    var rows = c.months.map(function (m, i) {
      var w = byM[m] || {};
      function inp(k) {
        var el = h("input", { type: "number", min: 0, step: 1, "data-m": m, "data-k": k, value: w[k] === null || w[k] === undefined ? "" : w[k], "aria-label": (k === "plan" ? "Plan " : "Ist ") + PMO.monthLabel(m), "class": "num" });
        return el;
      }
      return h("tr" + (m === now ? ".now-row" : ""), h("th", { scope: "row" }, PMO.monthLabel(m), m === now ? h("span.muted.small", " (aktuell)") : null),
        h("td", inp("plan")), h("td", inp("ist")),
        h("td.num-c", PMO.eur(c.planCum[i])), h("td.num-c", c.istCum[i] === null ? "–" : PMO.eur(c.istCum[i])));
    });
    form.appendChild(h("table.tbl.budget-tbl",
      h("thead", h("tr", ["Monat", "Plan (€)", "Ist (€)", "Plan kumuliert", "Ist kumuliert"].map(function (t) { return h("th", { scope: "col" }, t); }))),
      h("tbody", rows)));
    form.appendChild(h("div.actions", h("button.btn", { type: "submit" }, "Monatswerte speichern"),
      h("button.btn.ghost", { type: "button", onclick: function () { extra += 6; ctx.rerender(); } }, "6 weitere Monate anzeigen")));
    form.addEventListener("input", function () { ctx.dirty = true; });
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var changed = [], errs = false;
      c.months.forEach(function (m) {
        var pi = form.querySelector("input[data-m='" + m + "'][data-k=plan]"), ii = form.querySelector("input[data-m='" + m + "'][data-k=ist]");
        var plan = pi.value === "" ? null : +pi.value, ist = ii.value === "" ? null : +ii.value;
        var old = byM[m];
        var rec = Object.assign({ titel: m }, old || {}, { initiativeId: ini.id, monat: m, plan: plan, ist: ist });
        var e = PMO.validateBudgetwert(rec);
        [["plan", pi], ["ist", ii]].forEach(function (p) { p[1].classList.toggle("bad", !!e[p[0]]); p[1].setAttribute("aria-invalid", e[p[0]] ? "true" : "false"); });
        if (PMO.hasErrors(e)) { errs = true; return; }
        var oldP = old ? (old.plan === undefined ? null : old.plan) : null, oldI = old ? (old.ist === undefined ? null : old.ist) : null;
        if (!old && plan === null && ist === null) return;
        if (old && oldP === plan && oldI === ist) return;
        changed.push(rec);
      });
      if (errs) { PMO.toast("Bitte die markierten Beträge prüfen (0 oder größer).", "err"); return; }
      if (!changed.length) { PMO.toast("Keine Änderungen.", "ok"); return; }
      changed.reduce(function (chain, rec) { return chain.then(function () { return ctx.store.upsert("budgetwerte", rec, ctx.user()); }); }, Promise.resolve())
        .then(function () { ctx.dirty = false; PMO.toast(changed.length + " Monat" + (changed.length === 1 ? "" : "e") + " gespeichert", "ok"); ctx.rerender(); })
        .catch(function (e) { fail(e, ctx); });
    });
    return form;
  }

  PMO.viewBudget = function (content, ctx, ini) {
    var db = ctx.db, cfg = db.stammwerte;
    var c = PMO.budgetCalc(db, ini, cfg, extra);
    content.appendChild(h("div.page-head", h("h2", "Budget"),
      h("div.head-r", c ? PMO.csvButton("Als CSV exportieren", "budget", function () {
        return [["Monat", "Plan", "Ist", "Plan kumuliert", "Ist kumuliert"], c.months.map(function (m, i) {
          var w = PMO.budgetwerteOf(db, ini.id).filter(function (x) { return x.monat === m; })[0] || {};
          return [m, w.plan === undefined ? "" : w.plan, w.ist === undefined ? "" : w.ist, c.planCum[i], c.istCum[i] === null ? "" : c.istCum[i]];
        })];
      }) : null, c && !editBudget ? h("button.btn.ghost", { type: "button", onclick: function () { guard(ctx, function () { editBudget = true; ctx.rerender(); }); } }, "Budget ändern") : null)));
    content.appendChild(h("p.notice.small", { role: "note" }, h("strong", "Vorschau: "), "In dieser Datei sind Rechte nicht geschützt. Keine echten Budgetzahlen eintragen."));
    if (!c) {
      content.appendChild(PMO.empty("Für diese Initiative ist noch kein Budget festgelegt.", "Legen Sie das freigegebene Budget fest, danach erfassen Sie Plan und Ist je Monat."));
      content.appendChild(budgetForm(ini, { }, cfg, ctx));
      return;
    }
    if (editBudget) content.appendChild(budgetForm(ini, c.budget, cfg, ctx));
    var cls = c.ampel === "kritisch" ? "err" : c.ampel === "beobachten" ? "warn" : c.ampel ? "ok" : "";
    content.appendChild(h("div.tiles",
      tile("Freigegeben", PMO.eur(c.frei)),
      tile("Verbraucht (Ist)", PMO.eur(c.istSum), c.verbrauch + " % des Budgets" + (c.abweichungPlan !== null ? ", " + (c.abweichungPlan > 0 ? "+" : "") + PMO.eur(c.abweichungPlan) + " gegen Plan" : "")),
      tile("Burn-Rate", c.burn === null ? "–" : PMO.eur(c.burn), "pro Monat, Schnitt der letzten 3 Monate"),
      tile("Reichweite", c.reichweite === null ? "–" : c.reichweite.toFixed(1).replace(".", ",") + " Monate", "Restbudget ÷ Burn-Rate"),
      tile("Prognose bis Ende", c.prognose === null ? "–" : PMO.eur(c.prognose), c.prognoseProzent === null ? "" : c.prognoseProzent + " % des Budgets" + (c.prognoseManuell ? " (manuell)" : ""), cls)));
    content.appendChild(h("div.card.mt", h("h3", "Burn-Kurve (kumuliert)"), chart(c),
      h("p.legend.small.muted", h("span.lg-k.lg-plan"), " Plan ", h("span.lg-k.lg-ist"), " Ist ", h("span.lg-k.lg-prog"), " Prognose (gestrichelt) ", h("span.lg-k.lg-frei"), " Freigabe")));
    content.appendChild(h("section.mt", { "aria-labelledby": "bm-h" }, h("h3#bm-h", "Monatswerte"), monthTable(db, ini, c, ctx)));
  };
})();
