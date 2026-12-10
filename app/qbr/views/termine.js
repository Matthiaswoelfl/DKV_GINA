/* Termine (übergreifend, E-9): Kalender, Termin-Detail mit den drei Feldern, Auswahlfeld für Zuordnungen. */
(function () {
  "use strict";
  var PMO = window.PMO, h = PMO.h, F = PMO.field, I = PMO.input, collect = PMO.collect, fail = PMO.fail;
  var edit = null, filterTyp = "", filterQ = "";

  PMO.terminOf = function (db, id) { return (db.termine || []).filter(function (t) { return t.id === id; })[0] || null; };
  PMO.terminSelect = function (db, value, disabled) {
    var list = PMO.termineSortiert(db).filter(function (t) { return ["BWR", "Vorstandssitzung", "EMT-Kreis", "QBR-Bewertung"].indexOf(t.typ) >= 0; });
    var s = PMO.select("terminId", [{ value: "", label: "Keiner" }].concat(list.map(function (t) { return { value: t.id, label: t.typ + " " + PMO.formatTermin(t.start.slice(0, 10)) }; })), value || "");
    if (disabled) s.disabled = true;
    return s;
  };
  PMO.resetTermineView = function () { edit = null; };

  function zeit(t) {
    var a = t.start, b = t.ende || "";
    if (b && b.slice(0, 10) !== a.slice(0, 10)) return PMO.datumZeit(a) + " bis " + PMO.datumZeit(b);
    return PMO.datumZeit(a) + (b ? " bis " + b.slice(11, 16) + " Uhr" : "");
  }
  function lines(s) { return String(s || "").split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean); }

  PMO.viewTermine = function (root, ctx, route) {
    var db = ctx.db;
    if (route && route.id) { detail(root, ctx, route.id); return; }
    var typSel = PMO.select("typ", [{ value: "", label: "Alle Typen" }].concat(PMO.TERMIN_TYPEN.map(function (t) { return { value: t, label: t }; })), filterTyp);
    typSel.id = "t-typ"; typSel.setAttribute("aria-label", "Nach Typ filtern");
    var qSel = PMO.select("quartal", [{ value: "", label: "Alle Quartale" }].concat(Object.keys((db.termine || []).reduce(function (o, t) { o[t.quartal] = 1; return o; }, {})).sort().map(function (q) { return { value: q, label: q }; })), filterQ);
    qSel.id = "t-q"; qSel.setAttribute("aria-label", "Nach Quartal filtern");
    typSel.addEventListener("change", function () { filterTyp = typSel.value; ctx.rerender(); });
    qSel.addEventListener("change", function () { filterQ = qSel.value; ctx.rerender(); });
    var heute = PMO.heute();
    var list = PMO.termineSortiert(db).filter(function (t) { return (!filterTyp || t.typ === filterTyp) && (!filterQ || t.quartal === filterQ); });
    root.appendChild(h("section", h("div.page-head", h("h1", "Termine"), PMO.darf(db, "termine", "aendern") ? h("button.btn", { type: "button", onclick: function () { edit = "neu"; ctx.rerender(); } }, "Termin anlegen") : null),
      h("p.muted.small", "Alle wichtigen Termine des Zyklus. Heute ist der " + PMO.formatTermin(heute) + (db.einstellungen && db.einstellungen.demoDatum ? " (Demo-Datum)" : "") + "."),
      edit === "neu" ? neuForm(db, ctx) : null,
      h("div.bar", typSel, qSel),
      list.length ? h("div.card.tablecard", h("table.tbl",
        h("thead", h("tr", ["Datum", "Typ", "Titel", "Ort", "Quartal"].map(function (t) { return h("th", { scope: "col" }, t); }))),
        h("tbody", list.map(function (t) {
          var vorbei = (t.ende || t.start).slice(0, 10) < heute;
          return h("tr" + (vorbei ? ".inactive" : ""), h("td.nowrap", PMO.datumZeit(t.start)), h("td", h("span", { "aria-hidden": "true" }, (PMO.TERMIN_SYMBOL[t.typ] || "•") + " "), t.typ),
            h("td", h("a", { href: "#/termine/" + t.id }, t.titel)), h("td", t.ort || "–"), h("td", t.quartal || "–"));
        })))) : PMO.empty("Keine Termine gefunden.")));
  };

  function neuForm(db, ctx) {
    var f = h("form.card.form", { novalidate: true, "aria-label": "Termin anlegen" });
    f.appendChild(h("div.grid", F("n-typ", "Typ", PMO.select("typ", PMO.TERMIN_TYPEN.map(function (t) { return { value: t, label: t }; }), "BWR"), { required: true }),
      F("n-titel", "Titel", I("titel", "", { maxlength: 150 }), { required: true }), F("n-start", "Beginn", I("start", "", { type: "datetime-local" }), { required: true }),
      F("n-ende", "Ende", I("ende", "", { type: "datetime-local" })), F("n-ort", "Ort", I("ort", "")), F("n-q", "Quartal", I("quartal", (db.einstellungen || {}).quartal || ""))));
    f.appendChild(h("div.actions", h("button.btn", { type: "submit" }, "Speichern"), h("button.btn.ghost", { type: "button", onclick: function () { edit = null; ctx.rerender(); } }, "Abbrechen")));
    f.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var v = collect(f), rec = { typ: v.typ, titel: v.titel.trim(), start: v.start, ende: v.ende, ort: v.ort, quartal: v.quartal, besprochen: [], diskutieren: [], steht: [], vorhabenIds: [], notiz: "" };
      var errs = PMO.validateTermin(rec); PMO.showErrors(f, errs);
      if (PMO.hasErrors(errs)) { PMO.toast("Bitte die markierten Felder prüfen.", "err"); return; }
      ctx.store.upsert("termine", rec, ctx.user()).then(function (s) { edit = null; PMO.toast("Termin angelegt", "ok"); location.hash = "#/termine/" + s.id; }).catch(function (e) { fail(e, ctx); });
    });
    return f;
  }

  function detail(root, ctx, id) {
    var db = ctx.db, t = PMO.terminOf(db, id), kann = PMO.darf(db, "termine", "aendern");
    if (!t) { root.appendChild(PMO.empty("Termin nicht gefunden.", "", h("a.btn", { href: "#/termine" }, "Zur Liste"))); return; }
    root.appendChild(PMO.crumbs([["Termine", "#/termine"], [t.titel]]));
    root.appendChild(h("div.page-head", h("div", h("h1", { tabindex: "-1" }, t.titel), h("p.muted.small", h("span", { "aria-hidden": "true" }, (PMO.TERMIN_SYMBOL[t.typ] || "•") + " "), t.typ + " · " + zeit(t) + (t.ort ? " · " + t.ort : ""))),
      h("div.head-r", kann && edit !== t.id ? h("button.btn.ghost", { type: "button", onclick: function () { edit = t.id; ctx.rerender(); } }, "Felder bearbeiten") : null, h("button.btn.ghost", { type: "button", onclick: function () { PMO.praesentation(db, t); } }, "Präsentationsmodus"), PMO.printButton())));
    var felder = [["besprochen", "Was wird besprochen", "Themen, Vorhaben, Agenda-Punkte"], ["diskutieren", "Was muss diskutiert werden", "Offene Fragen, Entscheidungsbedarf"], ["steht", "Was steht", "Ergebnisse und Entscheidungen"]];
    if (edit === t.id && kann) {
      var f = h("form.card.form", { novalidate: true, "aria-label": "Termin bearbeiten" });
      f.appendChild(h("div.grid", felder.map(function (x) { return F("t-" + x[0], x[1], PMO.textarea(x[0], (t[x[0]] || []).join("\n"), 4), { wide: true, hint: x[2] + ". Ein Eintrag je Zeile." }); }), F("t-notiz", "Notiz", PMO.textarea("notiz", t.notiz || "", 2), { wide: true })));
      f.appendChild(h("div.actions", h("button.btn", { type: "submit" }, "Speichern"), h("button.btn.ghost", { type: "button", onclick: function () { edit = null; ctx.rerender(); } }, "Abbrechen")));
      f.addEventListener("submit", function (ev) {
        ev.preventDefault();
        var v = collect(f);
        ctx.store.upsert("termine", Object.assign({}, t, { besprochen: lines(v.besprochen), diskutieren: lines(v.diskutieren), steht: lines(v.steht), notiz: v.notiz }), ctx.user())
          .then(function () { edit = null; PMO.toast("Gespeichert", "ok"); ctx.rerender(); }).catch(function (e) { fail(e, ctx); });
      });
      root.appendChild(f);
    } else {
      var an = anzeige(db, t);
      root.appendChild(h("div.cards", felder.map(function (x) {
        var l = an[x[0]];
        return h("section.card", h("h3", x[1]), l.length ? h("ul.plain", l.map(function (e, i) {
          return h("li", e.text, e.auto ? h("span.small.muted", " (aus der Agenda)") : null, x[0] === "steht" && kann && PMO.darf(db, "c", "aendern") ? [" ", h("button.btn.sm.ghost", { type: "button", onclick: function () { insLog(ctx, t, e.text); } }, "Ins Decision Log übernehmen")] : null);
        })) : h("p.muted", "Noch nichts eingetragen."));
      })));
      if (t.notiz) root.appendChild(h("p.small.muted.mt", "Notiz: " + t.notiz));
    }
    root.appendChild(dokumente(db, ctx, t, kann));
  }

  /* Anzeige der drei Felder; bei BWR zusätzlich automatisch aus den Themen */
  function anzeige(db, t) {
    var o = {};
    ["besprochen", "diskutieren", "steht"].forEach(function (k) { o[k] = (t[k] || []).map(function (x) { return { text: x }; }); });
    if (t.typ === "BWR") (db.themen || []).filter(function (x) { return x.terminId === t.id && x.status !== "aussortiert"; }).forEach(function (x) {
      var vn = ((db.initiativen || []).filter(function (i) { return i.id === x.vorhabenId; })[0] || {}).titel || x.vorhabenId;
      o.besprochen.push({ text: vn + ": " + x.anlass, auto: true });
      if (x.art === "Entscheidung") o.diskutieren.push({ text: vn + ": Entscheidung zu " + x.anlass, auto: true });
    });
    return o;
  }
  function insLog(ctx, t, text) {
    ctx.store.upsert("decisionlog", { datum: PMO.heute(), quelle: "Termin", terminId: t.id, vorhabenId: "", themaId: "", art: "Entscheidung", entscheidung: text, begruendung: "Aus dem Termin „" + t.titel + "“ übernommen", umsetzendeEinheit: "", frist: "", watchlist: false, status: "offen", jiraRelevant: false }, ctx.user())
      .then(function () { PMO.toast("Ins Decision Log übernommen", "ok"); ctx.rerender(); }).catch(function (e) { fail(e, ctx); });
  }

  /* ---------- Dokumente (Dateien liegen im Browser, IndexedDB) ---------- */
  var DB = null;
  function idb() {
    if (DB) return DB;
    DB = new Promise(function (res, rej) { var r = indexedDB.open("qbr-dateien", 1); r.onupgradeneeded = function () { r.result.createObjectStore("dateien"); }; r.onsuccess = function () { res(r.result); }; r.onerror = function () { rej(r.error); }; });
    return DB;
  }
  function blob(mode, key, val) {
    return idb().then(function (d) { return new Promise(function (res, rej) {
      var tx = d.transaction("dateien", mode === "get" ? "readonly" : "readwrite"), st = tx.objectStore("dateien"), q = mode === "put" ? st.put(val, key) : mode === "get" ? st.get(key) : st.delete(key);
      q.onsuccess = function () { res(q.result); }; q.onerror = function () { rej(q.error); };
    }); });
  }
  var ERLAUBT = ["txt", "md", "docx", "pdf"], MAX = 10 * 1024 * 1024;
  var geoeffnet = {};
  function dokumente(db, ctx, t, kann) {
    var docs = (db.dokumente || []).filter(function (d) { return d.bezug === t.id; });
    var box = h("section.card.mt-b", h("h3", "Dokumente"));
    var gesperrt = t.typ === "QBR-Bewertung" || t.typ === "Sanity-Check";
    if (kann && !gesperrt) {
      box.appendChild(h("p.notice.small", { role: "note" }, "Nur nach Zustimmung von Datenschutz und Betriebsrat mit echten Inhalten nutzen. Keine KI-Auswertung."));
      var fi = h("input", { type: "file", accept: ".txt,.md,.docx,.pdf", "aria-label": "Dokument hochladen" });
      fi.addEventListener("change", function () {
        var f = fi.files[0]; if (!f) return;
        var ext = (f.name.split(".").pop() || "").toLowerCase();
        if (ERLAUBT.indexOf(ext) < 0) { PMO.toast("Erlaubt sind txt, md, docx und pdf.", "err"); fi.value = ""; return; }
        if (f.size > MAX) { PMO.toast("Die Datei ist größer als 10 MB.", "err"); fi.value = ""; return; }
        var key = "dok-" + Date.now() + "-" + Math.floor(Math.random() * 1e6);
        blob("put", key, f).then(function () {
          return ctx.store.upsert("dokumente", { bezug: t.id, art: /transkript/i.test(f.name) ? "Transkript" : /protokoll/i.test(f.name) ? "Protokoll" : "Sonstiges", dateiname: f.name, typ: ext, groesse: f.size, blobKey: key, hochgeladenAm: PMO.heute(), hochgeladenVon: ctx.user() }, ctx.user());
        }).then(function () { PMO.toast("Dokument gespeichert (nur in diesem Browser)", "ok"); ctx.rerender(); }).catch(function (e) { fail(e, ctx); });
      });
      box.appendChild(fi);
    } else if (gesperrt) box.appendChild(h("p.small.muted", "An Terminen vom Typ „" + t.typ + "“ gibt es keine Dokumente."));
    if (!docs.length) { box.appendChild(h("p.muted", "Keine Dokumente.")); return box; }
    box.appendChild(h("ul.ms-list", docs.map(function (d) {
      var li = h("li", h("strong", d.dateiname), " · " + d.art + " · " + Math.round(d.groesse / 1024) + " KB · " + PMO.formatTermin(d.hochgeladenAm) + " ");
      var anz = h("div");
      if (d.typ === "txt" || d.typ === "md") li.appendChild(h("button.btn.sm.ghost", { type: "button", onclick: function () {
        if (anz.firstChild) { anz.textContent = ""; return; }
        blob("get", d.blobKey).then(function (f) { return f ? f.text() : "Die Datei liegt nicht in diesem Browser."; }).then(function (x) { anz.appendChild(h("pre.vorschau", x)); });
      } }, "Anzeigen"));
      li.appendChild(h("button.btn.sm.ghost", { type: "button", onclick: function () {
        blob("get", d.blobKey).then(function (f) { if (!f) { PMO.toast("Die Datei liegt nicht in diesem Browser.", "err"); return; } var u = URL.createObjectURL(f), a = h("a", { href: u, download: d.dateiname }); document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 2000); });
      } }, "Herunterladen"));
      if (kann) li.appendChild(h("button.btn.sm.danger", { type: "button", onclick: function () {
        blob("del", d.blobKey).catch(function () {}).then(function () { return ctx.store.remove("dokumente", d.id, ctx.user()); }).then(function () { PMO.toast("Dokument gelöscht", "ok"); ctx.rerender(); }).catch(function (e) { fail(e, ctx); });
      } }, "Löschen"));
      li.appendChild(anz);
      return li;
    })));
    return box;
  }

  /* ---------- Präsentationsmodus ---------- */
  PMO.praesentation = function (db, t) {
    var an = anzeige(db, t), felder = [["besprochen", "Was wird besprochen"], ["diskutieren", "Was muss diskutiert werden"], ["steht", "Was steht"]], i = 0, prev = document.activeElement;
    var ov = h("div.praes", { role: "dialog", "aria-modal": "true", "aria-label": "Präsentation " + t.titel, tabindex: "-1" });
    function zeichne() {
      ov.textContent = "";
      var l = an[felder[i][0]];
      ov.appendChild(h("div.praes-kopf", h("span", t.titel + " · " + (i + 1) + "/3"), h("button.btn.ghost", { type: "button", onclick: zu }, "Schließen (Esc)")));
      ov.appendChild(h("h2", felder[i][1]));
      ov.appendChild(l.length ? h("ul", l.map(function (e) { return h("li", e.text); })) : h("p", "Noch nichts eingetragen."));
      ov.appendChild(h("div.praes-fuss", h("button.btn.ghost", { type: "button", disabled: i === 0, onclick: function () { i--; zeichne(); } }, "← Zurück"), h("button.btn", { type: "button", disabled: i === 2, onclick: function () { i++; zeichne(); } }, "Weiter →")));
    }
    function key(ev) { if (ev.key === "Escape") zu(); else if (ev.key === "ArrowRight" && i < 2) { i++; zeichne(); } else if (ev.key === "ArrowLeft" && i > 0) { i--; zeichne(); } }
    function zu() { document.removeEventListener("keydown", key); ov.remove(); if (prev && prev.focus) prev.focus(); }
    document.addEventListener("keydown", key);
    zeichne(); document.body.appendChild(ov); ov.focus();
  };
})();
