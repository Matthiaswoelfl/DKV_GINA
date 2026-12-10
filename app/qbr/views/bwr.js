/* Modul C: Bi-Weekly Business Review (Übersicht, BWR je Termin, Thema einreichen, Decision Log, Dokumentation). KI-Schritte sind regelbasiert simuliert. */
(function () {
  "use strict";
  var PMO = window.PMO, h = PMO.h, F = PMO.field, collect = PMO.collect, fail = PMO.fail;
  var schritt = "vorbereitung", logFilter = "";
  var SCHRITTE = [["vorbereitung", "Vorbereitung"], ["themen", "Themen"], ["agenda", "Agenda"], ["live", "Live"], ["ergebnis", "Ergebnis"]];
  var ANLAESSE = ["Confidence-Rückgang", "Demo mit Feedback-Bedarf", "Scope-Änderung", "Risiko im Run-Betrieb", "Thema des Vorstands"];

  function seq(list, fn) { return list.reduce(function (p, x) { return p.then(function () { return fn(x); }); }, Promise.resolve()); }
  function tag(t, cls) { return h("span.tag" + (cls ? "." + cls : ""), t); }
  function vhName(db, id) { var i = (db.initiativen || []).filter(function (x) { return x.id === id; })[0]; return i ? i.titel : id; }
  function tag10(t) { return String(t.start).slice(0, 10); }
  function addDays(k, n) { var d = new Date(k); d.setDate(d.getDate() + n); return PMO.dayKey(d); }
  function terminOf(db, id) { return (db.termine || []).filter(function (t) { return t.id === id; })[0]; }
  function themenVon(db, tid) { return (db.themen || []).filter(function (t) { return t.terminId === tid; }).sort(function (a, b) { return (a.reihenfolge || 99) - (b.reihenfolge || 99); }); }
  function bwrStatus(db, t) {
    if (t.durchgefuehrt) return "durchgeführt";
    var tage = PMO.tageBis(t.start);
    return tag10(t) <= PMO.heute() ? (tag10(t) < PMO.heute() ? "nicht abgeschlossen" : "heute") : tage <= 7 ? "in Vorbereitung" : "geplant";
  }

  /* Anlässe nach 14.3 (automatisch) */
  function anlaesse(db, t) {
    var out = [], seen = {};
    function add(vid, anlass, info) { var k = vid + "|" + anlass; if (seen[k]) return; seen[k] = 1; out.push({ vorhabenId: vid, anlass: anlass, quelle: "automatisch", info: info }); }
    (db.workstreams || []).forEach(function (e) {
      var c = PMO.epicConfidence(db, e), erst = c.werte.length === 1 && (c.aktuell === 20 || c.aktuell === 0);
      if (c.aktualisiert && (c.rueckgang > 20 || erst || (c.werte.length > 1 && c.aktuell <= 20 && c.vorher > 20)))
        add(e.initiativeId, "Confidence-Rückgang", "Epic „" + e.titel + "“ (" + e.einheit + "): " + (c.vorher === null ? "" : c.vorher + " % → ") + c.aktuell + " %");
      if (e.zugesagt === false) add(e.initiativeId, "Scope-Änderung", "Neues Epic nach Commitment: „" + e.titel + "“");
    });
    (db.bewertungen || []).forEach(function (b) { if (b.demoBedarf && b.demoTerminId === t.id) add(b.vorhabenId, "Demo mit Feedback-Bedarf", "Demo aus der QBR-Bewertung"); });
    return out;
  }
  function pruefung(a) {   // simulierte Themenprüfung
    if (a.anlass === "Scope-Änderung") return { ziel: "Vorstandssitzung", grund: "Scope ändert die Zusage des Quartals (Governance)." };
    if (a.anlass === "Thema des Vorstands") return { ziel: "Vorstandssitzung", grund: "Vom Vorstand gesetzt." };
    return { ziel: "BWR", grund: "" };
  }
  function themaDaten(db, t, a, extra) {
    var ep = (db.workstreams || []).filter(function (e) { return e.initiativeId === a.vorhabenId; }), conf = PMO.vorhabenConfidence(db, a.vorhabenId), p = pruefung(a);
    var art = a.anlass === "Demo mit Feedback-Bedarf" ? "Feedback" : "Entscheidung";
    return Object.assign({ terminId: t.id, vorhabenId: a.vorhabenId, anlass: a.anlass, quelle: a.quelle, confidence: conf && conf.aktuell !== null ? conf.aktuell : "", aenderung: a.info || "", vorschlag: "",
      art: art, vorstandNoetig: p.ziel === "Vorstandssitzung", pruefungZiel: p.ziel, pruefungGrund: p.grund, minuten: art === "Entscheidung" ? 10 : 5, reihenfolge: 0,
      einheiten: ep.map(function (e) { return e.einheit; }).filter(function (x, i, l) { return x && l.indexOf(x) === i; }), status: "auf Agenda", ergebnis: null }, extra || {});
  }
  function save(ctx, art, rec, msg) { return ctx.store.upsert(art, rec, ctx.user()).then(function (r) { if (msg) PMO.toast(msg, "ok"); ctx.rerender(); return r; }).catch(function (e) { fail(e, ctx); }); }
  var kannC = function (db) { return PMO.darf(db, "c", "aendern"); };

  /* ---------- Übersicht ---------- */
  function uebersicht(root, db, ctx) {
    root.appendChild(h("div.page-head", h("h1", "C BWR: Übersicht")));
    var l = PMO.termineSortiert(db, "BWR");
    if (!l.length) { root.appendChild(h("div.card", PMO.empty("Keine BWR-Termine."))); return; }
    root.appendChild(h("div.card.tablecard", h("table.tbl", h("thead", h("tr", ["Termin", "Status", "Themen", "Nächster Schritt", ""].map(function (x) { return h("th", { scope: "col" }, x); }))),
      h("tbody", l.map(function (t) {
        var th = themenVon(db, t.id), st = bwrStatus(db, t), n = th.filter(function (x) { return x.status !== "aussortiert"; }).length;
        var next = t.durchgefuehrt ? "–" : !th.length ? "Themen sammeln" : th.some(function (x) { return !x.ergebnis && x.status === "auf Agenda"; }) ? "Agenda und Live" : "Ergebnis";
        return h("tr", h("td.nowrap", PMO.formatTermin(tag10(t)) + " " + String(t.start).slice(11, 16)), h("td", tag(st, t.durchgefuehrt ? "ok" : "")), h("td", String(n)), h("td", next), h("td", h("a.btn.sm.ghost", { href: "#/c/bwr/" + t.id }, "Öffnen")));
      })))));
  }

  /* ---------- BWR je Termin ---------- */
  function bwrSeite(root, db, ctx, tid) {
    var t = terminOf(db, tid);
    if (!t) { root.appendChild(h("div.card", PMO.empty("Termin nicht gefunden.", "", h("a.btn", { href: "#/c/uebersicht" }, "Zur Übersicht")))); return; }
    var kann = kannC(db);
    root.appendChild(PMO.crumbs([["BWR", "#/c/uebersicht"], [PMO.formatTermin(tag10(t)) + " BWR"]]));
    root.appendChild(h("div.page-head", h("h1", "BWR " + PMO.formatTermin(tag10(t))), h("div.head-r", tag(bwrStatus(db, t), t.durchgefuehrt ? "ok" : ""), PMO.printButton())));
    root.appendChild(h("nav.subtabs", { "aria-label": "Schritte" }, SCHRITTE.map(function (s) {
      return h("a.subtab", { href: "#/c/bwr/" + tid, "aria-current": s[0] === schritt ? "page" : false, onclick: function (ev) { ev.preventDefault(); schritt = s[0]; ctx.rerender(); } }, s[1]);
    })));
    var c = h("div.tabpanel"); root.appendChild(c);
    if (schritt === "vorbereitung") vorbereitung(c, db, ctx, t, kann);
    else if (schritt === "themen") themen(c, db, ctx, t, kann);
    else if (schritt === "agenda") agenda(c, db, ctx, t, kann);
    else if (schritt === "live") live(c, db, ctx, t, kann);
    else ergebnis(c, db, ctx, t, kann);
  }

  function vorbereitung(c, db, ctx, t, kann) {
    var k = tag10(t), eh = {};
    (db.workstreams || []).forEach(function (e) { var cc = PMO.epicConfidence(db, e); var x = eh[e.einheit] = eh[e.einheit] || { n: 0, ok: 0 }; x.n++; if (cc.aktualisiert) x.ok++; });
    c.appendChild(h("section.card", h("h3", "Fristen"), h("p", "Erinnerung: ", h("strong", PMO.formatTermin(addDays(k, -7))), " (7 Tage vorher) · Stichtag für Confidence: ", h("strong", PMO.formatTermin(addDays(k, -4))), " (4 Tage vorher)")));
    var fehlend = Object.keys(eh).filter(function (e) { return eh[e].ok < eh[e].n; });
    c.appendChild(h("section.card.tablecard", h("h3", "Confidence aktualisiert?"), h("table.tbl", h("thead", h("tr", ["Einheit", "Epics", "Aktualisiert", "Stand"].map(function (x) { return h("th", { scope: "col" }, x); }))),
      h("tbody", Object.keys(eh).sort().map(function (e) { var x = eh[e]; return h("tr", h("td", e), h("td", String(x.n)), h("td", x.ok + " von " + x.n), h("td", x.ok === x.n ? tag("ja", "ok") : tag("fehlt", "warn"))); }))),
      h("p.small.muted", "Ein fehlender Wert gilt nicht als Rückgang.")));
    if (kann) c.appendChild(h("div.actions",
      h("button.btn", { type: "button", disabled: !fehlend.length, onclick: function () {
        save(ctx, "ausgang", { art: "Outlook-Mail", betreff: "Erinnerung: Confidence bis " + PMO.formatTermin(addDays(k, -4)) + " aktualisieren", empfaenger: fehlend.join(", "), inhalt: "Bitte die Confidence Ihrer Epics aktualisieren.", bezug: t.id, erzeugtDurch: "Regel", status: "Entwurf", freigegebenAm: "", freigegebenVon: "" }, "Erinnerung im Ausgang abgelegt (simuliert)");
      } }, "Erinnerung vorbereiten"),
      h("p.small.muted", "Der Stichtag der Werte ergibt sich aus dem Datum der Eingabe; „Stichtag ziehen“ ist im Prototyp nicht nötig.")));
  }

  function themen(c, db, ctx, t, kann) {
    var vorh = themenVon(db, t.id), kand = anlaesse(db, t).filter(function (a) { return !vorh.some(function (x) { return x.vorhabenId === a.vorhabenId && x.anlass === a.anlass; }); });
    c.appendChild(h("section.card", h("h3", "Vorgeschlagene Themen (automatisch)"), kand.length ? h("ul.ms-list", kand.map(function (a) {
      return h("li", h("strong", vhName(db, a.vorhabenId)), " · ", a.anlass, h("div.small.muted", a.info), kann ? h("div.actions",
        h("button.btn.sm", { type: "button", onclick: function () { save(ctx, "themen", themaDaten(db, t, a), "Thema aufgenommen"); } }, "Aufnehmen"),
        h("button.btn.sm.ghost", { type: "button", onclick: function () { save(ctx, "themen", themaDaten(db, t, a, { status: "aussortiert" }), "Aussortiert"); } }, "Aussortieren")) : null);
    })) : h("p.muted", "Keine weiteren Anlässe. Weitere Themen kommen über „Thema einreichen“ oder als Vorstandsthema.")));
    c.appendChild(h("section.card.tablecard", h("h3", "Themen dieses BWR"), vorh.length ? h("table.tbl", h("thead", h("tr", ["Vorhaben", "Anlass", "Quelle", "Art", "Prüfung", "Status", ""].map(function (x) { return h("th", { scope: "col" }, x); }))),
      h("tbody", vorh.map(function (x) {
        var set = function (st) { return h("button.btn.sm.ghost", { type: "button", onclick: function () { save(ctx, "themen", Object.assign({}, x, { status: st })); } }, st === "auf Agenda" ? "Aufnehmen" : st === "vertagt" ? "Vertagen" : "Aussortieren"); };
        return h("tr", h("td", h("a", { href: "#/b/vorhaben/" + x.vorhabenId }, vhName(db, x.vorhabenId))), h("td", x.anlass), h("td", x.quelle), h("td", x.art),
          h("td", x.pruefungZiel === "Vorstandssitzung" ? tag("Vorstandssitzung", "warn") : "BWR", x.pruefungGrund ? h("div.small.muted", x.pruefungGrund) : null), h("td", x.status),
          h("td", kann ? [set("auf Agenda"), set("vertagt"), set("aussortiert")] : null));
      }))) : h("p.muted", "Noch keine Themen aufgenommen.")));
    if (kann) c.appendChild(h("button.btn.ghost", { type: "button", onclick: function () {
      var n = 0; seq(vorh, function (x) { var p = pruefung({ anlass: x.anlass }); if (p.ziel !== x.pruefungZiel || x.vorstandNoetig) { n++; return ctx.store.upsert("themen", Object.assign({}, x, { pruefungZiel: p.ziel === "Vorstandssitzung" || x.vorstandNoetig ? "Vorstandssitzung" : "BWR", pruefungGrund: p.grund || x.pruefungGrund || "Vom Team als Vorstandsentscheidung markiert." }), ctx.user()); } return null; })
        .then(function () { PMO.toast("Themenprüfung (simuliert) fertig, " + n + " Themen markiert", "ok"); ctx.rerender(); }).catch(function (e) { fail(e, ctx); });
    } }, "Themenprüfung (KI-Entwurf, simuliert)"));
  }

  function agenda(c, db, ctx, t, kann) {
    var l = themenVon(db, t.id).filter(function (x) { return x.status === "auf Agenda"; }), gesamt = l.reduce(function (s, x) { return s + (+x.minuten || 0); }, 0);
    c.appendChild(h("section.card", h("h3", "Opening-Überblick"),
      h("p", l.length + " Themen · " + gesamt + " Minuten" + (gesamt > 120 ? " – Warnung: mehr als 120 Minuten" : "")),
      h("p", "Gesamtstatus: ", PMO.portfolioKennzahlen ? (function (k) { return k.imPlan + " Auf Kurs, " + k.beobachten + " Beobachten, " + k.kritisch + " Kritisch"; })(PMO.portfolioKennzahlen(db)) : ""),
      PMO.budgetApkv(db) ? h("p", "Budget APKV: " + PMO.budgetApkv(db).verbrauch + " % verbraucht") : null));
    c.appendChild(h("section.card.tablecard", h("h3", "Agenda"), l.length ? h("table.tbl", h("thead", h("tr", ["#", "Vorhaben", "Art", "Min", "Confidence", "Teilnehmer (Einheiten)"].map(function (x) { return h("th", { scope: "col" }, x); }))),
      h("tbody", l.map(function (x, i) { return h("tr", h("td", String(i + 1)), h("td", vhName(db, x.vorhabenId)), h("td", x.art), h("td", String(x.minuten)), h("td", x.confidence === "" ? "–" : x.confidence + " %"), h("td", (x.einheiten || []).join(", "))); }))) : h("p.muted", "Keine Themen auf der Agenda.")));
    if (kann) c.appendChild(h("div.actions",
      h("button.btn", { type: "button", onclick: function () {
        var sorted = l.slice().sort(function (a, b) { return (a.art === "Entscheidung" ? 0 : 1) - (b.art === "Entscheidung" ? 0 : 1) || (a.confidence === "" ? 100 : a.confidence) - (b.confidence === "" ? 100 : b.confidence); });
        seq(sorted, function (x) { var i = sorted.indexOf(x) + 1; return ctx.store.upsert("themen", Object.assign({}, x, { reihenfolge: i, minuten: x.art === "Entscheidung" ? 10 : 5 }), ctx.user()); })
          .then(function () { PMO.toast("Agenda-Entwurf (simuliert) erstellt", "ok"); ctx.rerender(); }).catch(function (e) { fail(e, ctx); });
      } }, "Agenda-Entwurf (KI-Entwurf, simuliert)"),
      h("button.btn.ghost", { type: "button", disabled: !l.length, onclick: function () {
        var start = new Date(String(t.start).slice(0, 16)), min = 0;
        seq(l, function (x) { var s = new Date(start.getTime() + min * 60000); min += +x.minuten || 0; var hh = ("0" + s.getHours()).slice(-2) + ":" + ("0" + s.getMinutes()).slice(-2);
          return ctx.store.upsert("ausgang", { art: "Outlook-Termin", betreff: "BWR-Thema: " + vhName(db, x.vorhabenId) + " (" + hh + ")", empfaenger: (x.einheiten || []).join(", "), inhalt: x.anlass + ", " + x.minuten + " Minuten", bezug: t.id, erzeugtDurch: "KI-Entwurf simuliert", status: "Entwurf", freigegebenAm: "", freigegebenVon: "" }, ctx.user()); })
          .then(function () { PMO.toast("Einladungen im Ausgang abgelegt (simuliert)", "ok"); ctx.rerender(); }).catch(function (e) { fail(e, ctx); });
      } }, "Einladungen vorbereiten")));
  }

  /* Timebox-Uhr je Thema: zählt von der Timebox herunter, warnt bei Ablauf */
  var timer = null;
  function stopUhr() { if (timer) { clearInterval(timer); timer = null; } }
  function uhr(x) {
    var rest = (+x.minuten || 10) * 60, anzeige = h("strong.uhr", { "aria-live": "off" }, fmt(rest)), hinweis = h("span.small", { role: "status" });
    function fmt(r) { var m = Math.floor(Math.abs(r) / 60), sek = Math.abs(r) % 60; return (r < 0 ? "−" : "") + ("0" + m).slice(-2) + ":" + ("0" + sek).slice(-2); }
    var btn = h("button.btn.sm.ghost", { type: "button" }, "Timebox starten");
    btn.addEventListener("click", function () {
      if (timer) { stopUhr(); btn.textContent = "Timebox starten"; return; }
      stopUhr(); btn.textContent = "Timebox anhalten";
      timer = setInterval(function () { rest--; anzeige.textContent = fmt(rest); if (rest === 0) { hinweis.textContent = " Zeit abgelaufen"; hinweis.className = "small err-c"; } }, 1000);
    });
    return h("p", "Timebox: ", anzeige, " ", btn, hinweis);
  }
  function live(c, db, ctx, t, kann) {
    stopUhr();
    var l = themenVon(db, t.id).filter(function (x) { return x.status === "auf Agenda" || x.status === "behandelt"; });
    if (!l.length) { c.appendChild(h("div.card", PMO.empty("Keine Themen auf der Agenda."))); return; }
    l.forEach(function (x, i) {
      var box = h("section.card", h("h3", (i + 1) + ". " + vhName(db, x.vorhabenId)), h("p.small", x.anlass + " · " + x.art + " · Timebox " + x.minuten + " Min" + (x.vorstandNoetig ? " · Vorstand entscheidet" : "")), x.aenderung ? h("p.small.muted", x.aenderung) : null);
      if (!x.ergebnis) box.appendChild(uhr(x));
      if (x.ergebnis) box.appendChild(h("p", tag("behandelt", "ok"), " ", x.art === "Feedback" ? "Feedback: " + (x.ergebnis.feedback || "–") : (x.ergebnis.angenommen ? "Vorschlag angenommen" : "Vorschlag nicht angenommen") + (x.ergebnis.einwand ? " (Einwand, " + x.ergebnis.runden + " Runden)" : ""), x.ergebnis.feedback && x.art !== "Feedback" ? " · " + x.ergebnis.feedback : ""));
      else if (kann) {
        var ein = PMO.select("einwand", [{ value: "nein", label: "Nein, kein Einwand" }, { value: "ja", label: "Ja, Einwand" }], "nein"), fb = PMO.input("fb", "", { placeholder: x.art === "Feedback" ? "Feedback" : "Argumente / Notiz", style: "min-width:20rem" });
        var f = h("form.inline-form", { novalidate: true }, x.art === "Entscheidung" ? h("label.small", "Fundamental Objection? ", ein) : null, fb, h("button.btn.sm", { type: "submit" }, "Ergebnis speichern"));
        f.addEventListener("submit", function (ev) {
          ev.preventDefault();
          var einw = ein.value === "ja";
          save(ctx, "themen", Object.assign({}, x, { status: "behandelt", ergebnis: { einwand: einw, runden: einw ? 2 : 1, angenommen: !einw, feedback: fb.value.trim() } }), "Ergebnis gespeichert");
        });
        box.appendChild(f);
      }
      c.appendChild(box);
    });
    c.appendChild(h("p.small.muted", "Gespeichert wird nur das Ergebnis, nicht wer wie gestimmt hat."));
  }

  function ergebnis(c, db, ctx, t, kann) {
    var l = themenVon(db, t.id).filter(function (x) { return x.status === "behandelt"; }), dl = (db.decisionlog || []).filter(function (d) { return d.terminId === t.id; });
    c.appendChild(h("section.card", h("h3", "Decision Log dieses BWR"), dl.length ? dlTabelle(db, ctx, dl, kann) : h("p.muted", "Noch keine Einträge.")));
    if (kann) c.appendChild(h("div.actions",
      h("button.btn", { type: "button", disabled: !l.length, onclick: function () {
        var neu = l.filter(function (x) { return !dl.some(function (d) { return d.themaId === x.id; }); });
        seq(neu, function (x) {
          var jira = x.pruefungZiel !== "Vorstandssitzung";
          return ctx.store.upsert("decisionlog", { datum: PMO.heute(), quelle: "BWR", terminId: t.id, vorhabenId: x.vorhabenId, themaId: x.id, art: x.art, entscheidung: (x.art === "Feedback" ? "Feedback: " : x.ergebnis.angenommen ? "Angenommen: " : "Nicht angenommen: ") + (x.vorschlag || x.anlass), begruendung: x.ergebnis.feedback || x.aenderung || x.anlass, umsetzendeEinheit: (x.einheiten || [])[0] || "", frist: "", watchlist: false, status: "offen", jiraRelevant: jira }, ctx.user())
            .then(function () { return jira ? ctx.store.upsert("ausgang", { art: "Jira schreiben", betreff: "Entscheidung zu " + x.vorhabenId, empfaenger: "Jira (simuliert)", inhalt: x.anlass, bezug: x.vorhabenId, erzeugtDurch: "KI-Entwurf simuliert", status: "Entwurf", freigegebenAm: "", freigegebenVon: "" }, ctx.user()) : null; });
        }).then(function () { PMO.toast(neu.length + " Einträge als Entwurf übernommen (simuliert)", "ok"); ctx.rerender(); }).catch(function (e) { fail(e, ctx); });
      } }, "Decision-Log-Entwurf (KI-Entwurf, simuliert)"),
      h("button.btn.ghost", { type: "button", onclick: function () {
        var th = themenVon(db, t.id).filter(function (x) { return x.status !== "aussortiert"; });
        save(ctx, "ausgang", { art: "Confluence-Seite", betreff: "BWR " + PMO.formatTermin(tag10(t)) + ": Dokumentation", empfaenger: "Confluence (simuliert)", inhalt: "Agenda\n" + th.map(function (x, i) { return (i + 1) + ". " + vhName(db, x.vorhabenId) + " (" + x.anlass + ")"; }).join("\n") + "\n\nDecision Log\n" + dl.map(function (d) { return "- " + d.entscheidung; }).join("\n"), bezug: t.id, erzeugtDurch: "Regel", status: "Entwurf", freigegebenAm: "", freigegebenVon: "" }, "Confluence-Seite im Ausgang abgelegt (simuliert)");
      } }, "Confluence-Seite vorbereiten"),
      h("button.btn.ghost", { type: "button", onclick: function () { save(ctx, "termine", Object.assign({}, t, { durchgefuehrt: !t.durchgefuehrt }), t.durchgefuehrt ? "Wieder geöffnet" : "BWR als durchgeführt markiert"); } }, t.durchgefuehrt ? "Wieder öffnen" : "Als durchgeführt setzen")));
    c.appendChild(h("p.small.muted", "Dokumente (Transkript, Protokoll) kommen mit dem Upload an den Terminen."));
  }

  /* ---------- Decision Log ---------- */
  function dlTabelle(db, ctx, l, kann) {
    return h("div.tablecard", h("table.tbl", h("thead", h("tr", ["Datum", "Quelle", "Vorhaben", "Entscheidung", "Begründung", "Einheit", "Status", "Watch"].map(function (x) { return h("th", { scope: "col" }, x); }))),
      h("tbody", l.map(function (d) {
        var chg = function (p) { return function () { save(ctx, "decisionlog", Object.assign({}, d, p)); }; };
        return h("tr", h("td.nowrap", PMO.formatTermin(d.datum)), h("td", d.quelle), h("td", d.vorhabenId ? vhName(db, d.vorhabenId) : "–"), h("td", d.entscheidung), h("td", d.begruendung), h("td", d.umsetzendeEinheit || "–"),
          h("td", kann ? h("button.btn.sm.ghost", { type: "button", onclick: chg({ status: d.status === "offen" ? "umgesetzt" : "offen" }) }, d.status) : d.status),
          h("td", kann ? h("button.btn.sm.ghost", { type: "button", "aria-pressed": !!d.watchlist, onclick: chg({ watchlist: !d.watchlist }) }, d.watchlist ? "★" : "☆") : (d.watchlist ? "★" : "")));
      }))));
  }
  function decisionlog(root, db, ctx) {
    root.appendChild(h("div.page-head", h("h1", "C BWR: Decision Log")));
    var f = PMO.select("q", [{ value: "", label: "Alle Quellen" }, { value: "BWR", label: "BWR" }, { value: "QBR-Bewertung", label: "QBR-Bewertung" }, { value: "Rangänderung", label: "Rangänderung" }, { value: "Termin", label: "Termin" }, { value: "watch", label: "Nur Watch-List" }], logFilter);
    f.addEventListener("change", function () { logFilter = f.value; ctx.rerender(); });
    root.appendChild(h("p", h("label.small", "Filter ", f)));
    var l = (db.decisionlog || []).filter(function (d) { return !logFilter || (logFilter === "watch" ? d.watchlist : d.quelle === logFilter); }).sort(function (a, b) { return a.datum < b.datum ? 1 : -1; });
    var rl = (db.bewertungen || []).filter(function (b) { return b.rangBegruendung && b.rangFinal !== b.rangUrsprung; });
    if (!l.length && !rl.length) { root.appendChild(h("div.card", PMO.empty("Noch keine Einträge.", "Sie entstehen aus BWR-Ergebnissen und Terminen."))); return; }
    if (l.length) root.appendChild(h("div.card", dlTabelle(db, ctx, l, kannC(db))));
    if (rl.length && (!logFilter || logFilter === "Rangänderung")) root.appendChild(h("section.card", h("h3", "Rangänderungen (aus Modul A)"), h("ul.ms-list", rl.map(function (b) { return h("li", vhName(db, b.vorhabenId) + ": Rang " + b.rangUrsprung + " → " + b.rangFinal + ". " + b.rangBegruendung); }))));
  }

  /* ---------- Thema einreichen ---------- */
  function einreichen(root, db, ctx) {
    root.appendChild(h("div.page-head", h("h1", "C BWR: Thema einreichen")));
    var nxt = PMO.naechsterTermin(db, "BWR"), bw = PMO.termineSortiert(db, "BWR");
    var form = h("form.card.form", { novalidate: true, "aria-label": "Thema einreichen" });
    var vsel = PMO.select("vorhabenId", [{ value: "", label: "Bitte wählen" }].concat((db.initiativen || []).filter(function (i) { return i.aktiv !== false; }).map(function (i) { return { value: i.id, label: i.titel }; })), "");
    var conf = PMO.input("confidence", "", { readonly: true });
    vsel.addEventListener("change", function () { var c = vsel.value ? PMO.vorhabenConfidence(db, vsel.value) : null; conf.value = c && c.aktuell !== null ? c.aktuell + " %" : ""; });
    form.appendChild(h("div.grid",
      F("e-v", "Vorhaben", vsel, { required: true }),
      F("e-a", "Anlass", PMO.select("anlass", ANLAESSE.map(function (a) { return { value: a, label: a }; }), "Confidence-Rückgang"), { required: true }),
      F("e-c", "Aktuelle Confidence", conf),
      F("e-t", "BWR-Termin", PMO.select("terminId", bw.map(function (t) { return { value: t.id, label: PMO.formatTermin(tag10(t)) }; }), nxt ? nxt.id : ""), { required: true }),
      F("e-ae", "Was hat sich geändert?", PMO.textarea("aenderung", "", 2), { wide: true }),
      F("e-vs", "Entscheidungsvorschlag des Teams", PMO.textarea("vorschlag", "", 2), { wide: true }),
      F("e-art", "Art", PMO.select("art", [{ value: "Entscheidung", label: "Entscheidung" }, { value: "Feedback", label: "Feedback" }], "Entscheidung")),
      h("div.field", h("label.check", h("input", { type: "checkbox", "data-key": "vorstandNoetig" }), " Vorstandsentscheidung nötig"))));
    form.appendChild(h("div.actions", h("button.btn", { type: "submit" }, "Thema einreichen")));
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var v = collect(form), errs = {};
      if (!v.vorhabenId) errs.vorhabenId = "Bitte ein Vorhaben wählen.";
      if (!v.terminId) errs.terminId = "Bitte einen BWR-Termin wählen.";
      PMO.showErrors(form, errs); if (PMO.hasErrors(errs)) { PMO.toast("Bitte die markierten Felder prüfen.", "err"); return; }
      var t = terminOf(db, v.terminId), a = { vorhabenId: v.vorhabenId, anlass: v.anlass, quelle: PMO.ich(db).rolle === "vorstand" ? "Vorstand" : "eingereicht", info: v.aenderung };
      var rec = themaDaten(db, t, a, { aenderung: v.aenderung, vorschlag: v.vorschlag, art: v.art, vorstandNoetig: !!v.vorstandNoetig, status: "vorgeschlagen", minuten: v.art === "Entscheidung" ? 10 : 5 });
      if (rec.vorstandNoetig) { rec.pruefungZiel = "Vorstandssitzung"; rec.pruefungGrund = rec.pruefungGrund || "Vom Team als Vorstandsentscheidung markiert."; }
      ctx.store.upsert("themen", rec, ctx.user()).then(function () { PMO.toast("Thema eingereicht", "ok"); location.hash = "#/c/bwr/" + t.id; schritt = "themen"; ctx.rerender(); }).catch(function (e) { fail(e, ctx); });
    });
    root.appendChild(form);
  }

  /* ---------- Dokumentation ---------- */
  function doku(root, db) {
    root.appendChild(h("div.page-head", h("h1", "C BWR: Dokumentation"), PMO.printButton()));
    var l = PMO.termineSortiert(db, "BWR").filter(function (t) { return t.durchgefuehrt || themenVon(db, t.id).length || (db.decisionlog || []).some(function (d) { return d.terminId === t.id; }); });
    if (!l.length) { root.appendChild(h("div.card", PMO.empty("Noch nichts dokumentiert.", "Sobald ein BWR Themen oder Ergebnisse hat, erscheint es hier."))); return; }
    root.appendChild(h("h2.sec-h", (db.einstellungen || {}).quartal || "Quartal"));
    l.forEach(function (t) {
      var th = themenVon(db, t.id).filter(function (x) { return x.status !== "aussortiert"; }), dl = (db.decisionlog || []).filter(function (d) { return d.terminId === t.id; });
      root.appendChild(h("section.card", h("h3", "BWR " + PMO.formatTermin(tag10(t)), " ", tag(bwrStatus(db, t), t.durchgefuehrt ? "ok" : "")),
        h("p.small.muted", "Agenda"), th.length ? h("ol", th.map(function (x) { return h("li", vhName(db, x.vorhabenId) + " (" + x.anlass + ", " + x.art + (x.ergebnis ? ", behandelt" : "") + ")"); })) : h("p.muted", "–"),
        h("p.small.muted", "Decision Log"), dl.length ? h("ul", dl.map(function (d) { return h("li", d.entscheidung); })) : h("p.muted", "–")));
    });
  }

  PMO.viewBwr = function (root, ctx, r) {
    var db = ctx.db;
    if (r.tab === "bwr" && r.sub) bwrSeite(root, db, ctx, r.sub);
    else if (r.tab === "einreichen") einreichen(root, db, ctx);
    else if (r.tab === "decisionlog") decisionlog(root, db, ctx);
    else if (r.tab === "doku") doku(root, db);
    else uebersicht(root, db, ctx);
  };
  PMO.resetBwrView = function () { stopUhr(); };
})();
