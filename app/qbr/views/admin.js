/* Admin (7.2): Rechte je Rolle, Personen mit Übersteuerung je Modul, Einstellungen mit Demo-Datum. Nur Vorschau, kein Schutz. */
(function () {
  "use strict";
  var PMO = window.PMO, h = PMO.h, F = PMO.field, I = PMO.input, collect = PMO.collect, fail = PMO.fail;
  var edit = null;
  PMO.resetAdminView = function () { edit = null; };

  var SUBS = [["rechte", "Rechte"], ["personen", "Personen"], ["einstellungen", "Einstellungen"]];
  var PRESETS = [["Review-Woche", "2026-12-17"], ["Bewertungstag", "2027-01-11"], ["Vor erstem BWR", "2027-01-22"], ["Nach erstem BWR", "2027-01-27"]];

  PMO.viewAdmin = function (root, ctx, route) {
    var sub = route.id || "rechte";
    root.appendChild(h("div.page-head", h("h1", "Admin")));
    root.appendChild(h("nav.subtabs", { "aria-label": "Admin-Bereiche" }, SUBS.map(function (s) { return h("a.subtab", { href: "#/admin/" + s[0], "aria-current": s[0] === sub ? "page" : false }, s[1]); })));
    var c = h("div.tabpanel"); root.appendChild(c);
    root.appendChild(h("p.notice.small", { role: "note" }, "Vorschau. In dieser Datei sind Rechte nicht geschützt."));
    if (sub === "personen") personen(c, ctx); else if (sub === "einstellungen") einstellungen(c, ctx); else rechte(c, ctx);
  };

  function stufenSelect(key, value, mitStandard, std) {
    var opts = (mitStandard ? [{ value: "", label: "wie Rolle (" + PMO.stufeName(std) + ")" }] : []).concat(PMO.STUFEN.map(function (s) { return { value: s[0], label: s[1] }; }));
    return PMO.select(key, opts, value || "");
  }

  function rechte(c, ctx) {
    var db = ctx.db, full = ctx.store.full || db;
    c.appendChild(h("p.muted.small", "Je Rolle und Bereich: ausgeblendet, lesen, ändern oder steuern. Änderungen wirken sofort. Ein ausgeblendetes Modul erscheint nicht im Umschalter. Die Rolle Vorstand hat in A immer mindestens „lesen“ (Abstimmen live)."));
    var tbody = h("tbody");
    PMO.ROLLEN.forEach(function (r) {
      var row = h("tr", h("th", { scope: "row" }, r[1]));
      PMO.BEREICHE.forEach(function (b) {
        var cur = PMO.rolleStufe(full, r[0], b[0]);
        var sel = stufenSelect("s", cur, false);
        sel.setAttribute("aria-label", r[1] + ", " + b[1]);
        sel.id = "rr-" + r[0] + "-" + b[0];
        sel.addEventListener("change", function () {
          var neu = JSON.parse(JSON.stringify(full.rollenrechte || {}));
          neu[r[0]] = neu[r[0]] || {}; neu[r[0]][b[0]] = sel.value;
          ctx.store.setConfig("rollenrechte", neu, ctx.user()).then(function (d) { ctx.db = d; ctx.rerender(); PMO.toast("Gespeichert", "ok"); }).catch(function (e) { fail(e, ctx); });
        });
        var std = (PMO.STANDARDRECHTE[r[0]] || {})[b[0]];
        row.appendChild(h("td", sel, cur !== std ? h("span.small.muted.block", "geändert") : null));
      });
      tbody.appendChild(row);
    });
    c.appendChild(h("div.card.tablecard", h("table.tbl", h("caption.sr-only", "Rechte je Rolle und Bereich"),
      h("thead", h("tr", [h("th", { scope: "col" }, "Rolle")].concat(PMO.BEREICHE.map(function (b) { return h("th", { scope: "col" }, b[1]); })))), tbody)));
    c.appendChild(h("button.btn.ghost.sm", { type: "button", onclick: function () {
      if (!window.confirm("Alle Rechte auf die Standardwerte zurücksetzen?")) return;
      ctx.store.setConfig("rollenrechte", {}, ctx.user()).then(function (d) { ctx.db = d; ctx.rerender(); PMO.toast("Standardrechte hergestellt", "ok"); }).catch(function (e) { fail(e, ctx); });
    } }, "Auf Standard zurücksetzen"));
  }

  function personForm(x, ctx) {
    var db = ctx.db, full = ctx.store.full || db, isNew = !x.id;
    var ov = x.rechteOverride || {};
    var f = h("form.card.form.personform", { novalidate: true, "aria-label": isNew ? "Person anlegen" : "Person ändern" });
    var sels = {};
    var grid = h("div.grid",
      F("p-name", "Name", I("titel", x.titel || "", { maxlength: 100 }), { required: true }),
      F("p-kennung", "Kennung", I("kennung", x.kennung || "", { maxlength: 60 }), { required: true }),
      F("p-rolle", "Rolle", PMO.select("rolle", PMO.ROLLEN.map(function (r) { return { value: r[0], label: r[1] }; }), x.rolle || "lesend"), { required: true }),
      F("p-einheit", "Einheit", I("einheit", x.einheit || "", { maxlength: 60 }), { hint: "Für Tribe- und Einheiten-Rollen: bestimmt, welche Epics geändert werden dürfen." }));
    f.appendChild(grid);
    f.appendChild(h("fieldset.ov", h("legend", "Rechte dieser Person (übersteuert die Rolle)"),
      h("div.grid", PMO.BEREICHE.map(function (b) {
        var s = stufenSelect("ov_" + b[0], ov[b[0]] || "", true, PMO.rolleStufe(full, x.rolle || "lesend", b[0]));
        s.id = "ov-" + b[0]; sels[b[0]] = s;
        return F("ov-" + b[0], b[1], s);
      }))));
    f.appendChild(h("div.actions", h("button.btn", { type: "submit" }, "Speichern"), h("button.btn.ghost", { type: "button", onclick: function () { edit = null; ctx.rerender(); } }, "Abbrechen")));
    f.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var v = collect(f), o = {};
      PMO.BEREICHE.forEach(function (b) { if (v["ov_" + b[0]]) o[b[0]] = v["ov_" + b[0]]; });
      var rec = Object.assign({}, x, { titel: v.titel.trim(), kennung: v.kennung.trim(), rolle: v.rolle, einheit: v.einheit.trim(), rechteOverride: o, budgetSicht: true, initiativen: [] });
      var errs = PMO.validatePerson(rec, full); PMO.showErrors(f, errs);
      if (PMO.hasErrors(errs)) { PMO.toast("Bitte die markierten Felder prüfen.", "err"); return; }
      ctx.store.upsert("personen", rec, ctx.user()).then(function () { edit = null; PMO.toast("Gespeichert", "ok"); ctx.rerender(); }).catch(function (e) { fail(e, ctx); });
    });
    return f;
  }

  function personen(c, ctx) {
    var db = ctx.db, full = ctx.store.full || db, list = full.personen || [];
    c.appendChild(h("div.sec-bar", h("p.muted.small", "Je Person kann jedes Modul übersteuert werden. Übersteuerte Zellen sind markiert."), h("button.btn", { type: "button", onclick: function () { edit = "neu"; ctx.rerender(); } }, "Person anlegen")));
    if (edit === "neu") c.appendChild(personForm({}, ctx));
    else if (edit) { var cur = list.filter(function (p) { return p.id === edit; })[0]; if (cur) c.appendChild(personForm(cur, ctx)); }
    c.appendChild(h("div.card.tablecard", h("table.tbl", h("caption.sr-only", "Personen und ihre Rechte"),
      h("thead", h("tr", ["Name", "Rolle", "Einheit"].concat(PMO.BEREICHE.map(function (b) { return b[1]; })).concat([""]).map(function (t) { return h("th", { scope: "col" }, t); }))),
      h("tbody", list.map(function (p) {
        var ich = PMO.ermittelnPerson(full, p.kennung);
        return h("tr", h("td", h("strong", p.titel), h("span.small.muted.block", p.kennung)), h("td", PMO.rolleName(p.rolle)), h("td", p.einheit || "–"),
          PMO.BEREICHE.map(function (b) { var ueb = !!(p.rechteOverride || {})[b[0]]; return h("td" + (ueb ? ".ueb" : ""), PMO.stufeName(ich.stufen[b[0]]), ueb ? h("span.small.block", "übersteuert") : null); }),
          h("td.nowrap", h("button.btn.sm.ghost", { type: "button", "aria-label": p.titel + " bearbeiten", onclick: function () { edit = p.id; ctx.rerender(); } }, "Bearbeiten"), " ",
            h("button.btn.sm.danger", { type: "button", "aria-label": p.titel + " entfernen", onclick: function () {
              if (!window.confirm("Person „" + p.titel + "“ entfernen?")) return;
              ctx.store.remove("personen", p.id, ctx.user()).then(function () { PMO.toast("Person entfernt", "ok"); ctx.rerender(); }).catch(function (e) { fail(e, ctx); });
            } }, "Entfernen")));
      })))));
  }

  function einstellungen(c, ctx) {
    var full = ctx.store.full || ctx.db, e = full.einstellungen || {};
    var f = h("form.card.form", { novalidate: true, "aria-label": "Einstellungen" });
    f.appendChild(h("div.grid",
      F("e-titel", "Titel", I("titel", e.titel || "", { maxlength: 120 }), { wide: true }),
      F("e-quartal", "Quartal", I("quartal", e.quartal || "")),
      F("e-demo", "Demo-Datum", I("demoDatum", e.demoDatum || "", { type: "date" }), { hint: "Ersetzt „heute“ im ganzen Prototyp. Leer = echtes Datum." }),
      F("e-ende", "Quartalsende", I("quartalsEnde", e.quartalsEnde || "", { type: "date" })),
      F("e-commit", "Commitment-Datum (QBR)", I("commitmentDatum", e.commitmentDatum || "", { type: "date" }), { hint: "Epics danach gelten als neuer Scope." }),
      F("e-endphase", "Endphase (Wochen vor Quartalsende)", I("endphaseWochen", e.endphaseWochen || 4, { type: "number", min: 1, max: 12 })),
      F("e-schwelle", "Schwelle starke Abweichung (Bewertung)", I("schwelleAbweichung", e.schwelleAbweichung || 4, { type: "number", min: 1, max: 9 }))));
    f.appendChild(h("div.actions", h("button.btn", { type: "submit" }, "Speichern")));
    function speichern(neu, hinweis) {
      ctx.store.setConfig("einstellungen", neu, ctx.user()).then(function (d) { ctx.db = d; ctx.dirty = false; PMO.toast(hinweis || "Gespeichert", "ok"); ctx.rerender(); }).catch(function (er) { fail(er, ctx); });
    }
    f.addEventListener("input", function () { ctx.dirty = true; });
    f.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var v = collect(f);
      if (v.demoDatum && !/^\d{4}-\d{2}-\d{2}$/.test(v.demoDatum)) { PMO.showErrors(f, { demoDatum: "Bitte ein gültiges Datum angeben." }); return; }
      speichern(Object.assign({}, e, { titel: v.titel.trim() || e.titel, quartal: v.quartal, demoDatum: v.demoDatum, quartalsEnde: v.quartalsEnde, commitmentDatum: v.commitmentDatum, endphaseWochen: +v.endphaseWochen || 4, schwelleAbweichung: +v.schwelleAbweichung || 4 }));
    });
    c.appendChild(f);
    c.appendChild(h("section.card", h("h3", "Demo-Datum: Voreinstellungen"), h("p.small.muted", "Damit lassen sich die Phasen des Zyklus vorführen."),
      h("div.chips", { role: "group", "aria-label": "Demo-Datum wählen" }, PRESETS.map(function (p) {
        return h("button.chip", { type: "button", "aria-pressed": e.demoDatum === p[1] ? "true" : "false", onclick: function () { speichern(Object.assign({}, e, { demoDatum: p[1] }), "Demo-Datum: " + PMO.formatTermin(p[1])); } }, p[0] + " (" + PMO.formatTermin(p[1]).slice(0, 6) + ")");
      }).concat([h("button.chip", { type: "button", onclick: function () { speichern(Object.assign({}, e, { demoDatum: "" }), "Echtes Datum"); } }, "Heute (echt)")]))));
  }
})();
