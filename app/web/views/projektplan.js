/* V3 Aggregierter Projektplan – liest nur aus dem Meilensteinbestand (keine eigene Pflege) */
(function () {
  "use strict";
  var PMO = window.PMO, h = PMO.h;
  var F = { onlyMgmt: false, hf: "", ini: "", status: "", resp: "", wsStatus: "", range: "12", mode: "gantt" };
  PMO.projektplanFilter = F;
  var saved = PMO.sicht.get("projektplan", null);
  if (saved && typeof saved === "object") Object.keys(F).forEach(function (k) { if (typeof saved[k] === typeof F[k]) F[k] = saved[k]; });
  PMO.resetProjektplanSicht = function () { var d = { onlyMgmt: false, hf: "", ini: "", status: "", resp: "", wsStatus: "", range: "12", mode: "gantt" }; Object.keys(d).forEach(function (k) { F[k] = d[k]; }); PMO.sicht.set("projektplan", d); };

  function chip(label, on, fn) { return h("button.chip", { type: "button", "aria-pressed": String(on), onclick: fn }, label); }
  function sel(id, label, value, options, onchange) {
    var s = h("select", { id: id, onchange: function () { onchange(s.value); } },
      options.map(function (o) { return h("option", { value: o.value, selected: String(o.value) === String(value) }, o.label); }));
    return h("div.fl", h("label", { for: id }, label), s);
  }

  PMO.viewProjektplan = function (root, ctx) {
    var db = ctx.db, cfg = db.stammwerte;
    PMO.sicht.set("projektplan", F);
    var byId = {};
    db.initiativen.forEach(function (i) { byId[i.id] = i; });

    var nowKey = PMO.monthKey(PMO.today());
    var startKey = PMO.addMonths(nowKey, -1);
    var nMonths = F.range === "alle" ? 24 : +F.range;
    var months = []; for (var k = 0; k < nMonths; k++) months.push(PMO.addMonths(startKey, k));
    var endKey = months[months.length - 1];

    var inis = db.initiativen.filter(function (i) {
      return i.aktiv && (!F.hf || i.handlungsfeld === F.hf) && (!F.ini || i.id === F.ini) && (!F.status || i.status === F.status);
    });
    var iniSet = {}; inis.forEach(function (i) { iniSet[i.id] = true; });
    var all = db.meilensteine.filter(function (m) { return iniSet[m.initiativeId] && (!F.onlyMgmt || m.managementRelevant); });
    var inRange = [], outside = 0;
    all.forEach(function (m) {
      var p = PMO.parseTermin(m.termin);
      if (!p) { inRange.push(m); return; }
      (p.key >= startKey && p.key <= endKey) ? inRange.push(m) : outside++;
    });
    var shown = F.mode === "liste" ? all : inRange;

    var filters = h("div.filters", { role: "group", "aria-label": "Filter" },
      chip("Nur Management", F.onlyMgmt, function () { F.onlyMgmt = !F.onlyMgmt; ctx.rerender(); }),
      sel("fl-hf", "Handlungsfeld", F.hf, [{ value: "", label: "Alle" }].concat(cfg.handlungsfelder.map(function (x) { return { value: x, label: x }; })), function (v) { F.hf = v; ctx.rerender(); }),
      sel("fl-ini", "Initiative", F.ini, [{ value: "", label: "Alle" }].concat(db.initiativen.filter(function (i) { return i.aktiv; }).map(function (i) { return { value: i.id, label: i.titel }; })), function (v) { F.ini = v; ctx.rerender(); }),
      sel("fl-st", "Status der Initiative", F.status, [{ value: "", label: "Alle" }].concat(cfg.status.map(function (s) { return { value: s.id, label: s.name }; })), function (v) { F.status = v; ctx.rerender(); }),
      sel("fl-range", "Zeitraum", F.range, [{ value: "6", label: "6 Monate" }, { value: "12", label: "12 Monate" }, { value: "alle", label: "24 Monate" }], function (v) { F.range = v; ctx.rerender(); }));

    var resps = []; (db.workstreams || []).forEach(function (w) { if (w.verantwortlich && resps.indexOf(w.verantwortlich) < 0) resps.push(w.verantwortlich); }); resps.sort();
    if (F.mode === "gantt") {
      filters.appendChild(sel("fl-resp", "Verantwortlich (Workstream)", F.resp, [{ value: "", label: "Alle" }].concat(resps.map(function (x) { return { value: x, label: x }; })), function (v) { F.resp = v; ctx.rerender(); }));
      filters.appendChild(sel("fl-wsst", "Status (Workstream)", F.wsStatus, [{ value: "", label: "Alle" }].concat(cfg.status.map(function (x) { return { value: x.id, label: x.name }; })), function (v) { F.wsStatus = v; ctx.rerender(); }));
    }
    var modes = h("div.seg", { role: "group", "aria-label": "Darstellung" },
      chip("Gantt", F.mode === "gantt", function () { F.mode = "gantt"; ctx.rerender(); }),
      chip("Monatsraster", F.mode === "zeit", function () { F.mode = "zeit"; ctx.rerender(); }),
      chip("Liste", F.mode === "liste", function () { F.mode = "liste"; ctx.rerender(); }));

    var legend = F.mode === "gantt" ? null : h("p.legend.small.muted", { "aria-label": "Legende" },
      h("span.mk.mgmt.open"), " Management ", h("span.mk.open"), " sonstige ", h("span.mk.done"), " erreicht ", h("span.mk.over"), " überfällig. Raute = für das Management markiert.");

    var body;
    var tools = null;
    if (F.mode === "gantt") {
      body = PMO.ganttPortfolio(db, cfg, inis, F, startKey, nMonths);
      tools = h("p.gtools", h("button.btn.sm.ghost", { type: "button", onclick: function () { PMO.setAllOpen(inis, true); ctx.rerender(); } }, "Alle aufklappen"),
        h("button.btn.sm.ghost", { type: "button", onclick: function () { PMO.setAllOpen(inis, false); ctx.rerender(); } }, "Alle einklappen"));
    } else if (!shown.length) body = PMO.empty("Keine Meilensteine für diese Auswahl.", "Passen Sie die Filter an oder markieren Sie Meilensteine in einer Initiative für das Management.");
    else if (F.mode === "liste") body = listView(shown, byId, cfg);
    else body = timeline(inis, inRange, months, nowKey, cfg);

    function csvListe() {
      return [["Termin", "Meilenstein", "Initiative", "Handlungsfeld", "Phase", "Für Management", "Status", "Verschiebung in Tagen"],
        shown.slice().sort(PMO.sortByTermin).map(function (m) { var i = byId[m.initiativeId] || {}; return [PMO.formatTermin(m.termin), m.titel, i.titel || "", i.handlungsfeld || "", m.phase + " – " + PMO.phaseName(cfg, m.phase), m.managementRelevant ? "ja" : "nein", PMO.msStateText(m), PMO.msShift(m)]; })];
    }
    root.appendChild(h("section", h("div.page-head", h("h1", "Projektplan"), h("div.head-r", F.mode === "liste" && shown.length ? PMO.csvButton("Liste als CSV exportieren", "projektplan", csvListe) : null, modes)),
      h("p.muted", "Alle Meilensteine der aktiven Initiativen. Hier wird nichts gepflegt: Änderungen erfolgen in der jeweiligen Initiative."),
      filters, tools, legend,
      F.mode === "zeit" && outside ? h("p.small.muted", outside + " Meilenstein" + (outside === 1 ? " liegt" : "e liegen") + " außerhalb des gewählten Zeitraums (" + PMO.monthLabel(startKey) + " bis " + PMO.monthLabel(endKey) + ").") : null,
      body));
  };

  function msLink(m, cfg) {
    var txt = PMO.formatTermin(m.termin) + ": " + m.titel + " (" + PMO.msStateText(m) + (m.managementRelevant ? ", Management" : "") + ")";
    return h("a.tl-ms", { href: "#/initiative/" + m.initiativeId + "/plan?ms=" + m.id, title: txt, "aria-label": txt }, PMO.msMark(m), h("span.tl-t", m.titel));
  }

  function timeline(inis, ms, months, nowKey, cfg) {
    var head = h("tr", h("th.sticky", { scope: "col" }, "Initiative"), months.map(function (k) {
      return h("th" + (k === nowKey ? ".now" : ""), { scope: "col" }, PMO.monthLabel(k), k === nowKey ? h("span.now-l", "heute") : null);
    }));
    var rows = inis.map(function (i) {
      var mine = ms.filter(function (m) { return m.initiativeId === i.id; });
      var noDate = mine.filter(function (m) { return !PMO.parseTermin(m.termin); });
      return h("tr", h("th.sticky", { scope: "row" }, h("a", { href: "#/initiative/" + i.id }, i.titel), h("br"), h("span.small.muted", i.handlungsfeld)),
        months.map(function (k, idx) {
          var here = mine.filter(function (m) { var p = PMO.parseTermin(m.termin); return p && p.key === k; }).sort(PMO.sortByTermin);
          if (idx === 0) here = here.concat(noDate);
          return h("td" + (k === nowKey ? ".now" : ""), here.map(function (m) { return msLink(m, cfg); }));
        }));
    });
    return h("div.tl-wrap", { role: "region", "aria-label": "Projektplan nach Monaten", tabindex: "0" }, h("table.tl", h("thead", head), h("tbody", rows)));
  }

  function listView(ms, byId, cfg) {
    var rows = ms.slice().sort(PMO.sortByTermin).map(function (m) {
      var i = byId[m.initiativeId] || {};
      return h("tr", h("td.nowrap", PMO.formatTermin(m.termin)),
        h("td", h("a", { href: "#/initiative/" + m.initiativeId + "/plan?ms=" + m.id }, m.titel)),
        h("td", i.titel), h("td", i.handlungsfeld), h("td", m.phase + " – " + PMO.phaseName(cfg, m.phase)),
        h("td", m.managementRelevant ? "Ja" : "–"),
        h("td", h("span.ms-state." + (m.status === "erreicht" ? "done" : PMO.isOverdue(m) ? "over" : "open"), PMO.msMark(m), " " + PMO.msStateText(m))));
    });
    return h("div.card.tablecard", h("table.tbl", h("thead", h("tr", ["Termin", "Meilenstein", "Initiative", "Handlungsfeld", "Phase", "Management", "Status"].map(function (t) { return h("th", { scope: "col" }, t); }))), h("tbody", rows)));
  }
})();
