/* V2f Verlauf einer Initiative: Statusberichte (Zeitleiste), Entscheidungen, Abhängigkeiten, Pflegehinweise */
(function () {
  "use strict";
  var PMO = window.PMO, h = PMO.h, F = PMO.field, I = PMO.input, collect = PMO.collect, fail = PMO.fail, guard = PMO.guard;
  var edit = null;   // "bericht" | "b:ID" | "e:neu" | "e:ID" | "a:neu" | "a:ID" | null
  PMO.resetVerlaufView = function () { edit = null; };

  var DIMS = [["ampelZeit", "Zeit"], ["ampelBudget", "Budget"], ["ampelRisiko", "Risiko"], ["ampelUmfang", "Umfang"]];

  function cancel(ctx) { return h("button.btn.ghost", { type: "button", onclick: function () { ctx.dirty = false; edit = null; ctx.rerender(); } }, "Abbrechen"); }
  function del(ctx, kind, rec, what) {
    return h("button.btn.sm.danger", { type: "button", "aria-label": what + " löschen", onclick: function () {
      if (!window.confirm(what + " wirklich löschen?")) return;
      ctx.store.remove(kind, rec.id, ctx.user()).then(function () { PMO.toast("Gelöscht", "ok"); ctx.rerender(); }).catch(function (e) { fail(e, ctx); });
    } }, "Löschen");
  }
  function save(ctx, kind, rec, f, errs) {
    PMO.showErrors(f, errs);
    if (PMO.hasErrors(errs)) { PMO.toast("Bitte die markierten Felder prüfen.", "err"); return; }
    ctx.store.upsert(kind, rec, ctx.user()).then(function () { ctx.dirty = false; edit = null; PMO.toast("Gespeichert", "ok"); ctx.rerender(); }).catch(function (e) { fail(e, ctx); });
  }

  /* ---------- Statusberichte ---------- */
  function berichtForm(db, ini, b, ctx) {
    var cfg = db.stammwerte, isNew = !b.id, a = PMO.ampeln(db, ini, cfg);
    var pre = isNew ? { datum: PMO.dayKey(PMO.today()), ampelZeit: a.zeit, ampelBudget: a.budget || "im-plan", ampelRisiko: a.risiko, ampelUmfang: a.fortschritt, verfasser: ctx.user() } : b;
    var opts = cfg.status.map(function (s) { return { value: s.id, label: s.name }; });
    var f = h("form.card.form.berichtform", { novalidate: true, "aria-label": isNew ? "Statusbericht schreiben" : "Statusbericht ändern" });
    f.appendChild(h("div.grid",
      F("sb-datum", "Datum", I("datum", pre.datum, { type: "date" }), { required: true }),
      F("sb-wer", "Verfasser", I("verfasser", pre.verfasser || "", { maxlength: 100 })),
      DIMS.map(function (d) { return F("sb-" + d[0], "Ampel " + d[1], PMO.select(d[0], opts, pre[d[0]]), { required: true, hint: isNew ? "Vorschlag aus den Daten, Sie können ihn ändern." : null }); }),
      F("sb-text", "Zusammenfassung", PMO.textarea("zusammenfassung", b.zusammenfassung, 4), { required: true, wide: true }),
      F("sb-next", "Nächste Schritte", PMO.textarea("naechsteSchritte", b.naechsteSchritte, 3), { wide: true })));
    f.appendChild(h("div.actions", h("button.btn", { type: "submit" }, "Speichern"), cancel(ctx)));
    f.addEventListener("input", function () { ctx.dirty = true; });
    f.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var v = collect(f), rec = Object.assign({}, b, { initiativeId: ini.id, titel: v.datum, datum: v.datum, zusammenfassung: v.zusammenfassung, naechsteSchritte: v.naechsteSchritte, verfasser: v.verfasser });
      DIMS.forEach(function (d) { rec[d[0]] = v[d[0]]; });
      save(ctx, "statusberichte", rec, f, PMO.validateStatusbericht(rec, cfg));
    });
    return f;
  }

  function berichte(db, ini, ctx) {
    var cfg = db.stammwerte, list = PMO.statusberichteOf(db, ini.id);
    if (!list.length) return PMO.empty("Noch kein Statusbericht.", "Schreiben Sie den ersten, damit der Verlauf nachvollziehbar wird.");
    return h("ol.timeline", list.map(function (b) {
      return h("li.tl-item", { id: "sb-" + b.id },
        h("div.tl-head", h("strong", PMO.formatTermin(b.datum)), h("span.muted.small", " · " + (b.verfasser || "ohne Verfasser"))),
        h("div.tl-amp", DIMS.map(function (d) { return h("span.tl-a", h("span.small.muted", d[1] + " "), PMO.statusPill(cfg, b[d[0]])); })),
        h("p", b.zusammenfassung),
        b.naechsteSchritte ? h("p.small", h("strong", "Nächste Schritte: "), b.naechsteSchritte) : null,
        h("div.actions",
          h("button.btn.sm.ghost", { type: "button", "aria-label": "Statusbericht vom " + PMO.formatTermin(b.datum) + " ändern", onclick: function () { guard(ctx, function () { edit = "b:" + b.id; ctx.rerender(); }); } }, "Bearbeiten"), " ",
          del(ctx, "statusberichte", b, "Statusbericht vom " + PMO.formatTermin(b.datum))));
    }));
  }

  /* ---------- Entscheidungen ---------- */
  PMO.entscheidungForm = function (ini, x, ctx, onDone) {
    var isNew = !x.id, db = ctx.db;
    var vosiSel = PMO.terminSelect(db, x.terminId || "", !PMO.istPmo(db)), bisIn = I("bis", x.bis || "", { type: "date" });
    vosiSel.addEventListener("change", function () { var v = PMO.terminOf(db, vosiSel.value); if (v) bisIn.value = v.start.slice(0, 10); });
    var f = h("form.card.form.entform", { novalidate: true, "aria-label": isNew ? "Entscheidung anlegen" : "Entscheidung ändern" });
    f.appendChild(h("div.grid",
      F("e-titel", "Entscheidung oder Eskalation", I("titel", x.titel, { maxlength: 200 }), { required: true, wide: true }),
      F("e-von", "Benötigt von", I("benoetigtVon", x.benoetigtVon || "", { maxlength: 100 }), { hint: "Person oder Gremium." }),
      F("e-bis", "Bis", bisIn),
      F("e-termin", "Zugeordneter Termin", vosiSel, { hint: PMO.istPmo(db) ? "Bei Auswahl wird „Bis“ mit dem Termin-Datum vorbelegt." : "Die Zuordnung setzt nur die Portfoliomanagerin." }),
      F("e-status", "Status", PMO.select("status", [{ value: "offen", label: "Offen" }, { value: "entschieden", label: "Entschieden" }], x.status || "offen"), { required: true }),
      F("e-erg", "Ergebnis", PMO.textarea("ergebnis", x.ergebnis, 2), { wide: true, hint: "Pflicht, sobald die Entscheidung getroffen ist." })));
    f.appendChild(h("div.actions", h("button.btn", { type: "submit" }, "Speichern"), cancel(ctx)));
    f.addEventListener("input", function () { ctx.dirty = true; });
    f.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var v = collect(f), rec = Object.assign({}, x, { initiativeId: ini.id, titel: v.titel, benoetigtVon: v.benoetigtVon, bis: v.bis, status: v.status, ergebnis: v.ergebnis, terminId: v.terminId || "" });
      save(ctx, "entscheidungen", rec, f, PMO.validateEntscheidung(rec));
    });
    return f;
  };

  function entscheidungen(db, ini, ctx, hi) {
    var list = PMO.entscheidungenOf(db, ini.id);
    if (!list.length) return PMO.empty("Keine Entscheidungen oder Eskalationen erfasst.", "");
    return h("div.tablecard", h("table.tbl",
      h("thead", h("tr", ["Entscheidung", "Benötigt von", "Bis", "Status", "Ergebnis", ""].map(function (t) { return h("th", { scope: "col" }, t); }))),
      h("tbody", list.map(function (x) {
        var over = PMO.entscheidungUeberfaellig(x);
        return h("tr" + (x.id === hi ? ".hi" : ""), { id: "e-" + x.id },
          h("td", h("strong", x.titel)), h("td", x.benoetigtVon || "–"),
          h("td.nowrap", x.bis ? PMO.formatTermin(x.bis) : "–", over ? h("span.over-t", " überfällig") : null, x.terminId && PMO.terminOf(db, x.terminId) ? h("span.small.muted", { title: PMO.terminOf(db, x.terminId).titel }, h("br"), PMO.terminOf(db, x.terminId).typ) : null),
          h("td", x.status === "offen" ? h("span.pill.warn", h("span", { "aria-hidden": "true" }, "▲"), "Offen") : h("span.pill.ok", h("span", { "aria-hidden": "true" }, "●"), "Entschieden")),
          h("td", x.ergebnis || "–"),
          h("td.nowrap",
            h("button.btn.sm.ghost", { type: "button", "aria-label": "Entscheidung " + x.titel + " bearbeiten", onclick: function () { guard(ctx, function () { edit = "e:" + x.id; ctx.rerender(); }); } }, "Bearbeiten"), " ",
            del(ctx, "entscheidungen", x, "Entscheidung „" + x.titel + "“")));
      }))));
  }

  /* ---------- Abhängigkeiten ---------- */
  function abhForm(db, ini, a, ctx) {
    var isNew = !a.id;
    var others = db.initiativen.filter(function (i) { return i.id !== ini.id; });
    var f = h("form.card.form.abhform", { novalidate: true, "aria-label": isNew ? "Abhängigkeit anlegen" : "Abhängigkeit ändern" });
    var crit = h("input", { type: "checkbox", "data-key": "kritisch", checked: !!a.kritisch });
    f.appendChild(h("div.grid",
      F("a-auf", "Dieses Vorhaben hängt ab von", PMO.select("aufInitiativeId", [{ value: "", label: "Bitte wählen" }].concat(others.map(function (i) { return { value: i.id, label: i.titel }; })), a.aufInitiativeId || ""), { required: true }),
      F("a-titel", "Worauf wird gewartet?", I("titel", a.titel || "", { maxlength: 200 }), { required: true }),
      F("a-besch", "Beschreibung", PMO.textarea("beschreibung", a.beschreibung, 2), { wide: true }),
      h("div.field", h("label.check", crit, " Kritisch (blockiert bei Verzug den Fortschritt)"))));
    f.appendChild(h("div.actions", h("button.btn", { type: "submit" }, "Speichern"), cancel(ctx)));
    f.addEventListener("input", function () { ctx.dirty = true; });
    f.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var v = collect(f), rec = Object.assign({}, a, { initiativeId: ini.id, aufInitiativeId: v.aufInitiativeId, titel: v.titel, beschreibung: v.beschreibung, kritisch: !!v.kritisch });
      save(ctx, "abhaengigkeiten", rec, f, PMO.validateAbhaengigkeit(rec, db));
    });
    return f;
  }

  function abhList(db, ini, ctx) {
    var ab = PMO.abhaengigkeitenOf(db, ini.id), name = {};
    db.initiativen.forEach(function (i) { name[i.id] = i.titel; });
    function item(a, other, mine) {
      return h("li.dep-row", h("a", { href: "#/b/vorhaben/" + other + "/verlauf" }, name[other] || other), " – " + a.titel + " ",
        a.kritisch ? h("span.pill.err", h("span", { "aria-hidden": "true" }, "■"), "Kritisch") : null,
        a.beschreibung ? h("span.small.muted", " " + a.beschreibung) : null,
        mine ? [" ", h("button.btn.sm.ghost", { type: "button", "aria-label": "Abhängigkeit " + a.titel + " bearbeiten", onclick: function () { guard(ctx, function () { edit = "a:" + a.id; ctx.rerender(); }); } }, "Bearbeiten"), " ", del(ctx, "abhaengigkeiten", a, "Abhängigkeit „" + a.titel + "“")] : null);
    }
    return h("div.deps",
      h("h4", "Dieses Vorhaben wartet auf"), ab.aus.length ? h("ul.dep-list", ab.aus.map(function (a) { return item(a, a.aufInitiativeId, true); })) : h("p.muted.small", "Keine Abhängigkeiten erfasst."),
      h("h4", "Andere warten auf dieses Vorhaben"), ab.ein.length ? h("ul.dep-list", ab.ein.map(function (a) { return item(a, a.initiativeId, false); })) : h("p.muted.small", "Keine."));
  }

  PMO.pflegeListe = function (list) {
    return h("ul.pflege", list.map(function (p) { return h("li", h("span", { "aria-hidden": "true" }, "▲ "), h("a", { href: p.href }, p.text)); }));
  };

  PMO.viewVerlauf = function (content, ctx, ini, route) {
    var db = ctx.db, cfg = db.stammwerte, hi = route.query && route.query.e;
    content.appendChild(h("div.page-head", h("h2", "Verlauf")));
    var pf = PMO.pflege(db, ini, cfg);
    content.appendChild(h("section.card.mt", { "aria-labelledby": "pf-h" }, h("h3#pf-h", "Pflegehinweise"),
      pf.length ? PMO.pflegeListe(pf) : h("p.muted", "Nichts offen. Berichte, Verantwortliche, Termine und Maßnahmen sind aktuell.")));

    content.appendChild(h("div.page-head.mt", h("h3", "Statusberichte"), h("div.head-r", h("button.btn", { type: "button", onclick: function () { guard(ctx, function () { edit = "bericht"; ctx.rerender(); }); } }, "Statusbericht schreiben"))));
    if (edit === "bericht") content.appendChild(berichtForm(db, ini, {}, ctx));
    else if (edit && edit.indexOf("b:") === 0) { var b = (db.statusberichte || []).filter(function (x) { return x.id === edit.slice(2); })[0]; if (b) content.appendChild(berichtForm(db, ini, b, ctx)); }
    content.appendChild(berichte(db, ini, ctx));

    content.appendChild(h("div.page-head.mt", h("h3", "Entscheidungen und Eskalationen"), h("div.head-r", h("button.btn", { type: "button", onclick: function () { guard(ctx, function () { edit = "e:neu"; ctx.rerender(); }); } }, "Entscheidung anlegen"))));
    if (edit === "e:neu") content.appendChild(PMO.entscheidungForm(ini, { status: "offen" }, ctx));
    else if (edit && edit.indexOf("e:") === 0) { var x = (db.entscheidungen || []).filter(function (y) { return y.id === edit.slice(2); })[0]; if (x) content.appendChild(PMO.entscheidungForm(ini, x, ctx)); }
    content.appendChild(entscheidungen(db, ini, ctx, hi));

    content.appendChild(h("div.page-head.mt", h("h3", "Abhängigkeiten"), h("div.head-r", h("button.btn", { type: "button", onclick: function () { guard(ctx, function () { edit = "a:neu"; ctx.rerender(); }); } }, "Abhängigkeit anlegen"))));
    if (edit === "a:neu") content.appendChild(abhForm(db, ini, {}, ctx));
    else if (edit && edit.indexOf("a:") === 0) { var a = (db.abhaengigkeiten || []).filter(function (y) { return y.id === edit.slice(2); })[0]; if (a) content.appendChild(abhForm(db, ini, a, ctx)); }
    content.appendChild(abhList(db, ini, ctx));

    if (hi) setTimeout(function () { var el = document.getElementById("e-" + hi); if (el) el.scrollIntoView({ block: "center" }); }, 30);
    else if (edit) setTimeout(function () { var el = content.querySelector("form input:not([disabled]), form select"); if (el) el.focus(); }, 30);
  };
})();
