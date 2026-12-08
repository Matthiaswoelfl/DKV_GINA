/* Berechtigungen (nur PMO; in der HTML-Datei als Vorschau): Personen, Rollen, Budget-Kennzeichen, zugewiesene Initiativen */
(function () {
  "use strict";
  var PMO = window.PMO, h = PMO.h, F = PMO.field, I = PMO.input, collect = PMO.collect, fail = PMO.fail, guard = PMO.guard;
  var edit = null;   // "neu" | Personen-ID | null
  PMO.resetBerechtigungen = function () { edit = null; };

  var ROLLEN = [["pmo", "PMO – alles sehen und ändern, Rechte vergeben"], ["pflegend", "Pflegend – zugewiesene Initiativen ändern, alle lesen"], ["lesend", "Lesend – nur lesen"]];

  function form(db, x, ctx) {
    var isNew = !x.id, iniBox = h("fieldset.checks", h("legend", "Zugewiesene Initiativen (nur für Rolle „Pflegend“)"));
    db.initiativen.forEach(function (i) {
      iniBox.appendChild(h("label.check", h("input", { type: "checkbox", "data-ini": i.id, checked: (x.initiativen || []).indexOf(i.id) >= 0 }), " " + i.titel));
    });
    var crit = h("input", { type: "checkbox", "data-key": "budgetSicht", checked: !!x.budgetSicht });
    var f = h("form.card.form.personform", { novalidate: true, "aria-label": isNew ? "Person anlegen" : "Person ändern" });
    f.appendChild(h("div.grid",
      F("p-name", "Name", I("titel", x.titel || "", { maxlength: 100 }), { required: true }),
      F("p-kennung", ctx.store.mode === "demo" ? "Kennung" : "Kennung in Posit Connect", I("kennung", x.kennung || "", { maxlength: 80 }), { required: true, hint: ctx.store.mode === "demo" ? "Eindeutig; Groß- und Kleinschreibung ist egal." : "So wie sie dort angezeigt wird. Groß- und Kleinschreibung ist egal." }),
      F("p-rolle", "Rolle", PMO.select("rolle", [{ value: "", label: "Bitte wählen" }].concat(ROLLEN.map(function (r) { return { value: r[0], label: r[1] }; })), x.rolle || ""), { required: true, wide: true }),
      h("div.field", h("label.check", crit, " Budget sehen (PMO sieht es immer)")),
      h("div.field.wide", iniBox)));
    f.appendChild(h("div.actions", h("button.btn", { type: "submit" }, "Speichern"),
      h("button.btn.ghost", { type: "button", onclick: function () { ctx.dirty = false; edit = null; ctx.rerender(); } }, "Abbrechen")));
    f.addEventListener("input", function () { ctx.dirty = true; });
    f.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var v = collect(f), inis = Array.prototype.map.call(f.querySelectorAll("input[data-ini]:checked"), function (c) { return c.getAttribute("data-ini"); });
      var rec = Object.assign({}, x, { titel: v.titel, kennung: v.kennung.trim(), rolle: v.rolle, budgetSicht: !!v.budgetSicht, initiativen: v.rolle === "pflegend" ? inis : [] });
      var errs = PMO.validatePerson(rec, db);
      PMO.showErrors(f, errs);
      if (PMO.hasErrors(errs)) { PMO.toast("Bitte die markierten Felder prüfen.", "err"); return; }
      ctx.store.upsert("personen", rec, ctx.user()).then(function () { ctx.dirty = false; edit = null; PMO.toast("Gespeichert", "ok"); if (ctx.renderUserBox) ctx.renderUserBox(); ctx.rerender(); }).catch(function (e) { fail(e, ctx); });
    });
    return f;
  }

  PMO.viewBerechtigungen = function (root, ctx) {
    var db = ctx.db, list = (db.personen || []).slice().sort(function (a, b) { return a.titel < b.titel ? -1 : 1; }), name = {};
    db.initiativen.forEach(function (i) { name[i.id] = i.titel; });
    root.appendChild(h("div.page-head", h("h1", { tabindex: "-1" }, "Berechtigungen"),
      h("div.head-r", h("button.btn", { type: "button", onclick: function () { guard(ctx, function () { edit = "neu"; ctx.rerender(); }); } }, "Person anlegen"))));
    var demo = ctx.store.mode === "demo";
    if (demo) root.appendChild(h("p.notice.small", { role: "note" }, h("strong", "Vorschau. "), "In dieser Datei sind Rechte nicht geschützt. Keine echten Budgetzahlen eintragen. Mit „Ansicht als“ oben rechts sehen Sie die Oberfläche so, wie sie für die jeweilige Person aussähe."));
    root.appendChild(h("p.muted.small", demo ? "Wer nicht in dieser Liste steht, darf alles außer dem Budget lesen und nichts ändern. Es bleibt immer mindestens eine PMO-Person." : "Wer nicht in dieser Liste steht, darf alles außer dem Budget lesen und nichts ändern. Die ersten PMO-Personen legt die IT über die Umgebungsvariable PMO_ADMINS fest. Es bleibt immer mindestens eine PMO-Person."));
    if (edit === "neu") root.appendChild(form(db, { rolle: "lesend", budgetSicht: false, initiativen: [] }, ctx));
    else if (edit) { var cur = list.filter(function (p) { return p.id === edit; })[0]; if (cur) root.appendChild(form(db, cur, ctx)); }
    if (!list.length) { root.appendChild(PMO.empty("Noch keine Personen in der Liste.", "Legen Sie die erste an.")); return; }
    root.appendChild(h("div.card.tablecard", h("table.tbl",
      h("thead", h("tr", ["Name", "Kennung", "Rolle", "Budget", "Zugewiesene Initiativen", ""].map(function (t) { return h("th", { scope: "col" }, t); }))),
      h("tbody", list.map(function (p) {
        return h("tr", h("td", h("strong", p.titel)), h("td", p.kennung), h("td", PMO.rolleName(p.rolle)),
          h("td", p.rolle === "pmo" ? "ja (PMO)" : p.budgetSicht ? "ja" : "nein"),
          h("td", p.rolle === "pflegend" ? ((p.initiativen || []).map(function (i) { return name[i] || i; }).join(", ") || "keine") : "–"),
          h("td.nowrap",
            h("button.btn.sm.ghost", { type: "button", "aria-label": "Person " + p.titel + " bearbeiten", onclick: function () { guard(ctx, function () { edit = p.id; ctx.rerender(); }); } }, "Bearbeiten"), " ",
            h("button.btn.sm.danger", { type: "button", "aria-label": "Person " + p.titel + " löschen", onclick: function () {
              if (!window.confirm("Person „" + p.titel + "“ wirklich entfernen?")) return;
              ctx.store.remove("personen", p.id, ctx.user()).then(function () { PMO.toast("Person entfernt", "ok"); if (ctx.renderUserBox) ctx.renderUserBox(); ctx.rerender(); }).catch(function (e) { fail(e, ctx); });
            } }, "Löschen")));
      })))));
    if (edit) setTimeout(function () { var x = root.querySelector(".personform input"); if (x) x.focus(); }, 30);
  };
})();
