/* Fachlogik: Termine, Validierung, abgeleitete Werte. Keine Oberfläche, kein Speicher.
   Regel gegen Doppelpflege: Abgeleitetes (nächster Meilenstein, überfällig, Phase x/6) wird hier berechnet, nie gespeichert. */
(function () {
  "use strict";
  var PMO = (window.PMO = window.PMO || {});
  var MONATE = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"];

  PMO.today = function () { return new Date(); };
  PMO.MONATE = MONATE;

  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function dayStart(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }

  /* ISO-Kalenderwoche: Montag der Woche */
  function isoWeekMonday(y, w) {
    var jan4 = new Date(y, 0, 4);
    var dow = (jan4.getDay() + 6) % 7;
    var mon = new Date(y, 0, 4 - dow + (w - 1) * 7);
    return mon;
  }

  /* Termin als Text: "2027-02" (Monat) · "2027-W05" (KW) · "2027-02-18" (Tag). Liefert null, wenn ungültig. */
  PMO.parseTermin = function (t) {
    if (typeof t !== "string") return null;
    var m;
    if ((m = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(t))) {
      var y = +m[1], mo = +m[2];
      return { kind: "monat", start: new Date(y, mo - 1, 1), end: new Date(y, mo, 0), key: y + "-" + pad(mo) };
    }
    if ((m = /^(\d{4})-W(0[1-9]|[1-4]\d|5[0-3])$/.exec(t))) {
      var mon = isoWeekMonday(+m[1], +m[2]);
      var sun = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + 6);
      var thu = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + 3);
      return { kind: "kw", start: mon, end: sun, key: thu.getFullYear() + "-" + pad(thu.getMonth() + 1) };
    }
    if ((m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(t))) {
      var d = new Date(+m[1], +m[2] - 1, +m[3]);
      if (d.getFullYear() !== +m[1] || d.getMonth() !== +m[2] - 1 || d.getDate() !== +m[3]) return null;
      return { kind: "tag", start: d, end: d, key: m[1] + "-" + m[2] };
    }
    return null;
  };

  PMO.formatTermin = function (t) {
    var p = PMO.parseTermin(t);
    if (!p) return "Termin offen";
    if (p.kind === "monat") return MONATE[p.start.getMonth()] + " " + p.start.getFullYear();
    if (p.kind === "kw") return "KW " + t.slice(6) + "/" + t.slice(0, 4);
    return pad(p.start.getDate()) + "." + pad(p.start.getMonth() + 1) + "." + p.start.getFullYear();
  };

  PMO.dayKey = function (d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); };
  PMO.monthKey = function (d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1); };
  PMO.monthLabel = function (key) { var p = key.split("-"); return MONATE[+p[1] - 1] + " " + p[0]; };
  PMO.addMonths = function (key, n) {
    var p = key.split("-"); var d = new Date(+p[0], +p[1] - 1 + n, 1); return PMO.monthKey(d);
  };

  PMO.isOverdue = function (m) {
    var p = PMO.parseTermin(m.termin);
    return !!p && m.status === "offen" && p.end < dayStart(PMO.today());
  };

  /* Pflichtfelder und Wertebereiche. cfg = Stammwerte. Liefert {feld: Meldung}. */
  PMO.validateMilestone = function (m, cfg) {
    var e = {};
    if (!m.titel || !String(m.titel).trim()) e.titel = "Bitte einen Titel angeben.";
    else if (String(m.titel).length > 200) e.titel = "Der Titel ist zu lang (höchstens 200 Zeichen).";
    if (!m.termin) e.termin = "Bitte einen Termin angeben.";
    else if (!PMO.parseTermin(m.termin)) e.termin = "Der Termin ist ungültig.";
    var ph = +m.phase;
    if (!ph || !cfg.phasen.some(function (p) { return p.nr === ph; })) e.phase = "Bitte eine Phase wählen.";
    if (!cfg.meilensteinStatus.some(function (s) { return s.id === m.status; })) e.status = "Bitte einen Status wählen.";
    if (!m.initiativeId) e.initiativeId = "Der Meilenstein gehört zu keiner Initiative.";
    return e;
  };

  PMO.validateInitiative = function (i, cfg) {
    var e = {};
    if (!i.titel || !String(i.titel).trim()) e.titel = "Bitte einen Titel angeben.";
    if (!cfg.status.some(function (s) { return s.id === i.status; })) e.status = "Bitte einen Status wählen.";
    if (i.status !== "im-plan" && !(i.statusBegruendung && String(i.statusBegruendung).trim()))
      e.statusBegruendung = "Bei „Beobachten“ und „Kritisch“ bitte eine Begründung angeben.";
    if (!cfg.phasen.some(function (p) { return p.nr === +i.phase; })) e.phase = "Bitte eine Phase wählen.";
    if (i.fertigstellung && !PMO.parseTermin(i.fertigstellung)) e.fertigstellung = "Der Termin ist ungültig.";
    return e;
  };

  PMO.hasErrors = function (e) { return Object.keys(e).length > 0; };

  PMO.phaseName = function (cfg, nr) {
    var p = cfg.phasen.filter(function (x) { return x.nr === +nr; })[0];
    return p ? p.name : "–";
  };
  PMO.statusName = function (cfg, id) {
    var s = cfg.status.filter(function (x) { return x.id === id; })[0];
    return s ? s.name : id;
  };

  PMO.sortByTermin = function (a, b) {
    var pa = PMO.parseTermin(a.termin), pb = PMO.parseTermin(b.termin);
    var ta = pa ? pa.start.getTime() : Infinity, tb = pb ? pb.start.getTime() : Infinity;
    return ta - tb || String(a.titel).localeCompare(String(b.titel), "de");
  };

  PMO.milestonesOf = function (db, initiativeId) {
    return db.meilensteine.filter(function (m) { return m.initiativeId === initiativeId; }).sort(PMO.sortByTermin);
  };

  /* Nächster offener Meilenstein einer Initiative (abgeleitet) */
  PMO.nextMilestone = function (db, initiativeId) {
    return PMO.milestonesOf(db, initiativeId).filter(function (m) { return m.status === "offen"; })[0] || null;
  };

  /* Management-Meilensteine der aktiven Initiativen: offen, überfällig oder fällig innerhalb von `monate` Monaten */
  PMO.upcomingManagement = function (db, monate) {
    var t0 = dayStart(PMO.today());
    var limit = new Date(t0.getFullYear(), t0.getMonth() + monate + 1, 0);
    var active = {};
    db.initiativen.forEach(function (i) { if (i.aktiv) active[i.id] = i; });
    return db.meilensteine.filter(function (m) {
      if (!m.managementRelevant || m.status !== "offen" || !active[m.initiativeId]) return false;
      var p = PMO.parseTermin(m.termin);
      return !!p && p.start <= limit;
    }).sort(PMO.sortByTermin);
  };

  PMO.parseListe = function (s) {
    return String(s || "").split(",").map(function (x) { return x.trim(); }).filter(Boolean);
  };

  /* ---------- Workstreams und Aufgaben ---------- */
  function isDay(s) { var p = PMO.parseTermin(s); return !!p && p.kind === "tag"; }
  PMO.isDay = isDay;

  PMO.validateRisiko = function (r, cfg) {
    var e = {}, ok = function (v) { return /^[1-5]$/.test(String(v)); };
    if (!r.titel || !String(r.titel).trim()) e.titel = "Bitte einen Titel angeben.";
    else if (String(r.titel).length > 200) e.titel = "Der Titel ist zu lang (höchstens 200 Zeichen).";
    if (!r.initiativeId) e.initiativeId = "Die Initiative existiert nicht.";
    if (cfg.risikoKategorien.indexOf(r.kategorie) < 0) e.kategorie = "Bitte eine Kategorie wählen.";
    if (!ok(r.wahrscheinlichkeit)) e.wahrscheinlichkeit = "Bitte eine Stufe von 1 bis 5 wählen.";
    if (!ok(r.auswirkung)) e.auswirkung = "Bitte eine Stufe von 1 bis 5 wählen.";
    if (!cfg.risikoStatus.some(function (s) { return s.id === r.status; })) e.status = "Bitte einen Status wählen.";
    if (r.frist && !isDay(r.frist)) e.frist = "Das Datum ist ungültig.";
    return e;
  };
  PMO.validateWorkstream = function (w, cfg) {
    var e = {};
    if (!w.titel || !String(w.titel).trim()) e.titel = "Bitte einen Titel angeben.";
    if (!w.start || !isDay(w.start)) e.start = "Bitte einen gültigen Starttermin angeben.";
    if (!w.ende || !isDay(w.ende)) e.ende = "Bitte einen gültigen Endtermin angeben.";
    else if (!e.start && w.ende < w.start) e.ende = "Das Ende liegt vor dem Start.";
    if (!cfg.status.some(function (s) { return s.id === w.status; })) e.status = "Bitte einen Status wählen.";
    if (!cfg.fortschrittsmodi.some(function (m) { return m.id === w.fortschrittsmodus; })) e.fortschrittsmodus = "Bitte eine Methode wählen.";
    if (w.fortschrittsmodus === "manuell") {
      var v = w.fortschrittManuell;
      if (v === null || v === "" || v === undefined || isNaN(+v) || +v < 0 || +v > 100 || Math.round(+v) !== +v) e.fortschrittManuell = "Bitte eine ganze Zahl von 0 bis 100 angeben.";
    }
    if (!w.initiativeId) e.initiativeId = "Der Workstream gehört zu keiner Initiative.";
    return e;
  };

  PMO.validateAufgabe = function (a, cfg) {
    var e = {};
    if (!a.titel || !String(a.titel).trim()) e.titel = "Bitte einen Titel angeben.";
    if (!a.workstreamId) e.workstreamId = "Die Aufgabe gehört zu keinem Workstream.";
    if (!cfg.aufgabenStatus.some(function (s) { return s.id === a.status; })) e.status = "Bitte einen Status wählen.";
    if (a.faellig && !isDay(a.faellig)) e.faellig = "Das Datum ist ungültig.";
    if (a.jiraKey && !/^[A-Z][A-Z0-9]+-\d+$/.test(a.jiraKey)) e.jiraKey = "Jira-Schlüssel wie ABC-123 angeben.";
    if (a.jiraUrl && !/^https:\/\/[^\s]{1,300}$/.test(a.jiraUrl)) e.jiraUrl = "Bitte eine Adresse mit https:// angeben.";
    return e;
  };

  PMO.workstreamsOf = function (db, iniId) {
    return (db.workstreams || []).filter(function (w) { return w.initiativeId === iniId; })
      .sort(function (a, b) { return a.start < b.start ? -1 : a.start > b.start ? 1 : 0; });
  };
  PMO.aufgabenOf = function (db, wsId) {
    return (db.aufgaben || []).filter(function (a) { return a.workstreamId === wsId; });
  };
  PMO.taskOverdue = function (a) {
    var p = a.faellig && PMO.parseTermin(a.faellig);
    return !!p && a.status !== "erledigt" && p.end < dayStart(PMO.today());
  };

  /* Fortschritt eines Workstreams (abgeleitet): aus Aufgaben oder manuell geschätzt. pct = null, wenn nicht berechenbar */
  PMO.wsProgress = function (db, ws) {
    var tasks = PMO.aufgabenOf(db, ws.id);
    var done = tasks.filter(function (a) { return a.status === "erledigt"; }).length;
    if (ws.fortschrittsmodus === "manuell") return { pct: +ws.fortschrittManuell || 0, done: done, total: tasks.length, geschaetzt: true };
    return { pct: tasks.length ? Math.round(100 * done / tasks.length) : null, done: done, total: tasks.length, geschaetzt: false };
  };

  /* Fortschritt einer Initiative: Schnitt der Workstreams, gewichtet nach Dauer in Tagen */
  PMO.iniProgress = function (db, iniId) {
    var sum = 0, wsum = 0;
    PMO.workstreamsOf(db, iniId).forEach(function (w) {
      var p = PMO.wsProgress(db, w);
      if (p.pct === null) return;
      var ps = PMO.parseTermin(w.start), pe = PMO.parseTermin(w.ende);
      var days = ps && pe ? Math.max(1, Math.round((pe.start - ps.start) / 86400000) + 1) : 1;
      sum += p.pct * days; wsum += days;
    });
    return wsum ? Math.round(sum / wsum) : null;
  };

  PMO.taskCounts = function (db, wsId) {
    var t = PMO.aufgabenOf(db, wsId);
    return {
      total: t.length,
      offen: t.filter(function (a) { return a.status !== "erledigt"; }).length,
      blockiert: t.filter(function (a) { return a.status === "blockiert"; }).length,
      ueberfaellig: t.filter(PMO.taskOverdue).length
    };
  };

  /* ---------- I-3: Soll, Abweichung, Ampel-Vorschläge, Meilenstein-Trend (alles abgeleitet) ---------- */
  var DEF = { fortschrittGelb: -10, fortschrittRot: -25, ueberfaelligGelb: 1, ueberfaelligRot: 2, verschiebungGelbTage: 14, verschiebungRotTage: 60, risikoMittelAb: 7, risikoHochAb: 15, budgetGelbProzent: 100, budgetRotProzent: 110, berichtVeraltetTage: 30 };
  function sw(cfg) { return Object.assign({}, DEF, (cfg && cfg.schwellen) || {}); }

  /* Soll-Fortschritt in %: verstrichener Anteil der Zeit zwischen start und ende */
  PMO.sollPct = function (start, ende, now) {
    var ps = PMO.parseTermin(start), pe = PMO.parseTermin(ende);
    if (!ps || !pe) return null;
    var t = dayStart(now || PMO.today()), a = ps.start, b = new Date(pe.end.getTime() + 86400000);
    if (t <= a) return 0;
    if (t >= b) return 100;
    return Math.round(100 * (t - a) / (b - a));
  };
  PMO.wsSoll = function (ws) { return PMO.sollPct(ws.start, ws.ende); };
  PMO.iniSoll = function (db, iniId) {
    var sum = 0, wsum = 0;
    PMO.workstreamsOf(db, iniId).forEach(function (w) {
      if (PMO.wsProgress(db, w).pct === null) return;
      var s = PMO.wsSoll(w); if (s === null) return;
      var ps = PMO.parseTermin(w.start), pe = PMO.parseTermin(w.ende);
      var days = Math.max(1, Math.round((pe.start - ps.start) / 86400000) + 1);
      sum += s * days; wsum += days;
    });
    return wsum ? Math.round(sum / wsum) : null;
  };
  PMO.abweichung = function (ist, soll) { return ist === null || ist === undefined || soll === null || soll === undefined ? null : ist - soll; };
  PMO.fortschrittAmpel = function (dev, cfg) {
    if (dev === null) return null;
    var t = sw(cfg);
    return dev >= t.fortschrittGelb ? "im-plan" : dev >= t.fortschrittRot ? "beobachten" : "kritisch";
  };

  /* Verschiebung eines Meilensteins in Tagen gegenüber dem Basistermin (0 = nicht verschoben oder unbekannt) */
  PMO.msShift = function (m) {
    var a = PMO.parseTermin(m.termin), b = PMO.parseTermin(m.terminBasis || m.termin);
    return a && b ? Math.round((a.end - b.end) / 86400000) : 0;
  };

  /* Ampeln je Dimension; nur Vorschlag, der Status der Initiative bleibt manuell */
  PMO.ampeln = function (db, ini, cfg) {
    var t = sw(cfg), ms = PMO.milestonesOf(db, ini.id);
    var overdue = ms.filter(PMO.isOverdue).length;
    var shift = 0; ms.forEach(function (m) { if (m.status === "offen") shift = Math.max(shift, PMO.msShift(m)); });
    var zeit = overdue >= t.ueberfaelligRot || shift >= t.verschiebungRotTage ? "kritisch"
      : overdue >= t.ueberfaelligGelb || shift >= t.verschiebungGelbTage ? "beobachten" : "im-plan";
    var ist = PMO.iniProgress(db, ini.id), soll = PMO.iniSoll(db, ini.id), dev = PMO.abweichung(ist, soll);
    var fort = PMO.fortschrittAmpel(dev, cfg);
    var rank = { "im-plan": 0, "beobachten": 1, "kritisch": 2 }, ids = ["im-plan", "beobachten", "kritisch"];
    var rs = PMO.riskSummary(db, ini.id, cfg);
    var risiko = rs.level === null ? null : rs.level === "hoch" ? "kritisch" : rs.level === "mittel" ? "beobachten" : "im-plan";
    var bc = PMO.budgetCalc(db, ini, cfg), bud = bc ? bc.ampel : null;
    var worst = Math.max(rank[zeit], fort ? rank[fort] : 0, risiko ? rank[risiko] : 0, bud ? rank[bud] : 0);
    return { budget: bud, risiko: risiko, risikoMax: rs.max, risikoHoch: rs.hoch, zeit: zeit, fortschritt: fort, vorschlag: ids[worst], ist: ist, soll: soll, abweichung: dev, ueberfaellig: overdue, verschiebung: shift };
  };

  /* ---------- I-4: Risiken (Score = Wahrscheinlichkeit x Auswirkung, nie gespeichert) ---------- */
  PMO.risikenOf = function (db, iniId) { return (db.risiken || []).filter(function (r) { return r.initiativeId === iniId; }); };
  PMO.riskScore = function (r) { return (+r.wahrscheinlichkeit || 0) * (+r.auswirkung || 0); };
  PMO.riskLevel = function (score, cfg) {
    var t = sw(cfg);
    return score >= t.risikoHochAb ? "hoch" : score >= t.risikoMittelAb ? "mittel" : "niedrig";
  };
  PMO.riskAktiv = function (r) { return r.status !== "geschlossen"; };
  /* aktive Risiken, höchster Score zuerst; die Reihenfolge ergibt die Nummern in Matrix und Liste */
  PMO.riskRanked = function (db, iniId) {
    return PMO.risikenOf(db, iniId).filter(PMO.riskAktiv).sort(function (a, b) { return PMO.riskScore(b) - PMO.riskScore(a) || (a.id < b.id ? -1 : 1); });
  };
  PMO.riskSummary = function (db, iniId, cfg) {
    var act = PMO.riskRanked(db, iniId);
    var max = act.length ? PMO.riskScore(act[0]) : null;
    return {
      aktiv: act.length, max: max, level: max === null ? null : PMO.riskLevel(max, cfg),
      hoch: act.filter(function (r) { return PMO.riskLevel(PMO.riskScore(r), cfg) === "hoch"; }).length,
      ohneMassnahme: act.filter(function (r) { return !r.massnahme || !String(r.massnahme).trim(); }).length
    };
  };

  /* ---------- I-5: Budget und Burn (alles abgeleitet aus Budget und Monatswerten) ---------- */
  function num(v) { return v === null || v === undefined || v === "" || isNaN(+v) ? null : +v; }
  PMO.eur = function (n) { return n === null || n === undefined ? "–" : Math.round(n).toLocaleString("de-DE") + " €"; };
  PMO.budgetOf = function (db, iniId) { return (db.budgets || []).filter(function (b) { return b.initiativeId === iniId; })[0] || null; };
  PMO.budgetwerteOf = function (db, iniId) {
    return (db.budgetwerte || []).filter(function (w) { return w.initiativeId === iniId; }).sort(function (a, b) { return a.monat < b.monat ? -1 : 1; });
  };
  PMO.validateBudget = function (b) {
    var e = {}, f = num(b.freigegeben);
    if (f === null || f <= 0 || f > 1e9) e.freigegeben = "Bitte einen Betrag über 0 angeben.";
    if (b.prognoseManuell !== null && b.prognoseManuell !== undefined && b.prognoseManuell !== "" && (num(b.prognoseManuell) === null || +b.prognoseManuell < 0 || +b.prognoseManuell > 1e9)) e.prognoseManuell = "Bitte einen Betrag von 0 oder mehr angeben.";
    return e;
  };
  PMO.validateBudgetwert = function (w) {
    var e = {};
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(w.monat || "")) e.monat = "Bitte einen Monat wie 2027-02 angeben.";
    ["plan", "ist"].forEach(function (k) {
      var v = w[k];
      if (v !== null && v !== undefined && v !== "" && (num(v) === null || +v < 0 || +v > 1e9)) e[k] = "Bitte einen Betrag von 0 oder mehr angeben.";
    });
    return e;
  };
  /* Monate der Budgetübersicht: alle erfassten Monate, bis Fertigstellung, lückenlos (höchstens 60) */
  PMO.budgetMonths = function (db, ini, extra) {
    var keys = PMO.budgetwerteOf(db, ini.id).map(function (w) { return w.monat; });
    var fp = ini.fertigstellung && PMO.parseTermin(ini.fertigstellung);
    if (fp) keys.push(fp.key);
    var now = PMO.monthKey(PMO.today());
    if (!keys.length) keys = [now, PMO.addMonths(now, 11)];
    keys.sort();
    var lo = keys[0], hi = PMO.addMonths(keys[keys.length - 1], extra || 0), out = [], k = lo;
    while (k <= hi && out.length < 60) { out.push(k); k = PMO.addMonths(k, 1); }
    return out;
  };
  PMO.budgetCalc = function (db, ini, cfg, extra) {
    var b = PMO.budgetOf(db, ini.id);
    if (!b) return null;
    var t = sw(cfg), months = PMO.budgetMonths(db, ini, extra), byM = {};
    PMO.budgetwerteOf(db, ini.id).forEach(function (w) { byM[w.monat] = w; });
    var lastIst = null, firstIst = null;
    months.forEach(function (m) { if (byM[m] && num(byM[m].ist) !== null) { lastIst = m; if (!firstIst) firstIst = m; } });
    var planCum = [], istCum = [], pc = 0, ic = 0;
    months.forEach(function (m) {
      pc += byM[m] ? num(byM[m].plan) || 0 : 0; planCum.push(pc);
      if (lastIst && m <= lastIst) { ic += byM[m] ? num(byM[m].ist) || 0 : 0; istCum.push(ic); } else istCum.push(null);
    });
    var frei = +b.freigegeben, istSum = ic;
    var burn = null, rest = 0;
    if (lastIst) {
      var n = 0, s3 = 0, k;
      for (var i = 0; i < 3; i++) { k = PMO.addMonths(lastIst, -i); if (k < firstIst) break; n++; s3 += byM[k] ? num(byM[k].ist) || 0 : 0; }
      burn = n ? s3 / n : 0;
      rest = months.filter(function (m) { return m > lastIst; }).length;
    }
    var manuell = num(b.prognoseManuell);
    var prognose = manuell !== null ? manuell : (burn === null ? null : istSum + burn * rest);
    var planBisIst = lastIst ? planCum[months.indexOf(lastIst)] : null;
    var proz = prognose === null ? null : Math.round(100 * prognose / frei);
    var ampel = proz === null ? null : proz > t.budgetRotProzent ? "kritisch" : proz > t.budgetGelbProzent ? "beobachten" : "im-plan";
    var prognoseCum = months.map(function (m, i) { return lastIst && m >= lastIst && burn !== null ? istSum + burn * (i - months.indexOf(lastIst)) : null; });
    return {
      budget: b, months: months, planCum: planCum, istCum: istCum, prognoseCum: prognoseCum, lastIst: lastIst, frei: frei, istSum: istSum,
      verbrauch: Math.round(100 * istSum / frei), burn: burn, reichweite: burn ? Math.max(0, (frei - istSum) / burn) : null,
      prognose: prognose, prognoseProzent: proz, prognoseManuell: manuell !== null, restMonate: rest, planBisIst: planBisIst,
      abweichungPlan: planBisIst === null ? null : istSum - planBisIst, ampel: ampel
    };
  };

  /* ---------- I-6: KPIs (Katalog, Zuordnung je Initiative, Messwerte je Monat; alles Weitere abgeleitet) ---------- */
  function zahl(v) { return v === null || v === undefined || v === "" || isNaN(+v) || !isFinite(+v) ? null : +v; }
  PMO.zahl = function (v, einheit) {
    if (v === null || v === undefined) return "–";
    var t = (Math.round(v * 100) / 100).toLocaleString("de-DE", { maximumFractionDigits: 2 });
    return einheit ? t + " " + einheit : t;
  };
  PMO.kpiOf = function (db, id) { return (db.kpis || []).filter(function (k) { return k.id === id; })[0] || null; };
  PMO.kpiwerteOf = function (db, iniId, kpiId) {
    return (db.kpiwerte || []).filter(function (w) { return w.initiativeId === iniId && w.kpiId === kpiId; }).sort(function (a, b) { return a.monat < b.monat ? -1 : 1; });
  };
  PMO.validateKpi = function (k) {
    var e = {}, t = String(k.titel || "").trim();
    if (!t) e.titel = "Bitte einen Namen angeben."; else if (t.length > 100) e.titel = "Der Name ist zu lang (höchstens 100 Zeichen).";
    if (String(k.einheit || "").length > 20) e.einheit = "Die Einheit ist zu lang (höchstens 20 Zeichen).";
    if (k.richtung !== "hoeher" && k.richtung !== "niedriger") e.richtung = "Bitte wählen, ob ein höherer oder niedrigerer Wert besser ist.";
    return e;
  };
  PMO.validateKpiZuordnung = function (z) {
    var e = {};
    if (!z.kpiId) e.kpiId = "Bitte eine KPI wählen.";
    if (zahl(z.ausgangswert) === null) e.ausgangswert = "Bitte eine Zahl angeben.";
    if (zahl(z.zielwert) === null) e.zielwert = "Bitte eine Zahl angeben.";
    else if (zahl(z.ausgangswert) !== null && +z.zielwert === +z.ausgangswert) e.zielwert = "Das Ziel muss sich vom Ausgangswert unterscheiden.";
    if (z.zieltermin && !PMO.parseTermin(z.zieltermin)) e.zieltermin = "Bitte einen Termin wie 2027-06 oder 2027-06-30 angeben.";
    return e;
  };
  PMO.validateKpiwert = function (w) {
    var e = {};
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(w.monat || "")) e.monat = "Bitte einen Monat wie 2026-11 angeben.";
    if (zahl(w.wert) === null || Math.abs(+w.wert) > 1e12) e.wert = "Bitte eine Zahl angeben.";
    return e;
  };
  /* Stand einer zugeordneten KPI: Ist = letzter Messwert; Zielerreichung = Weg vom Ausgangswert zum Ziel in Prozent */
  PMO.kpiCalc = function (db, z) {
    var k = PMO.kpiOf(db, z.kpiId);
    if (!k) return null;
    var w = PMO.kpiwerteOf(db, z.initiativeId, z.kpiId), a = +z.ausgangswert, t = +z.zielwert;
    var last = w.length ? w[w.length - 1] : null, prev = w.length > 1 ? w[w.length - 2] : null;
    var ist = last ? +last.wert : null;
    var pct = ist === null ? null : Math.round(100 * (ist - a) / (t - a));
    var better = k.richtung === "hoeher" ? 1 : -1;
    var trend = last && prev ? (+last.wert === +prev.wert ? 0 : ((+last.wert - +prev.wert) * better > 0 ? 1 : -1)) : null;
    return { kpi: k, zuordnung: z, werte: w, ausgang: a, ziel: t, ist: ist, monat: last ? last.monat : null, pct: pct,
      erreicht: ist !== null && (k.richtung === "hoeher" ? ist >= t : ist <= t), abstand: ist === null ? null : t - ist, trend: trend };
  };
  PMO.kpisOf = function (db, iniId) {
    return (db.kpizuordnungen || []).filter(function (z) { return z.initiativeId === iniId; }).map(function (z) { return PMO.kpiCalc(db, z); })
      .filter(Boolean).sort(function (x, y) { return x.kpi.titel < y.kpi.titel ? -1 : 1; });
  };
  PMO.kpiSummary = function (db, iniId) {
    var l = PMO.kpisOf(db, iniId);
    return { n: l.length, erreicht: l.filter(function (c) { return c.erreicht; }).length, ohneWert: l.filter(function (c) { return c.ist === null; }).length };
  };

  /* ---------- I-7: Steuerung (Statusberichte, Entscheidungen, Abhängigkeiten, Pflegequalität) ---------- */
  function tagOk(t) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(t || "");
    if (!m) return false;
    var d = new Date(+m[1], +m[2] - 1, +m[3]);
    return d.getFullYear() === +m[1] && d.getMonth() === +m[2] - 1 && d.getDate() === +m[3];
  }
  PMO.tagOk = tagOk;
  PMO.tageSeit = function (t) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(t || "");
    if (!m) return null;
    var n = PMO.today();
    return Math.round((new Date(n.getFullYear(), n.getMonth(), n.getDate()) - new Date(+m[1], +m[2] - 1, +m[3])) / 864e5);
  };
  PMO.statusberichteOf = function (db, iniId) {
    return (db.statusberichte || []).filter(function (b) { return b.initiativeId === iniId; }).sort(function (a, b) { return a.datum === b.datum ? (a.id < b.id ? 1 : -1) : (a.datum < b.datum ? 1 : -1); });
  };
  PMO.entscheidungenOf = function (db, iniId) {
    return (db.entscheidungen || []).filter(function (e) { return !iniId || e.initiativeId === iniId; })
      .sort(function (a, b) { var x = a.bis || "9999", y = b.bis || "9999"; return x === y ? (a.id < b.id ? -1 : 1) : (x < y ? -1 : 1); });
  };
  PMO.entscheidungOffen = function (e) { return e.status === "offen"; };
  /* Trend des Status gegenüber dem vorherigen Stand; ohne bekannten Vorgänger kein Trend (nichts raten) */
  PMO.statusTrend = function (cfg, ini) {
    if (!ini.statusVorher) return null;
    var order = { "im-plan": 0, beobachten: 1, kritisch: 2 };
    var a = order[ini.statusVorher], b = order[ini.status];
    if (a === undefined || b === undefined) return null;
    return { art: b < a ? "besser" : b > a ? "schlechter" : "gleich", vorher: PMO.statusName(cfg, ini.statusVorher), seit: b === a ? "" : (ini.statusSeit || "") };
  };
  PMO.entscheidungUeberfaellig = function (e) { return e.status === "offen" && !!e.bis && e.bis < PMO.dayKey(PMO.today()); };
  PMO.abhaengigkeitenOf = function (db, iniId) {
    var all = db.abhaengigkeiten || [];
    return { aus: all.filter(function (a) { return a.initiativeId === iniId; }), ein: all.filter(function (a) { return a.aufInitiativeId === iniId; }) };
  };
  PMO.validateStatusbericht = function (b, cfg) {
    var e = {}, ids = (cfg.status || []).map(function (s) { return s.id; });
    if (!tagOk(b.datum)) e.datum = "Bitte ein Datum angeben.";
    ["ampelZeit", "ampelBudget", "ampelRisiko", "ampelUmfang"].forEach(function (k) { if (ids.indexOf(b[k]) < 0) e[k] = "Bitte eine Ampel wählen."; });
    if (!String(b.zusammenfassung || "").trim()) e.zusammenfassung = "Bitte eine Zusammenfassung schreiben.";
    else if (String(b.zusammenfassung).length > 3000) e.zusammenfassung = "Der Text ist zu lang (höchstens 3000 Zeichen).";
    if (String(b.naechsteSchritte || "").length > 3000) e.naechsteSchritte = "Der Text ist zu lang (höchstens 3000 Zeichen).";
    if (String(b.verfasser || "").length > 100) e.verfasser = "Der Name ist zu lang.";
    return e;
  };
  PMO.validateEntscheidung = function (x) {
    var e = {}, t = String(x.titel || "").trim();
    if (!t) e.titel = "Bitte einen Titel angeben."; else if (t.length > 200) e.titel = "Der Titel ist zu lang (höchstens 200 Zeichen).";
    if (x.status !== "offen" && x.status !== "entschieden") e.status = "Bitte einen Status wählen.";
    if (x.bis && !tagOk(x.bis)) e.bis = "Bitte ein Datum angeben.";
    if (x.status === "entschieden" && !String(x.ergebnis || "").trim()) e.ergebnis = "Bitte das Ergebnis festhalten.";
    return e;
  };
  PMO.validateAbhaengigkeit = function (a, db) {
    var e = {}, ids = (db.initiativen || []).map(function (i) { return i.id; });
    if (ids.indexOf(a.aufInitiativeId) < 0) e.aufInitiativeId = "Bitte eine Initiative wählen.";
    else if (a.aufInitiativeId === a.initiativeId) e.aufInitiativeId = "Eine Initiative kann nicht von sich selbst abhängen.";
    else if ((db.abhaengigkeiten || []).some(function (x) { return x.id !== a.id && x.initiativeId === a.initiativeId && x.aufInitiativeId === a.aufInitiativeId; })) e.aufInitiativeId = "Diese Abhängigkeit gibt es schon.";
    if (!String(a.titel || "").trim()) e.titel = "Bitte kurz benennen, worauf gewartet wird."; else if (String(a.titel).length > 200) e.titel = "Der Text ist zu lang (höchstens 200 Zeichen).";
    return e;
  };
  /* Pflegehinweise: wo sollte nachgefasst werden? Rein abgeleitet. */
  PMO.pflege = function (db, ini, cfg) {
    var t = sw(cfg), out = [], base = "#/initiative/" + ini.id;
    var rep = PMO.statusberichteOf(db, ini.id)[0];
    if (!rep) out.push({ key: "bericht", text: "Noch kein Statusbericht", href: base + "/verlauf" });
    else { var d = PMO.tageSeit(rep.datum); if (d !== null && d > t.berichtVeraltetTage) out.push({ key: "bericht", text: "Letzter Statusbericht ist " + d + " Tage alt (Grenze " + t.berichtVeraltetTage + ")", href: base + "/verlauf" }); }
    if (!String(ini.projektmanager || "").trim()) out.push({ key: "pm", text: "Kein Projektmanager eingetragen", href: base });
    var ov = PMO.milestonesOf(db, ini.id).filter(PMO.isOverdue).length;
    if (ov) out.push({ key: "ms", text: ov + " überfällige" + (ov === 1 ? "r Meilenstein" : " Meilensteine"), href: base + "/plan" });
    var rs = PMO.riskSummary(db, ini.id, cfg);
    if (rs.ohneMassnahme) out.push({ key: "risiko", text: rs.ohneMassnahme + " aktive" + (rs.ohneMassnahme === 1 ? "s Risiko" : " Risiken") + " ohne Maßnahme", href: base + "/risiken" });
    var oe = PMO.entscheidungenOf(db, ini.id).filter(PMO.entscheidungUeberfaellig).length;
    if (oe) out.push({ key: "entscheidung", text: oe + " überfällige Entscheidung" + (oe === 1 ? "" : "en"), href: base + "/verlauf" });
    return out;
  };

  /* ---------- I-10: Rechte (die Durchsetzung liegt im Server, hier nur Anzeige) ---------- */
  PMO.ich = function (db) { return db.ich || { kennung: "", rolle: "pmo", budgetSicht: true, initiativen: [], demo: true }; };
  PMO.istPmo = function (db) { return PMO.ich(db).rolle === "pmo"; };
  PMO.budgetSicht = function (db) { return !!PMO.ich(db).budgetSicht; };
  PMO.darfPflegen = function (db, iniId) { var i = PMO.ich(db); return i.rolle === "pmo" || (i.rolle === "pflegend" && i.initiativen.indexOf(iniId) >= 0); };
  PMO.rolleName = function (r) { return r === "pmo" ? "PMO" : r === "pflegend" ? "Pflegend" : "Lesend"; };
  PMO.validatePerson = function (x, db) {
    var e = {}, k = String(x.kennung || "").trim();
    if (!String(x.titel || "").trim()) e.titel = "Bitte einen Namen angeben.";
    if (!k) e.kennung = "Bitte die Kennung angeben (so wie sie in Posit Connect heißt).";
    else if ((db.personen || []).some(function (o) { return o.id !== x.id && String(o.kennung).trim().toLowerCase() === k.toLowerCase(); })) e.kennung = "Diese Kennung gibt es schon.";
    if (["pmo", "pflegend", "lesend"].indexOf(x.rolle) < 0) e.rolle = "Bitte eine Rolle wählen.";
    return e;
  };

  /* ---------- Import-Prüfung (alle Objektarten, nichts wird teilweise übernommen) ---------- */
  var KIND_NAME = { initiativen: "Initiative", workstreams: "Workstream", aufgaben: "Aufgabe", meilensteine: "Meilenstein", risiken: "Risiko", budgets: "Budget", budgetwerte: "Budgetwert", kpis: "KPI", kpizuordnungen: "KPI-Zuordnung", kpiwerte: "KPI-Messwert", statusberichte: "Statusbericht", entscheidungen: "Entscheidung", abhaengigkeiten: "Abhängigkeit", personen: "Person", vositermine: "VoSi-Termin" };
  var PARENT = { workstreams: "initiativeId", meilensteine: "initiativeId", risiken: "initiativeId", budgets: "initiativeId", budgetwerte: "initiativeId", kpizuordnungen: "initiativeId", kpiwerte: "initiativeId", statusberichte: "initiativeId", entscheidungen: "initiativeId", abhaengigkeiten: "initiativeId" };
  PMO.validateDb = function (d, cfg) {
    var out = [], ids = {};
    function add(kind, rec, errs) {
      Object.keys(errs).forEach(function (k) { out.push(KIND_NAME[kind] + " " + (rec.id || "?") + " (" + k + "): " + errs[k]); });
    }
    Object.keys(KIND_NAME).forEach(function (kind) {
      var list = d[kind];
      if (list === undefined) return;
      if (!Array.isArray(list)) { out.push(KIND_NAME[kind] + ": Die Liste „" + kind + "“ ist keine Liste."); return; }
      list.forEach(function (rec) {
        if (!rec || typeof rec !== "object") { out.push(KIND_NAME[kind] + ": Eintrag ist kein Objekt."); return; }
        if (!rec.id) out.push(KIND_NAME[kind] + " „" + (rec.titel || "?") + "“: Es fehlt die Kennung (id).");
        else if (ids[rec.id]) out.push(KIND_NAME[kind] + " " + rec.id + ": Die Kennung kommt doppelt vor.");
        ids[rec.id] = kind;
      });
    });
    function each(kind, fn) { (Array.isArray(d[kind]) ? d[kind] : []).forEach(function (r) { if (r && typeof r === "object") fn(r); }); }
    var dd = { initiativen: d.initiativen || [], abhaengigkeiten: d.abhaengigkeiten || [], personen: d.personen || [] };
    each("initiativen", function (r) { add("initiativen", r, PMO.validateInitiative(r, cfg)); });
    each("workstreams", function (r) { add("workstreams", r, PMO.validateWorkstream(r, cfg)); });
    each("aufgaben", function (r) { add("aufgaben", r, PMO.validateAufgabe(r, cfg)); });
    each("meilensteine", function (r) { add("meilensteine", r, PMO.validateMilestone(r, cfg)); });
    each("risiken", function (r) { add("risiken", r, PMO.validateRisiko(r, cfg)); });
    each("budgets", function (r) { add("budgets", r, PMO.validateBudget(r)); });
    each("budgetwerte", function (r) { add("budgetwerte", r, PMO.validateBudgetwert(r)); });
    each("kpis", function (r) { add("kpis", r, PMO.validateKpi(r)); });
    each("kpizuordnungen", function (r) { add("kpizuordnungen", r, PMO.validateKpiZuordnung(r)); });
    each("kpiwerte", function (r) { add("kpiwerte", r, PMO.validateKpiwert(r)); });
    each("statusberichte", function (r) { add("statusberichte", r, PMO.validateStatusbericht(r, cfg)); });
    each("entscheidungen", function (r) { add("entscheidungen", r, PMO.validateEntscheidung(r)); });
    each("abhaengigkeiten", function (r) { add("abhaengigkeiten", r, PMO.validateAbhaengigkeit(r, dd)); });
    each("personen", function (r) { add("personen", r, PMO.validatePerson(r, dd)); });
    each("vositermine", function (r) { add("vositermine", r, PMO.validateVosi(r, d)); });
    var vosiIds = {}; each("vositermine", function (r) { vosiIds[r.id] = true; });
    ["meilensteine", "entscheidungen"].forEach(function (kind) {
      each(kind, function (r) { if (r.vosiId && !vosiIds[r.vosiId]) out.push(KIND_NAME[kind] + " " + r.id + " (vosiId): Den VoSi-Termin " + r.vosiId + " gibt es nicht."); });
    });
    /* Zugehörigkeiten */
    var iniIds = {}, wsIds = {};
    each("initiativen", function (r) { iniIds[r.id] = true; });
    each("workstreams", function (r) { wsIds[r.id] = true; });
    Object.keys(PARENT).forEach(function (kind) {
      each(kind, function (r) { if (r.initiativeId && !iniIds[r.initiativeId]) out.push(KIND_NAME[kind] + " " + r.id + " (initiativeId): Die Initiative " + r.initiativeId + " gibt es nicht."); });
    });
    each("aufgaben", function (r) { if (r.workstreamId && !wsIds[r.workstreamId]) out.push("Aufgabe " + r.id + " (workstreamId): Der Workstream " + r.workstreamId + " gibt es nicht."); });
    var perBud = {};
    each("budgets", function (r) { if (perBud[r.initiativeId]) out.push("Budget " + r.id + ": Je Initiative ist nur ein Budget erlaubt."); perBud[r.initiativeId] = true; });
    if ((d.personen || []).length && !(d.personen || []).some(function (p) { return p && p.rolle === "pmo"; })) out.push("Personen: Es muss mindestens eine PMO-Person geben.");
    return out;
  };

  /* ---------- Rechte (Vorschau in der HTML-Fassung, spiegelt app/server/rechte.py) ---------- */
  PMO.ermittelnPerson = function (d, kennung) {
    var k = String(kennung || "").trim().toLowerCase();
    var p = k ? (d.personen || []).filter(function (x) { return String(x.kennung || "").trim().toLowerCase() === k; })[0] : null;
    if (!p) return { kennung: kennung || "", rolle: "lesend", budgetSicht: false, initiativen: [] };
    var rolle = ["pmo", "pflegend", "lesend"].indexOf(p.rolle) >= 0 ? p.rolle : "lesend";
    return { kennung: p.kennung, name: p.titel, rolle: rolle, budgetSicht: rolle === "pmo" || !!p.budgetSicht, initiativen: rolle === "pflegend" ? (p.initiativen || []).slice() : [] };
  };
  function iniVon(d, art, obj) {
    if (art === "initiativen") return obj.id || null;
    if (art === "aufgaben") { var w = (d.workstreams || []).filter(function (x) { return x.id === obj.workstreamId; })[0]; return w ? w.initiativeId : null; }
    return obj.initiativeId || null;
  }
  /* null = erlaubt, sonst Text für die Meldung */
  PMO.pruefenSchreiben = function (ich, art, neu, alt, d) {
    if (ich.rolle === "pmo") return null;
    if (ich.rolle === "lesend") return "Ihre Rolle ist „Lesend“. Änderungen sind nicht erlaubt.";
    if (art === "personen" || art === "kpis" || art === "vositermine") return "Das darf nur das PMO.";
    if (art === "initiativen" && !alt) return "Neue Initiativen darf nur das PMO anlegen.";
    if ((art === "budgets" || art === "budgetwerte") && !ich.budgetSicht) return "Für das Budget fehlt Ihnen die Berechtigung.";
    var ziele = {}, n = 0;
    [alt, neu].forEach(function (rec) { if (rec) { var i = iniVon(d, art, rec); if (i) { ziele[i] = true; n++; } } });
    if (!n || Object.keys(ziele).some(function (z) { return ich.initiativen.indexOf(z) < 0; })) return "Diese Initiative ist Ihnen nicht zur Pflege zugewiesen.";
    if (art === "meilensteine" && !!(neu || {}).managementRelevant !== !!(alt || {}).managementRelevant) return "Die Management-Markierung setzt nur das PMO.";
    if ((art === "meilensteine" || art === "entscheidungen") && String((neu || {}).vosiId || "") !== String((alt || {}).vosiId || "")) return "Die VoSi-Zuordnung setzt nur das PMO.";
    return null;
  };

  /* ---------- CSV lesen (Jira-Export) ---------- */
  /* Trennzeichen wird erkannt (Komma, Semikolon, Tab), Anführungszeichen und Zeilenumbrüche in Feldern sind erlaubt. */
  PMO.parseCsv = function (text) {
    text = String(text || "").replace(/^﻿/, "");
    var first = text.split(/\r?\n/)[0] || "", best = ",", cnt = -1;
    [",", ";", "\t"].forEach(function (c) { var n = first.split(c).length; if (n > cnt) { cnt = n; best = c; } });
    var rows = [], row = [], cell = "", q = false, i, ch;
    for (i = 0; i < text.length; i++) {
      ch = text[i];
      if (q) {
        if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += ch;
      } else if (ch === '"') q = true;
      else if (ch === best) { row.push(cell); cell = ""; }
      else if (ch === "\n" || ch === "\r") { if (ch === "\r" && text[i + 1] === "\n") i++; row.push(cell); cell = ""; rows.push(row); row = []; }
      else cell += ch;
    }
    if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
    rows = rows.filter(function (r) { return r.some(function (c) { return String(c).trim() !== ""; }); });
    return { header: (rows[0] || []).map(function (c) { return String(c).trim(); }), rows: rows.slice(1), delimiter: best };
  };

  /* ---------- Jira-Import: Spalten raten, Werte umrechnen, Vorschau berechnen ---------- */
  var JIRA_GUESS = {
    key: /^(issue key|key|vorgangsschl|schl[uü]ssel|vorgangs-?key)/i,
    summary: /^(summary|zusammenfassung|titel)/i,
    status: /^status$/i,
    assignee: /^(assignee|bearbeiter|zust[aä]ndig)/i,
    due: /^(due date|f[aä]lligkeit|f[aä]llig)/i,
    group: /^(epic link|epic name|epic|parent summary|label)/i
  };
  PMO.jiraSpalten = function (header) {
    var m = {}; Object.keys(JIRA_GUESS).forEach(function (k) {
      var idx = -1; header.forEach(function (h, i) { if (idx < 0 && JIRA_GUESS[k].test(h)) idx = i; });
      m[k] = idx;
    });
    return m;
  };
  PMO.jiraStatusRaten = function (s) {
    var t = String(s || "").toLowerCase();
    if (/done|erledigt|closed|geschlossen|resolved|gelöst|fertig/.test(t)) return "erledigt";
    if (/block|impediment|wartet|on hold/.test(t)) return "blockiert";
    if (/progress|arbeit|review|test|läuft/.test(t)) return "in-arbeit";
    return "offen";
  };
  var JMON = { jan: 1, feb: 2, mar: 3, "mär": 3, mrz: 3, apr: 4, may: 5, mai: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, okt: 10, nov: 11, dec: 12, dez: 12 };
  function p2(n) { return (n < 10 ? "0" : "") + n; }
  /* Fälligkeit aus Jira: 2027-02-18, 18.02.2027, 18/Feb/27 (mit Uhrzeit möglich). Leer, wenn nicht lesbar. */
  PMO.jiraDatum = function (s) {
    var t = String(s || "").trim(), m, y, mo, d;
    if (!t) return "";
    if ((m = /^(\d{4})-(\d{2})-(\d{2})/.exec(t))) { y = +m[1]; mo = +m[2]; d = +m[3]; }
    else if ((m = /^(\d{1,2})\.(\d{1,2})\.(\d{2,4})/.exec(t))) { d = +m[1]; mo = +m[2]; y = +m[3]; }
    else if ((m = /^(\d{1,2})\/([A-Za-zäÄ]{3})[a-z]*\/(\d{2,4})/.exec(t))) { d = +m[1]; mo = JMON[m[2].toLowerCase()]; y = +m[3]; }
    else return "";
    if (y < 100) y += 2000;
    var key = y + "-" + p2(mo) + "-" + p2(d);
    return mo >= 1 && mo <= 12 && PMO.isDay(key) ? key : "";
  };
  PMO.jiraUrl = function (basis, key) {
    var b = String(basis || "").trim().replace(/\/+$/, "");
    return /^https:\/\/[^\s]+$/.test(b) ? b + "/" + key : "";
  };
  /* cfg: { spalten, wsMap: {Gruppenwert: wsId}, statusMap: {Jira-Status: offen|…}, basis, ini, db, stammwerte }
     Ergebnis: [{key, zeile, art: neu|geaendert|unveraendert|nicht, grund, rec, alt, felder}] */
  PMO.jiraVorschau = function (csv, c) {
    var db = c.db, sp = c.spalten, seen = {}, out = [];
    var wsIds = PMO.workstreamsOf(db, c.ini.id).map(function (w) { return w.id; });
    csv.rows.forEach(function (r, n) {
      function g(i) { return i >= 0 && i < r.length ? String(r[i]).trim() : ""; }
      var key = g(sp.key).toUpperCase(), res = { key: key, zeile: n + 2, titel: g(sp.summary), gruppe: g(sp.group), art: "nicht", grund: "", rec: null, alt: null, felder: [] };
      out.push(res);
      if (!key) { res.grund = "Kein Schlüssel"; return; }
      if (!/^[A-Z][A-Z0-9]+-\d+$/.test(key)) { res.grund = "Schlüssel „" + key + "“ hat kein gültiges Format"; return; }
      if (seen[key]) { res.grund = "Schlüssel kommt in der Datei mehrfach vor"; return; }
      seen[key] = true;
      var alt = (db.aufgaben || []).filter(function (a) { return a.jiraKey === key; })[0] || null;
      var altWs = alt ? (db.workstreams || []).filter(function (w) { return w.id === alt.workstreamId; })[0] : null;
      if (alt && altWs && altWs.initiativeId !== c.ini.id) { res.grund = "Schlüssel gehört schon zu einer anderen Initiative"; return; }
      var ws = c.wsMap[res.gruppe] || "";
      if (ws && wsIds.indexOf(ws) < 0) ws = "";
      if (!ws && alt) ws = alt.workstreamId;
      if (!ws) { res.grund = res.gruppe ? "„" + res.gruppe + "“ ist keinem Workstream zugeordnet" : "Kein Workstream zugeordnet"; return; }
      var js = g(sp.status);
      var rec = { workstreamId: ws, titel: res.titel, jiraKey: key, jiraUrl: PMO.jiraUrl(c.basis, key) || (alt ? alt.jiraUrl : ""), status: c.statusMap[js] || PMO.jiraStatusRaten(js),
        verantwortlich: g(sp.assignee), faellig: PMO.jiraDatum(g(sp.due)), quelle: "jira" };
      var errs = PMO.validateAufgabe(rec, c.stammwerte);
      if (PMO.hasErrors(errs)) { res.grund = Object.keys(errs).map(function (k) { return errs[k]; })[0]; return; }
      res.rec = rec;
      if (!alt) { res.art = "neu"; return; }
      res.alt = alt;
      ["workstreamId", "titel", "jiraUrl", "status", "verantwortlich", "faellig", "quelle"].forEach(function (f) { if (String(alt[f] || "") !== String(rec[f] || "")) res.felder.push(f); });
      res.art = res.felder.length ? "geaendert" : "unveraendert";
    });
    return out;
  };

  /* ---------- VoSi-Termine (Vorstandssitzung) und Roadmap ---------- */
  PMO.vosiOf = function (db, id) { return (db.vositermine || []).filter(function (v) { return v.id === id; })[0] || null; };
  PMO.validateVosi = function (v, db) {
    var e = {}, t = String(v.titel || "").trim();
    if (!v.datum || !isDay(v.datum)) e.datum = "Bitte ein Datum angeben.";
    else if ((db.vositermine || []).some(function (o) { return o.id !== v.id && o.datum === v.datum; })) e.datum = "Für dieses Datum gibt es schon einen VoSi-Termin.";
    if (!t) e.titel = "Bitte einen Titel angeben."; else if (t.length > 100) e.titel = "Der Titel ist zu lang (höchstens 100 Zeichen).";
    if (String(v.gremium || "").length > 100) e.gremium = "Der Text ist zu lang (höchstens 100 Zeichen).";
    return e;
  };
  /* Zahl der Themen (Meilensteine und Entscheidungen), die einem VoSi-Termin zugeordnet sind */
  PMO.vosiZuordnungen = function (db, vosiId) {
    return { ms: (db.meilensteine || []).filter(function (m) { return m.vosiId === vosiId; }).length, ent: (db.entscheidungen || []).filter(function (x) { return x.vosiId === vosiId; }).length };
  };
  /* Themen eines Termins: zugeordnete Meilensteine und offene Entscheidungen aktiver Initiativen */
  PMO.vosiThemen = function (db, v) {
    var aktiv = {}; (db.initiativen || []).forEach(function (i) { if (i.aktiv) aktiv[i.id] = i; });
    var out = [];
    (db.meilensteine || []).forEach(function (m) {
      if (m.vosiId !== v.id || !aktiv[m.initiativeId]) return;
      var p = PMO.parseTermin(m.termin);
      out.push({ art: "Meilenstein", ini: aktiv[m.initiativeId], rec: m, titel: m.titel, href: "#/initiative/" + m.initiativeId + "/plan?ms=" + m.id, nachVosi: !!p && PMO.dayKey(p.end) > v.datum });
    });
    (db.entscheidungen || []).forEach(function (x) {
      if (x.vosiId !== v.id || x.status !== "offen" || !aktiv[x.initiativeId]) return;
      out.push({ art: "Entscheidung", ini: aktiv[x.initiativeId], rec: x, titel: x.titel, href: "#/initiative/" + x.initiativeId + "/verlauf", nachVosi: false });
    });
    return out.sort(function (a, b) { return a.ini.titel < b.ini.titel ? -1 : a.ini.titel > b.ini.titel ? 1 : a.art < b.art ? -1 : 1; });
  };
  /* Roadmap: vom Vormonat bis 12 Monate voraus, nach Datum */
  PMO.vosiRoadmap = function (db) {
    var now = PMO.today(), heute = PMO.dayKey(now), startKey = PMO.addMonths(PMO.monthKey(now), -1), endKey = PMO.addMonths(PMO.monthKey(now), 12);
    var von = startKey + "-01", bis = endKey + "-31", next = null;
    var list = (db.vositermine || []).filter(function (v) { return v.datum >= von && v.datum <= bis; }).sort(function (a, b) { return a.datum < b.datum ? -1 : 1; }).map(function (v) {
      var tage = Math.round((PMO.parseTermin(v.datum).start - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 86400000);
      var r = { v: v, vergangen: v.datum < heute, tage: tage, themen: PMO.vosiThemen(db, v), naechster: false };
      if (!r.vergangen && !next) { next = r; r.naechster = true; }
      return r;
    });
    return { start: startKey, ende: endKey, termine: list };
  };
  PMO.mgmtOhneVosi = function (db) {
    var aktiv = {}; (db.initiativen || []).forEach(function (i) { if (i.aktiv) aktiv[i.id] = true; });
    return (db.meilensteine || []).filter(function (m) { return aktiv[m.initiativeId] && m.status === "offen" && m.managementRelevant && !m.vosiId; });
  };
  /* Kennzahlen der Übersicht: nur der gepflegte Status zählt */
  PMO.portfolioKennzahlen = function (db) {
    var a = (db.initiativen || []).filter(function (i) { return i.aktiv; });
    return { laufend: a.length, imPlan: a.filter(function (i) { return i.status === "im-plan"; }).length, kritisch: a.filter(function (i) { return i.status === "kritisch"; }).length };
  };
})();
