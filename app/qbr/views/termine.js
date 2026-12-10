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
      h("div.head-r", kann && edit !== t.id ? h("button.btn.ghost", { type: "button", onclick: function () { edit = t.id; ctx.rerender(); } }, "Felder bearbeiten") : null, PMO.printButton())));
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
      root.appendChild(h("div.cards", felder.map(function (x) {
        var l = t[x[0]] || [];
        return h("section.card", h("h3", x[1]), l.length ? h("ul.plain", l.map(function (e) { return h("li", e); })) : h("p.muted", "Noch nichts eingetragen."));
      })));
      if (t.notiz) root.appendChild(h("p.small.muted.mt", "Notiz: " + t.notiz));
    }
  }
})();
