/* Klick-Prototyp (Build-Plan v3): Rechte je Modul, Status aus Confidence, Fortschritt, Termine, Prozessleiste.
   Lädt nach model.js und überschreibt dort, was sich in v3 ändert. Abgeleitetes wird nie gespeichert (Grundprinzip 6).
   Interne Schlüssel: initiativen = Vorhaben, workstreams = Epics, initiativeId = Vorhaben-Bezug. */
(function () {
  "use strict";
  var PMO = window.PMO, h = PMO.h;
  var DAY = 864e5;

  /* ---------- Demo-Datum (Admin) ---------- */
  var demo = null;
  PMO.setDemoDatum = function (s) { demo = s && /^\d{4}-\d{2}-\d{2}$/.test(s) ? new Date(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10), 9, 0, 0) : null; };
  PMO.today = function () { return demo ? new Date(demo.getTime()) : new Date(); };
  PMO.heute = function () { return PMO.dayKey(PMO.today()); };
  PMO.datumZeit = function (iso) { return iso ? PMO.formatTermin(iso.slice(0, 10)) + (iso.length > 10 ? ", " + iso.slice(11, 16) + " Uhr" : "") : ""; };

  /* ---------- Rollen und Rechte (7.1, 7.2) ---------- */
  PMO.ROLLEN = [["admin", "Admin"], ["pm", "Portfoliomanagerin"], ["vorstand", "Vorstand"], ["emt", "EMT"], ["tribe", "Tribe Lead / Manager / PO"], ["einheit", "Einheit ohne Tribe"], ["agile", "Agile Master / Coach"], ["lesend", "Lesende"]];
  PMO.BEREICHE = [["a", "A Bewertung"], ["b", "B Tracking"], ["c", "C BWR"], ["termine", "Termine"], ["ausgang", "Ausgang"]];
  PMO.STUFEN = [["aus", "ausgeblendet"], ["lesen", "lesen"], ["aendern", "ändern"], ["steuern", "steuern"]];
  var RANG = { aus: 0, lesen: 1, aendern: 2, steuern: 3 };
  var STD_PM = { a: "steuern", b: "aendern", c: "steuern", termine: "aendern", ausgang: "steuern" };
  var STD_LESEN = { a: "lesen", b: "lesen", c: "lesen", termine: "lesen", ausgang: "aus" };
  var STD_TRIBE = { a: "lesen", b: "aendern", c: "lesen", termine: "lesen", ausgang: "aus" };
  PMO.STANDARDRECHTE = { admin: STD_PM, pm: STD_PM, vorstand: STD_LESEN, emt: STD_LESEN, tribe: STD_TRIBE, einheit: STD_TRIBE, agile: STD_LESEN, lesend: STD_LESEN };
  PMO.rolleName = function (r) { var x = PMO.ROLLEN.filter(function (o) { return o[0] === r; })[0]; return x ? x[1] : r; };
  PMO.stufeName = function (s) { var x = PMO.STUFEN.filter(function (o) { return o[0] === s; })[0]; return x ? x[1] : s; };
  PMO.bereichName = function (b) { var x = PMO.BEREICHE.filter(function (o) { return o[0] === b; })[0]; return x ? x[1] : b; };
  PMO.stufeRang = function (s) { return RANG[s] || 0; };

  /* Stufe einer Rolle in einem Bereich: Einstellung des Admins vor Standard */
  PMO.rolleStufe = function (d, rolle, bereich) {
    var o = ((d.rollenrechte || {})[rolle] || {})[bereich];
    var s = o || (PMO.STANDARDRECHTE[rolle] || STD_LESEN)[bereich] || "aus";
    if (rolle === "vorstand" && bereich === "a" && RANG[s] < 1) s = "lesen";   // nicht abwählbar
    return s;
  };
  PMO.ermittelnPerson = function (d, kennung) {
    var k = String(kennung || "").trim().toLowerCase();
    var p = k ? (d.personen || []).filter(function (x) { return String(x.kennung || "").trim().toLowerCase() === k; })[0] : null;
    if (!p) p = { kennung: kennung || "", titel: kennung || "", rolle: "lesend", einheit: "", rechteOverride: {} };
    var rolle = PMO.ROLLEN.some(function (r) { return r[0] === p.rolle; }) ? p.rolle : "lesend", st = {};
    PMO.BEREICHE.forEach(function (b) {
      var o = (p.rechteOverride || {})[b[0]];
      st[b[0]] = o || PMO.rolleStufe(d, rolle, b[0]);
      if (rolle === "vorstand" && b[0] === "a" && RANG[st.a] < 1) st.a = "lesen";
    });
    return { kennung: p.kennung, name: p.titel, rolle: rolle, einheit: p.einheit || "", stufen: st, admin: rolle === "admin", budgetSicht: RANG[st.b] >= 1, initiativen: [], override: p.rechteOverride || {} };
  };
  PMO.ich = function (db) {
    return db.ich || { kennung: "", name: "Demo", rolle: "admin", einheit: "", stufen: { a: "steuern", b: "steuern", c: "steuern", termine: "steuern", ausgang: "steuern" }, admin: true, budgetSicht: true, initiativen: [], demo: true, override: {} };
  };
  PMO.stufe = function (db, bereich) { return PMO.ich(db).stufen[bereich] || "aus"; };
  PMO.darf = function (db, bereich, mind) { return RANG[PMO.stufe(db, bereich)] >= RANG[mind]; };
  PMO.istAdmin = function (db) { return !!PMO.ich(db).admin; };
  PMO.istPmo = function (db) { var r = PMO.ich(db).rolle; return r === "admin" || r === "pm"; };   // Portfoliomanagement: Pflege von Rahmen, Vorhaben, Status
  PMO.budgetSicht = function (db) { return PMO.darf(db, "b", "lesen"); };
  PMO.eigeneEinheit = function (db) { var r = PMO.ich(db).rolle; return r === "tribe" || r === "einheit"; };
  PMO.darfPflegen = function (db, vorhabenId) {
    var i = PMO.ich(db);
    if (!PMO.darf(db, "b", "aendern")) return false;
    if (!PMO.eigeneEinheit(db)) return true;
    return PMO.workstreamsOf(db, vorhabenId).some(function (e) { return e.einheit === i.einheit; });
  };
  PMO.module = function (db) { return ["a", "b", "c"].filter(function (m) { return PMO.darf(db, m, "lesen"); }); };

  function einheitVon(d, art, rec) {
    if (!rec) return null;
    if (art === "workstreams") return rec.einheit || "";
    if (art === "confidence") { var e = (d.workstreams || []).filter(function (x) { return x.id === rec.epicId; })[0]; return e ? e.einheit : null; }
    if (art === "aufgaben") { var w = (d.workstreams || []).filter(function (x) { return x.id === rec.workstreamId; })[0]; return w ? w.einheit : null; }
    return null;
  }
  var B_ART = ["rahmen", "initiativen", "workstreams", "aufgaben", "confidence", "meilensteine", "risiken", "budgets", "budgetwerte", "kpis", "kpizuordnungen", "kpiwerte", "statusberichte", "entscheidungen", "abhaengigkeiten", "budgetapkv"];
  /* null = erlaubt, sonst Text für die Meldung (spiegelt später die Prüfung im Server) */
  PMO.pruefenSchreiben = function (ich, art, neu, alt, d) {
    var st = ich.stufen;
    if (["personen", "rollenrechte", "einstellungen"].indexOf(art) >= 0) return ich.admin ? null : "Das darf nur der Admin.";
    if (art === "ausgang") return RANG[st.ausgang] >= 2 ? null : "Für den Ausgang fehlt Ihnen die Berechtigung.";
    if (art === "termine" || art === "dokumente") return RANG[st.termine] >= 2 ? null : "Termine dürfen Sie nur lesen.";
    if (art === "themen" || art === "decisionlog") return RANG[st.c] >= 2 ? null : "Das BWR dürfen Sie nur lesen.";
    if (art === "stimmen") return (ich.rolle === "vorstand" || RANG[st.a] >= 3) ? null : "Abstimmen dürfen nur Vorstandsmitglieder.";
    if (["sitzungen", "bewertungen"].indexOf(art) >= 0) return RANG[st.a] >= 3 ? null : "Die Bewertung steuert nur die Portfoliomanagerin.";
    if (B_ART.indexOf(art) < 0) return null;
    if (RANG[st.b] < 2) return "Das Tracking dürfen Sie nur lesen. Ihre Rolle: " + PMO.rolleName(ich.rolle) + ".";
    if (ich.rolle === "tribe" || ich.rolle === "einheit") {
      if (["workstreams", "aufgaben", "confidence"].indexOf(art) < 0) return "Das ändert nur die Portfoliomanagerin.";
      var e1 = einheitVon(d, art, alt), e2 = einheitVon(d, art, neu);
      if ((alt && e1 !== ich.einheit) || (neu && e2 !== ich.einheit)) return "Das gehört nicht zu Ihrer Einheit (" + (ich.einheit || "–") + ").";
    }
    return null;
  };
  PMO.validatePerson = function (x, db) {
    var e = {}, k = String(x.kennung || "").trim();
    if (!String(x.titel || "").trim()) e.titel = "Bitte einen Namen angeben.";
    if (!k) e.kennung = "Bitte die Kennung angeben.";
    else if ((db.personen || []).some(function (o) { return o.id !== x.id && String(o.kennung).trim().toLowerCase() === k.toLowerCase(); })) e.kennung = "Diese Kennung gibt es schon.";
    if (!PMO.ROLLEN.some(function (r) { return r[0] === x.rolle; })) e.rolle = "Bitte eine Rolle wählen.";
    return e;
  };

  /* ---------- Prüfungen ---------- */
  PMO.validateInitiative = function (i) {
    var e = {};
    if (!i.titel || !String(i.titel).trim()) e.titel = "Bitte einen Titel angeben.";
    if (!i.rahmenId) e.rahmenId = "Bitte eine Rahmen-Initiative wählen.";
    if (i.fertigstellung && !PMO.parseTermin(i.fertigstellung)) e.fertigstellung = "Der Termin ist ungültig.";
    return e;
  };
  var EP_STATUS = [["offen", "Offen"], ["in-arbeit", "In Arbeit"], ["erledigt", "Erledigt"]];
  PMO.EPIC_STATUS = EP_STATUS;
  PMO.validateWorkstream = function (w, cfg) {
    var e = {};
    function isDay(s) { return /^\d{4}-\d{2}-\d{2}$/.test(String(s || "")); }
    if (!w.titel || !String(w.titel).trim()) e.titel = "Bitte einen Titel angeben.";
    if (!String(w.einheit || "").trim()) e.einheit = "Bitte die Einheit angeben.";
    if (!w.start || !isDay(w.start)) e.start = "Bitte einen gültigen Starttermin angeben.";
    if (!w.ende || !isDay(w.ende)) e.ende = "Bitte einen gültigen Endtermin angeben.";
    else if (!e.start && w.ende < w.start) e.ende = "Das Ende liegt vor dem Start.";
    if (!EP_STATUS.some(function (s) { return s[0] === w.status; })) e.status = "Bitte einen Status wählen.";
    if (!cfg.fortschrittsmodi.some(function (m) { return m.id === w.fortschrittsmodus; })) e.fortschrittsmodus = "Bitte eine Methode wählen.";
    if (w.fortschrittsmodus === "manuell") {
      var v = w.fortschrittManuell;
      if (v === null || v === "" || v === undefined || isNaN(+v) || +v < 0 || +v > 100 || Math.round(+v) !== +v) e.fortschrittManuell = "Bitte eine ganze Zahl von 0 bis 100 angeben.";
    }
    if (!w.initiativeId) e.initiativeId = "Das Epic gehört zu keinem Vorhaben.";
    return e;
  };
  var CONF = [100, 80, 50, 20, 0];
  PMO.CONFIDENCE = CONF;
  PMO.validateConfidence = function (c) {
    var e = {};
    if (CONF.indexOf(+c.wert) < 0 || c.wert === "" || c.wert === null) e.wert = "Erlaubt sind nur 100, 80, 50, 20 und 0.";
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(c.stichtag || ""))) e.stichtag = "Bitte einen Stichtag angeben.";
    if (!c.epicId) e.epicId = "Es fehlt das Epic.";
    return e;
  };
  PMO.TERMIN_TYPEN = ["Review-Woche", "QBR-Bewertung", "Sanity-Check", "EMT-Kreis", "Quartalsplanung", "Big Room Planning", "Retro", "BWR", "Vorstandssitzung", "Sonstiges"];
  PMO.validateTermin = function (t) {
    var e = {};
    if (PMO.TERMIN_TYPEN.indexOf(t.typ) < 0) e.typ = "Bitte einen Typ wählen.";
    if (!String(t.titel || "").trim()) e.titel = "Bitte einen Titel angeben.";
    if (!/^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2})?$/.test(String(t.start || ""))) e.start = "Bitte einen Beginn angeben.";
    if (t.ende && String(t.ende) < String(t.start)) e.ende = "Das Ende liegt vor dem Beginn.";
    return e;
  };
  /* Zusatzprüfungen für den Import (zusätzlich zu validateDb aus model.js) */
  var vorher = PMO.validateDb;
  PMO.validateDb = function (d, cfg) {
    var out = vorher(d, cfg);
    function each(k, fn) { (Array.isArray(d[k]) ? d[k] : []).forEach(function (r) { if (r && typeof r === "object") fn(r); }); }
    var rIds = {}, eIds = {};
    each("rahmen", function (r) { rIds[r.id] = true; if (!String(r.titel || "").trim()) out.push("Rahmen-Initiative " + r.id + " (titel): Bitte einen Titel angeben."); });
    each("initiativen", function (r) { if (r.rahmenId && !rIds[r.rahmenId]) out.push("Vorhaben " + r.id + " (rahmenId): Die Rahmen-Initiative " + r.rahmenId + " gibt es nicht."); });
    each("workstreams", function (r) { eIds[r.id] = true; });
    each("confidence", function (r) { var e = PMO.validateConfidence(r); Object.keys(e).forEach(function (k) { out.push("Confidence " + (r.id || "?") + " (" + k + "): " + e[k]); }); if (r.epicId && !eIds[r.epicId]) out.push("Confidence " + r.id + " (epicId): Das Epic " + r.epicId + " gibt es nicht."); });
    each("termine", function (r) { var e = PMO.validateTermin(r); Object.keys(e).forEach(function (k) { out.push("Termin " + (r.id || "?") + " (" + k + "): " + e[k]); }); });
    if (d.personen && d.personen.length && !d.personen.some(function (p) { return p && p.rolle === "admin"; })) out = out.filter(function (x) { return x.indexOf("PMO-Person") < 0; }).concat("Personen: Es muss mindestens eine Person mit der Rolle Admin geben.");
    else out = out.filter(function (x) { return x.indexOf("PMO-Person") < 0; });
    return out;
  };

  /* ---------- Confidence und Status (14.1) ---------- */
  PMO.endphase = function (db) {
    var s = db.einstellungen || {};
    if (!s.quartalsEnde) return false;
    var ende = PMO.parseTermin(s.quartalsEnde);
    return !!ende && PMO.today() >= new Date(ende.start.getTime() - (s.endphaseWochen || 4) * 7 * DAY);
  };
  PMO.stichtage = function (db) {
    var heute = PMO.heute(), seen = {};
    (db.confidence || []).forEach(function (c) { if (c.stichtag <= heute) seen[c.stichtag] = true; });
    return Object.keys(seen).sort();
  };
  PMO.confidenceVon = function (db, epicId) {
    return (db.confidence || []).filter(function (c) { return c.epicId === epicId && c.stichtag <= PMO.heute(); }).sort(function (a, b) { return a.stichtag < b.stichtag ? -1 : 1; });
  };
  PMO.epicConfidence = function (db, epic) {
    var liste = PMO.confidenceVon(db, epic.id), st = PMO.stichtage(db), letzter = st[st.length - 1];
    if (!liste.length) return { aktuell: null, vorher: null, rueckgang: 0, aktualisiert: false, werte: [] };
    var last = liste[liste.length - 1], akt = last.stichtag === letzter, prev = liste.length > 1 ? liste[liste.length - 2].wert : null;
    return { aktuell: +last.wert, vorher: prev === null ? null : +prev, rueckgang: akt && prev !== null ? prev - last.wert : 0, aktualisiert: akt, werte: liste };
  };
  var ORD = { "im-plan": 0, beobachten: 1, kritisch: 2 }, NAME = ["im-plan", "beobachten", "kritisch"];
  PMO.epicStatus = function (db, epic) {
    var c = PMO.epicConfidence(db, epic), end = PMO.endphase(db);
    if (c.aktuell === null) return "im-plan";
    if (c.rueckgang > 20 || c.aktuell === 0 || (c.aktuell === 20 && end)) return "kritisch";
    if (c.rueckgang === 20 || c.aktuell === 20 || (c.aktuell === 50 && end)) return "beobachten";
    return "im-plan";
  };
  /* Status eines Vorhabens: schlechtester Epic-Status, übersteuerbar bis zum nächsten Stichtag */
  PMO.vorhabenStatus = function (db, ini) {
    var best = 0;
    PMO.workstreamsOf(db, ini.id).forEach(function (e) { best = Math.max(best, ORD[PMO.epicStatus(db, e)]); });
    var o = ini.statusOverride, st = PMO.stichtage(db), letzter = st[st.length - 1] || "";
    var gilt = !!(o && o.wert && o.am && o.am >= letzter);
    return { status: gilt ? o.wert : NAME[best], abgeleitet: NAME[best], manuell: gilt, begruendung: gilt ? o.begruendung : "", override: o || null };
  };
  PMO.vorhabenConfidence = function (db, id) {
    var eps = PMO.workstreamsOf(db, id), st = PMO.stichtage(db), serie = [], aktuell = null;
    st.forEach(function (s) {
      var vals = [];
      eps.forEach(function (e) { var l = PMO.confidenceVon(db, e.id).filter(function (c) { return c.stichtag <= s; }); if (l.length) vals.push(+l[l.length - 1].wert); });
      serie.push(vals.length ? Math.min.apply(null, vals) : null);
    });
    for (var i = serie.length - 1; i >= 0; i--) if (serie[i] !== null) { aktuell = serie[i]; break; }
    return { aktuell: aktuell, serie: serie, stichtage: st };
  };
  /* Fortschritt = erledigte zugesagte Epics ÷ zugesagte Epics (14.2); neuer Scope getrennt */
  PMO.vorhabenFortschritt = function (db, id) {
    var eps = PMO.workstreamsOf(db, id), zus = eps.filter(function (e) { return e.zugesagt !== false; }), neu = eps.filter(function (e) { return e.zugesagt === false; });
    var done = zus.filter(function (e) { return e.status === "erledigt"; }).length;
    return { pct: zus.length ? Math.round(100 * done / zus.length) : null, zugesagt: zus.length, erledigt: done, neuerScope: neu.length };
  };
  PMO.einheitenOhneUpdate = function (db) {
    var st = PMO.stichtage(db), letzter = st[st.length - 1], out = {};
    if (!letzter) return [];
    (db.workstreams || []).forEach(function (e) {
      var c = PMO.epicConfidence(db, e);
      if (!c.aktualisiert && c.werte.length) out[e.einheit] = true;
    });
    return Object.keys(out).sort();
  };

  /* ---------- Bewertung (Modul A) für die Übersicht ---------- */
  PMO.bewertungOf = function (db, vid) { var l = (db.bewertungen || []).filter(function (b) { return b.vorhabenId === vid; }); return l[l.length - 1] || null; };
  PMO.rangfolgeFrei = function (db) { return (db.sitzungen || []).some(function (s) { return s.status === "freigegeben"; }) || PMO.istPmo(db) || PMO.darf(db, "a", "steuern"); };

  /* ---------- Termine ---------- */
  PMO.termineSortiert = function (db, typ) {
    return (db.termine || []).filter(function (t) { return !typ || t.typ === typ; }).sort(function (a, b) { return a.start < b.start ? -1 : a.start > b.start ? 1 : 0; });
  };
  PMO.naechsterTermin = function (db, typ) {
    var h0 = PMO.heute();
    return PMO.termineSortiert(db, typ).filter(function (t) { return String(t.ende || t.start).slice(0, 10) >= h0; })[0] || null;
  };
  PMO.tageBis = function (iso) { var d = PMO.parseTermin(iso.slice(0, 10)); return Math.round((d.start - new Date(PMO.today().getFullYear(), PMO.today().getMonth(), PMO.today().getDate())) / DAY); };
  PMO.TERMIN_SYMBOL = { "Review-Woche": "◐", "QBR-Bewertung": "★", "Sanity-Check": "✓", "EMT-Kreis": "▣", "Quartalsplanung": "▤", "Big Room Planning": "▦", "Retro": "↺", "BWR": "◆", "Vorstandssitzung": "◇", "Sonstiges": "•" };

  /* ---------- Prozessleiste (E-13): Zyklus aus den Terminen und dem Demo-Datum ---------- */
  PMO.prozess = function (db) {
    var quartal = (db.einstellungen || {}).quartal, heute = PMO.heute(), tt = db.termine || [];
    function schritt(label, typ, q) {
      var t = tt.filter(function (x) { return x.typ === typ && (!q || x.quartal === q); }).sort(function (a, b) { return a.start < b.start ? -1 : 1; })[0];
      return { label: label, termin: t || null, fertig: !!t && String(t.ende || t.start).slice(0, 10) < heute, datum: t ? t.start.slice(0, 10) : "" };
    }
    var steps = [schritt("Review", "Review-Woche", "Q4 2026"), schritt("QBR-Bewertung", "QBR-Bewertung", quartal), schritt("Planung", "Quartalsplanung", quartal), schritt("Big Room", "Big Room Planning", quartal), schritt("Retro", "Retro", quartal)];
    var bwr = tt.filter(function (x) { return x.typ === "BWR" && x.quartal === quartal; }).sort(function (a, b) { return a.start < b.start ? -1 : 1; });
    var fertigBwr = bwr.filter(function (t) { return String(t.ende || t.start).slice(0, 10) < heute; }).length;
    var aktuell = steps.findIndex(function (s) { return !s.fertig; });
    return { steps: steps, aktuell: aktuell < 0 ? steps.length : aktuell, bwrZahl: bwr.length, bwrFertig: fertigBwr, bwrAktuell: Math.min(bwr.length, fertigBwr + 1) };
  };

  /* ---------- Hilfen für Übersicht und Listen ---------- */
  PMO.rahmenOf = function (db, id) { return (db.rahmen || []).filter(function (r) { return r.id === id; })[0] || null; };
  PMO.portfolioKennzahlen = function (db) {
    var a = (db.initiativen || []).filter(function (i) { return i.aktiv; });
    function n(s) { return a.filter(function (i) { return PMO.vorhabenStatus(db, i).status === s; }).length; }
    return { laufend: a.length, imPlan: n("im-plan"), beobachten: n("beobachten"), kritisch: n("kritisch") };
  };
  PMO.budgetApkv = function (db) {
    var b = (db.budgetapkv || [])[0];
    if (!b) return null;
    var plan = 0, ist = 0, lastIst = null;
    (b.monate || []).forEach(function (m) { plan += +m.plan || 0; if (m.ist !== null && m.ist !== undefined && m.ist !== "") { ist += +m.ist; lastIst = m.monat; } });
    return { rec: b, freigegeben: +b.freigegeben || 0, plan: plan, ist: ist, lastIst: lastIst, verbrauch: b.freigegeben ? Math.round(100 * ist / b.freigegeben) : null };
  };
})();
