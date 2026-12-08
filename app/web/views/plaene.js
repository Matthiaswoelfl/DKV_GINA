/* Pläne (I-2): Zeilen für Gantt je Initiative und übergreifend. Liest nur, nichts wird zusätzlich gepflegt. */
(function () {
  "use strict";
  var PMO = window.PMO, h = PMO.h;
  var open = {};   // aufgeklappte Zeilen ("ini:ID", "ws:ID")

  function toDate(s) { var p = PMO.parseTermin(s); return p ? p.start : null; }
  function mid(m) { var p = PMO.parseTermin(m.termin); return p ? new Date((p.start.getTime() + p.end.getTime()) / 2) : null; }
  function fmt(d) { return PMO.formatTermin(d); }
  function barCls(status) { return "st-" + (status || "im-plan"); }

  function msMark(m) {
    var txt = PMO.formatTermin(m.termin) + ": " + m.titel + " (" + PMO.msStateText(m) + (m.managementRelevant ? ", Management" : "") + ")";
    return { date: mid(m), href: "#/initiative/" + m.initiativeId + "/plan?ms=" + m.id, node: PMO.msMark(m), text: txt };
  }
  function msMarks(list) { return list.filter(function (m) { return mid(m); }).map(msMark); }

  function taskRow(cfg, a, ini, level) {
    var d = a.faellig ? toDate(a.faellig) : null;
    var st = cfg.aufgabenStatus.filter(function (s) { return s.id === a.status; })[0];
    var txt = (a.jiraKey ? a.jiraKey + " · " : "") + a.titel + " (" + (st ? st.name : a.status) + (a.faellig ? ", fällig " + fmt(a.faellig) : "") + ")";
    return {
      level: level, label: a.titel, sub: (a.jiraKey ? a.jiraKey + " · " : "") + (a.verantwortlich || "–"),
      href: "#/initiative/" + ini.id + "/workstreams/" + a.workstreamId, pill: PMO.taskPill(cfg, a.status), cls: "g-taskrow",
      marks: d ? [{ date: d, node: h("span.g-task." + a.status + (PMO.taskOverdue(a) ? ".over" : ""), { "aria-hidden": "true" }), text: txt, href: "#/initiative/" + ini.id + "/workstreams/" + a.workstreamId }] : []
    };
  }

  function wsRows(db, cfg, ini, w, marksList, level) {
    var p = PMO.wsProgress(db, w), tasks = PMO.aufgabenOf(db, w.id), key = "ws:" + w.id;
    var s = toDate(w.start), e = toDate(w.ende);
    var txt = "Workstream " + w.titel + ", " + fmt(w.start) + " bis " + fmt(w.ende) + ", Fortschritt " + (p.pct === null ? "nicht berechenbar" : p.pct + " %") + ", Status " + PMO.statusName(cfg, w.status);
    var rows = [{
      level: level, label: w.titel, sub: (w.verantwortlich || "–") + " · " + (p.pct === null ? "kein Fortschritt" : p.pct + " %" + (p.geschaetzt ? " (geschätzt)" : "")),
      href: "#/initiative/" + ini.id + "/workstreams/" + w.id, pill: PMO.statusPill(cfg, w.status),
      toggle: tasks.length ? { open: !!open[key], fn: function () { open[key] = !open[key]; PMO.ctx.rerender(); } } : null,
      bar: s && e ? { start: s, end: e, pct: p.pct, cls: barCls(w.status), text: txt, href: "#/initiative/" + ini.id + "/workstreams/" + w.id } : null,
      marks: msMarks(marksList)
    }];
    if (open[key]) tasks.forEach(function (a) { rows.push(taskRow(cfg, a, ini, level + 1)); });
    return rows;
  }

  /* Spanne einer Initiative aus Workstreams (sonst Meilensteinen) */
  function span(db, ini) {
    var lo = null, hi = null;
    function take(a, b) { if (a && (!lo || a < lo)) lo = a; if (b && (!hi || b > hi)) hi = b; }
    PMO.workstreamsOf(db, ini.id).forEach(function (w) { take(toDate(w.start), toDate(w.ende)); });
    if (!lo) PMO.milestonesOf(db, ini.id).forEach(function (m) { var p = PMO.parseTermin(m.termin); if (p) take(p.start, p.end); });
    return lo ? { start: lo, end: hi } : null;
  }

  /* Plan einer Initiative: Zeitraum folgt den Daten */
  PMO.ganttInitiative = function (db, ini, cfg) {
    var wss = PMO.workstreamsOf(db, ini.id), ms = PMO.milestonesOf(db, ini.id);
    var lo = PMO.addMonths(PMO.monthKey(PMO.today()), -1), hi = PMO.addMonths(PMO.monthKey(PMO.today()), 5);
    function widen(d) { if (!d) return; var k = PMO.monthKey(d); if (k < lo) lo = k; if (k > hi) hi = k; }
    wss.forEach(function (w) { widen(toDate(w.start)); widen(toDate(w.ende)); });
    ms.forEach(function (m) { var p = PMO.parseTermin(m.termin); if (p) { widen(p.start); widen(p.end); } });
    var months = 1; while (PMO.addMonths(lo, months - 1) < hi) months++;
    months = Math.min(months, 48);

    var byWs = {}, free = [];
    ms.forEach(function (m) { if (m.workstreamId && wss.some(function (w) { return w.id === m.workstreamId; })) (byWs[m.workstreamId] = byWs[m.workstreamId] || []).push(m); else free.push(m); });
    var rows = [];
    wss.forEach(function (w) { rows = rows.concat(wsRows(db, cfg, ini, w, byWs[w.id] || [], 0)); });
    if (free.length) rows.push({ level: 0, label: "Ohne Workstream", sub: free.length + " Meilenstein" + (free.length === 1 ? "" : "e"), marks: msMarks(free), cls: "g-free" });
    if (!rows.length) return PMO.empty("Noch nichts zu planen.", "Legen Sie Workstreams oder Meilensteine an, dann erscheint hier der Plan.");
    return h("div", PMO.ganttLegend(), PMO.gantt({ fromKey: lo, months: months, rows: rows, label: "Workstream", caption: "Plan der Initiative " + ini.titel }));
  };

  /* Übergreifender Plan: Initiative → Workstream → Aufgabe, aufklappbar */
  PMO.ganttPortfolio = function (db, cfg, inis, F, fromKey, months) {
    var wsFilter = !!(F.resp || F.wsStatus);
    var rows = [];
    inis.forEach(function (ini) {
      var wss = PMO.workstreamsOf(db, ini.id).filter(function (w) { return (!F.resp || w.verantwortlich === F.resp) && (!F.wsStatus || w.status === F.wsStatus); });
      var okWs = {}; wss.forEach(function (w) { okWs[w.id] = true; });
      if (wsFilter && !wss.length) return;
      var ms = PMO.milestonesOf(db, ini.id).filter(function (m) {
        if (F.onlyMgmt && !m.managementRelevant) return false;
        if (wsFilter) return !!m.workstreamId && okWs[m.workstreamId];
        return true;
      });
      var key = "ini:" + ini.id, isOpen = !!open[key];
      var sp = span(db, ini), pct = PMO.iniProgress(db, ini.id);
      var byWs = {}, free = [];
      ms.forEach(function (m) { if (isOpen && m.workstreamId && okWs[m.workstreamId]) (byWs[m.workstreamId] = byWs[m.workstreamId] || []).push(m); else free.push(m); });
      var txt = "Initiative " + ini.titel + ", Fortschritt " + (pct === null ? "nicht berechenbar" : pct + " %") + ", Status " + PMO.statusName(cfg, ini.status);
      rows.push({
        level: 0, label: ini.titel, sub: pct === null ? "kein Fortschritt" : pct + " %",
        href: "#/initiative/" + ini.id + "/plan", pill: PMO.statusPill(cfg, ini.status), cls: "g-ini",
        toggle: wss.length ? { open: isOpen, fn: function () { open[key] = !open[key]; PMO.ctx.rerender(); } } : null,
        bar: sp ? { start: sp.start, end: sp.end, pct: pct, cls: barCls(ini.status), text: txt, href: "#/initiative/" + ini.id + "/plan" } : null,
        marks: msMarks(free)
      });
      if (isOpen) wss.forEach(function (w) { rows = rows.concat(wsRows(db, cfg, ini, w, byWs[w.id] || [], 1)); });
    });
    if (!rows.length) return PMO.empty("Keine Einträge für diese Auswahl.", "Passen Sie die Filter an.");
    return h("div", PMO.ganttLegend(), PMO.gantt({ fromKey: fromKey, months: months, rows: rows, label: "Initiative / Workstream", caption: "Übergreifender Projektplan",
      vlines: (db.vositermine || []).map(function (v) { var p = PMO.parseTermin(v.datum); return { date: p.start, label: "VoSi " + PMO.formatTermin(v.datum).slice(0, 5) + ".", text: v.titel + ", " + PMO.formatTermin(v.datum) }; }) }));
  };

  PMO.resetPlaene = function () { open = {}; };
  PMO.setAllOpen = function (inis, on) { open = {}; if (on) inis.forEach(function (i) { open["ini:" + i.id] = true; }); };
})();
